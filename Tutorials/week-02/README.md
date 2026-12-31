# 第 2 周｜让 Agent 查到该看的告警

**1 月 8 日至 14 日 · D08～14**　[上周](../week-01/README.md) · [逐日安排](../../ai-learning-roadmap-2027.md#week2) · [本周完整对照包](./week-02.zip)

值班员选中了 A 站逆变器 INV-001，问“有哪些告警还没建工单？”你先用 SQL 算对，再把查询交给一个受限制的工具。周末将看到两轮消息和一个真实数据库结果。模型由本地脚本扮演，权限由服务端测试环境提供。本周不接浏览器登录、不调用付费接口，也不控制任何真实设备。

| 日期 | 你应能独立回答 |
|---|---|
| [D08](#d08) | 哪些设备属于 A 站？ |
| [D09](#d09) | 有告警但没有工单，为什么还需要保留这一行？ |
| [D10](#d10) | 没权限和没有记录怎么区分？ |
| [D11](#d11) | content 为 null 为什么也可能是合法响应？ |
| [D12](#d12) | 模型换了调用编号，为什么工具仍只能执行一次？ |
| [D13](#d13) | 如何证明模型没有编造 701？ |
| [D14](#d14) | 休息 |

继续使用上周的项目。若单独练习，解压[第一周完成版](../week-01/week-01.zip)，进入含 package.json 的目录，执行 `npm ci`。本周只增加一个依赖和五个文件。npm test 保留上周测试，下面新增的测试要单独运行。先自己写，再展开每节的完整代码。

<a id="d08"></a>

## D08 · 从三行设备数据开始

在项目根目录安装与参考包一致的 PGlite。它在本地运行 PostgreSQL 引擎，今天只用内存实例。关闭进程后练习数据不会保留。

```powershell
npm install --save-exact @electric-sql/pglite@0.6.4
New-Item -ItemType Directory -Path server/agent -Force
```

先画图。一个设备可以有多条告警，一条告警可以暂时没有工单。本练习规定同一告警最多建一张单，所以 orders.alarm_id 除了引用告警，还要有唯一约束。

```text
devices.id  ←  alarms.device_id
               alarms.id       ←  orders.alarm_id（唯一）
```

在 `tests/solar-701.sql` 放入下面的[虚构数据](../solar-701.sql)。每个 CREATE TABLE 读两遍，第一遍找能区分两行的主键，第二遍找连到另一张表的外键。INV-002 特意没有告警，它是你验证空结果的样本。

<details>
<summary>对照代码 · tests/solar-701.sql</summary>

~~~sql
-- D09 个人演示库。仅含虚构资料。在独立练习环境执行，保留已创建的工单。
BEGIN;
CREATE SCHEMA IF NOT EXISTS solar;
CREATE TABLE IF NOT EXISTS solar.devices (
  id text PRIMARY KEY, site text NOT NULL, model text NOT NULL, manual_version text NOT NULL
);
CREATE TABLE IF NOT EXISTS solar.alarms (
  id integer PRIMARY KEY, device_id text NOT NULL REFERENCES solar.devices(id),
  occurred_at timestamptz NOT NULL, code text NOT NULL, status text NOT NULL
);
CREATE TABLE IF NOT EXISTS solar.orders (
  id text PRIMARY KEY, alarm_id integer NOT NULL UNIQUE REFERENCES solar.alarms(id),
  created_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL
);
INSERT INTO solar.devices VALUES
  ('INV-001','A','PV-A','v2'),
  ('INV-002','A','PV-A','v2'),
  ('INV-003','B','PV-B','v2')
ON CONFLICT (id) DO NOTHING;
INSERT INTO solar.alarms VALUES
  (701,'INV-001','2027-01-09 10:00+08','E17','待复核'),
  (702,'INV-003','2027-01-09 10:05+08','E17','待复核')
ON CONFLICT (id) DO NOTHING;
COMMIT;
~~~

</details>

用以下内容新建 `tests/sql.mjs`，运行 `node tests/sql.mjs`。先预测 A 站设备编号，再把参数改成 B。WHERE 决定保留哪些行，SELECT 决定显示哪些列。把参数绑定给 $1，避免把条件直接拼成 SQL 字符串。

```js
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
const db = new PGlite()
try {
  await db.exec(await readFile(new URL('./solar-701.sql', import.meta.url), 'utf8'))
  const result = await db.query('SELECT id FROM solar.devices WHERE site = $1 ORDER BY id', ['A'])
  console.table(result.rows)
}
finally {
  await db.close()
}
```

预期 A 站有 INV-001 和 INV-002，B 站仅 INV-003。若报表不存在，先查有没有在同一实例执行 SQL，再查表名是否带 `solar.`。**面试练习**　画出浏览器、Nuxt、数据库三层，解释为什么不能把数据库连接信息放进页面。

<a id="d09"></a>

## D09 · 查出 701，再让它从列表里消失

把纸分成左右两列，左边写告警 701、702，右边先留空。把工单按 alarm_id 连上来。如果用 INNER JOIN，找不到工单的两行都消失了。LEFT JOIN 则保留这两行，右侧工单列暂为 NULL。

1. JOIN devices 找到每条告警的站点。
2. LEFT JOIN orders 把存在的工单挂到告警上。
3. WHERE 限定 A 站并保留 o.id IS NULL 的行。结果只剩 701。
4. 在内存库插入一张属于 701 的测试工单，再运行查询。现在右侧已有工单编号，因此结果为空。

用下方完整内容更新 `tests/sql.mjs`。这张测试工单只为验证查询，之后的工具不具备写入权限。

<details>
<summary>对照代码 · tests/sql.mjs</summary>

~~~js
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
try {
  await db.exec(await readFile(new URL('./solar-701.sql', import.meta.url), 'utf8'))
  const devices = await db.query('SELECT id FROM solar.devices WHERE site = $1 ORDER BY id', ['A'])
  console.table(devices.rows)
  assert.deepEqual(devices.rows.map(r => r.id), ['INV-001', 'INV-002'])

  const sql = `SELECT a.id FROM solar.alarms a
    JOIN solar.devices d ON d.id = a.device_id
    LEFT JOIN solar.orders o ON o.alarm_id = a.id
    WHERE d.site = $1 AND o.id IS NULL ORDER BY a.id`
  assert.deepEqual((await db.query(sql, ['A'])).rows, [{ id: 701 }])
  assert.deepEqual((await db.query(sql, ['B'])).rows, [{ id: 702 }])
  await db.query('INSERT INTO solar.orders(id, alarm_id, status) VALUES ($1, $2, $3)', ['T1', 701, '教学样例'])
  assert.deepEqual((await db.query(sql, ['A'])).rows, [])
  console.log('A 站未建单告警从 701 变为空，B 站数据独立')
}
finally {
  await db.close()
}
~~~

</details>

运行 `node tests/sql.mjs`。改为 INNER JOIN 再跑一次，哪条断言先失败？恢复 LEFT JOIN。再把 `o.id IS NULL` 从 WHERE 移进 LEFT JOIN 的 ON 条件并删除原过滤，观察建单后的结果。因为非空主键不可能匹配 NULL，所有左表记录都会被当成未匹配。实验结束恢复正确版本。

**面试练习**　用一句话区分“没有工单”和“需要建单”。后者还需要考虑告警是否恢复、是否重复和人工判断。

<a id="d10"></a>

## D10 · 让参数、权限和数据各自接受检查

选读 [TS 07 §7.2、7.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第07章-工具调用FunctionCalling.md) 与 [TS 18 §18.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第18章-AI安全.md)。先写两个小函数。`deviceArgument` 只接受白名单工具和唯一字段 deviceId，`listAlarms` 根据服务端身份查设备，再查告警。固定身份仅用于 Node 测试。今后开放 HTTP 接口时，从服务端已核实的会话取得站点。

| 身份 | 查询目标 | 正确结果 |
|---|---|---|
| A | INV-001 | 701 |
| A | INV-002 | 空列表 |
| B | INV-001 | FORBIDDEN |
| 无 | INV-001 | NO_SESSION |

<details>
<summary>对照代码 · server/agent/alarms.ts</summary>

~~~ts
import type { PGlite } from '@electric-sql/pglite'

export type Session = { site: string } | null
export type Alarm = { id: number, code: string, model: string, manual_version: string }

export function deviceArgument(name: string, raw: string) {
  if (name !== 'listUnassignedAlarms') throw new Error('UNKNOWN_TOOL')
  const args: unknown = JSON.parse(raw)
  if (!args || typeof args !== 'object' || Object.keys(args).length !== 1
    || !('deviceId' in args) || typeof args.deviceId !== 'string'
    || !/^INV-[0-9]{3}$/.test(args.deviceId)) throw new Error('BAD_ARGS')
  return args.deviceId
}

export async function listAlarms(db: PGlite, session: Session, device: string) {
  if (!session) throw new Error('NO_SESSION')
  const params = [session.site, device]
  const match = await db.query(
    'SELECT id FROM solar.devices WHERE site = $1 AND id = $2', params,
  )
  if (match.rows.length !== 1) throw new Error('FORBIDDEN')
  const result = await db.query<Alarm>(`
    SELECT a.id, a.code, d.model, d.manual_version
    FROM solar.devices d JOIN solar.alarms a ON a.device_id = d.id
    LEFT JOIN solar.orders o ON o.alarm_id = a.id
    WHERE d.site = $1 AND d.id = $2 AND o.id IS NULL ORDER BY a.id`, params)
  return result.rows
}
~~~

</details>

运行一个快速检查。手动将 JSON 中的参数改成带 site 的对象，应该在进入数据库之前得到 BAD_ARGS。

```powershell
node --input-type=module -e "import {deviceArgument} from './server/agent/alarms.ts'; console.log(deviceArgument('listUnassignedAlarms',JSON.stringify({deviceId:'INV-001'})))"
```

**直接调用一次数据库工具。** 上面的快速检查只解析参数。现在把下面整个代码块粘进项目根目录的 PowerShell，先别接模型。这里的 @' 和 '@ 把中间的 JavaScript 原样交给 Node 执行。每次都新建内存库，因此不会保留 D09 模拟写入的工单。

```powershell
@'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { listAlarms } from './server/agent/alarms.ts'
const db = new PGlite()
try {
  await db.exec(await readFile('tests/solar-701.sql', 'utf8'))
  const a = { site: 'A' }, b = { site: 'B' }
  for (const [user, device, expected] of [[a,'INV-001',[701]], [a,'INV-002',[]], [b,'INV-003',[702]]]) {
    const ids = (await listAlarms(db, user, device)).map(row => row.id)
    assert.deepEqual(ids, expected)
    console.log(user.site, device, ids)
  }
  await assert.rejects(listAlarms(db, b, 'INV-001'), /FORBIDDEN/)
  await assert.rejects(listAlarms(db, null, 'INV-001'), /NO_SESSION/)
  console.log('FORBIDDEN / NO_SESSION checked')
} finally {
  await db.close()
}
'@ | node --input-type=module
```

预期依次看到 701、空数组、702 和两项拒绝检查。空数组说明有权看这台设备但没有符合条件的告警。跨站拒绝必须在返回告警内容之前发生。

**面试练习**　为什么需要两处站点条件？第一次查询判断设备是否可见，第二次查询也要独立限定返回数据。参数校验只能证明编号格式正确，不能证明访问者拥有权限。

<a id="d11"></a>

## D11 · 识别一次工具请求

选读 [TS 07 §7.3～7.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第07章-工具调用FunctionCalling.md)。上周的文本客户端仍服务于问答页面。这里新建 `server/agent/loop.ts`，理解两种响应后，先写到 `parseStep` 结束为止。

```text
finish_reason = stop       → 读取最终文本
finish_reason = tool_calls → 读取 id、函数名、参数字符串
```

工具请求可以没有正文。调用 ID 负责把结果交还给原来的申请。工具名和参数决定具体要干什么。一次请求多个工具或响应被截断时，本练习停止处理，避免把不完整的历史交回模型。

<details>
<summary>对照代码 · server/agent/loop.ts</summary>

~~~ts
import { deviceArgument } from './alarms.ts'
import type { Alarm } from './alarms.ts'

type Step =
  | { kind: 'final', text: string }
  | { kind: 'tool', id: string, name: string, argsJson: string }

function record(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

export function parseStep(choice: unknown): Step {
  if (!record(choice) || !record(choice.message)) throw new Error('BAD_MESSAGE')
  const { content, tool_calls: calls } = choice.message
  if (choice.finish_reason === 'stop' && typeof content === 'string' && calls == null)
    return { kind: 'final', text: content }
  if (choice.finish_reason !== 'tool_calls' || !Array.isArray(calls) || calls.length !== 1)
    throw new Error('BAD_STEP')
  const call: unknown = calls[0]
  if (!record(call) || typeof call.id !== 'string' || !call.id.trim()
    || call.type !== 'function' || !record(call.function)
    || typeof call.function.name !== 'string' || typeof call.function.arguments !== 'string')
    throw new Error('BAD_CALL')
  return { kind: 'tool', id: call.id, name: call.function.name, argsJson: call.function.arguments }
}

export async function runLoop(
  question: string,
  selected: string,
  next: (history: readonly unknown[]) => Promise<unknown>,
  query: (device: string) => Promise<Alarm[]>,
  limit: 1 | 2 | 3 = 3,
) {
  const history: unknown[] = [{ role: 'user', content: question }]
  const seen = new Set<string>()
  const ids = new Set<string>()
  let rows: Alarm[] | undefined
  for (let round = 1; round <= limit; round++) {
    const choice = await next(history)
    const step = parseStep(choice)
    if (step.kind === 'final') {
      if (!rows || step.text !== JSON.stringify(rows.map(row => row.id)))
        throw new Error('UNSUPPORTED_RESULT')
      return { rows, rounds: round }
    }
    const device = deviceArgument(step.name, step.argsJson)
    if (seen.has(device) || ids.has(step.id)) throw new Error('REPEATED_CALL')
    if (device !== selected) throw new Error('WRONG_DEVICE')
    seen.add(device)
    ids.add(step.id)
    rows = await query(device)
    if (!record(choice)) throw new Error('BAD_MESSAGE')
    history.push(choice.message, {
      role: 'tool', tool_call_id: step.id, content: JSON.stringify(rows),
    })
  }
  throw new Error('STEP_LIMIT')
}
~~~

</details>

在项目根目录运行以下命令。先用两个断言分别核对最终文本和工具请求。最后把同一个调用的编号清空，再验证解析器会拒绝。预期先打印 final 和 tool 两个对象，再看到 BAD_CALL checked。只解析消息，数据库还没有执行。

```powershell
@'
import assert from 'node:assert/strict'
import { parseStep } from './server/agent/loop.ts'
const final = parseStep({ finish_reason: 'stop', message: { content: '[701]' } })
assert.deepEqual(final, { kind: 'final', text: '[701]' })

const args = JSON.stringify({ deviceId: 'INV-001' })
const call = {
  id: 'c1', type: 'function',
  function: { name: 'listUnassignedAlarms', arguments: args },
}
const reply = { finish_reason: 'tool_calls', message: { content: null, tool_calls: [call] } }
const step = parseStep(reply)
assert.deepEqual(step, { kind: 'tool', id: 'c1', name: 'listUnassignedAlarms', argsJson: args })
console.log(final, step)

call.id = ''
assert.throws(() => parseStep(reply), /BAD_CALL/)
console.log('BAD_CALL checked')
'@ | node --input-type=module
```

<a id="d12"></a>

## D12 · 手写两轮对话

选读 [TS 08 §8.3～8.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第08章-手写Agent循环ReAct.md)。补全上节 `runLoop`。先自己手写下面的四条消息，再去看测试里的脚本模型。

| 顺序 | 发出者 | 数据 |
|---|---|---|
| 1 | 用户 | 当前设备有哪些告警没有工单？ |
| 2 | 助手 | c1 申请查询 INV-001 |
| 3 | 工具 | 携带 tool_call_id 为 c1 的查询结果，含 701 |
| 4 | 助手 | 提交编号数组的文本形式 `[701]` |

这里把最终格式限制为与查询结果相同顺序的紧凑 JSON 数组，便于确定性比较。最终向用户显示的字段来自数据库。若没有查库就猜中了 701，也应判失败。后续支持多个工具时要扩展这个格式。

**先检查重复，再执行。** 本周只有一个工具和一个设备参数，去重用校验后的设备编号。脚本第二次换成 c2 并加空格，也不能多查一次。额外检查调用编号，阻止复用。三轮是上限，正常两轮即可。一轮预算只够申请并执行工具，不能把半成品冒充最终回答。

<details>
<summary>对照代码 · tests/agent.test.mjs</summary>

~~~js
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { listAlarms, deviceArgument } from '../server/agent/alarms.ts'
import { parseStep, runLoop } from '../server/agent/loop.ts'

const db = new PGlite()
after(() => db.close())
await db.exec(await readFile(new URL('./solar-701.sql', import.meta.url), 'utf8'))
const a = { site: 'A' }
const query = device => listAlarms(db, a, device)
const call = (args = '{"deviceId":"INV-001"}', id = 'c1') => ({
  finish_reason: 'tool_calls',
  message: { role: 'assistant', content: null, tool_calls: [
    { id, type: 'function', function: { name: 'listUnassignedAlarms', arguments: args } },
  ] },
})
const done = text => ({ finish_reason: 'stop', message: { role: 'assistant', content: text } })
const ask = (next, tool = query, limit = 3) => runLoop('有哪些未建单告警？', 'INV-001', next, tool, limit)

test('设备可见时，区分有记录和空列表', async () => {
  assert.deepEqual((await query('INV-001')).map(row => row.id), [701])
  assert.deepEqual(await query('INV-002'), [])
})
test('未登录及跨站访问被拒绝', async () => {
  await assert.rejects(listAlarms(db, null, 'INV-001'), /NO_SESSION/)
  await assert.rejects(ask(async () => call(), d => listAlarms(db, { site: 'B' }, d)), /FORBIDDEN/)
})
test('禁止其他工具和附加站点', () => {
  assert.throws(() => deviceArgument('close', '{}'), /UNKNOWN_TOOL/)
  assert.throws(() => deviceArgument('listUnassignedAlarms', '{"deviceId":"INV-001","site":"B"}'), /BAD_ARGS/)
})
test('空文本的工具请求与正常完成分开解析', () => {
  assert.equal(parseStep(call()).id, 'c1')
  assert.deepEqual(parseStep(done('[701]')), { kind: 'final', text: '[701]' })
})
test('截断、多请求和空 ID 均停止', () => {
  const many = call()
  many.message.tool_calls.push(call().message.tool_calls[0])
  assert.throws(() => parseStep(many), /BAD_STEP/)
  assert.throws(() => parseStep(call(undefined, '')), /BAD_CALL/)
  assert.throws(() => parseStep({ ...done('[]'), finish_reason: 'length' }), /BAD_STEP/)
})
test('同一个调用编号完成请求与回填', async () => {
  const result = await ask(async (history) => {
    if (history.length === 1) return call()
    const reply = history.at(-1)
    assert.equal(reply.role, 'tool')
    assert.equal(reply.tool_call_id, history.at(-2).tool_calls[0].id)
    assert.equal(reply.tool_call_id, 'c1')
    return done(JSON.stringify(JSON.parse(reply.content).map(r => r.id)))
  })
  assert.equal(result.rounds, 2)
  assert.deepEqual(result.rows.map(row => row.id), [701])
  console.table(result.rows)
})
test('换 ID 和空格也不能重复查库', async () => {
  let count = 0
  await assert.rejects(ask(async h => h.length === 1 ? call() : call('{ "deviceId": "INV-001" }', 'c2'),
    async (device) => {
      count++
      return query(device)
    }), /REPEATED_CALL/)
  assert.equal(count, 1)
})
test('拒绝掉包设备和无依据的结果', async () => {
  await assert.rejects(ask(async () => call('{"deviceId":"INV-002"}')), /WRONG_DEVICE/)
  await assert.rejects(ask(async () => done('[701]')), /UNSUPPORTED_RESULT/)
  await assert.rejects(ask(async h => h.length === 1 ? call() : done('[702]')), /UNSUPPORTED_RESULT/)
})
test('只给一轮时不把半成品当回答', async () => {
  await assert.rejects(ask(async () => call(), query, 1), /STEP_LIMIT/)
})
~~~

</details>

```powershell
node --test tests/agent.test.mjs
```

预期 9 项通过。故意把最后一个伪造编号从 702 改成 701，观察为什么原来的“应当抛错”断言会失败。恢复代码，再把上限设为 1 解释 STEP_LIMIT。此时仍只在本地运行，尚未证明真实模型会主动选择正确工具。

<a id="d13"></a>

## D13 · 四小时演示与面试

**第 1 小时**　完整回归。先检查上周功能，再看两轮调用中的返回表格。

```powershell
npm test
node tests/sql.mjs
node --test tests/agent.test.mjs
npm run lint
npm run typecheck
npm run build
```

**第 2 小时**　演示三条路径。先让 A 查到 701，再让 B 请求同一设备触发拒绝，最后用 count 断言证明重复申请只查一次。若 Nuxt 页面仍是 M1 和 M2，这符合本周设计。新代码从命令行执行，没有把测试身份暴露给浏览器。

**第 3 小时**　做 30 分钟模拟面试，再用 30 分钟复盘。白板题“只查一次数据库，为什么要用 Agent？”固定报表直接调用查询即可。这里借此训练模型提出请求、服务端执行、工具结果回填的机制。等用户可能需要查手册、做多步追问时，再衡量让模型选择工具的成本。

**第 4 小时**　按岗位分组查看已满一周的投递。几乎没有有效沟通时，修改简历首屏、请同行反馈或找内推。个人项目准确写成“用脚本模型和 PGlite 验证了工具调用、跨站拒绝和重复执行保护”。保留半天机动。

<a id="d14"></a>

## D14 · 休息

[本周完整对照包](./week-02.zip)含第一周页面和本周代码。独立解压后先执行 `npm ci`，再运行 D13 的命令。下一步看[第 3 周教程](../week-03/README.md)，把脚本 next 换成真实模型适配器并核对引用。
