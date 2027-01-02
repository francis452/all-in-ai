# 第 10 周｜四道技术面，从查询告警到人工接管

**3 月 5～11 日 · D64～70**　[日历](../../ai-learning-roadmap-2027.md#week10) · [第九周](../week-09/README.md) · [完整对照包](./week-10.zip) · [D69 验收](#d69) · [13 周目录](../README.md)

**本周交付练习**　[D64 · 需求变更面试](#fde)　现场回应临时增加自动退款的要求。用当天复盘时段的 15～20 分钟，记录在工程外。

这周先合上参考答案。有人请你设计一个给值班员用的告警助手。追问接连来了，模型重复调用怎么办，已经建过单的告警为什么还在列表里，切站后为什么闪过旧数据，模型宕机后谁还能继续工作？每题都用一个可执行的反例回答。

| 日期 | 任务 | 交付与验收 |
|---|---|---|
| [D64](#d64) | 画系统边界 | 讲清两条数据路径和自己的职责 |
| [D65](#d65) | 35 分钟手写单工具循环 | 回填、拒绝、总超时三项 |
| [D66](#d66) | 25 分钟 SQL | 一项测试，四组查询 |
| [D67](#d67) | 20 分钟修复页面竞态 | 三种完成顺序全部通过 |
| [D68](#d68) | 40 分钟设计人工流程 | 正常、拒绝及多告警、状态变化三项 |
| [D69](#d69) | 复测一道题和求职渠道 | 一条重答和一项决定，半天机动 |
| [D70](#d70) | 休息 | 保留答题记录 |

D64～68 每天先给求职和实际面试留 5 小时，动手 90 分钟，面试复盘 90 分钟。表内限时只算首次作答，余下时间用来读失败、改代码和讲取舍。有真实面试就挑相关的一题。全周仅用本机练习库与脚本模型。

**练习起点**　沿用[上周工程](../week-09/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 9 ./before-w10`，成功后进入 `before-w10`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

**先选运行模式**　两种模式使用同一份 `tests/interview.test.mjs`，只切换被测文件。先按 [D64](#practice) 建立答题区。

| 目的 | 当前 PowerShell 的设置 | 结果如何解读 |
|---|---|---|
| 测自己的答案 | `$env:PRACTICE_10 = '1'` | 读取 `tests/attempt.ts`。原始骨架跑 D67 应有 3 项失败 |
| 核对参考实现 | `Remove-Item Env:PRACTICE_10 -ErrorAction SilentlyContinue` | D68 四份参考文件齐全后，专项共 10 项通过，累计 93 项 |

即使加了 `--test-name-pattern=D65`，Node 也会先加载测试文件，再筛选用例。参考模式会一次读取全部四份答案。若在 D65 就报找不到 `latest.ts`，先检查当前窗口的 `$env:PRACTICE_10`。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D64](#d64)　`tests/attempt.ts`、`tests/interview.test.mjs`
- [D65](#d65)　`server/drills/tool.ts`
- [D66](#d66)　`server/drills/pending.sql`
- [D67](#d67)　`server/drills/latest.ts`
- [D68](#d68)　`server/drills/manual.ts`

<a id="d64"></a>

## D64 · 五分钟白板，哪里真的发生了写入

### 先明确接口，再开始计时

测试文件相当于一份可执行的题面。每道题调用同名函数，测试输入和断言固定，只切换被导入的实现。初始答案有占位符和故意保留的竞态。第一次失败是预期结果。你需要区分“还没实现函数”和“函数跑了但状态不符合约定”。

先建 `server/drills` 目录。按下文写两个测试文件，答题时只修改 `tests/attempt.ts`。D65～D68 的四个参考文件按天存到 `server/drills`。使用 Node 24 的动态 import 时，只有被选中的分支才加载，因此今天即使没有四份答案也能运行答题模式。

<a id="practice"></a>

### 答题区和参考实现怎么切换

```powershell
New-Item -ItemType Directory -Force -Path server/drills
```

1. **只编辑 `tests/attempt.ts`。** 按下方题面补参数、类型、实现与导入。SQL 写进 `sql` 字符串。初始 D65、D68 使用抛出 TODO 的占位函数，D66 是占位查询，D67 故意有错。
2. 在当前 PowerShell 设置 `$env:PRACTICE_10 = '1'` 后，测试读取你的文件。先按题跑，避免未做的题干扰。新开终端要重新设置。
3. 用 `Remove-Item Env:PRACTICE_10 -ErrorAction SilentlyContinue` 退出答题模式，测试改读 `server/drills/`。**参考实现绿灯不能证明你的作答通过。** 记录成绩时保存模式、日期、耗时和第一次失败。
4. 题面里的参考代码放在 `server/drills/`，相对导入是 `../agent/...`。答题文件在 `tests/`，导入要写成 `../server/agent/...`。合并多题时共用导入和 Next 类型，避免重复声明。Node 在这里直接运行可擦除类型的 TS，运行测试不会替你检查全部类型。

#### 写入 `tests/attempt.ts`

~~~ts
// 每次只做一题。函数签名由题面给出，依赖从 ../server/agent/ 下导入。
export async function oneTool() {
  throw new Error('TODO D65')
}

export const sql = 'SELECT 0 AS id'

export function latest() {
  // D67 故意保留竞态。先让测试失败，再修复。
  const state = { label: '', busy: false, failed: false }
  function clear() {
    Object.assign(state, { label: '', busy: false, failed: false })
  }
  async function load(read: () => Promise<string>) {
    clear()
    state.busy = true
    try {
      state.label = await read()
    }
    catch {
      state.failed = true
    }
    finally {
      state.busy = false
    }
  }
  return { state, load, clear }
}

export async function assist() {
  throw new Error('TODO D68')
}
~~~

### 测试输入和判分标准

#### 写入 `tests/interview.test.mjs`

~~~js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { desk, operator, reviewer, target } from './desks.mjs'
import { scripted } from './lab.mjs'
import { createDraft, change, findOrder } from '../server/agent/workflow.ts'

const practice = process.env.PRACTICE_10 === '1'
const { oneTool, sql, latest, assist } = practice
  ? await import('./attempt.ts')
  : {
      ...(await import('../server/drills/tool.ts')),
      ...(await import('../server/drills/latest.ts')),
      ...(await import('../server/drills/manual.ts')),
      sql: await readFile(new URL('../server/drills/pending.sql', import.meta.url), 'utf8'),
    }

const call = (name = 'listUnassignedAlarms', deviceId = 'INV-001') => ({
  finish_reason: 'tool_calls',
  message: { role: 'assistant', content: null, tool_calls: [
    { id: 'x1', type: 'function', function: { name, arguments: JSON.stringify({ deviceId }) } },
  ] },
})
const final = content => ({ finish_reason: 'stop', message: { role: 'assistant', content } })
const stop = message => async () => { throw new Error(message) }

function lab(name, check) {
  test(name, { timeout: 15000 }, async () => {
    const db = await desk()
    try {
      await check(db)
    }
    finally {
      await db.close()
    }
  })
}

lab('D65 正常回填与空数组都要保持调用编号', async (db) => {
  for (const [device, expected] of [['INV-001', [701]], ['INV-002', []]]) {
    let calls = 0
    const ids = await oneTool(db, operator, device, async (h) => {
      calls++
      if (h.length === 1) return call('listUnassignedAlarms', device)
      assert.deepEqual(h[1], call('listUnassignedAlarms', device).message)
      assert.deepEqual(h[2], { role: 'tool', tool_call_id: 'x1', content: JSON.stringify(expected) })
      return final(h[2].content)
    })
    assert.deepEqual(ids, expected)
    assert.equal(calls, 2)
  }
})
lab('D65 拒绝跳步、重复、伪造、换设备和未授权请求', async (db) => {
  const run = next => oneTool(db, operator, 'INV-001', next)
  await assert.rejects(run(async () => final('[701]')), /UNSUPPORTED_RESULT/)
  await assert.rejects(run(async () => call()), /STEP_LIMIT/)
  await assert.rejects(run(async h => h.length === 1 ? call() : final('[702]')), /UNSUPPORTED_RESULT/)
  await assert.rejects(run(async () => call('other')), /UNKNOWN_TOOL/)
  await assert.rejects(run(async () => call('listUnassignedAlarms', 'INV-002')), /WRONG_DEVICE/)
  await assert.rejects(oneTool(db, null, 'INV-001', stop('CALLED')), /NO_SESSION/)
  await assert.rejects(oneTool(db, operator, 'INV-003', async () => call('listUnassignedAlarms', 'INV-003')), /FORBIDDEN/)
})
lab('D65 挂起时总预算到期，通知模型停止', async (db) => {
  let aborted = false
  const wait = (_, signal) => new Promise((resolve) => {
    signal.addEventListener('abort', () => { aborted = true; resolve(final('[]')) }, { once: true })
  })
  await assert.rejects(oneTool(db, operator, 'INV-001', wait, 30), /TIMEOUT/)
  assert.equal(aborted, true)
})

lab('D66 同秒稳定排序，排除跨站、状态不符和已建单', async (db) => {
  await db.exec(`
    INSERT INTO solar.alarms VALUES
    (703,'INV-001','2027-01-10 09:00+08','E17','已关闭'),
    (704,'INV-002','2027-01-10 08:00+08','E17','待复核'),
    (705,'INV-001','2027-01-10 08:00+08','E17','待复核'),
    (706,'INV-001','2027-01-10 10:00+08','E17','待复核');
    INSERT INTO solar.orders(id,alarm_id,status) VALUES ('WO-706',706,'待处理');
  `)
  const query = async (site, limit) => (await db.query(sql, [site, limit])).rows
  assert.deepEqual((await query('A', 10)).map(x => x.id), [705, 704, 701])
  assert.deepEqual(await query('A', 1), [{ id: 705, device_id: 'INV-001', code: 'E17' }])
  assert.deepEqual((await query('B', 10)).map(x => x.id), [702])
  assert.deepEqual(await query('C', 10), [])
})

test('D67 旧成功不能覆盖新成功', async () => {
  const ui = latest()
  const a = Promise.withResolvers()
  const old = ui.load(() => a.promise)
  await ui.load(async () => 'B')
  a.resolve('A')
  await old
  assert.deepEqual(ui.state, { label: 'B', busy: false, failed: false })
})
test('D67 旧失败和 finally 不能污染仍在加载的新任务', async () => {
  const ui = latest()
  const a = Promise.withResolvers()
  const b = Promise.withResolvers()
  const old = ui.load(() => a.promise)
  const current = ui.load(() => b.promise)
  a.reject(new Error('late'))
  await old
  assert.deepEqual(ui.state, { label: '', busy: true, failed: false })
  b.resolve('B')
  await current
  assert.equal(ui.state.label, 'B')
})
test('D67 离开后丢弃迟到数据，当前失败仍应显示', async () => {
  const ui = latest()
  const old = ui.load(async () => 'A')
  ui.clear()
  await old
  assert.deepEqual(ui.state, { label: '', busy: false, failed: false })
  await ui.load(stop('now'))
  assert.deepEqual(ui.state, { label: '', busy: false, failed: true })
})

lab('D68 故障后只交接证据，两人操作后才有一张工单', async (db) => {
  const ok = await assist(db, operator, 'INV-001', scripted)
  assert.equal(ok.kind, 'citation')
  for (const code of ['TIMEOUT', 'UPSTREAM_503']) {
    const handoff = await assist(db, operator, 'INV-001', stop(code))
    assert.equal(handoff.kind, 'manual')
    assert.equal(handoff.cause, code)
    assert.deepEqual(handoff.evidence, ok.evidence)
  }
  assert.equal((await db.query('SELECT count(*)::int AS n FROM solar.drafts')).rows[0].n, 0)
  const manual = await assist(db, operator, 'INV-001', stop('UPSTREAM_503'))
  const draft = await createDraft(db, operator, manual.evidence)
  const pending = await change(db, operator, target(draft.version), 'submit')
  assert.equal(await findOrder(db, reviewer, 701), null)
  const key = target(pending.version)
  await assert.rejects(change(db, operator, key, 'confirm'), /FORBIDDEN/)
  assert.equal((await change(db, reviewer, key, 'confirm')).orderId, 'WO-701')
  assert.equal((await change(db, reviewer, key, 'confirm')).replay, true)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM solar.orders')).rows[0].n, 1)
})
lab('D68 无会话、跨站、无告警和证据错误不走故障分支', async (db) => {
  const never = stop('CALLED')
  await assert.rejects(assist(db, null, 'INV-001', never), /NO_SESSION/)
  await assert.rejects(assist(db, operator, 'INV-003', never), /FORBIDDEN/)
  await assert.rejects(assist(db, operator, 'INV-002', never), /NO_ALARM/)
  await assert.rejects(assist(db, operator, 'INV-001', stop('BAD_CITATION')), /BAD_CITATION/)
  await db.exec("INSERT INTO solar.alarms VALUES (707,'INV-001',now(),'E17','待复核')")
  await assert.rejects(assist(db, operator, 'INV-001', never), /MULTIPLE_ALARMS/)
})
lab('D68 等待期间新增、替换或已处理告警，重新查询后停止', async (db) => {
  // 在模型的第一轮或最后一轮改变数据。每种情况结束后回滚到同一份样本。
  const add = "INSERT INTO solar.alarms VALUES (703,'INV-001',now(),'E17','待复核')"
  const close = "INSERT INTO solar.orders(id,alarm_id,status) VALUES ('WO-701',701,'待处理')"
  for (const fail of [false, true]) {
    for (const [turn, sql, reason] of [
      [1, add, /MULTIPLE_ALARMS/],
      [1, close + ';' + add, /NOT_AVAILABLE/],
      [1, close, /NOT_AVAILABLE/],
      [5, close, /NOT_AVAILABLE/],
    ]) {
      await db.exec('BEGIN')
      try {
        const next = async (history) => {
          if (history.length === turn) {
            await db.exec(sql)
            if (fail) throw new Error('UPSTREAM_503')
          }
          return scripted(history)
        }
        await assert.rejects(assist(db, operator, 'INV-001', next), reason)
      }
      finally {
        await db.exec('ROLLBACK')
      }
    }
  }
})
~~~

先用有缺陷的初始版本跑竞态题，预期失败三项。失败时先保留用例，不要临时改断言。四个参考文件写完后再练习切换模式。

```powershell
$env:PRACTICE_10 = '1'
node --test --test-name-pattern=D67 tests/interview.test.mjs
```

### 把代码还原到白板

先用空白纸画图。虚线标模拟数据或回放，实线标本次运行真的执行的操作。每条跨边界的箭头写一个字段。画好后再对照下面的图。

```text
练习库内的实际流程
  值班员 + 站点会话 + 设备号
    → lookup 限定问题范围 → review 解析一次工具调用
    → listAlarms 约束站点和设备 → 以 tool_call_id 回填告警
    → searchManual 只收已出现的告警 → retrieve 匹配型号、版本和告警码
    → 核对原文和编号 → createDraft → 作者提交 pending
    → 另一位复核人确认 / 驳回 → 事务写决定，确认才写工单
    → findOrder 按站点查结果

浏览器里的展示路径
  snapshot 脚本运行练习流程 → 固定的两站样本
    → /api/replay → run + seq → Vue 页面
  第九周 HTML 单独读取固定样本与离线评测结果
```

复测服务流程，执行 `node tests/snapshot.mjs` 和 `node --test tests/workflow.test.mjs`。前者应为 `verified WO-701 null`。打开 `server/agent/workflow.ts`，把下面三个问题分别指到一段逻辑。

- **谁决定可以查看哪个站点？** 工具查询使用服务端传入的 session，数据库查设备归属。教学环境的身份来自测试夹具。真实接入仍要有可信的登录会话。
- **如果模型说“已创建”，能显示成功吗？** 先找事务提交和工单查询证据。页面暂停只会暂停接收，不能撤销已经提交的工单。
- **你本人实现了多少？** 用过去真实交付的光储前端场景开场，再单列亲手完成的个人项目环节、使用的参考代码、自己验证过的失败与尚未做过的生产接入。

**复盘 90 分钟**　第一次五分钟讲全链路，第二次在“工具拿到结果”处停住，补出模型可见字段与授权依据。再用自己的真实经历回答一次职责追问。面试官追问断网时，从图上找出“客户端不知道结果”和“事务根本没提交”分别需要什么证据。

<a id="fde"></a>

### FDE 交付练习 · 需求变更面试

模拟零售客户在验收前提出“既然已经能分析销售，顺便让模型自动退款”。用 5 分钟画出现有只读工具和新增写入之间的边界。

先确认业务目标和审批责任，再指出缺少订单权限、退款规则、人工复核、状态查询和对账接口。首版只列待核查项。退款另立范围和验收，不在面试脚本里连接支付系统。复用 D25 的丢响应分析，解释“状态未知”为什么要先查再决定。

**过关**　给出一条能当场答应的只读改动、一条需要重新估算的需求和一条没有授权就不执行的动作。请对方确认哪项属于本轮验收。

<a id="d65"></a>

## D65 · 模型想再查一次，在哪里叫停

### 先找循环里必须一直成立的条件

即使上游每次都给出新字符串，也只有两个合法阶段。第一阶段还没有工具结果，只接受一次授权查询。第二阶段已经有数据库结果，只接受和结果相符的结束消息。这样就能从阶段数量推导轮数上限。两轮预算包含申请一次工具和提交一次答案，不允许用第二轮再次查询。

注意空数组是已执行过查询的证据。`ids === undefined` 表示还没执行，`ids.length === 0` 表示执行过但没有记录。把两者都按“没有内容”处理，会使空结果被误报失败。

**限时 35 分钟。** 给 `oneTool(db, session, device, next, budget = 2000)` 写一个只允许查一次未建单告警的循环。输入是练习数据库、`{ site } | null`、设备编号、模型回调和总毫秒预算。成功时返回数字数组。允许读 [TS 08 §8.3～8.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第08章-手写Agent循环ReAct.md) 和现有函数签名，先别看第二周的完整实现。

```ts
import type { PGlite } from '@electric-sql/pglite'
import { deviceArgument, listAlarms, type Session } from '../server/agent/alarms.ts'
import { parseStep } from '../server/agent/loop.ts'
import { bounded } from '../server/agent/deadline.ts'
type Next = (history: readonly unknown[], signal: AbortSignal) => Promise<unknown>
```

| 触发条件 | 预期 |
|---|---|
| 没有会话 | 在调用模型前抛 NO_SESSION |
| 有会话，预算不在 1～30000 的安全整数范围内 | 抛 BAD_BUDGET，单位为毫秒 |
| 第一轮直接给最终答案 | 抛 UNSUPPORTED_RESULT，猜对也不算 |
| 第一轮要求工具 | 校验工具名、参数和目标设备，按会话查库 |
| 回填 | 先保留原 assistant 消息，再放 tool 消息，原调用编号不变，只回填编号数组 |
| 第二轮再次要求工具 | 在执行前抛 STEP_LIMIT |
| 第二轮最终文本 | 本题约定必须与编号数组紧凑 JSON 完全一致，空数组也有效 |
| 总预算耗尽 | 抛 TIMEOUT，向模型回调传递中止信号 |

**作答后选做，检查预算下限**　在练习副本的 `tests/interview.test.mjs` 中，找到“D65 拒绝跳步、重复、伪造、换设备和未授权请求”，在测试函数内临时增加 `await assert.rejects(oneTool(db, operator, 'INV-001', stop('CALLED'), 0), /BAD_BUDGET/)`。若收到 `CALLED`，说明模型在预算检查之前就被调用了。验证后恢复原测试文件。

先把 `history` 写成三行草图。第一次调用时一条 user 消息，第二次调用时多一条 assistant 和一条 tool。若只追加工具结果，下一轮无法核对这次响应属于哪个调用。把 `bounded` 放在整个循环外侧，避免每步重置预算。

```powershell
$env:PRACTICE_10 = '1'
node --test --test-name-pattern=D65 tests/interview.test.mjs
```

#### 写入 `server/drills/tool.ts`

~~~ts
import { deviceArgument, listAlarms } from '../agent/alarms.ts'
import { parseStep } from '../agent/loop.ts'
import { bounded } from '../agent/deadline.ts'
import type { PGlite } from '@electric-sql/pglite'
import type { Session } from '../agent/alarms.ts'

type Next = (history: readonly unknown[], signal: AbortSignal) => Promise<unknown>
export async function oneTool(db: PGlite, session: Session, device: string, next: Next, budget = 2000) {
  if (!session) throw new Error('NO_SESSION')
  if (!Number.isSafeInteger(budget) || budget < 1 || budget > 30000) throw new Error('BAD_BUDGET')
  return bounded(async (signal) => {
    const history: unknown[] = [{ role: 'user', content: JSON.stringify({ device }) }]
    let ids: number[] | undefined
    for (let i = 0; i < 2; i++) {
      const reply = await next(history, signal)
      signal.throwIfAborted()
      const step = parseStep(reply)
      if (step.kind === 'final') {
        if (!ids || step.text !== JSON.stringify(ids)) throw new Error('UNSUPPORTED_RESULT')
        return ids
      }
      if (ids) throw new Error('STEP_LIMIT')
      const selected = deviceArgument(step.name, step.argsJson)
      if (selected !== device) throw new Error('WRONG_DEVICE')
      const alarms = await listAlarms(db, session, selected)
      signal.throwIfAborted()
      ids = alarms.map(a => a.id)
      history.push((reply as { message: unknown }).message, {
        role: 'tool', tool_call_id: step.id, content: JSON.stringify(ids),
      })
    }
    throw new Error('STEP_LIMIT')
  }, budget)
}
~~~

**复盘**　预期三项通过。试着把最终文本换成 `[702]`，即使它是合法 JSON 也要失败。手写版只允许读一次，依靠次数限制停止。第三周双工具流程还要约束未见过的告警和重复调用。总预算可以结束调用方等待，不能保证已经发出的数据库操作自动中断。本题只读，线上仍要按数据库能力处理超时。

<a id="d66"></a>

## D66 · 为什么加了待复核条件还会重复派单

### 用 NOT EXISTS 表达“没有对应行”

先固定一条外层告警 a。内层查询只找 alarm_id 等于 a.id 的订单。`EXISTS` 关心能否找到一行，SELECT 1 的 1 只起占位作用。外层取反后，只有完全找不到对应订单的告警才会留下。和第二周的左连接写法对比，两种方法在这里都能表达同一个条件。

按行推一次。706 有对应订单，子查询为真，取反后被排除。703 虽然没工单，却不满足状态。705 和 704 都满足过滤，最后才由时间与 ID 决定顺序。

**限时 25 分钟。** 在 `tests/attempt.ts` 里把 `sql` 改成跨行模板字符串。参数 `$1` 是从会话取得的站点，`$2` 是调用方已验证过的正整数上限。只返回 `id, device_id, code` 三列。未处理在本题明确定义为“告警仍待复核且没有任何关联工单”。按发生时间倒序，同秒按告警编号倒序。

测试从第二周的 A 站 701 和 B 站 702 开始，两者均待复核且未建单，随后自动追加下表四行。不要载入第六周的 `tests/report.sql`，那里的 705 已建单，本题已建单的是 706。

| 编号 | 站点 / 设备 | 1 月 10 日时间 | 状态 | 关联工单 |
|---|---|---|---|---|
| 703 | A / INV-001 | 09:00 | 已关闭 | 无 |
| 704 | A / INV-002 | 08:00 | 待复核 | 无 |
| 705 | A / INV-001 | 08:00 | 待复核 | 无 |
| 706 | A / INV-001 | 10:00 | 待复核 | 有 |

先用 `JOIN` 找到设备所属站点，再问“对于当前这一条 a，能否找到任何一张 o 的 alarm_id 等于 a.id 的工单？”把“找不到”作为入选条件。若子查询忘了关联当前行，库里出现任意一张工单就会让整页清空。

```powershell
$env:PRACTICE_10 = '1'
node --test --test-name-pattern=D66 tests/interview.test.mjs
```

#### 写入 `server/drills/pending.sql`

~~~sql
SELECT a.id, a.device_id, a.code
FROM solar.alarms AS a
JOIN solar.devices AS d ON d.id = a.device_id
WHERE d.site = $1 AND a.status = '待复核'
  AND NOT EXISTS (
    SELECT 1 FROM solar.orders AS o WHERE o.alarm_id = a.id
  )
ORDER BY a.occurred_at DESC, a.id DESC
LIMIT $2;
~~~

**验收**　A 站上限 10 得 `705,704,701`，上限 1 只得 705。B 站只有 702，C 站空。若看见 706，漏了工单条件。若看见 703，漏了状态条件。若同秒顺序只靠数据库碰巧返回，把次排序列补上。即使本次测试过了，也要亲自检查 ORDER BY。

**后端追问**　为什么不能直接复用第二周 `listAlarms`？它按单个设备查未建单记录，本题查全站，还多了状态与排序要求。为什么先查后写仍可能冲突？两个请求都可能在对方提交前读到空结果。查询用于展示，写入时由事务内再次校验和工单表唯一约束保护。把这两处圈在 D64 的图上。

<a id="d67"></a>

## D67 · A 站的旧请求为什么能关掉 B 站的加载提示

### 把调度顺序从概率问题变成测试输入

当测试直接用 setTimeout 模拟快慢，机器负载会让完成顺序变得难以保证。可手动 resolve 的 Promise 允许你先保留 A 的完成按钮，让 B 完成，再按下 A 的按钮。只要状态最终不同，就能稳定看见旧任务污染新任务的过程。

`finally` 无论成功失败都会执行。只在成功分支判断版本的代码可以通过第一种时序，却会在第二种时序提前把 busy 设为 false。让每一个写状态的位置都服从同一个版本条件。

**限时 20 分钟。** 先跑答题区的 `latest()`。它暴露 `state`、异步 `load(read)` 和 `clear()`。要求每次加载先清空上一站内容，只有最新请求能更新结果、错误和加载标记，离开页面调用 clear 后所有旧请求失效。

```powershell
$env:PRACTICE_10 = '1'
node --test --test-name-pattern=D67 tests/interview.test.mjs
```

不用随机延迟。`Promise.withResolvers()` 让测试拿到一个未完成的 Promise 和决定它何时成功或失败的函数。先画三条时序，再写最小修复。

| 手动安排的时序 | 最后应看到 |
|---|---|
| A 开始，B 开始，B 成功，A 才成功 | 标签 B，无错误 |
| A 开始，B 开始，A 失败，B 尚未完成 | 空标签，仍在加载，无旧错误 |
| A 开始，离开页面，A 成功 | 空标签，未加载，无错误 |

再检查第三项后半段。清空后如果最新请求确实失败，`failed` 应为 true。这样可以排除把所有错误都吞掉的实现。

先只修成功分支，预期第二项仍红。再给 catch 和 finally 加同样的检查。最后把失效动作放到 clear 里，离开页面也能让旧任务失效。

#### 写入 `server/drills/latest.ts`

~~~ts
type State = { label: string, busy: boolean, failed: boolean }

export function latest() {
  const state: State = { label: '', busy: false, failed: false }
  let generation = 0
  function clear() {
    generation++
    Object.assign(state, { label: '', busy: false, failed: false })
  }
  async function load(read: () => Promise<string>) {
    clear()
    const mine = generation
    state.busy = true
    try {
      const label = await read()
      if (mine === generation) state.label = label
    }
    catch {
      if (mine === generation) state.failed = true
    }
    finally {
      if (mine === generation) state.busy = false
    }
  }
  return { state, load, clear }
}
~~~

**复盘**　这里的状态容器抽离了 Vue，故意允许旧 Promise 在取消后返回。对照[第七周切站](../week-07/README.md#d46)指出 `version`、`abort` 和 `run` 各自的作用。版本检查限制谁能写页面，取消请求减少无用工作，服务端按会话核对任务范围。再追问一次，如果用户重选同一个站点，为什么只比较站点名仍可能出错？

<a id="d68"></a>

## D68 · 模型服务不可用，如何把工作交给人

### 失败时为什么还要确认失败来自哪里

同一个 TIMEOUT 可能来自模型服务，也可能来自数据库。如果数据库不可用，就无法重新核对权限或证据。只有能定位到模型回调的故障，才符合此题的人工接管前提。这里让回调捕获并保留原异常对象，在外层比较对象身份，避免只凭同名错误进入降级分支。

还要考虑检查与使用之间的时间差。第一次查询看见 701，第二次模型等待期间同事可能已处理，旧证据已经不适合作为新工单的理由。先重新查询再交给操作员，最终批准时仍由第四周事务做最后核验。

**限时 40 分钟。** 实现 `assist(db, session, device, next)`。只处理示例问题“E17 是什么？”。本题假定练习库、站点授权、手册和审批服务可用，只有模型依赖可能中断。先读 [TS 17 §17.1](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第17章-可靠性与成本工程.md)，在图上把模型服务划掉，看剩余哪部分仍有可靠来源。

1. 无会话时先抛 `NO_SESSION`。再调用 `listAlarms` 验证设备归属。没有告警抛 NO_ALARM，不能把越权设备送给模型。题面只有设备号，没有选定具体告警。若查到多条未建单告警，抛 MULTIPLE_ALARMS，交给用户先选定目标，不能直接把列表第一条当作用户的选择。记住初查的告警编号。正常分支拿到 `lookup` 结果后再查一次，编号、手册引用与原文仍匹配才能返回。
2. 只将模型调用本身的 `UPSTREAM_503` 或 `TIMEOUT` 视为本题约定的故障。保留异常来源，禁止把所有异常都归为“服务忙”。未知错误、证据不符和权限问题继续抛出。
3. 两条路径都要重新查同一设备。现在有多条就抛 MULTIPLE_ALARMS，只剩别的编号或没有告警都抛 NOT_AVAILABLE。用 `retrieve` 核对手册。正常分支返回复核后的 `{ kind: 'citation', evidence }`，只有上述模型故障才返回 `{ kind: 'manual', cause, evidence }` 供人复核。不要自动写草稿或工单。
4. 测试随后模拟操作员读证据、创建草稿并提交。另一名复核人才能确认。同一人按同一版本再次确认应取回原工单。

```powershell
$env:PRACTICE_10 = '1'
node --test --test-name-pattern=D68 tests/interview.test.mjs
```

#### 写入 `server/drills/manual.ts`

~~~ts
import type { PGlite } from '@electric-sql/pglite'
import { listAlarms, type Session } from '../agent/alarms.ts'
import { bounded } from '../agent/deadline.ts'
import { lookup } from '../agent/lookup.ts'
import { retrieve } from '../agent/manual.ts'

type Next = Parameters<typeof lookup>[4]

export async function assist(db: PGlite, session: Session, device: string, next: Next) {
  if (!session) throw new Error('NO_SESSION')
  // 先验权，禁止把未授权设备交给外部服务。
  const visible = await listAlarms(db, session, device)
  if (!visible.length) throw new Error('NO_ALARM')
  if (visible.length > 1) throw new Error('MULTIPLE_ALARMS')
  const question = 'E17 是什么？'
  const initialId = visible[0]!.id
  async function recheck() {
    const current = await listAlarms(db, session, device)
    if (current.length > 1) throw new Error('MULTIPLE_ALARMS')
    const alarm = current[0]
    if (!alarm || alarm.id !== initialId) throw new Error('NOT_AVAILABLE')
    return alarm
  }
  let outage: Error | undefined
  const watch: Next = async (history, parent) => {
    try {
      return await bounded(signal => next(history, signal), 12000, parent)
    }
    catch (e) {
      if (e instanceof Error && ['UPSTREAM_503', 'TIMEOUT'].includes(e.message)) outage = e
      throw e
    }
  }
  try {
    const result = await lookup(db, session, device, question, watch)
    const alarm = await recheck()
    if (result.kind === 'citation') {
      const fresh = retrieve(session.site, alarm, question)
      if (result.evidence.alarmId !== initialId || result.evidence.citation !== fresh.citation
        || result.evidence.quote !== fresh.quote) throw new Error('NOT_AVAILABLE')
    }
    return result
  }
  catch (e) {
    if (!outage || e !== outage) {
      // 首次查询成功后，工具再次查询时可能已没有待处理告警。
      if (e instanceof Error && e.message === 'NO_ALARM') await recheck()
      throw e
    }
    const alarm = await recheck()
    const evidence = retrieve(session.site, alarm, question)
    return { kind: 'manual' as const, cause: outage.message, evidence }
  }
}
~~~

**读懂测试中的时序**　第一次查询只有 701。测试在模型第一次选工具（历史长度 1）或准备给最终回答（长度 5）时插入另一条告警、给原告警建单，或同时做这两件事。每组都跑正常与故障两条路径。只看数量会漏掉“701 变成 703”，只查 701 还在不在会漏掉“701 和 703 同时出现”。测试在同一个练习库事务里安排事件顺序，跑完回滚。这里验证的是检查时机，真实的双会话竞争另见[第五周 D32](../week-05/README.md#d32)。返回前复查无法锁住之后的变化，写入时仍需第四周的事务。

参考版用 `watch` 包住模型回调，单次调用给 12 秒，早于第三周每步 15 秒的外层超时。用同一个异常对象判断来源。这里的 12 秒是演练参数，和 D65 的全程预算口径不同。测试直接注入模拟故障，实际计时器中断另由 D65 验证。

**现场讲解**　按下面顺序说清值班员接下来能做的事。当前模型不可用，系统已重新核对本站告警，提供对应版本手册原文。操作员决定是否建草稿，复核人确认前仍无工单。手册缺失或站点无法核对时停止，由人工按既有流程确认。测试里的两个角色由脚本扮演，项目没有接入真实值班系统。

**加问**　如果服务恢复时有人已经建单，为什么不自动重放所有失败请求？重新查询可能得到不同业务状态。先核对原操作的结果，已完成就展示现有结果。故障期间只交接的建议仍需由人决定，不能补写成确认。

<a id="d69"></a>

## D69 · 半天，只重做一道重复失败的题

### 读失败时先分清哪层没跑

`ERR_MODULE_NOT_FOUND` 代表入口或路径还没准备好。`TODO D65` 表示测试已经选中答题文件，但函数仍是占位。`AssertionError` 说明至少有一项观察结果与期望不同。先把运行模式、当前工作目录和首个失败记下来，再改代码。

**第 1 小时**　整理本周真实面试题和计时记录。每行只记原问题、首次遗漏、证据、再次出现次数、重答耗时。优先选择在不同面试里重复出现的一项。样本不足就用自己首次答题失败的记录，明确标为模拟。

**第 2 小时**　从空白重写所选的一题。想跑自己的全部答案时执行第一段，没做完的题会失败。再切换模式检查参考实现，第二段预期 10 项专项测试、93 项累计测试。D64 的测试文件包含每道题的输入与断言，便于定位第一次分歧。

```powershell
$env:PRACTICE_10 = '1'
node --test tests/interview.test.mjs
```

```powershell
Remove-Item Env:PRACTICE_10 -ErrorAction SilentlyContinue
node --test tests/interview.test.mjs
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
```

测试和判分标准见 [D64](#practice)。

**第 3 小时**　对 [D60 的两周调整](../week-09/README.md#d60) 做中途检查，3 月 15 日再复查。先运行下面的示例，再给命令追加自己的 3 月 10 日匿名快照路径。用当日状态，保留第九周的旧文件。先看各渠道技术面数 / 成熟投递数，再检查各渠道主要投了哪类岗位。若想公平比较最近的变化，分别筛出调整前和调整后同一方向的记录，截止日保持一致。3 月 4 日及以后投递的岗位此时还没满七天。

```powershell
node tests/jobs.mjs 2027-03-10 channel
```

| 渠道 | 成熟投递 | 有效回复 | 技术面 | 已出结果 / 待定 | 下一步 |
|---|---|---|---|---|---|
| 内推 |  |  |  |  |  |
| 平台 |  |  |  |  |  |
| 直投 |  |  |  |  |  |

**第 4 小时**　给正在推进的机会补齐下一轮日期、面试官关注点、职责与薪资待确认项。如果还没进入后续轮次，回到最早卡点，决定下周首个 90 分钟用来改简历、核实岗位还是重练一道题。保留后半天机动。

<a id="d70"></a>

## D70 · 休息

保留白板图、一次失败与修复记录、最新机会清单。下一周按[第十一周教程](../week-11/README.md)准备终面，优先从自己实际承担过的需求中选案例。
