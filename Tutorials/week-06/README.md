# 第 6 周｜从告警日报到零售实收，怎样核对两种业务口径？

**2 月 5～11 日 · D36～42**　[日历](../../ai-learning-roadmap-2027.md#week6) · [第五周](../week-05/README.md) · [本周完整对照包](./week-06.zip) · [D41 验收](#d41) · [13 周目录](../README.md)

**本周交付练习**　[D40 · 第二个行业](#fde)　交付实收核对单，解释为什么数字变化不能证明原因。用当天复盘时段的 15～20 分钟，记录在工程外。

**练习起点**　沿用[上周工程](../week-05/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 5 ./before-w6`，成功后进入 `before-w6`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

把自己放到一次值班交接里。有人说“查一次手册要等很久”，还有人说“日报上有两条告警，列表里却只翻到一条”。第一件事要分清主线程忙、模型慢和查询慢。第二件事要先对齐日期、统计口径与排序。你会在同一个项目里分开验证这两类问题。

| 日期 | 动手实验 | 收工条件 |
|---|---|---|
| [D36](#d36) | 事件循环和 I/O | 从时间线指出阻塞发生在哪 |
| [D37](#d37) | 总超时与主动取消 | 第一轮耗时要从后续预算扣掉 |
| [D38](#d38) | 站点日报与[零售样本](#sales) | 列出统计口径与干扰行 |
| [D39](#d39) | 稳定分页与销售工具 | 同秒记录不漏，租户由服务端限定 |
| [D40](#d40) | 执行计划与销售验收 | 解释索引选择，交付跨行业报表 |
| [D41](#d41) | 技术面复盘 | 一道题能讲清现象、证据和取舍 |
| [D42](#d42) | 休息 | 不补课 |

本周新增十一个文件，不需要安装 labs 下的独立依赖。默认使用 Node 24、PowerShell、PGlite 内存库和脚本模型。先运行 `node --test tests/*.test.mjs`，确认上周 54 项通过。所有报表脚本每次新建练习库，互不污染。

**先把“慢”拆开。** 用户看到页面等待，原因可能在 JS 主线程、模型服务或 SQL。今天要练的是用证据排除其中两个。每次实验都先写下输入、期待的顺序或返回集，再比较耗时。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D36](#d36)　`tests/event-loop.mjs`
- [D37](#d37)　`server/agent/budget.ts`、`tests/budget.test.mjs`
- [D38](#d38)　`tests/report.sql`、`tests/reports.mjs`、`tests/sales.sql`
- [D39](#d39)　`server/agent/sales.ts`、`tests/shop.mjs`
- [D40](#d40)　`tests/plan.mjs`、`tests/sales.test.mjs`、`tests/sales.mjs`

<a id="d36"></a>

## D36 · 同时启动的事情，哪件先完成？

### 同一个线程能发起很多请求，为什么还会卡住

把浏览器里的点击回调换成服务端的请求回调。当前这段 JavaScript 在执行时，其他就绪的回调仍要等它交还执行权。发起异步读文件后，底层可以继续读取，但把数据交给你的回调需要等到 JavaScript 能再次运行。

| 动作 | 什么时候执行 | 可以推断什么 |
|---|---|---|
| 普通函数调用 | 当前调用栈 | 同步代码结束前不会切到另一个计时器 |
| 已完成 Promise 的 then | 当前栈退出后的微任务处理时机 | 回调不会插入正在运行的同步循环 |
| setTimeout | 达到最小等待后才有机会调度 | 0 毫秒也不承诺立刻执行 |
| readFile 回调 | I/O 就绪且事件循环可以处理时 | 发起时刻与回调开始时刻可以相差很远 |

先只记有因果关系的先后顺序。加 `--busy` 后 top-micro 也会变晚，因为注册微任务不等于运行它。不要用一次输出推导顶层计时器和 setImmediate 永远谁先谁后。

先不运行代码。想象你在 Nuxt 接口中做了三件事，读本地文件、安排定时器、注册 Promise 回调。把“发起读取”和“读取回调开始执行”画成两个时刻。即使文件早就准备好，JavaScript 正在忙时回调仍要等。

### 先预测，再看输出

新增 `tests/event-loop.mjs`。脚本记录每个回调相对启动的毫秒值，还检查几段局部顺序。留意为什么没有写一张包含所有事件的固定答案表。

#### 写入 `tests/event-loop.mjs`

~~~js
import { readFile } from 'node:fs'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

const start = performance.now()
const order = []
function mark(label) {
  order.push(label)
  console.log((performance.now() - start).toFixed(1), label)
}
mark('start')
readFile(new URL('./solar-701.sql', import.meta.url), (err) => {
  if (err) throw err
  mark('io')
  setTimeout(() => mark('io-timer'), 0)
  setImmediate(() => mark('io-immediate'))
  queueMicrotask(() => mark('io-micro'))
  mark('io-end')
})
setTimeout(() => mark('top-timer'), 0)
setImmediate(() => mark('top-immediate'))
Promise.resolve().then(() => mark('top-micro'))
if (process.argv.includes('--busy')) {
  const until = performance.now() + 40
  while (performance.now() < until) { /* 只为观察主线程阻塞 */ }
}
mark('sync-end')
process.once('beforeExit', () => {
  for (const group of [
    ['start', 'sync-end', 'top-micro', 'io', 'io-end', 'io-micro', 'io-immediate', 'io-timer'],
    ['top-micro', 'top-timer'], ['top-micro', 'top-immediate'],
  ]) {
    let previous = -1
    for (const name of group) {
      const index = order.indexOf(name)
      assert.ok(index > previous, name)
      previous = index
    }
  }
  console.log('PASS: partial order')
})
~~~

```powershell
node tests/event-loop.mjs
node tests/event-loop.mjs --busy
```

| 比较项 | 怎样看 |
|---|---|
| start 到 sync-end | 加 --busy 后多出约 40 ms 的同步计算 |
| sync-end 到 top-micro | 当前同步代码退出后才运行微任务 |
| top-timer 与 top-immediate | 顶层先后可能变化，记录你本机的结果 |
| io 到 io-end | 同一个读文件回调内部的同步部分 |
| io-micro、io-immediate、io-timer | 在这次 I/O 回调里安排，观察微任务、检查阶段和下一次定时器 |

定时器的 0 毫秒表示尽早调度，不能保证到点立即获得执行权。`--busy` 是教学用短忙循环，不要复制到业务接口。它故意把计时器和微任务一起推迟。若只把消耗 CPU 的循环包在 async 函数里，调用它的线程依然要做同样多的同步工作。

**自己改一次**　把忙循环替换成 `await new Promise(resolve => setTimeout(resolve, 40))`，暂时去掉末尾的顺序断言再运行，因为你已经改变了实验条件。哪几行跑到了 sync-end 前面？恢复原文件。用 60 秒解释“耗时 40 ms”和“阻塞事件循环 40 ms”之间的差异。

<a id="d37"></a>

## D37 · 给整个请求一只钟

### 一个局部超时为什么管不住整条链

把预算想象成到达一个截止时刻前能花的时间。单步规则是“这一步最多等多久”，整体规则是“从开始至今一共能等多久”。两者同时存在时先触发的生效。

假设总共 350 毫秒，首轮模型 220 毫秒，数据库 3 毫秒。剩下 127 毫秒。如果下一轮仍有完整的 350 毫秒额度，总时长就能超过用户期限。这里让外层 bounded 建立信号，并传给 review 里的每次调用，外层不为下一轮重置。

**读 TS 类型的小技巧**　`Parameters<typeof lookup>` 取出 lookup 的参数元组。索引 0 是数据库，4 是模型回调。先把下方参数与原函数逐项对齐，再看 signal 传递。

回看[第三周 D16](../week-03/README.md#d16)。那里给每个步骤单独设了 15 秒上限。一次成功查询最多经历三次模型请求和两次工具调用。若每次都在 14 秒时返回，用户仍可能等约 70 秒。产品给的通常是端到端预算。

### 1. 最外层开始计时

在 `lookup` 外围加一层，不改第三周的模型客户端。调用方的信号交给外层 bounded，外层把自己的信号沿 lookup → review → measure 传递，最后交给支持取消的 fetch 或计时器。内层原有的单步限制仍然有效，先触发的限制先结束等待。

#### 写入 `server/agent/budget.ts`

~~~ts
import { bounded } from './deadline.ts'
import { lookup } from './lookup.ts'

type Args = Parameters<typeof lookup>
export async function timedLookup(
  db: Args[0], session: Args[1], device: string, question: string, next: Args[4],
  budgetMs: number, options: Args[5] = {},
) {
  if (!Number.isSafeInteger(budgetMs) || budgetMs < 1 || budgetMs > 60000)
    throw new Error('INVALID_BUDGET')
  return bounded(signal => lookup(db, session, device, question, next, {
    ...options, signal,
  }), budgetMs, options.signal)
}
~~~

这里使用 `Parameters<typeof lookup>` 复用第五周的参数类型。预算限定为 1～60000 的整数毫秒，属于教学示例的输入限制。即使接口有总超时，事件循环被占满时，处理超时的回调也可能晚到。

### 2. 在同一入口制造三类慢请求

先读测试中传给 run 的 client 和 next。一个替换数据库查询，一个替换模型调用，调用方始终调用 timedLookup。慢查询用一个可手动释放的 Promise 模拟，避免真写一条慢 SQL。客户端取消使用外部 AbortController。

#### 写入 `tests/budget.test.mjs`

~~~js
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { timedLookup } from '../server/agent/budget.ts'
import { openLab, scripted } from './lab.mjs'

const db = await openLab()
after(() => db.close())
const run = (client, next, ms, options) =>
  timedLookup(client, { site: 'A' }, 'INV-001', 'E17 是什么？', next, ms, options)

test('完整回答后解除上游监听', async () => {
  const { signal } = new AbortController()
  for (let n = 0; n < 3; n++) {
    const result = await run(db, scripted, 5000, { signal })
    assert.equal(result.evidence.alarmId, 701)
    assert.equal(getEventListeners(signal, 'abort').length, 0)
  }
  await assert.rejects(run(db, scripted, 0), /INVALID_BUDGET/)
})

test('慢模型消耗总预算，合作式等待结束，不能进入下一工具', async () => {
  const controller = new AbortController()
  let active = 0
  const spans = []
  const slow = async (h, signal) => {
    active++
    try {
      await delay(1000, null, { signal })
      return scripted(h)
    }
    finally {
      active--
    }
  }
  await assert.rejects(run(db, slow, 30, { spans, signal: controller.signal }), /TIMEOUT/)
  await delay(0)
  assert.equal(active, 0)
  assert.deepEqual(spans.map(s => s.stage), ['model'])
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0)
})

test('同一预算跨越第一轮和查询，不在第二轮重新计时', async () => {
  let calls = 0
  const spans = []
  const slow = async (h, signal) => {
    calls++
    await delay(220, null, { signal })
    return scripted(h)
  }
  await assert.rejects(run(db, slow, 350, { spans }), /TIMEOUT/)
  await delay(0)
  assert.equal(calls, 2)
  assert.deepEqual(spans.map(s => s.stage), ['model', 'listUnassignedAlarms', 'model'])
  console.table(spans)
})

test('模拟慢查询不接受 signal，返回后仍不能调用第二轮模型', async () => {
  let release
  const gate = new Promise((resolve) => { release = resolve })
  let started = false
  let finished = false
  let calls = 0
  const slowDb = {
    async query(sql, params) {
      if (sql.includes('LEFT JOIN')) {
        started = true
        await gate
        finished = true
      }
      return db.query(sql, params)
    },
  }
  const task = run(slowDb, async h => { calls++; return scripted(h) }, 350)
  try {
    await assert.rejects(task, /TIMEOUT/)
    assert.equal(started, true)
    assert.equal(finished, false)
  }
  finally {
    release()
  }
  await db.query('SELECT 1')
  await delay(0)
  assert.equal(finished, true)
  assert.equal(calls, 1)
})

test('客户端主动取消与总超时可区分', async () => {
  const user = new AbortController()
  const slow = async (h, signal) => {
    await delay(1000, null, { signal })
    return scripted(h)
  }
  const task = run(db, slow, 5000, { signal: user.signal })
  user.abort()
  await assert.rejects(task, /CANCELLED/)
  assert.equal(getEventListeners(user.signal, 'abort').length, 0)
})
~~~

```powershell
node --test tests/budget.test.mjs
```

预期 5 项通过。把阶段表抄下来，先看哪个阶段失败，再看耗时。下面给的是实验参数，实际时间受机器负载影响。

| 条件 | 期望 | 如何解释 |
|---|---|---|
| 正常执行 3 次 | 每次返回 701，外部信号监听数归零 | 避免后续请求保留历史监听 |
| 模型等待 1000 ms，总预算 30 ms | TIMEOUT，下一工具没有启动 | 支持信号的等待已结束 |
| 每轮模型约 220 ms，总预算 350 ms | 第二轮模型期间超时 | 首轮和查询已经耗掉一部分时间 |
| 数据库等待一个不理会信号的闸门 | 调用方先结束，放行后底层才完成 | 结束等待不保证取消了数据库工作 |
| 用户主动停止 | CANCELLED | 与服务超时分开提示和统计 |

在第三个实验中，第一轮约 220 ms，查库若用 3 ms，第二轮开始时只剩约 127 ms。若每轮重置预算，220 ms 的第二轮也会通过。只把第三项 `run(db, slow, 350, { spans })` 的预算改成 1500，再思考为什么原来的“预期拒绝”断言失败。注意完整流程有三次模型调用，`slow` 每次都会等 220 ms。改回后重跑。机器负载很高导致第一轮就超时时，先单独执行文件，观察阶段表，不要把某一次的毫秒值写死。

**面试题**　Promise.race 会停止落败的任务吗？举出本周慢查询的例子。然后回答“为什么写操作超时后需要先查业务结果”，用第四周的 WO-701 讲一次。真实数据库的取消能力还要按驱动和服务端配置另行验证。

<a id="d38"></a>

## D38 · 日报里有几条待复核告警？

### 查明细和做聚合的区别

一条告警是一行事实，报表中的一行却是某站在某一天的汇总。先定义结果粒度，再选分组字段。按站点分组只会得到三组。按站点和两天分组希望得到六组，但无数据的组合不会凭空出现，所以要先铺出站点与日期的组合，再接明细。

别把“未建单”和“待复核”当成同一个条件。已恢复的告警可能没工单，仍待复核的告警也可能已经建了单。把 703、705 分别代入，想想它们对三列计数各贡献多少。

业务口径是北京时间的自然日。用户想看每个站点、每天的告警总数、未建单数量，以及其中仍需复核的数量。三个数字可能不同。先看六条数据，手算后再启动数据库。

| 编号 | 站点 | 北京时间 | 状态 | 有工单 |
|---|---|---|---|---|
| 701 | A | 1 月 9 日 10:00 | 待复核 | 否 |
| 702 | B | 1 月 9 日 10:05 | 待复核 | 否 |
| 703 | A | 1 月 9 日 23:59:59 | 已恢复 | 否 |
| 704 | A | 1 月 10 日 00:00 | 待复核 | 否 |
| 705 | A | 1 月 10 日 00:00 | 待复核 | 是 |
| 706 | B | 1 月 10 日 01:00 | 待复核 | 否 |

C 站有一台新设备，尚未出现告警。新增 `tests/report.sql`。701、702 来自第二周。703、704 故意用 UTC 写入，验证午夜边界。705 仍是“待复核”但已有工单，不能重复计入待建单任务。

#### 写入 `tests/report.sql`

~~~sql
-- 仅追加到新建的内存练习库。701、702 来自第二周。
INSERT INTO solar.devices(id,site,model,manual_version) VALUES
  ('INV-004','C','PV-C','v1');
INSERT INTO solar.alarms(id,device_id,occurred_at,code,status) VALUES
  (703,'INV-001','2027-01-09 15:59:59+00','E18','已恢复'),
  (704,'INV-001','2027-01-09 16:00:00+00','E17','待复核'),
  (705,'INV-002','2027-01-10 00:00:00+08','E17','待复核'),
  (706,'INV-003','2027-01-10 01:00:00+08','E18','待复核');
INSERT INTO solar.orders(id,alarm_id,status) VALUES ('T-705',705,'待处理');
~~~

### 先数每站有多少告警

运行下面的小查询。先不分日期，也不看工单。FROM 后的 d 是设备表的简称，a 是告警表的简称。GROUP BY 把相同站点的行放进同一组，每组只返回一行。AS total 给计数列取名，::int 把本例的小计数转为整数。

```powershell
@'
import { openLab } from './tests/lab.mjs'
import { readFile } from 'node:fs/promises'
const db = await openLab()
try {
  await db.exec(await readFile('tests/report.sql', 'utf8'))
  const sql = 'SELECT d.site, count(a.id)::int AS total '
    + 'FROM solar.devices d LEFT JOIN solar.alarms a ON a.device_id = d.id '
    + 'GROUP BY d.site ORDER BY d.site'
  console.table((await db.query(sql)).rows)
} finally {
  await db.close()
}
'@ | node --input-type=module
```

应得 A 站 4 条、B 站 2 条、C 站 0 条。改用 INNER JOIN 时 C 站整行消失。恢复 LEFT JOIN 后把 count(a.id) 改成 count(*)，C 站变成 1，因为无告警的设备仍有占位行。A 站的 INV-002 有一条告警，所以这次还看不出同站多设备的影响。理解这两种错误后，再把每组的标识从“站点”改成“站点和日期”。下文 WITH days 定义只有两行日期的临时结果，只在本条查询内有效。

### 先画结果的粒度

最终一行代表一个站点的一天。先让设备与两天做 CROSS JOIN，再 LEFT JOIN 当天的告警，最后汇总到站点。即使 C 站一条告警也没有，它仍有两条占位行。因此 COUNT(*) 会多算，COUNT(a.id) 会跳过 NULL。

- **总数**计数真实告警 ID。
- **未建单**额外要求右侧工单编号为空。
- **待复核且未建单**再增加告警状态约束。FILTER 只改变当前计数，不会删掉同一组里供其他列使用的行。

时间区间使用“当天零点及以后、次日零点之前”。把日期边界按 Asia/Shanghai 转成时刻后，再与 occurred_at 比较。这样午夜只属于一个自然日。不要把右表日期过滤移到 WHERE，否则没有匹配的 C 站会消失。

### 写第一条报表

下面是 D38～39 共用文件，请一次保存全文。今天先读到 `finally`，运行不带参数的命令。明天加上 `--latest` 才会执行后面的 `latestAndPage`。

#### 写入 `tests/reports.mjs`

~~~js
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { openLab } from './lab.mjs'

const db = await openLab()
try {
  await db.exec(await readFile(new URL('./report.sql', import.meta.url), 'utf8'))
  const daily = await db.query(`
    WITH days(day) AS (VALUES (DATE '2027-01-09'),(DATE '2027-01-10'))
    SELECT d.site, to_char(days.day,'YYYY-MM-DD') AS day,
      count(a.id)::int AS total,
      count(a.id) FILTER (WHERE o.id IS NULL)::int AS unassigned,
      count(a.id) FILTER (WHERE o.id IS NULL AND a.status='待复核')::int AS pending
    FROM solar.devices d CROSS JOIN days
    LEFT JOIN solar.alarms a ON a.device_id=d.id
      AND a.occurred_at >= (days.day::timestamp AT TIME ZONE 'Asia/Shanghai')
      AND a.occurred_at < ((days.day+1)::timestamp AT TIME ZONE 'Asia/Shanghai')
    LEFT JOIN solar.orders o ON o.alarm_id=a.id
    GROUP BY d.site,days.day ORDER BY d.site,days.day`)
  console.table(daily.rows)
  assert.deepEqual(daily.rows.map(r => [r.site, r.day.slice(8), r.total, r.unassigned, r.pending]), [
    ['A', '09', 2, 2, 1], ['A', '10', 2, 1, 1],
    ['B', '09', 1, 1, 1], ['B', '10', 1, 1, 1],
    ['C', '09', 0, 0, 0], ['C', '10', 0, 0, 0],
  ])
  if (process.argv.includes('--latest')) await latestAndPage(db)
}
finally {
  await db.close()
}

async function latestAndPage(db) {
  const latest = await db.query(`
    WITH ranked AS (
      SELECT d.site,a.id,
        row_number() OVER (PARTITION BY d.site ORDER BY a.occurred_at DESC,a.id DESC) AS rn
      FROM solar.devices d JOIN solar.alarms a ON a.device_id=d.id
    )
    SELECT s.site,r.id FROM (SELECT DISTINCT site FROM solar.devices) s
    LEFT JOIN ranked r ON s.site=r.site AND r.rn=1 ORDER BY s.site`)
  console.table(latest.rows)
  assert.deepEqual(latest.rows.map(r => r.id), [705, 706, null])

  // 保留 PostgreSQL 时间文本的精度，下一页原样传回。
  const page = async cursor => (await db.query(`
    SELECT a.id,a.occurred_at::text AS ts
    FROM solar.alarms a JOIN solar.devices d ON d.id=a.device_id
    WHERE d.site=$1 AND ($2::timestamptz IS NULL
      OR (a.occurred_at,a.id) < ($2::timestamptz,$3::int))
    ORDER BY a.occurred_at DESC,a.id DESC LIMIT 1`,
  ['A', cursor?.ts ?? null, cursor?.id ?? null])).rows
  const ids = []
  let cursor
  for (let n = 0; n < 6; n++) {
    const [row] = await page(cursor)
    if (!row) break
    ids.push(row.id)
    cursor = row
  }
  console.log('A 站逐页', ids)
  assert.deepEqual(ids, [705, 704, 703, 701])
}
~~~

```powershell
node tests/reports.mjs
```

核对列顺序 `total / unassigned / pending`。三站两天的 `total` 之和应为 6。

| 站点 | 1 月 9 日 | 1 月 10 日 | 差异从哪里来 |
|---|---|---|---|
| A | 2 / 2 / 1 | 2 / 1 / 1 | 703 已恢复但未建单，705 待复核但已建单 |
| B | 1 / 1 / 1 | 1 / 1 / 1 | 两条都待复核且未建单 |
| C | 0 / 0 / 0 | 0 / 0 / 0 | 有设备，两个日期都没有告警 |

**做两次反例**　只把 `AS total` 前的 `count(a.id)` 改成 `count(*)`。A 站 9 日也会多算 1，因为 INV-002 当天没有告警。恢复后再把时间上界从 `<` 改成 `<=`，核对 704、705 是否同时落入两天。每次先看断言前打印的表，再还原文件。

**面试练习**　为什么可以直接连工单表再数告警？本练习的 alarm_id 有唯一约束。业务若改成每条告警允许多张工单，直接连接可能把告警重复计数。试写先按 alarm_id 聚合或用 EXISTS 的方案。报表是本地全站练习，实际用户查询要先限定可见站点。

<a id="sales"></a>

### 迁移实验 1 / 3 · 和第二个客户算清账（30 分钟）

一家虚构的零售公司问“去年四季度实收少了，能不能用 AI 查一下原因？”先约定比较 2026 年 10 月与 12 月的已支付金额，11 月只展示趋势。先按区域找**少收金额最大**的一组，再追问该区按商品怎么拆。缺少退款、单价和流量资料，不能断言变化原因。

用 D38～40 的 SQL 和项目时间完成，替换重复口述和第二轮调参。先手算表，再写工具，最后用测试跑两轮对话。单练时按周首命令生成第五周副本。

#### 写入 `tests/sales.sql`

~~~sql
CREATE TABLE receipts (
  tenant text NOT NULL,
  region text NOT NULL,
  product text NOT NULL,
  month_start date NOT NULL,
  status text NOT NULL,
  yuan integer NOT NULL CHECK (yuan >= 0)
);
-- 每行是一项月度汇总，金额用整元。实际交易还需约定退款、币种和时区。
INSERT INTO receipts VALUES
  ('shop','华东','文具','2026-10-01','paid',900),
  ('shop','华东','文具','2026-11-01','paid',650),
  ('shop','华东','文具','2026-12-01','paid',500),
  ('shop','华东','箱包','2026-10-01','paid',300),
  ('shop','华东','箱包','2026-11-01','paid',300),
  ('shop','华东','箱包','2026-12-01','paid',300),
  ('shop','华南','文具','2026-10-01','paid',400),
  ('shop','华南','文具','2026-11-01','paid',450),
  ('shop','华南','文具','2026-12-01','paid',500),
  ('shop','华南','箱包','2026-10-01','paid',200),
  ('shop','华南','箱包','2026-11-01','paid',200),
  ('shop','华南','箱包','2026-12-01','paid',200),
  ('shop','华东','文具','2026-12-01','pending',8000),
  ('shop','华东','文具','2027-01-01','paid',7000),
  ('other','华东','文具','2026-12-01','paid',9000);
~~~

遮住答案，分别算两区的月度实收。只漏掉租户条件，哪个值会改变？再用下列临时命令验算。此处固定身份模拟服务端登录。

```powershell
@'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
const db = new PGlite()
try {
  await db.exec(await readFile('tests/sales.sql', 'utf8'))
  console.table((await db.query(
    "SELECT region, sum(yuan) AS dec FROM receipts WHERE tenant=$1 AND status='paid' AND month_start='2026-12-01' GROUP BY region",
    ['shop']
  )).rows)
} finally { await db.close() }
'@ | node --input-type=module
```

华东 12 月应为 800 元，华南 700 元。只漏掉租户条件，华东就成了 9800 元。若客户只需要定期发这张表，定时 SQL 已够用。下一步再练如何让用户追问商品明细。

<a id="d39"></a>

## D39 · 按时间排序后，为什么还会漏掉 704？

### 相同时间戳为什么让游标失效

游标记录上一页最后一条记录的位置。按发生时间倒序时，若上一页以 705 结束，下一页用严格小于这个时间的条件会把同秒的 704 一起排除。改成小于等于则有机会把 705 再取回来。需要一个能唯一确定位置的顺序。

```text
第一页末尾 (00:00:00, 705)
下一页允许 时间更早，或者时间相同且编号更小
所以       (00:00:00, 704) 仍然符合
```

SQL 的元组比较先比时间，相等才比编号。排序字段与游标字段及方向必须一致。代码保留数据库精度的时间字符串，避免把高精度时刻转成毫秒后重新定位。这个例子验证固定数据集，翻页时发生更新还需要定义一致性要求。

看昨天的 704、705。它们来自不同设备，时间完全相同。若业务只要求找最新一条，数据库无法凭时间判断应返回哪一条。今天约定同一时刻先取更大的告警编号。这是展示规则，不能据此推断设备事件的真实先后。

### 1. 每站取一条

在 `latestAndPage` 中找到 ROW_NUMBER。PARTITION BY site 让每个站点从 1 重新编号，ORDER BY 同时指定时间和编号。之后从完整站点列表左连接 rn=1 的那一条。预期 A 站 705、B 站 706、C 站 null。

### 2. 每页只取一条，把错误放大

| 请求 | 上一页游标 | 本页 |
|---|---|---|
| 第 1 页 | 无 | 705 |
| 第 2 页 | 零点、705 | 704 |
| 第 3 页 | 零点、704 | 703 |
| 第 4 页 | 前一天 23:59:59、703 | 701 |

降序下，下一页取更小的二元组。`(occurred_at,id) < (上一时刻,上一编号)` 等价于“时间更早，或时间相同且编号更小”。游标用数据库返回的带时区文本保留精度。真实服务还应校验筛选条件、身份与游标绑定。

```powershell
node tests/reports.mjs --latest
```

预期最后一行是 A 站逐页 705、704、703、701。临时把二元比较改为只比较时间，保留参数数量时可写 `a.occurred_at < $2::timestamptz AND $3::int IS NOT NULL`。第二页会直接跳到 703。恢复代码后复测。稳定排序解决同值歧义，跨页期间更新数据仍可能改变结果集，不能把它当作跨请求快照。

### 迁移实验 2 / 3 · 把追问限定在已授权的结果里（50 分钟）

第一轮问“按区域看实收”，第二轮问“这里少收最多的区域，按商品呢？”让脚本模型各申请一次工具。复用[第二周的 parseStep](../week-02/README.md#d11)，独立写销售参数校验。旧的 `runLoop` 校验设备编号和告警数组，不适合直接复用。

- 工具只接受 `{"by":"region"}` 或 `{"by":"product"}`。租户取自本轮服务端会话。追问时重新查当前授权范围的区域合计，不信任上轮传回的区域或金额。这里的追问指同一范围下的两次脚本请求，不含自由对话、长期记忆或自然语言转 SQL。
- 两次查询都只读。三个完整月份才能比较，缺数据先停。样本约定每个已出现的区域和商品每月都有汇总，零实收也应显式写 0。实际接入还要核对商品主数据与批次完整性。
- 先把变化量从小到大排，再取首行。没有下降或最大降额并列时请用户澄清。这里用确定性模板展示数字，不让模型改写金额。

#### 写入 `server/agent/sales.ts`

~~~ts
import type { PGlite } from '@electric-sql/pglite'
import { parseStep } from './loop.ts'

type Session = { tenant: string, canReadSales: boolean } | null
type Amounts = { label: string, oct: number | null, nov: number | null, dec: number | null }

async function totals(db: PGlite, tenant: string, region: string | null) {
  const { rows } = await db.query<Amounts>(`
    SELECT CASE WHEN $2::text IS NULL THEN region ELSE product END AS label,
           sum(yuan) FILTER (WHERE month_start = '2026-10-01')::int AS oct,
           sum(yuan) FILTER (WHERE month_start = '2026-11-01')::int AS nov,
           sum(yuan) FILTER (WHERE month_start = '2026-12-01')::int AS dec
    FROM receipts
    WHERE tenant = $1 AND status = 'paid'
      AND month_start IN ('2026-10-01', '2026-11-01', '2026-12-01')
      AND ($2::text IS NULL OR region = $2)
    GROUP BY 1 ORDER BY 1`, [tenant, region])
  if (!rows.length) throw new Error('NO_DATA')
  return rows.map(({ label, oct, nov, dec }) => {
    if (oct === null || nov === null || dec === null) throw new Error('INCOMPLETE')
    return { label, oct, nov, dec, delta: dec - oct }
  }).sort((a, b) => a.delta - b.delta)
}

export async function salesTurn(db: PGlite, session: Session, choice: unknown) {
  if (!session?.canReadSales || !session.tenant) throw new Error('FORBIDDEN')
  const step = parseStep(choice)
  if (step.kind !== 'tool' || step.name !== 'paidTrend') throw new Error('BAD_TOOL')
  const args: unknown = JSON.parse(step.argsJson)
  if (!args || typeof args !== 'object' || Object.keys(args).join() !== 'by'
    || !('by' in args) || (args.by !== 'region' && args.by !== 'product'))
    throw new Error('BAD_SCOPE')

  const areas = await totals(db, session.tenant, null)
  const first = areas[0]
  if (args.by === 'region') return { id: step.id, scope: '各区', rows: areas }
  if (!first || first.delta >= 0 || first.delta === areas[1]?.delta)
    throw new Error('CLARIFY')
  const rows = await totals(db, session.tenant, first.label)
  for (const month of ['oct', 'nov', 'dec'] as const) {
    if (rows.reduce((sum, item) => sum + item[month], 0) !== first[month])
      throw new Error('RECHECK_TOTAL')
  }
  return { id: step.id, scope: first.label, rows }
}
~~~

#### 写入 `tests/shop.mjs`

~~~js
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

export async function shop() {
  const db = new PGlite()
  try {
    await db.exec(await readFile(new URL('./sales.sql', import.meta.url), 'utf8'))
    return db
  }
  catch (error) {
    await db.close()
    throw error
  }
}

export const analyst = { tenant: 'shop', canReadSales: true }

// 两句固定问法的录制协议。只演练工具分派，不评估自然语言理解。
export function request(id, args, name = 'paidTrend') {
  return { finish_reason: 'tool_calls', message: { tool_calls: [
    { type: 'function', id, function: { name, arguments: JSON.stringify(args) } },
  ] } }
}
~~~

在工程根目录执行，下钻结果的第一行应为华东文具，变化量为 -400。把 `by` 改成 `region` 后应得到两个区域。

```powershell
@'
import { shop, analyst, request } from './tests/shop.mjs'
import { salesTurn } from './server/agent/sales.ts'
const db = await shop()
try { console.log(await salesTurn(db, analyst, request('t2', { by: 'product' }))) }
finally { await db.close() }
'@ | node --input-type=module
```

这里用静态样本，复查和下钻的总额必须相同。真实系统还要绑定数据批次或一致性快照，处理两次提问间数据更新的情况。明天故意改身份、造并列、删一个月，检查服务能否及时停止。

<a id="d40"></a>

## D40 · 先看扫描了多少，再谈快了多少

### 索引为什么有用，又为什么可能不被使用

把题目拆成“找到设备”和“拿最新五条”。只有时间索引时，数据库可能要跳过很多别的设备。组合索引先按设备划分，再按时间、编号倒序排好，命中目标范围后就有机会很快拿够五条。索引也要占空间，写入时要维护，不能看到慢查询就随意再建一棵。

读计划时先找扫描节点和实际行数，再看有没有单独排序，最后看顶层限制。估计行数来自统计信息，actual rows 是这次执行观察到的行数。`ANALYZE bench` 用于更新统计信息，`EXPLAIN (ANALYZE, BUFFERS)` 会实际执行被测查询并记录过程。本节只对练习库的 SELECT 做实验。

如果只有六行数据，数据库顺序读完很合理。今天建一张独立临时表，生成 30000 行，平均分到 100 台设备。目标是拿到 INV-001 最近五个编号。先预测答案。设备编号来自 n 除以 100 的余数，因此每隔 100 行会遇到同一台设备。

#### 写入 `tests/plan.mjs`

~~~js
import assert from 'node:assert/strict'
import { openLab } from './lab.mjs'

const db = await openLab()
try {
  await db.exec(`
    CREATE TEMP TABLE bench AS
    SELECT n AS id, 'INV-' || lpad((n % 100 + 1)::text,3,'0') AS device_id,
      TIMESTAMPTZ '2027-01-01 00:00:00+08' + n * INTERVAL '1 minute' AS occurred_at
    FROM generate_series(1,30000) n;
    ANALYZE bench;`)
  const query = `SELECT id FROM bench WHERE device_id=$1
    ORDER BY occurred_at DESC,id DESC LIMIT 5`
  const run = async (label) => {
    const args = ['INV-001']
    const plan = await db.query('EXPLAIN (ANALYZE, BUFFERS) ' + query, args)
    console.log(label, plan.rows.map(r => r['QUERY PLAN']).join('\n'))
    return (await db.query(query, args)).rows.map(r => r.id)
  }
  const before = await run('before')
  await db.exec('CREATE INDEX bench_recent ON bench(device_id,occurred_at DESC,id DESC); ANALYZE bench;')
  const after = await run('after')
  assert.deepEqual(after, before)
  assert.deepEqual(after, [30000, 29900, 29800, 29700, 29600])
  console.log('same top five', after)
}
finally {
  await db.close()
}
~~~

```powershell
node tests/plan.mjs
```

先检查前后结果相同，且都是 30000、29900、29800、29700、29600。然后读执行计划，按由内向外的顺序找四个证据。

| 证据 | 加索引前填什么 | 加索引后填什么 |
|---|---|---|
| 访问路径 | 找 Seq Scan 或实际节点 | 找 Index Scan、Index Only Scan 或实际节点 |
| 排序 | 是否有 Sort 或 top-N | 能否沿索引顺序直接取前五条 |
| 实际工作量 | 实际行数、过滤掉的行数和缓冲页 | 取到五行前访问了哪些页，有无回表 |
| 结果与时间 | 记录编号、执行时间 | 再核对编号、执行时间 |

复合索引先放等值过滤列 device_id，再放与排序一致的时间和编号。这样能定位到单台设备的一段有序记录。出现 Index Only Scan 时仍要看 Heap Fetches，计划名称不能证明完全没有回表。ANALYZE 更新规划统计信息；EXPLAIN ANALYZE 会真的运行语句，这里只分析 SELECT。

把 30000 改为 300 做对照时，也要把硬编码的前五项断言临时改为 `[300, 200, 100]`。小表仍可能使用顺序扫描。不要强制关闭顺序扫描来制造漂亮数字。最后恢复三万行版本。PGlite 本机单次结果受缓存、初始化和机器负载影响，不能直接宣称线上提速倍数。

**面试练习**　如果查询改成“所有设备最近五条”，当前索引第一列还是合适的吗？说明查询形状、索引维护成本和写入开销之间的权衡。

### 迁移实验 3 / 3 · 用反例验收客户报表（50 分钟）

先抄测试标题，自己写期望。对应两次提问的参数由脚本给出，实际数字由数据库返回。让第二个客户拿到一份能独立复核的 Markdown 报告。审批仍只发生在工单案例，销售助手没有写入工具。

#### 写入 `tests/sales.test.mjs`

~~~js
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { analyst, request, shop } from './shop.mjs'
import { salesTurn } from '../server/agent/sales.ts'

let db
before(async () => { db = await shop() })
after(async () => { await db?.close() })
const areas = request('s1', { by: 'region' })
const detail = request('s2', { by: 'product' })

test('区域实收只含本租户、本季度和已支付记录', async () => {
  const result = await salesTurn(db, analyst, areas)
  assert.equal(result.id, 's1')
  assert.deepEqual(result.rows, [
    { label: '华东', oct: 1200, nov: 950, dec: 800, delta: -400 },
    { label: '华南', oct: 600, nov: 650, dec: 700, delta: 100 },
  ])
})
test('追问找最大降额区，按商品逐月对账', async () => {
  const result = await salesTurn(db, analyst, detail)
  assert.equal(result.scope, '华东')
  assert.equal(result.id, 's2')
  assert.deepEqual(result.rows.map(x => [x.label, x.delta]), [['文具', -400], ['箱包', 0]])
  assert.deepEqual(result.rows.map(x => x.nov), [650, 300])
})
test('未登录或追问前撤权都不返回销售数据', async () => {
  await assert.rejects(salesTurn(db, null, areas), /FORBIDDEN/)
  await salesTurn(db, analyst, areas)
  await assert.rejects(salesTurn(db, { ...analyst, canReadSales: false }, detail), /FORBIDDEN/)
})
test('工具不能指定租户、区域、SQL 或写入操作', async () => {
  for (const extra of [{ tenant: 'other' }, { region: '华南' }, { sql: 'SELECT 1' }])
    await assert.rejects(salesTurn(db, analyst, request('x', { by: 'region', ...extra })), /BAD_SCOPE/)
  await assert.rejects(salesTurn(db, analyst, request('x', { by: 'month' })), /BAD_SCOPE/)
  await assert.rejects(salesTurn(db, analyst, request('x', {}, 'update')), /BAD_TOOL/)
})
test('没有任何可见记录时不推断实收为零', async () => {
  await assert.rejects(salesTurn(db, { ...analyst, tenant: 'empty' }, areas), /NO_DATA/)
})

async function changed(sql, expected) {
  await db.exec('BEGIN')
  try {
    await db.exec(sql)
    await assert.rejects(salesTurn(db, analyst, detail), expected)
  }
  finally {
    await db.exec('ROLLBACK')
  }
}

test('区域总额仍有值，但某商品缺月，停止下钻', () =>
  changed("DELETE FROM receipts WHERE product='文具' AND month_start='2026-11-01'", /INCOMPLETE/))
test('没有下降时不编造问题区域', () =>
  changed("UPDATE receipts SET yuan=0 WHERE month_start='2026-10-01'", /CLARIFY/))
test('两区同降 400 时先澄清', () =>
  changed("UPDATE receipts SET yuan=0 WHERE month_start='2026-12-01' AND region='华南' AND product='文具'", /CLARIFY/))
~~~

#### 写入 `tests/sales.mjs`

~~~js
import { mkdir, writeFile } from 'node:fs/promises'
import { analyst, request, shop } from './shop.mjs'
import { salesTurn } from '../server/agent/sales.ts'

const db = await shop()
try {
  const summary = await salesTurn(db, analyst, request('s1', { by: 'region' }))
  const detail = await salesTurn(db, analyst, request('s2', { by: 'product' }))
  const lines = [
    '# 实收核对单 · 虚构零售样本',
    '', '2026 年第四季度 · shop · 已支付 · 元 · 变化 = 12 月减 10 月',
    '来源 tests/sales.sql · 脚本工具请求 · 每个 █ 代表约 50 元，以数字为准。',
  ]
  for (const [question, result] of [
    ['各区域实收怎么变？', summary],
    ['少收最多的区域，按商品拆呢？', detail],
  ]) {
    lines.push('', '## ' + result.id + ' ' + question + '（' + result.scope + '）', '',
      '| 分组 | 10 月 | 11 月 | 12 月 | 变化 | 12 月对照 |', '|---|---:|---:|---:|---:|---|')
    for (const row of result.rows) {
      const bar = '█'.repeat(Math.round(row.dec / 50))
      lines.push('| ' + [row.label, row.oct, row.nov, row.dec, row.delta, bar].join(' | ') + ' |')
    }
  }
  const total = summary.rows.reduce((sum, row) => sum + row.delta, 0)
  lines.push('', '全店变化 ' + total + ' 元。仅能定位金额变化，原因待业务复核。')
  const text = lines.join('\n') + '\n'
  await mkdir('reports', { recursive: true })
  await writeFile('reports/sales.md', text)
  console.log(text)
}
finally {
  await db.close()
}
~~~

```powershell
node --test tests/sales.test.mjs
if ($LASTEXITCODE -ne 0) { throw '对照月份、租户和权限条件' }
node tests/sales.mjs
if ($LASTEXITCODE -ne 0) { throw '本轮失败，不使用此前的报告' }
Get-Content reports/sales.md -Encoding utf8
```

**验收**　8 项通过。华东 1200 → 950 → 800，华南 600 → 650 → 700，全店变化 -300。华东文具少了 400，箱包持平，华南多了 100。能向业务方解释为什么全店少收 300 而非 400，再请对方补一份能区分销量和单价的证据。这里的脚本没有接入外部模型或真实销售系统。

**刻意改坏一次**　在独立副本去掉 `status = 'paid'` 的过滤，保留租户限制。先预测华东 12 月会变成多少，再看第一条失败。恢复后重跑两条命令，把差异、回退方式和仍需确认的业务问题留给接手人。

<a id="fde"></a>

### FDE 交付练习 · 第二个行业

拿出 D01 需求卡，为零售分析员再填一张。标明复用的是工具协议解析、PGlite 实验方式和先验权后查询的设计。重写的是租户规则、到账口径、分组 SQL 和追问条件。工单审批不在这个只读工具里。

**过关**　不看代码，用 `reports/sales.md` 对账全店、区域、商品三层结果。解释为什么不能直接把另一家店的数据拼进来。若客户只想每天收到同一张表，提议先试定时报表，列出何时才值得接入模型。

<a id="d41"></a>

## D41 · 关掉教程，做一次 30 分钟技术面

### 一分钟解释测量的边界

“加索引以后更快”还缺三个条件。两次是否查了相同数据，是否返回相同顺序，扫描和排序各发生了什么变化？把这三个问题用到计划输出里，再说耗时。若执行计划不同但毫秒数很接近，也可以如实报告减少的扫描工作和未确认的线上收益。

**第 1 小时**　用前半小时作答，后半小时对照实际代码。没有真实面试时按这份题单自测。

| 时间 | 问题 | 能检验回答的地方 |
|---|---|---|
| 0～5 分钟 | 主线程忙 40 ms，为什么异步回调也晚了？ | D36 两份时间线 |
| 5～12 分钟 | 为什么每轮 220 ms 仍会触发 350 ms 超时？ | D37 阶段耗时 |
| 12～20 分钟 | 手写按站点查未建单告警，再保留零告警站点 | D38 的外连接和两种 COUNT |
| 20～25 分钟 | 解释为什么第二页少了 704 | D39 的二元游标 |
| 25～30 分钟 | 并发确认为什么只创建一次？如何证明？ | 第五周两个 PID、锁等待与最终行数 |

**第 2 小时**　选一个最薄弱的点，先制造失败，写一条能抓到它的断言，再修复。保留最小复现、失败输出和修复后结果。若本周面试有相同追问，优先用真实问题替换题单。

**第 3 小时**　从仓库根目录执行 `node Tutorials/from-markdown.mjs 6 ./demo-w06` 并进入新目录，或使用手写工程的独立副本。先做完整验证，再单独检查命令行实验。后面的五次脚本调用不计入自动测试总数。

```powershell
if (Test-Path -LiteralPath package-lock.json) {
  npm ci
} else {
  npm install
}
if ($LASTEXITCODE -ne 0) { throw '根依赖安装失败，请先检查网络和安装日志' }
node --test tests/*.test.mjs
node tests/event-loop.mjs
node tests/event-loop.mjs --busy
node tests/reports.mjs --latest
node tests/plan.mjs
node tests/sales.mjs
npm run lint
npm run typecheck
npm run build
```

累计预期 67 项通过。若要复测第五周的独立 PostgreSQL 或 MCP，请按[第五周](../week-05/README.md#d32)安装相应子目录依赖。根项目安装不会自动启动这些进程。

**第 4 小时**　复盘进入下一轮的实际障碍。用“问题怎么复现、哪一步最先失败、改了什么、哪些条件仍未验证”整理一条面试回答。用测量替代“应该更快”，保留后半天机动。

<a id="d42"></a>

## D42 · 休息

保留一份时序图、一份六行日报、一张执行计划对照表。[第七周](../week-07/README.md)继续做前端交互，把执行轨迹、取消和账号切换行为带回 Vue 页面。
