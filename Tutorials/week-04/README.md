# 第 4 周｜确认按钮点了两次，为什么只有一张工单？

**1 月 22～28 日 · D22～28**　[回到日历](../../ai-learning-roadmap-2027.md#week4) · [第三周](../week-03/README.md) · [本周完整对照包](./week-04.zip)

审核员看过 701 的手册引用，按下确认。数据库写入成功，但网络在返回单号前断了。现在他看到的仍是“等待中”。如果他再次确认，你的系统能查回原来的单号吗？如果另一名用户拿到了这次确认的版本号，也能看到结果吗？

本周围绕这两个问题做一套**终端交互演示和服务层测试**。你可以亲自确认或驳回。身份由测试环境提供，数据库运行在本机内存中。没有开放写入 HTTP 路由，没有生产登录或设备控制。不要把这里的固定身份直接搬到浏览器里。

| 当天 | 学完应能展示 |
|---|---|
| [D22](#d22) | 从已核验手册生成草稿，分清四个状态 |
| [D23](#d23) | 跨站、自审或旧版本确认被拒绝 |
| [D24](#d24) | 故意让第二次写入失败，证明第一次也被撤回 |
| [D25](#d25) | 模拟丢失响应，先查单，再验证相同请求重放 |
| [D26](#d26) | 顺着同一次请求解释成功与失败的阶段耗时 |
| [D27](#d27) | 从干净环境演示两条分支，完成模拟面试 |
| [D28](#d28) | 休息 |

### 开工前

连续学习就在第三周的工程目录操作。单独练习请解压[第三周对照包](../week-03/week-03.zip)到空目录，进入含 package.json 的目录后执行 `npm ci`。Node 24、npm 和 PowerShell 即可，不新增依赖。执行 `node tests/week3.mjs`，看到 SCRIPTED、701 和 PV-A-v2-E17 再继续。

本周只新增五个文件。D22～24 共用一个服务文件，下面按函数标明每天读到哪里。建议将完整代码折叠起来，先照表写判断条件，卡住时再对照。D23 和 D24 的 Node 命令复用同一组测试，按名称选出当天的实验。

<a id="d22"></a>

## D22 · 从证据到草稿，先决定谁能改什么

选读 [TS 20 §20.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第20章-AgenticUI与生成式界面.md)。上周返回的三个字段足够用作起点。`alarmId` 是业务对象，`citation` 和 `quote` 是证据。新建独立的 `body` 保存人工编辑内容，不能用它覆盖证据。每次状态或正文改变都递增版本号。

```text
核验成功 → draft v1 → submit → pending v2 → confirm → created v3
                               ↓ reject
                            rejected v3 → edit → draft v4 → submit → pending v5
```

| 当前状态 | 允许的动作 | 后果 |
|---|---|---|
| draft | 作者编辑或提交 | 编辑仍为草稿，提交后进入待审 |
| pending | 作者编辑、另一人审核 | 编辑撤回到草稿，已经打开的审核页面失效 |
| rejected | 作者编辑 | 修订后才能重新提交 |
| created | 原审核人重放原批准请求 | 返回已有单号，禁止修改 |

先复习第二周 `tests/solar-701.sql`。工单表已经有 `UNIQUE(alarm_id)`，只需再建草稿表和审核表。主键 `(alarm_id, reviewed_version)` 意味着一个待审版本只留下一个决定。驳回记录没有单号，批准记录必须有单号。

<details>
<summary>对照代码 · tests/workflow.sql</summary>

~~~sql
BEGIN;
CREATE TABLE IF NOT EXISTS solar.drafts (
  alarm_id integer PRIMARY KEY REFERENCES solar.alarms(id),
  author_id text NOT NULL,
  citation text NOT NULL,
  quote text NOT NULL,
  body text NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 500),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  state text NOT NULL DEFAULT 'draft'
    CHECK (state IN ('draft','pending','rejected','created'))
);
CREATE TABLE IF NOT EXISTS solar.decisions (
  alarm_id integer NOT NULL REFERENCES solar.drafts(alarm_id),
  reviewed_version integer NOT NULL,
  reviewer_id text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('rejected','created')),
  reviewed_body text NOT NULL,
  order_id text UNIQUE REFERENCES solar.orders(id),
  decided_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (alarm_id, reviewed_version),
  CHECK ((outcome = 'created') = (order_id IS NOT NULL))
);
COMMIT;
~~~

</details>

### 写入前再看一次资料

新增 `server/agent/workflow.ts`。今天写到 `createDraft` 结束即可，D23 跑测试前要把 `change` 和 `findOrder` 都写完，测试文件加载时就会导入这两个函数。D24 再细读事务，D25 重点看 `findOrder`。先把下面三个问题写在笔记中。

- 提交了正确的引用编号，但把原文改成“硬件已坏”，哪一步能发现？
- 如果 701 已有工单，为什么生成草稿前还要查数据库？
- 为什么审核时还要核对当前的设备型号、手册版本和告警状态？

<details>
<summary>对照代码 · server/agent/workflow.ts</summary>

~~~ts
import type { PGlite } from '@electric-sql/pglite'
import type { Alarm } from './alarms.ts'
import type { Evidence } from './review.ts'
import { retrieve } from './manual.ts'

type Actor = { id: string, role: 'operator' | 'reviewer', site: string }
type Draft = {
  alarm_id: number, version: number, author_id: string, body: string,
  state: 'draft' | 'pending' | 'rejected' | 'created', citation: string, quote: string
}
type Action = 'edit' | 'submit' | 'reject' | 'confirm'
type Target = { alarmId: number, version: number }

function requireActor(user: Actor | null, role: Actor['role']): asserts user is Actor {
  if (!user?.id || !user.site || user.role !== role) throw new Error('FORBIDDEN')
}

export async function createDraft(db: PGlite, user: Actor | null, evidence: Evidence) {
  requireActor(user, 'operator')
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<Alarm>(`
      SELECT a.id,a.code,d.model,d.manual_version
      FROM solar.alarms a JOIN solar.devices d ON d.id=a.device_id
      WHERE d.site=$1 AND a.id=$2 AND a.status='待复核'
        AND NOT EXISTS (SELECT 1 FROM solar.orders o WHERE o.alarm_id=a.id)
      FOR UPDATE OF a`, [user.site, evidence.alarmId])
    if (!rows[0]) throw new Error('NOT_AVAILABLE')
    const trusted = retrieve(user.site, rows[0], rows[0].code)
    if (trusted.citation !== evidence.citation || trusted.quote !== evidence.quote)
      throw new Error('BAD_CITATION')
    const result = await tx.query<Draft>(`
      INSERT INTO solar.drafts(alarm_id,author_id,citation,quote,body)
      VALUES ($1,$2,$3,$4,$4) RETURNING *`,
    [trusted.alarmId, user.id, trusted.citation, trusted.quote])
    return result.rows[0]!
  })
}

export async function change(
  db: PGlite, user: Actor | null, target: Target, action: Action, body?: string,
) {
  if (!['edit', 'submit', 'reject', 'confirm'].includes(action)) throw new Error('BAD_ACTION')
  const reviewing = action === 'reject' || action === 'confirm'
  requireActor(user, reviewing ? 'reviewer' : 'operator')
  const { alarmId, version } = target
  if (!Number.isInteger(alarmId) || !Number.isInteger(version)) throw new Error('BAD_TARGET')

  return db.transaction(async (tx) => {
    const current = await tx.query<Draft & Alarm & { status: string }>(`
      SELECT f.*,a.id,a.code,a.status,d.model,d.manual_version
      FROM solar.drafts f JOIN solar.alarms a ON a.id=f.alarm_id
      JOIN solar.devices d ON d.id=a.device_id
      WHERE f.alarm_id=$1 AND d.site=$2 FOR UPDATE`, [alarmId, user.site])
    const draft = current.rows[0]
    if (!draft || (reviewing ? user.id === draft.author_id : user.id !== draft.author_id))
      throw new Error('FORBIDDEN')

    if (action === 'confirm' && draft.state === 'created') {
      const previous = await tx.query<{ order_id: string }>(`
        SELECT order_id FROM solar.decisions
        WHERE alarm_id=$1 AND reviewed_version=$2 AND reviewer_id=$3 AND outcome='created'`,
      [alarmId, version, user.id])
      if (!previous.rows[0]) throw new Error('STALE')
      return { version: draft.version, state: draft.state, orderId: previous.rows[0].order_id, replay: true }
    }
    if (version !== draft.version) throw new Error('STALE')
    if (draft.state === 'created' || (reviewing && draft.state !== 'pending')
      || (action === 'submit' && draft.state !== 'draft')) throw new Error('BAD_STATE')
    if (action === 'edit' && (!body?.trim() || body.length > 500)) throw new Error('BAD_BODY')

    const state = { edit: 'draft', submit: 'pending', reject: 'rejected', confirm: 'created' }[action]
    let orderId: string | null = null
    if (action === 'confirm') {
      const trusted = retrieve(user.site, draft, draft.code)
      if (draft.status !== '待复核' || trusted.citation !== draft.citation || trusted.quote !== draft.quote)
        throw new Error('RECHECK')
      orderId = 'WO-' + alarmId
      await tx.query("INSERT INTO solar.orders(id,alarm_id,status) VALUES ($1,$2,'待处理')", [orderId, alarmId])
    }
    if (reviewing) {
      await tx.query(`
        INSERT INTO solar.decisions(alarm_id,reviewed_version,reviewer_id,outcome,reviewed_body,order_id)
        VALUES ($1,$2,$3,$4,$5,$6)`, [alarmId, version, user.id, state, draft.body, orderId])
    }
    await tx.query(`
      UPDATE solar.drafts SET state=$1,body=$2,version=version+1 WHERE alarm_id=$3`,
    [state, action === 'edit' ? body!.trim() : draft.body, alarmId])
    return { state, version: version + 1, orderId, replay: false }
  })
}

export async function findOrder(db: PGlite, user: Actor | null, alarmId: number) {
  requireActor(user, 'reviewer')
  const result = await db.query<{ id: string }>(`
    SELECT o.id FROM solar.orders o JOIN solar.alarms a ON a.id=o.alarm_id
    JOIN solar.devices d ON d.id=a.device_id
    WHERE d.site=$1 AND a.id=$2`, [user.site, alarmId])
  return result.rows[0]?.id ?? null
}
~~~

</details>

新增练习入口 `tests/desks.mjs`。它沿用第三周 `openLab()` 的无路径内存实例。`pending()` 在用例之间清空三张练习表，**只在这个专用临时库执行**。不要把它接到共享库。交互演示使用 `desk()` 创建新库，不调用清表辅助函数。

<details>
<summary>对照代码 · tests/desks.mjs</summary>

~~~js
import { readFile } from 'node:fs/promises'
import { openLab, scripted } from './lab.mjs'
import { review } from '../server/agent/review.ts'
import { createDraft, change } from '../server/agent/workflow.ts'

export const operator = { id: 'alice', site: 'A', role: 'operator' }
export const reviewer = { id: 'bo', site: 'A', role: 'reviewer' }
export const other = { id: 'chen', site: 'B', role: 'reviewer' }
export const target = version => ({ alarmId: 701, version })

export async function desk() {
  const db = await openLab()
  await db.exec(await readFile(new URL('./workflow.sql', import.meta.url), 'utf8'))
  return db
}

// 仅供隔离测试，每个用例都在同一临时实例中清空三张练习表。
export async function pending(db) {
  await db.exec('TRUNCATE solar.decisions, solar.drafts, solar.orders')
  const proof = await review(db, operator, 'INV-001', 'E17', scripted)
  const draft = await createDraft(db, operator, proof)
  const result = await change(db, operator, target(draft.version), 'submit')
  return target(result.version)
}
~~~

</details>

如果按天手写、还没实现 change，先用下面的脚本建表并生成 701 草稿。不要导入还依赖 change 的 desks。应先看到 decisions、drafts，再看到 701、draft、1 和 PV-A-v2-E17。草稿只在本次内存库内存在。

```powershell
@'
import { openLab, scripted } from './tests/lab.mjs'
import { review } from './server/agent/review.ts'
import { createDraft } from './server/agent/workflow.ts'
import { readFile } from 'node:fs/promises'
const db = await openLab()
try {
  await db.exec(await readFile('tests/workflow.sql', 'utf8'))
  const sql = "SELECT table_name FROM information_schema.tables WHERE table_schema='solar' AND table_name IN ('decisions','drafts') ORDER BY table_name"
  console.table((await db.query(sql)).rows)
  const user = { id: 'alice', site: 'A', role: 'operator' }
  const evidence = await review(db, user, 'INV-001', 'E17', scripted)
  const draft = await createDraft(db, user, evidence)
  console.log(draft.alarm_id, draft.state, draft.version, draft.citation)
} finally {
  await db.close()
}
'@ | node --input-type=module
```

**面试练习**　用一张纸分出模型、操作员、审核员、数据库四列。说明谁提供原文、谁能编辑、谁能批准、哪一层最终保证唯一性。模型没有创建工单的工具。

<a id="d23"></a>

## D23 · 审核的是一个具体版本

选读 [TS 18 §18.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第18章-AI安全.md)。完成 `workflow.ts`。服务接口 `change(db, user, target, action, body?)` 接收测试环境提供的用户和请求目标。若以后接 HTTP，用户身份必须来自服务端会话。客户端只能提交告警、版本、动作和可编辑正文。

**先讲一个冲突。** 审核员打开 pending v2。作者发现文字有误，修改成 draft v3。即使审核员的按钮仍然可点，请求里的 v2 也不再对应现在的正文。服务端在事务里锁住对应行，检查用户、站点、作者和版本后才允许变更。

| 实验 | 预期结果 | 原因 |
|---|---|---|
| B 站拿着 A 站的正确版本确认 | FORBIDDEN | 看不到目标 |
| 作者临时换审核角色批准自己的草稿 | FORBIDDEN | 作者与审核人不得相同 |
| 旧 v2 在改稿后到达 | STALE | 当前版本已改变 |
| 在驳回状态用当前版本直接批准 | BAD_STATE | 需要编辑和重新提交 |
| 空白正文 | BAD_BODY | 不允许清空处理依据 |

新建测试文件，先跑前四项。读测试时把准备数据、触发动作、核对结果标成三段。每项用例先重新准备练习数据。

<details>
<summary>对照代码 · tests/workflow.test.mjs</summary>

~~~js
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { change, createDraft, findOrder } from '../server/agent/workflow.ts'
import { listAlarms } from '../server/agent/alarms.ts'
import { desk, operator, reviewer, other, target, pending } from './desks.mjs'

const db = await desk()
after(() => db.close())
const counts = async () => (await db.query(`SELECT
  (SELECT count(*)::int FROM solar.orders) AS orders,
  (SELECT count(*)::int FROM solar.decisions) AS decisions,
  (SELECT state FROM solar.drafts WHERE alarm_id=701) AS state`)).rows[0]

test('草稿来自可见的手册原文', async () => {
  await assert.rejects(createDraft(db, operator, { alarmId: 701, citation: 'x', quote: 'x' }), /BAD_CITATION/)
  await assert.rejects(createDraft(db, operator, { alarmId: 702 }), /NOT_AVAILABLE/)
  await pending(db)
  assert.deepEqual(await counts(), { orders: 0, decisions: 0, state: 'pending' })
})
test('禁止未登录、跨站、越权、代他人编辑或自审', async () => {
  const key = await pending(db)
  for (const actor of [null, other, operator, { ...reviewer, id: operator.id }])
    await assert.rejects(change(db, actor, key, 'confirm'), /FORBIDDEN/)
  await assert.rejects(change(db, { ...operator, id: 'x' }, key, 'edit', 'abc'), /FORBIDDEN/)
  assert.equal(await findOrder(db, reviewer, 701), null)
})
test('驳回与编辑都使旧确认失效，重新提交后审核新内容', async () => {
  const old = await pending(db)
  await change(db, reviewer, old, 'reject')
  await assert.rejects(change(db, reviewer, old, 'confirm'), /STALE/)
  await assert.rejects(change(db, reviewer, target(3), 'confirm'), /BAD_STATE/)
  await change(db, operator, target(3), 'edit', '人工补充：复核时间')
  await change(db, operator, target(4), 'submit')
  await assert.rejects(change(db, reviewer, old, 'confirm'), /STALE/)
  await change(db, reviewer, target(5), 'confirm')
  const result = await db.query('SELECT reviewed_body FROM solar.decisions WHERE reviewed_version=5')
  assert.equal(result.rows[0].reviewed_body, '人工补充：复核时间')
})
test('待审时改稿回到草稿，空内容不保存', async () => {
  const old = await pending(db)
  await assert.rejects(change(db, operator, old, 'edit', ' '), /BAD_BODY/)
  assert.equal((await change(db, operator, old, 'edit', '新稿')).state, 'draft')
  await assert.rejects(change(db, reviewer, old, 'confirm'), /STALE/)
})
test('确认前告警已恢复，禁止建单', async () => {
  const key = await pending(db)
  await db.exec("UPDATE solar.alarms SET status='已恢复' WHERE id=701")
  try {
    await assert.rejects(change(db, reviewer, key, 'confirm'), /RECHECK/)
    assert.equal((await counts()).orders, 0)
  }
  finally {
    await db.exec("UPDATE solar.alarms SET status='待复核' WHERE id=701")
  }
})
test('审核记录失败会回滚已插入的工单', async () => {
  const key = await pending(db)
  await db.exec("ALTER TABLE solar.decisions ADD CONSTRAINT fail_demo CHECK (outcome <> 'created')")
  try {
    await assert.rejects(change(db, reviewer, key, 'confirm'), { code: '23514' })
    assert.deepEqual(await counts(), { orders: 0, decisions: 0, state: 'pending' })
  }
  finally {
    await db.exec('ALTER TABLE solar.decisions DROP CONSTRAINT fail_demo')
  }
})
test('响应丢失后按告警查回并重放，只有一张单', async () => {
  const key = await pending(db)
  const lost = async () => {
    await change(db, reviewer, key, 'confirm')
    throw new Error('RESPONSE_LOST')
  }
  await assert.rejects(lost(), /RESPONSE_LOST/)
  assert.equal(await findOrder(db, reviewer, 701), 'WO-701')
  assert.equal(await findOrder(db, other, 701), null)
  const again = await change(db, reviewer, key, 'confirm')
  assert.equal(again.orderId, 'WO-701')
  assert.equal(again.replay, true)
  await assert.rejects(change(db, other, key, 'confirm'), /FORBIDDEN/)
  await assert.rejects(change(db, { ...reviewer, id: 'someone' }, key, 'confirm'), /STALE/)
  await assert.rejects(change(db, reviewer, target(1), 'confirm'), /STALE/)
  assert.deepEqual(await counts(), { orders: 1, decisions: 1, state: 'created' })
  assert.deepEqual(await listAlarms(db, operator, 'INV-001'), [])
  await assert.rejects(db.exec("INSERT INTO solar.orders(id,alarm_id,status) VALUES ('duplicate',701,'x')"), { code: '23505' })
})
~~~

</details>

```powershell
node --test --test-name-pattern='草稿来自|禁止未登录|驳回与编辑|待审时改稿' tests/workflow.test.mjs
```

**验证自己看懂了**　驳回 v2、编辑 v3、提交 v4 后，哪版正文进入审核记录？答完再看查询里的 `reviewed_version=5`。日志保留的是审核当时的正文，之后的当前草稿不能替代它。

**面试练习**　Vue 页面可以让旧按钮失效，服务端为何仍需版本校验？说出另一个标签页和延迟请求这两个具体反例。再对照第三周，说出工具循环会因哪些错误提前退出。

<a id="d24"></a>

## D24 · 三次写入要么全部成功，要么全部撤回

选读 [TS 17 §17.1](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第17章-可靠性与成本工程.md)。找到 confirm 分支，按顺序读下面三次写入。必须使用事务回调提供的 `tx`，才能把它们放进同一笔事务。

```text
BEGIN → 按站点锁定记录 → 验证审核人、版本和证据
      → 写入 solar.orders
      → 写入 solar.decisions
      → 把 solar.drafts 改成 created，版本加一
COMMIT
```

先想象第二次写入失败。若第一次写入已独立提交，列表里告警消失，审核记录却不存在。测试用临时 CHECK 约束拒绝批准记录，让数据库真实地在第二次写入失败。回滚后查询三项事实，不要只断言抛出了错误。

```powershell
node --test --test-name-pattern='告警已恢复|审核记录失败' tests/workflow.test.mjs
```

预期两个测试通过。第一项模拟草稿产生后告警已恢复，建单前必须重新核对。第二项预期 PostgreSQL 错误码 `23514`，随后看到工单数 0、审核记录数 0、草稿仍 pending。测试的 finally 清除本次故障条件。

再做一次无网络故障的顺序重放。保持同一个审核员、目标和版本，第二次应取回原单。下面的 pending 只操作刚创建的独立练习库。

```powershell
@'
import { desk, pending, reviewer } from './tests/desks.mjs'
import { change } from './server/agent/workflow.ts'
const db = await desk()
try {
  const key = await pending(db)
  for (let i = 0; i < 2; i++) {
    const result = await change(db, reviewer, key, 'confirm')
    console.log(result.orderId, result.replay)
  }
} finally {
  await db.close()
}
'@ | node --input-type=module
```

预期 WO-701 false，随后 WO-701 true。D25 再让第一次响应丢失。

**思考题**　如果页面禁用按钮，是否就能去掉唯一约束？不能。两个标签页、两个请求甚至两个进程都可能提交同一个告警。今天只验证单实例事务和唯一约束，独立 PostgreSQL 双会话测试安排在 [D32](../../ai-learning-roadmap-2027.md#week5)。

<a id="d25"></a>

## D25 · 工单已创建，调用方却收到错误

运行这条命令前，先找到测试里的 `lost()`。看清抛错是在 `await change(...)` 返回之后。这里主动丢弃结果模拟传输失败，数据库已经提交。这个边界与昨天刚好相反。

```powershell
node --test --test-name-pattern='响应丢失' tests/workflow.test.mjs
```

| 检查顺序 | 预期 |
|---|---|
| A 站审核员按 701 查单 | WO-701 |
| B 站查同一编号 | null，不暴露单号 |
| 相同审核人、告警、原待审版本再确认 | 原单号，replay 为 true |
| 同站其他审核人或错误版本重放 | STALE |
| 最终核对 | 1 张工单、1 条批准记录、created、未建单列表为空 |
| 尝试另一个单号插入同一告警 | 唯一约束拒绝，23505 |

**为什么重放判断在普通版本比较之前？** 首次确认已经把 v2 推进到 v3。若先要求“请求版本等于当前版本”，合法重试也会变成 STALE。实现先验证访问权限，在已创建状态找同一审核人的原确认记录。只有对得上才返回单号。查不到结果时应保留未知状态继续核对，不能仅凭一次超时推断写入失败。

这个方案依赖“每条告警最多一张工单”的练习规则。业务若允许多张工单，要定义更细的业务键。若写入的是另一个远端系统，本地数据库事务不能撤回远端操作，还需对方的幂等或查询机制。

<a id="d26"></a>

## D26 · 亲自按一次确认，再按一次驳回

选读 [TS 16](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第16章-可观测性与LLMOps.md) 和 [TS 17 §17.3](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第17章-可靠性与成本工程.md)。新建下面的入口。它让同一条请求经过检索、起草、编辑、提交、跨站尝试和真实键盘输入。用一个 requestId 关联这次运行的阶段表。只使用脚本模型，Token 计为未知。计时覆盖表中明确包裹的阶段，不代表网络全链路延迟。

<details>
<summary>对照代码 · tests/week4.mjs</summary>

~~~js
import { createInterface } from 'node:readline/promises'
import { randomUUID } from 'node:crypto'
import { review } from '../server/agent/review.ts'
import { createDraft, change, findOrder } from '../server/agent/workflow.ts'
import { listAlarms } from '../server/agent/alarms.ts'
import { desk, operator, reviewer, other, target } from './desks.mjs'
import { scripted } from './lab.mjs'

const db = await desk()
const requestId = randomUUID()
const spans = []
async function time(stage, task) {
  const start = performance.now()
  let ok = false
  try {
    const value = await task()
    ok = true
    return value
  }
  finally {
    spans.push({ stage, ok, ms: Math.round(performance.now() - start) })
  }
}

try {
  const proof = await review(db, operator, 'INV-001', 'E17', scripted, { spans })
  console.log('模拟模式，工单只在当前进程中有效', proof)
  const draft = await time('draft', () => createDraft(db, operator, proof))
  const edited = await change(db, operator, target(draft.version), 'edit', draft.body + ' 请值班员记录核对结果。')
  const submitted = await change(db, operator, target(edited.version), 'submit')
  const key = target(submitted.version)
  console.table((await db.query('SELECT version,body,state FROM solar.drafts')).rows)
  try {
    await time('cross-site', () => change(db, other, key, 'confirm'))
  }
  catch (error) {
    if (error.message !== 'FORBIDDEN') throw error
    console.log('跨站拒绝', error.message)
  }
  const cli = createInterface({ input: process.stdin, output: process.stdout })
  let decision
  try {
    decision = await cli.question('输入 701 确认，其他输入驳回：')
  }
  finally {
    cli.close()
  }
  if (decision.trim() !== '701') {
    console.log(await time('reject', () => change(db, reviewer, key, 'reject')))
  }
  else {
    await time('commit', () => change(db, reviewer, key, 'confirm'))
    console.log('模拟丢弃首次响应，查回', await findOrder(db, reviewer, 701))
    console.log('重放', await time('replay', () => change(db, reviewer, key, 'confirm')))
  }
  console.log('工单数', (await db.query('SELECT count(*)::int AS n FROM solar.orders WHERE alarm_id=701')).rows[0].n)
  console.log('未建单列表', await listAlarms(db, operator, 'INV-001'))
}
finally {
  console.log({ requestId, tokens: '未知（脚本模型）' })
  console.table(spans)
  await db.close()
}
~~~

</details>

```powershell
node tests/week4.mjs
```

1. 输入前，检查 701、PV-A-v2-E17、正文和 pending v3。脚本先编辑了一次，所以比测试中直接提交的 v2 多一次版本变更。越权尝试应得到 FORBIDDEN。
2. 输入 `701` 并回车。应查回 WO-701，重放仍返回 WO-701，工单数 1，未建单列表为空。阶段表中的 cross-site 应为 false，commit 与 replay 应为 true。
3. 再运行一次同一命令，这次输入 `no`。新的进程使用全新内存库，预期 rejected、工单数 0，701 仍在未建单列表中。不要用重启进程来测试同一笔重放。
4. 对比两份记录。跨站失败是预期的拒绝；若 commit 也失败，需要单独检查事务和版本。保留一条成功与一条失败记录，不记录密钥或真实设备数据。

```text
脚本模型 → 只读告警查询 → 手册过滤与引文核验 → 可信证据
                                                   ↓
操作员编辑 → 提交待审版本 → 审核人查看并决定 → 单库事务
                                          ↓
                               按告警查回单号或返回驳回
```

**口述练习**　把上图画出来，限时三分钟。分别指出哪一层解决“错误引用”“重复建单”“响应丢失”和“切换账号越权”。准备回答一个追问：如果某次检索耗时是 0 ms，是否代表没有执行？显示值经过取整，需要结合阶段名和调用编号判断。

<a id="d27"></a>

## D27 · 在干净目录做一次交付验收

**第 1 小时**　解压[第四周完整对照包](./week-04.zip)到新的空目录，从其 package.json 所在目录开始。不要复用上一次的 node_modules 或 .nuxt。按顺序执行，每条命令成功再继续。

```powershell
npm ci
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
node tests/week3.mjs
node tests/week4.mjs
```

预期累计 51 项测试，其中本周新增 7 项。原有 `npm test` 只覆盖第一周问答。Nuxt 构建成功证明页面和服务端代码可以构建，本周审批演示仍从终端启动。

**第 2 小时**　按 D26 走两次，并单独复现 D24、D25。把自己的结果记在下表。若数字对不上，先看使用的是新进程还是同一笔事务。

| 场景 | 工单数 | 审核记录数 | 草稿状态 | 你的证据 |
|---|---:|---:|---|---|
| 审批记录写入失败 | 0 | 0 | pending | 待填 |
| 驳回 | 0 | 1 | rejected | 待填 |
| 确认并重放 | 1 | 1 | created | 待填 |

**第 3 小时**　录制 3 分钟视频。先用 30 秒说明光伏告警和模拟数据，再用 60 秒查明引用，60 秒展示跨站拒绝、人工确认和查回原单，最后 30 秒说明没有实测的部分。个人项目只写自己真正做过的步骤。

**第 4 小时**　模拟面试。用五分钟分别回答下面三题，再回到代码找依据，重答最不清楚的一题。剩余半天机动。

- 为什么已有工具参数校验还要检查站点、作者和角色？
- 哪个测试证明工单插入后仍然能回滚？哪个测试证明提交后的错误不会撤回工单？
- 哪些证据足以说明本机请求重放有效？还缺哪些证据才能评价并发与生产可靠性？

<a id="d28"></a>

## D28 · 休息

保留可复现版本、演示和一次失败记录。[第五周教程](../week-05/README.md)先冻结版本与复测部署，再决定是否需要 MCP。
