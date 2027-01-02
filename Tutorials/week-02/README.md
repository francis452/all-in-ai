# 第 2 周｜让 Agent 查到该看的告警

**1 月 8 日至 14 日 · D08～14**　[上周](../week-01/README.md) · [逐日安排](../../ai-learning-roadmap-2027.md#week2) · [本周完整对照包](./week-02.zip) · [D13 验收](#d13) · [13 周目录](../README.md)

**本周交付练习**　[D10 · 系统与权限](#fde)　画一张系统对接表，给越权和空结果分别指定处理人。用当天复盘时段的 15～20 分钟，记录在工程外。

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

上周由服务端提前准备资料。本周允许模型先选择需要的查询，由程序检查权限、执行并把结果交回模型。第一步先学会自己查，再让模型申请同一件事。

**从第一周接着写**　沿用[第一周](../week-01/README.md)完成版，`npm test` 应通过 15 项。单练本周时，可在仓库根目录运行 `node Tutorials/from-markdown.mjs 1 ./before-w2`，再进入 `before-w2`。在 D08 更新依赖。若用本周完整对照包，解压后进入含 `package.json` 的内层目录，执行 `npm ci`，直接看 [D13](#d13)。

**先认清实验入口**　页面仍用 M1、M2。本周从终端调用工具，INV-001 是设备，701 是告警，`c1` 是一次工具调用的编号。每次运行脚本都从原始样本重建内存库。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D08](#d08)　`package.json`、`tests/solar-701.sql`、`tests/sql.mjs`
- [D09](#d09)　`tests/sql.mjs`
- [D10](#d10)　`server/agent/alarms.ts`
- [D11](#d11)　`server/agent/loop.ts`
- [D12](#d12)　`tests/agent.test.mjs`

<a id="d08"></a>

## D08 · 从三行设备数据开始

### 从数组思维过渡到表

在 Vue 里你可能先拿到设备数组，再用 `filter` 挑出 A 站，用 `map` 取出编号。SQL 则描述需要什么行与列，由数据库决定怎样读取。下面是稍后写入的全部关系。

| 设备 | 站点 | 告警 | 工单 |
|---|---|---|---|
| INV-001 | A | 701 | 暂无 |
| INV-002 | A | 暂无 | 暂无 |
| INV-003 | B | 702 | 暂无 |

设备表中的 `id` 是主键，避免两台设备使用同一个编号。告警表中的 `device_id` 是外键，阻止一条告警指向不存在的设备。**外键保证关系成立，不能保证当前用户有权查看。** 如果把站点名称直接复制到每条告警，调整设备归属时就可能漏改历史记录。本题按当前归属查询，若业务需要按告警发生时的归属统计，就得另外保存历史关系。

### 接入第一个数据库

PGlite 在当前进程运行 PostgreSQL 引擎，不需要额外启动常驻服务。`new PGlite()` 未指定持久化位置，关闭实例后数据会丢失。重新跑脚本会从原始样本开始。多会话并发等第五周再测。

下面是第二周完整根依赖清单。相比上周只增加一个依赖。写回后运行安装命令，同步更新本地锁文件。

#### 写入 `package.json`

~~~json
{
  "name": "opsmind",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "nuxt dev --host 127.0.0.1",
    "postinstall": "nuxt prepare",
    "lint": "nuxt prepare && eslint app server tests nuxt.config.ts",
    "typecheck": "nuxt typecheck",
    "test": "node --test tests/answer.test.mjs",
    "build": "nuxt build",
    "start": "node .output/server/index.mjs"
  },
  "dependencies": {
    "@electric-sql/pglite": "0.6.4",
    "nuxt": "4.7.1",
    "vue": "3.5.48",
    "vue-router": "5.7.7"
  },
  "devDependencies": {
    "@nuxt/eslint": "1.17.0",
    "@types/node": "24.10.1",
    "eslint": "10.17.0",
    "typescript": "5.9.3",
    "vue-tsc": "3.4.5"
  }
}
~~~

```powershell
npm install
if ($LASTEXITCODE -ne 0) { throw '请先检查根 package.json 和依赖安装输出' }
New-Item -ItemType Directory -Path server/agent -Force
```

先画图。一个设备可以有多条告警，一条告警可以暂时没有工单。本练习规定同一告警最多建一张单，所以 orders.alarm_id 除了引用告警，还要有唯一约束。

```text
devices.id  ←  alarms.device_id
               alarms.id       ←  orders.alarm_id（唯一）
```

**先看懂建表脚本里的几个词**

| 写法 | 在这个例子里起什么作用 |
|---|---|
| `CREATE SCHEMA solar` | 给相关表一个共同的名称空间，`solar.devices` 表示其中的设备表 |
| `IF NOT EXISTS` | 已有同名对象就跳过创建，不会自动升级旧表结构 |
| `integer`、`text`、`timestamptz` | 分别保存整数编号、文本、时间点。`+08` 指输入时的时区偏移，显示时可能换算到会话时区 |
| `NOT NULL`、`DEFAULT now()` | 前者不接受空值，后者在省略创建时间时使用事务开始时刻。空字符串仍然是文本 |
| `ON CONFLICT (id) DO NOTHING` | 重复导入已有编号时跳过该行。改了样本也不会覆盖旧值 |
| `BEGIN`、`COMMIT` | 把建表和导入放进同一笔事务，确认成功后一起提交。第四周会亲手验证出错时怎样回滚 |

在 `tests/solar-701.sql` 放入下面的[虚构数据](../solar-701.sql)。每个 CREATE TABLE 读两遍，第一遍找能区分两行的主键，第二遍找连到另一张表的外键。INV-002 特意没有告警，它是你验证空结果的样本。

#### 写入 `tests/solar-701.sql`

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

用以下内容新建 `tests/sql.mjs`，运行 `node tests/sql.mjs`。可复用的建表脚本首行标注 D09，今天先用它准备明天联表需要的数据。先预测 A 站设备编号，再把参数改成 B。WHERE 决定保留哪些行，SELECT 决定显示哪些列。把参数绑定给 $1，避免把条件直接拼成 SQL 字符串。

#### 写入 `tests/sql.mjs`

~~~js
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
~~~

逐行看 `await db.exec` 和 `await db.query`。前者执行建表和种子数据，后者等待查询并返回包含 rows 的对象。`new URL('./solar-701.sql', import.meta.url)` 从脚本自身的位置找 SQL 文件。`finally` 保证中途抛错仍能释放实例。

把查询按逻辑顺序读一遍。FROM 取设备表，WHERE 比较站点，SELECT 只保留编号，ORDER BY 保证顺序。`$1` 指向参数数组的第一项，JavaScript 的数组下标则从 0 开始。把参数从 `['A']` 换成 `['B']` 时 SQL 结构不变。用 `['C']` 应得到空数组。空数组也可以是一次成功的数据库调用。

预期 A 站有 INV-001 和 INV-002，B 站仅 INV-003。若报“表不存在”，先查有没有在同一实例执行建表 SQL，再查表名是否带 `solar.`。

**面试练习**　画出浏览器、Nuxt、数据库三层，解释为什么不能把数据库连接信息放进页面。

<a id="d09"></a>

## D09 · 查出 701，再让它从列表里消失

### 联表的本质是决定哪些行能留下

一台设备可以产生多条告警，所以“显示所有设备”和“显示所有未建单告警”的出发点不同。前者从设备表开始，后者从告警表开始。现在一行代表一条告警，INV-002 没有告警，结果里不应出现。

想象暂时拿掉过滤条件，只看告警与工单匹配后的中间表。`NULL` 表示没有匹配值。它和数字 0、空字符串都不同，判断空值用 `IS NULL`。

| 时刻 | a.id | d.site | o.id | 通过本站未建单过滤吗 |
|---|---:|---|---|---|
| 插入前 | 701 | A | NULL | 是 |
| 插入前 | 702 | B | NULL | 否，站点不同 |
| 插入后 | 701 | A | T1 | 否，已经建单 |

`ON` 决定右表哪一行能够匹配。`WHERE` 决定连接完成后保留哪些结果。把匹配条件与最终筛选混在一起就会漏行或多算。

把纸分成左右两列，左边写告警 701、702，右边先留空。把工单按 alarm_id 连上来。如果用 INNER JOIN，找不到工单的两行都消失了。LEFT JOIN 则保留这两行，右侧工单列暂为 NULL。

1. JOIN devices 找到每条告警的站点。
2. LEFT JOIN orders 把存在的工单挂到告警上。
3. WHERE 限定 A 站并保留 o.id IS NULL 的行。结果只剩 701。
4. 在内存库插入一张属于 701 的测试工单，再运行查询。现在右侧已有工单编号，因此结果为空。

用下方完整内容更新 `tests/sql.mjs`。这张测试工单只为验证查询，D10 的工具只执行 SELECT。这里没有给数据库用户单独配置只读权限。

#### 写入 `tests/sql.mjs`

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

运行 `node tests/sql.mjs`。把连接工单表的 LEFT JOIN 改为 INNER JOIN 再跑一次，哪条断言先失败？恢复 LEFT JOIN。再把 `o.id IS NULL` 从 WHERE 移进 LEFT JOIN 的 ON 条件并删除原过滤，观察建单后的结果。因为非空主键不可能匹配 NULL，所有左表记录都会被当成未匹配。实验结束恢复正确版本。

**面试练习**　用一句话区分“没有工单”和“需要建单”。后者还需要考虑告警是否恢复、是否重复和人工判断。

<a id="d10"></a>

## D10 · 让参数、权限和数据各自接受检查

### 把工具看成一个带权限的后端函数

前端传来的设备号、模型生成的工具参数、服务端认证出的身份有不同可信度。同一个请求 `{"deviceId":"INV-001"}` 交给 B 站用户，字符串格式完全正确，但不应返回数据。

| 层 | 检查 | 例子 |
|---|---|---|
| 结构 | 能否解析为约定参数 | 加了 site 字段应报 BAD_ARGS |
| 范围 | 传入设备是否与页面选择一致 | 选中 001 却申请 002，D12 在循环中报 WRONG_DEVICE |
| 授权 | 当前会话是否允许查看这台设备 | B 站请求 001 得 FORBIDDEN |

测试里用 `{site:'A'}` 代替认证结果。真实项目不能把模型参数里的 site 或浏览器下拉框直接当作会话。第一次查询确认设备可见，第二次查询才取该站设备的未建单告警。

选读 [TS 07 §7.2、7.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第07章-工具调用FunctionCalling.md) 与 [TS 18 §18.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第18章-AI安全.md)。先写两个小函数。`deviceArgument` 只接受白名单工具和唯一字段 deviceId，`listAlarms` 根据服务端身份查设备，再查告警。固定身份仅用于 Node 测试。今后开放 HTTP 接口时，从服务端已核实的会话取得站点。

| 身份 | 查询目标 | 正确结果 |
|---|---|---|
| A | INV-001 | 701 |
| A | INV-002 | 空列表 |
| B | INV-001 | FORBIDDEN |
| 无 | INV-001 | NO_SESSION |

#### 写入 `server/agent/alarms.ts`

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

<a id="fde"></a>

### FDE 交付练习 · 系统与权限

业务方想“把数据库直接给模型查”。先画出页面 → 服务端 → 工具 → 只读数据的调用路径，在每条箭头旁写明谁授权、传什么、失败找谁。用 D10 两个固定身份填表。

| 谁提供 | 接口约定 | 失败后找谁 |
|---|---|---|
| 登录服务（练习中用固定会话） | 服务端给站点，用户只能选设备 | 无会话先重新登录，由应用负责人核查 |
| 设备台账 | 查当前站点的设备，跨站拒绝 | 由权限管理员核对，不扩大权限重试 |
| 告警库 | 授权通过后返回未建单列表，可为空 | 空列表由值班员确认范围，连接失败交开发排查 |

**过关**　向业务方解释为什么空列表和拒绝访问不能共用“没有告警”文案。再把“站点、设备”换成“租户、订单”，圈出需要改动的查询条件。

<a id="d11"></a>

## D11 · 识别一次工具请求

### 工具调用消息究竟是什么

模型输出的函数名只是一个字符串，参数通常还是一段 JSON 字符串。它无法自行执行本机的 listAlarms。程序需要先判断模型这一轮是给最终答案，还是请求一个工具。`parseStep` 把形状复杂的上游对象变成两种 TS 分支。

| 原始消息 | 解析后 | 下一步 |
|---|---|---|
| stop 且有文本 | `kind: 'final'` | 对照已查询的结果 |
| tool_calls 且只有一个调用 | `kind: 'tool'` | 检查名字与参数再执行 |
| 截断、多调用、缺编号 | 抛错 | 不执行任何工具 |

`c1` 是这次申请的编号。`INV-001` 是设备编号。`701` 是查询返回的告警编号。把回填消息的 ID 写成 701，模型就找不到申请与响应的配对。下面给出两天共用的文件，今天先读 parseStep。

选读 [TS 07 §7.3～7.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第07章-工具调用FunctionCalling.md)。上周的文本客户端仍服务于问答页面。这里新建 `server/agent/loop.ts`，理解两种响应后，保存完整文件。今天只跟踪 `parseStep`，明天再拆解 `runLoop`。

```text
finish_reason = stop       → 读取最终文本
finish_reason = tool_calls → 读取 id、函数名、参数字符串
```

工具请求可以没有正文。调用 ID 负责把结果交还给原来的申请。工具名和参数决定具体要干什么。一次请求多个工具或响应被截断时，本练习停止处理，避免把不完整的历史交回模型。

#### 写入 `server/agent/loop.ts`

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

### 一轮如何变成一个循环

把 `next` 想成可替换的模型客户端。它每次只接收历史并返回一条新消息。把 `query` 想成拿到服务端身份的闭包。把两者分开，你就可以让测试控制模型想说什么，同时真正执行 SQL。

第一轮 history 长度为 1。工具完成后应一次追加两条消息，保留原 assistant 请求，并补一条 tool 回执。第二轮 history 长度为 3，模型才有材料输出最终答案。若只存最终文本，模型下次既看不到查询申请，也不能解释结果来自哪里。

**两个重复条件**　相同的调用编号说明协议层重放。不同编号但设备相同，可能在重复执行同一个业务查询。本题先把参数解析成规范的设备编号再做比较，所以改变 JSON 字段之间的空白无法绕过去重。若把空格放进设备号字符串，例如 `"INV-001 "`，则会先触发 `BAD_ARGS`。

选读 [TS 08 §8.3～8.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第08章-手写Agent循环ReAct.md)。打开上节的 `runLoop`，在纸上模拟每轮的 `history` 和 `rows`。先自己手写下面的四条消息，再去看测试里的脚本模型。

| 顺序 | 发出者 | 数据 |
|---|---|---|
| 1 | 用户 | 当前设备有哪些告警没有工单？ |
| 2 | 助手 | c1 申请查询 INV-001 |
| 3 | 工具 | 携带 tool_call_id 为 c1 的查询结果，含 701 |
| 4 | 助手 | 提交编号数组的文本形式 `[701]` |

这里把最终格式限制为与查询结果相同顺序的紧凑 JSON 数组，便于确定性比较。最终向用户显示的字段来自数据库。若没有查库就猜中了 701，也应判失败。后续支持多个工具时要扩展这个格式。

**先检查重复，再执行。** 本周只有一个工具和一个设备参数，去重用校验后的设备编号。脚本第二次换成 c2 并加空格，也不能多查一次。额外检查调用编号，阻止复用。三轮是上限，正常两轮即可。一轮预算只够申请并执行工具，不能把半成品冒充最终回答。

#### 写入 `tests/agent.test.mjs`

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

```powershell
node --test tests/agent.test.mjs
```

预期 9 项通过。故意把最后一个伪造编号从 702 改成 701，观察为什么原来的“应当抛错”断言会失败。恢复代码，再读最后一项已把上限设为 1 的测试。此时工具已执行，下一轮无法开始，所以得到 `STEP_LIMIT`。此时仍只在本地运行，尚未证明真实模型会主动选择正确工具。

<a id="d13"></a>

## D13 · 四小时演示与面试

### 验证哪一部分

这周的脚本替身按预设顺序发出申请，足以检验授权和消息回填。它无法证明换成真实模型也会主动调用工具。先用 INV-001 演示消息结构，再只换身份，让同样的请求受到拒绝，最后把第一轮改成直接回答 701，证明即使猜对也过不了证据检查。

**第 1 小时**　先跑问答 15 项，再查 SQL，最后看工具 9 项。也可用 `node --test tests/*.test.mjs` 一次跑完 24 项。`tests/sql.mjs` 是独立脚本，仍要单跑。

```powershell
npm test
node tests/sql.mjs
node --test tests/agent.test.mjs
npm run lint
npm run typecheck
npm run build
```

**第 2 小时**　演示四条路径。先让 A 查到 701，再让 B 请求同一设备触发拒绝，再用 count 断言证明重复申请只查一次，最后让模型直接猜答案。若 Nuxt 页面仍是 M1 和 M2，这符合本周设计。新代码从命令行执行，没有把测试身份暴露给浏览器。

把下面的实验粘到工程根目录的 PowerShell 7。`next` 模拟模型，真正的 SQL 只在传给 `runLoop` 的第四个参数中执行。`count` 统计进入查询函数的次数，包含被拒绝的调用。观察消息中的 `c1` 如何从申请传给回执。

```powershell
@'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { listAlarms } from './server/agent/alarms.ts'
import { runLoop } from './server/agent/loop.ts'

const db = new PGlite()
try {
  await db.exec(await readFile('tests/solar-701.sql', 'utf8'))
  for (const mode of ['normal', 'cross', 'repeat', 'guess']) {
    let count = 0
    const user = { site: mode === 'cross' ? 'B' : 'A' }
    const query = device => { count++; return listAlarms(db, user, device) }
    const next = async history => {
      if (mode === 'normal') console.dir(history, { depth: null })
      if (mode === 'guess' || (history.length > 1 && mode !== 'repeat'))
        return { finish_reason: 'stop', message: { role: 'assistant', content: '[701]' } }
      const id = history.length === 1 ? 'c1' : 'c2'
      return { finish_reason: 'tool_calls', message: {
        role: 'assistant', content: null, tool_calls: [{
          id, type: 'function',
          function: { name: 'listUnassignedAlarms', arguments: '{"deviceId":"INV-001"}' },
        }],
      } }
    }
    const task = runLoop('有哪些未建单告警？', 'INV-001', next, query)
    if (mode === 'normal') {
      const result = await task
      assert.equal(result.rounds, 2)
      assert.deepEqual(result.rows.map(r => r.id), [701])
      console.table(result.rows)
    } else {
      const reason = { cross: /FORBIDDEN/, repeat: /REPEATED_CALL/, guess: /UNSUPPORTED_RESULT/ }
      await assert.rejects(task, reason[mode])
    }
    assert.equal(count, mode === 'guess' ? 0 : 1)
    console.log(mode, count)
  }
} finally {
  await db.close()
}
'@ | node --input-type=module
```

预期最后四种模式的计数依次为 1、1、1、0。`cross` 进入了授权检查，但没有拿到告警。`repeat` 的第二次申请用了新编号，仍然在进入查询前被拦下。`guess` 直接猜中 701，因为没有查库而失败。

**第 3 小时**　做 30 分钟模拟面试，再用 30 分钟复盘。白板题“只调用一次查询工具，为什么要用 Agent？”一次工具调用内部先查设备是否可见，再查告警，合计两条 SELECT。固定报表直接调用查询即可。这里借此训练模型提出请求、服务端执行、工具结果回填的机制。等用户可能需要查手册、做多步追问时，再衡量让模型选择工具的成本。

**第 4 小时**　按岗位分组查看已满一周的投递。几乎没有有效沟通时，修改简历首屏、请同行反馈或找内推。个人项目准确写成“用脚本模型和 PGlite 验证了工具调用、跨站拒绝和重复执行保护”。保留半天机动。

<a id="d14"></a>

## D14 · 休息

[本周完整对照包](./week-02.zip)含第一周页面和本周代码。独立解压后先执行 `npm ci`，再运行 D13 的命令。下一步看[第 3 周教程](../week-03/README.md)，给 `next` 接上可替换的模型适配器并核对引用。默认仍用脚本模型。
