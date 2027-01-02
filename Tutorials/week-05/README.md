# 第 5 周｜换一台电脑，能不能重现 701 的审批结果？

**1 月 29 日～2 月 4 日 · D29～35**　[日历](../../ai-learning-roadmap-2027.md#week5) · [第四周](../week-04/README.md) · [完整对照包](./week-05.zip) · [D31 验收](#d31) · [13 周目录](../README.md)

**本周交付练习**　[D30 · 试点与退出](#fde)　用三分钟演示争取一次有边界的试用。用当天复盘时段的 15～20 分钟，记录在工程外。

**练习起点**　沿用[上周工程](../week-04/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 4 ./before-w5`，成功后进入 `before-w5`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

面试官想看两个证据。第一，他自己启动项目后能看到什么？第二，如果两个数据库连接同时批准一张工单，怎么证明只有一个写入成功？这周先交付可重复的演示，再用真正的 PostgreSQL 行锁验证第四周的推断。

| 当天 | 任务 | 验收 |
|---|---|---|
| [D29](#d29) | 修复一个答非所问的案例 | 超出范围的问题不调模型 |
| [D30](#d30) | 固定交付版本 | 3 分钟脚本和一页交接记录 |
| [D31](#d31) | 在另一目录启动 Nuxt 生产构建 | 本机 HTTP 和 701 业务检查分别通过 |
| [D32](#d32) | 两个独立数据库会话同时确认 | 观察到真实阻塞，提交后有一张工单 |
| [D33](#d33) | 补面试短板，或选做 MCP | 能说清直调与协议的边界 |
| [D34](#d34) | 复测、录制与求职复盘 | 失败条件与修复证据成对保存 |
| [D35](#d35) | 休息 | 不补课 |

## 开始前 · 三组实验分开运行

先执行 `node --test tests/*.test.mjs`。第四周完成版应通过 51 项，已保存 D29 新文件的版本应通过 54 项。下表两项独立实验都要保留根依赖。

| 目录 | 用途 | 从零开始时 |
|---|---|---|
| 项目根目录 | Nuxt、脚本模型与 PGlite | 沿用第四周依赖 |
| labs/pg | D32 双会话 | 单独安装，运行时只连接本机临时实例 |
| labs/mcp | D33～34 选修 | 单独安装，跳过不影响前面练习 |

本周只做本机部署，不暴露公网端口。录屏由你实际操作录制，示例输出用来核对。真实设备、云模型和生产库都不参与。

**先确认进程和数据的位置。** 浏览器连 Nuxt 服务。ship 脚本还会另开一个临时内存库。并发实验启动独立 PostgreSQL 实例。MCP 客户端则通过标准输入输出和本机子进程交换协议消息。它们会用同样的虚构设备号，却不会自动共享刚才那一笔工单。

两个独立实验的锁文件也有 Markdown 附录，分别是 [PostgreSQL](../locks/pg.md) 和 [MCP](../locks/mcp.md)。手写路线用各自的 npm install 生成锁即可。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D29](#d29)　`server/agent/lookup.ts`、`tests/lookup.test.mjs`
- [D31](#d31)　`server/api/health.get.ts`、`tests/ship.mjs`
- [D32](#d32)　`labs/pg/package.json`、`labs/pg/local.mjs`、`labs/pg/race.mjs`
- [D33](#d33)　`labs/mcp/package.json`、`labs/mcp/server.mjs`
- [D34](#d34)　`labs/mcp/client.mjs`

<a id="d29"></a>

## D29 · 引用真的存在，为什么回答还是错的？

### 正确引用为什么仍会误导用户

先分开看三个判断。资料是否属于当前用户？条款是否涉及 E17？条款有没有给出用户需要的价格？对于“E17 维修费是多少”，第三周检索的前两问都可以回答“是”，第三问却缺依据。

给演示入口加一道**意图范围**检查，先限制应用愿意处理的问题，再进入检索。好处是超范围问题零次模型调用，代价是合法改写也可能被拒。它适合任务固定、必须说清能力边界的演示。评价这道检查时，同时保留一条被正确挡住的问题和一条应该放行的问题。

从输入到检索只做一次规范化。`E 17` 与 `e17` 在本练习应识别为同一码。若第一道检查用去掉空格的文本，后续检索却读取原问，会出现入口接受、检索拒绝的矛盾。

回看[第三周 D18](../week-03/README.md#d18)。问“E17 维修费是多少？”检索命中 E17，引用里却只有采集数据过期和复核要求。前三周的引文核验只能证明文字确实来自手册。今天把产品范围收窄到可验收的“查询 E17 手册定义”，其余问题转人工。

**先写反例**　先跳到下方 `tests/lookup.test.mjs`，只抄到第一项测试结束，暂时略过导入 `lookup` 的那一行。运行 `node --test tests/lookup.test.mjs`。这一项通过说明手册编号正确、原文没有价格，旧入口仍然给出了引文。

再保存下面的 `lookup.ts` 和完整测试文件，重跑同一命令。三项都通过后，找出哪一个测试用 `assert.fail` 证明超范围问题连模型都没有调用。

#### 写入 `server/agent/lookup.ts`

~~~ts
import { review } from './review.ts'

type ReviewArgs = Parameters<typeof review>

export async function lookup(
  db: ReviewArgs[0], session: ReviewArgs[1], device: string,
  question: string, next: ReviewArgs[4], options: ReviewArgs[5] = {},
) {
  if (!session) throw new Error('NO_SESSION')
  const normalized = question.trim().toUpperCase().replace(/[?？。]$/, '').replace(/\s+/g, '')
  // 演示入口只支持查询手册原文，未识别的说法交给人判断。
  if (!/^(请)?(核对|查询|查看)?E17(是什么|是什么意思|的手册原文|的含义)$/.test(normalized))
    return { kind: 'handoff' as const, reason: 'OUT_OF_SCOPE' }
  const evidence = await review(db, session, device, normalized, next, options)
  return { kind: 'citation' as const, evidence }
}
~~~

#### 写入 `tests/lookup.test.mjs`

~~~js
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { openLab, scripted } from './lab.mjs'
import { review } from '../server/agent/review.ts'
import { lookup } from '../server/agent/lookup.ts'

const db = await openLab()
after(() => db.close())
const a = { site: 'A' }
const device = 'INV-001'
const question = 'E17 维修费是多少？'

test('复现：告警码命中，但引用没有维修费', async () => {
  const hit = await review(db, a, device, question, scripted)
  assert.equal(hit.citation, 'PV-A-v2-E17')
  assert.doesNotMatch(hit.quote, /维修费/)
})
test('演示入口对超范围问题转人工，模型零调用', async () => {
  const never = async () => assert.fail('不该进入模型')
  for (const q of [question, 'E17 能直接关闭吗', 'E17 是什么，费用呢？', 'E18 是什么？']) {
    assert.deepEqual(await lookup(db, a, device, q, never), { kind: 'handoff', reason: 'OUT_OF_SCOPE' })
  }
})
test('允许的手册问题仍有引用，站点隔离仍有效', async () => {
  const result = await lookup(db, a, device, ' 请核对 e17 的手册原文？ ', scripted)
  assert.equal(result.kind, 'citation')
  assert.equal(result.evidence.alarmId, 701)
  const spaced = await lookup(db, a, device, 'E 17 是什么？', scripted)
  assert.deepEqual(spaced, await lookup(db, a, device, 'E17是什么', scripted))
  await assert.rejects(lookup(db, { site: 'B' }, device, 'E17 是什么？', scripted), /FORBIDDEN/)
  await assert.rejects(lookup(db, null, device, question, scripted), /NO_SESSION/)
})
~~~

```powershell
node --test tests/lookup.test.mjs
```

1. 把“E17 是什么，费用呢？”误放进允许范围，观察测试替身怎样让用例失败。恢复后再试不同空白和大小写。把传给 review 的 normalized 暂时改回 question，用 `E 17 是什么？` 复现入口接受而检索报 NO_MATCH 的问题。入口和检索应使用同一份规范化文本。
2. 问“这个告警什么意思？”也会被转交。记录这个入口损失了哪些合理问法。它适合受控演示，不具备开放域意图识别能力。
3. `review` 保留给原练习，本周的交付检查走 `lookup`。入口先确认身份存在，访问具体设备时仍由服务端按站点授权。

**求职复盘**　把首月岗位按 AI应用、FDE、AI前端、企业全栈分组，行业只作补充。记录投递数、有效沟通、技术面、固定薪资符合情况和最常被追问的知识点。没有得到薪资信息就填待确认。

<a id="d30"></a>

## D30 · 冻结一个能交给别人的版本

### 交付版本包含哪些东西

代码决定要做的事，依赖锁文件决定具体安装哪些版本，运行配置决定接模拟还是真实服务，样本决定应该得到什么。只保存一段成功视频无法重放这四项条件。下面先固定最小清单，再录一次正常和一次拒绝。

**手写路线的记录命令**　在工程根目录执行 `node --version`、`npm --version` 和 `npm ls --depth=0`。记录这三条输出、当前进度 D30、模拟模式和实际跑过的命令。等 D31～34 的文件也写完，再做本周最终归档。

选读 [TS 19](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第19章-部署与上线.md) 的部署准备。先跑回归和构建，再记下版本。如果使用 Git，在你的练习工程记录当前提交号和未提交改动。用对照包时保存文件名和本机计算的 SHA256，后续比较用同一份包。只有使用 ZIP 时才需要下面这条命令，在 ZIP 所在目录执行。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\week-05.zip
```

把下面的表作为演示记录首页。每次重新打包都要重跑检查。

| 要交接什么 | 示例或待填 |
|---|---|
| 环境与版本 | 填 node -v、npm -v、提交号或包摘要 |
| 基础验证 | npm ci → 全量测试 → lint → typecheck → build |
| 模型 | 默认 mock 或脚本。可选真实调用沿用第三周 NUXT_AI_KEY、NUXT_AI_MODEL 和 --live，本周不需要 |
| 本机地址 | 127.0.0.1:3105，服务端只监听回环地址 |
| 样例 | week4.mjs 固定查询 INV-001 的 E17。输入 701 确认，核对 PV-A-v2-E17 和 WO-701。另起进程输入 no 驳回 |
| 实测结果 | 分开写 HTTP 检查、内存库重放、PostgreSQL 锁等待、MCP |
| 未覆盖 | 生产鉴权、真实模型质量、跨服务写入、真实流量、线上持久化 |

**录屏分镜**　0～30 秒说明用户问题与虚构资料。30～110 秒演示查询、引文与版本。110～160 秒演示拒绝或重复确认。160～180 秒说明个人实现范围。先用第四周 `node tests/week4.mjs` 录一遍，D34 再补上新证据。

**求职决策**　若还没有合适技术面，今天开始扩大苏州 SaaS、系统集成、企业数字化岗位和特别匹配的上海机会，保持固定月薪 20K 及以上的目标。岗位反馈优先于增加框架。

<a id="fde"></a>

### FDE 交付练习 · 试点与退出

把本次录屏当作一次模拟试点汇报。业务主管只关心为什么值得试、怎么判断失败、出问题谁处理。用 30 秒讲原流程，80 秒展示正常路径，50 秒演示一次拒绝或恢复，20 秒说明个人贡献和未测部分。

写一份本机部署到客户试用之间的差距清单。列出身份源、只读数据、工单测试环境、网络连通性、日志去向、可停用入口及各自负责人。D31 把本机通过项标为“本地”，没有客户授权和环境的留作“待验证”。

**过关**　写清暂停条件与恢复条件。例如出现越权立即停试，权限负责人复查，开发补回归，由主管核验后才恢复。不要把本机构建成功写成客户上线。

<a id="d31"></a>

## D31 · 不开开发服务器，交付检查还能通过吗？

### 开发服务、构建产物和健康检查

`npm run dev` 方便边改边看。`npm run build` 把应用编译成部署目录，`node .output/server/index.mjs` 才是在运行这份产物。改过源代码却没重新构建时，生产进程仍可能表现得像旧版。端口是监听地址的一部分，客户端和服务端必须对上。

| 看到的结果 | 可以确定 | 还需要另测 |
|---|---|---|
| health 报 ok | 进程可接收该请求 | 模型额度、数据库是否正常 |
| M1 返回 R1 | 第一周模拟问答可用 | 701 的审批逻辑 |
| LOCAL PASS | 脚本进程中审批与重放成功 | 浏览器直接写入真实工单 |

先猜想一个反例。如果路由拼错，HTTP 会失败。如果只改坏审批 SQL，进程仍能响应健康请求。拆成两条结果才能知道先查哪一边。

本周选本机生产构建。健康接口只报告服务名、存活状态和是否处于模拟模式，不输出密钥或完整环境。它回答“这个进程能接请求吗？”数据库和模型是否可用还要单独验证。

#### 写入 `server/api/health.get.ts`

~~~ts
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { ok: true, service: 'opsmind', mock: useRuntimeConfig(event).aiMode === 'mock' }
})
~~~

#### 写入 `tests/ship.mjs`

~~~js
import assert from 'node:assert/strict'
import { desk, operator, reviewer, target } from './desks.mjs'
import { scripted } from './lab.mjs'
import { lookup } from '../server/agent/lookup.ts'
import { createDraft, change, findOrder } from '../server/agent/workflow.ts'

const port = Number(process.argv[2] ?? 3105)
assert.ok(Number.isInteger(port) && port > 0 && port < 65536)
const base = 'http://127.0.0.1:' + port
async function getJson(path, init = {}) {
  const response = await fetch(base + path, { ...init, redirect: 'error', signal: AbortSignal.timeout(8000) })
  assert.equal(response.status, 200, path)
  return response.json()
}
assert.deepEqual(await getJson('/api/health'), { ok: true, service: 'opsmind', mock: true })
const web = await getJson('/api/ai/chat', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ deviceId: 'M1', question: 'M1 的 E17 表示什么？' }),
})
assert.equal(web.mode, 'mock')
assert.equal(web.evidenceId, 'R1')
console.log('HTTP PASS: health, M1, R1')

const db = await desk()
try {
  const result = await lookup(db, operator, 'INV-001', 'E17 是什么？', scripted)
  assert.equal(result.kind, 'citation')
  assert.equal(result.evidence.citation, 'PV-A-v2-E17')
  const draft = await createDraft(db, operator, result.evidence)
  const submitted = await change(db, operator, target(draft.version), 'submit')
  const key = target(submitted.version)
  const first = await change(db, reviewer, key, 'confirm')
  const replay = await change(db, reviewer, key, 'confirm')
  assert.equal(first.replay, false)
  assert.equal(replay.replay, true)
  assert.equal(replay.orderId, first.orderId)
  assert.equal(await findOrder(db, reviewer, 701), 'WO-701')
  const { rows } = await db.query('SELECT count(*)::int AS n FROM solar.orders WHERE alarm_id=701')
  assert.equal(rows[0].n, 1)
  console.log('LOCAL PASS: 701 → PV-A-v2-E17 → WO-701 × 1')
}
finally {
  await db.close()
}
~~~

### A. 从干净目录构建

另找一个空目录，放入自己完成的源码和锁文件。自动复现到 D31 时也可以在仓库根目录运行 `node Tutorials/from-markdown.mjs D31 ./demo-d31`，再进入 demo-d31。不要复制 node_modules、.nuxt、.output 或 .env。进入内层项目目录后逐条运行，任一失败先停止排查。根目录 `npm test` 仍只测第一周，完整回归要用下面的通配命令。

```powershell
if (Test-Path -LiteralPath package-lock.json) {
  npm ci
} else {
  npm install
}
if ($LASTEXITCODE -ne 0) { throw '根依赖安装失败，请先检查网络和安装日志' }
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
$env:NITRO_HOST = '127.0.0.1'
$env:NITRO_PORT = '3105'
$env:NUXT_AI_MODE = 'mock'
node .output/server/index.mjs
```

### B. 在第二个终端检查

保持第一个终端运行。第二个终端也进入同一项目目录。端口冲突时，换一个空闲端口并同步修改两边命令。

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:3105/api/health'
node tests/ship.mjs 3105
```

终端一的全量测试应通过 54 项。终端二先核对健康响应中的 `ok` 和 `mock` 都为 true，再看 `ship.mjs` 的两行输出。

```text
HTTP PASS: health, M1, R1
LOCAL PASS: 701 → PV-A-v2-E17 → WO-701 × 1
```

第一行通过 HTTP 访问构建产物里的健康接口和第一周问答。第二行在检查脚本自己的内存库中调用服务函数，模拟审核人确认两次。它不能证明浏览器已经接入审批。要亲自选择确认或驳回，继续使用 `node tests/week4.mjs`。

**故障练习**　用 Ctrl+C 关闭第一个终端的服务，再执行检查。此时应在 HTTP 阶段失败。如果服务能访问却没有第二行，优先检查本机的 SQL 样例文件和第四周服务逻辑。演示完关闭本机进程。

<a id="d32"></a>

## D32 · 证明两个会话确实发生过竞争

### 为什么 Promise.all 不能自动证明并发正确

JavaScript 同时发起两个 Promise，数据库驱动仍可能把它们排进同一个连接。要证明第二个事务等待了第一把锁，需要独立连接、可区分的会话标识和可观察的等待证据。

把审批想成两位柜员各拿一张同一业务的请求。A 已经改好记录但尚未提交，B 的查询碰到这把行锁。B 继续执行前必须重新看实际状态。若 A 已提交，B 应取回同一张单。若 A 回滚，B 才有机会完成原本尚未成功的操作。下面只演示前一种路径。

结果要看两层。数据库事实是仅一张工单和一条审批记录。业务事实是两次调用都返回同一单号，第二次明确标记 replay。错误码 23505 另外验证唯一约束，不等于第二次正常请求必须报错。

选读 [TS 17 §17.1](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第17章-可靠性与成本工程.md)。第四周的两次提交按顺序执行。这次要让 A 已经写入、尚未提交，B 就发起相同请求。在 A 里查 `pg_blocking_pids`，只有看到 B 正在等 A，才算复现了竞争。

```text
会话 A   BEGIN → 锁定并写入 → 查到 B 正在等待 → COMMIT
会话 B                 BEGIN → 等待同一行 ──────→ 读到已创建 → 返回原单
```

**先猜一个死等问题**　为什么不能在 A 的事务回调内 await B 的最终结果？因为 B 要等 A 提交，而 A 要等回调返回才提交。正确做法是启动 B 的 Promise，先在 A 里观察阻塞，退出回调后再等待 B。

### A. 单独准备数据库实验

回到持续学习的工程根目录。若刚才用 `demo-d31` 验收，那个副本只到 D31，还没有本节文件。手写时先建 `labs/pg`，依次保存本节三个文件。安装和运行命令都在工程根目录执行。

**区分两个 A、B**　这里的 A、B 指数据库连接，两边都用 A 站的同一位审核人确认 701 的待审 v2。若把第二个连接当成 B 站身份，测到的会是跨站拒绝。

#### 写入 `labs/pg/package.json`

~~~json
{"name":"opsmind-lab","version":"1.0.0","private":true,"type":"module","dependencies":{"postgres":"3.4.11"},"optionalDependencies":{"@embedded-postgres/windows-x64":"17.12.0-beta.19"}}
~~~

Windows x64 的实验包带可选的 PostgreSQL 二进制依赖，安装时需要允许 optional 依赖。脚本也支持把环境变量 `LAB_PG_BIN` 指到自己信任的 PostgreSQL bin 目录，需要其中的 initdb、pg_ctl 和 postgres。使用普通用户运行。脚本不用已有连接字符串，不依赖系统常驻服务。

#### 写入 `labs/pg/local.mjs`

~~~js
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, appendFile, writeFile, unlink, rm, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:net'
import { once } from 'node:events'
import postgres from 'postgres'

export async function withPostgres(experiment) {
  const binary = process.env.LAB_PG_BIN || fileURLToPath(
    new URL('./node_modules/@embedded-postgres/windows-x64/native/bin/', import.meta.url))
  const host = '127.0.0.1'
  const probe = createServer()
  probe.listen(0, host)
  await once(probe, 'listening')
  const port = probe.address().port
  await new Promise(resolve => probe.close(resolve))

  const root = await realpath(tmpdir())
  const dir = await mkdtemp(join(root, 'opsmind-pg-'))
  const data = join(dir, 'data')
  const pw = join(dir, 'pw')
  const password = randomUUID()
  function run(tool, ...args) {
    const file = process.platform === 'win32' ? tool + '.exe' : tool
    execFileSync(join(binary, file), args, { windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'] })
  }
  const connections = []
  let starting = false
  let running = false
  try {
    await writeFile(pw, password + '\n', { mode: 0o600 })
    try {
      run('initdb', '-D', data, '-U', 'lab', '--pwfile=' + pw, '--auth=scram-sha-256', '--no-locale', '-E', 'UTF8')
    }
    finally {
      await unlink(pw)
    }
    await appendFile(join(data, 'postgresql.conf'), "\nunix_socket_directories = ''\n")
    starting = true
    run('pg_ctl', '-D', data, '-l', join(dir, 'server.log'), '-o',
      '-h 127.0.0.1 -p ' + port, '-w', 'start')
    running = true
    for (let n = 0; n < 2; n++) {
      connections.push(postgres({
        host, port, user: 'lab', password, database: 'postgres',
        max: 1, connect_timeout: 5, connection: { statement_timeout: 15000 },
      }))
    }
    return await experiment(...connections)
  }
  finally {
    try {
      await Promise.all(connections.map(sql => sql.end({ timeout: 2 })))
    }
    finally {
      if (running) run('pg_ctl', '-D', data, '-m', 'fast', '-w', 'stop')
      if (starting && !running) console.error('启动状态未确认，请检查临时目录', dir)
      else if (dirname(dir) === root && basename(dir).startsWith('opsmind-pg-') && await realpath(dir) === dir)
        await rm(dir, { recursive: true, maxRetries: 3 })
    }
  }
}
~~~

启动脚本选用回环地址上的空闲端口、临时目录和一次性密码。只在确认停止后清理本次新建的实例。若启动状态不明会留下目录供你查看 server.log。先检查端口、二进制和权限，不要在已有业务数据目录执行初始化。Windows 环境下路径和引号容易影响 pg_ctl，脚本将空套接字目录写到临时配置中。

### B. 复用业务代码，不复制确认逻辑

`postgres` 驱动返回行数组，第四周的代码读取 `result.rows`。适配器只转换返回形状和事务入口。SQL 来自受控的本地文件，运行时业务值通过参数传入。A 使用已有事务，B 使用独立连接自己的事务。两个客户端都限制为一个连接，避免观察到不同后端。

#### 写入 `labs/pg/race.mjs`

~~~js
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { withPostgres } from './local.mjs'
import { change, createDraft } from '../../server/agent/workflow.ts'
import { operator, reviewer, target } from '../../tests/desks.mjs'

function client(tx) {
  return { query: async (text, args) => ({ rows: await tx.unsafe(text, args) }) }
}
function db(sql) {
  return { transaction: fn => sql.begin(tx => fn(client(tx))) }
}

await withPostgres(async (a, b) => {
  for (const file of ['solar-701.sql', 'workflow.sql']) {
    const script = await readFile(new URL('../../tests/' + file, import.meta.url), 'utf8')
    await a.unsafe(script).simple()
  }
  const proof = { alarmId: 701, citation: 'PV-A-v2-E17', quote: '采集数据过期，核对最近采集时间并交运维复核。' }
  await createDraft(db(a), operator, proof)
  const submitted = await change(db(a), operator, target(1), 'submit')
  const request = target(submitted.version)
  const [{ pid: pidB }] = await b`SELECT pg_backend_pid() AS pid`
  let second
  let blocked = false
  const first = await a.begin(async tx => {
    const [{ pid: pidA }] = await tx`SELECT pg_backend_pid() AS pid`
    assert.notEqual(pidA, pidB)
    const current = { transaction: fn => fn(client(tx)) }
    const saved = await change(current, reviewer, request, 'confirm')
    // 此时 A 已写入，还没有离开事务回调，B 将请求相同的行。
    second = change(db(b), reviewer, request, 'confirm').then(value => ({ value }), error => ({ error }))
    for (let n = 0; n < 100; n++) {
      const [row] = await tx`SELECT ${pidA}::int = ANY(pg_blocking_pids(${pidB}::int)) AS waiting`
      if (row.waiting) {
        blocked = true
        break
      }
      await delay(25)
    }
    console.log({ pidA, pidB, blocked })
    return saved
  })
  // 只有 A 提交之后才等待 B 的结果。
  const outcome = await second
  if (outcome.error) throw outcome.error
  const replay = outcome.value
  const [final] = await a`SELECT
    (SELECT count(*)::int FROM solar.orders WHERE alarm_id=701) AS orders,
    (SELECT count(*)::int FROM solar.decisions WHERE alarm_id=701) AS decisions,
    state, version FROM solar.drafts WHERE alarm_id=701`
  console.log({ first, replay, final })
  assert.ok(blocked, '没有观察到真实锁等待')
  assert.equal(first.orderId, 'WO-701')
  assert.equal(first.replay, false)
  assert.equal(replay.orderId, first.orderId)
  assert.equal(replay.replay, true)
  assert.deepEqual({ ...final }, { orders: 1, decisions: 1, state: 'created', version: 3 })
  await assert.rejects(a`INSERT INTO solar.orders (id,alarm_id,status) VALUES ('T2',701,'重复')`, { code: '23505' })
  console.log('PASS 2 sessions · 1 order · 1 decision · 23505')
})
~~~

```powershell
if (Test-Path -LiteralPath labs/pg/package-lock.json) {
  npm ci --prefix labs/pg --ignore-scripts
} else {
  npm install --prefix labs/pg --ignore-scripts
}
if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL 依赖安装失败' }
node labs/pg/race.mjs
```

先看末行是否出现 `PASS 2 sessions · 1 order · 1 decision · 23505`，再回看下面四项。PID 每次不同，不要把它写死在测试里。

| 证据 | 正常结果 | 少了它意味着什么 |
|---|---|---|
| 两个后端 | pidA 与 pidB 不同 | 可能只在同一连接里串行 |
| 锁等待 | blocked 为 true | 两次先后成功不足以证明竞争发生 |
| 业务返回值 | 首次 replay=false，第二次 true，均为 WO-701 | 需要分清原写入和重放 |
| 数据库终态 | 1 张单、1 条决定、created v3，强行再插入触发 23505 | 仅看页面无法验证持久层约束 |

实验固定同一审核人、同一待审版本和同一告警，采用新实例的默认隔离级别。两人分别作出相反决定是另一项实验，不能从本例推断。观察不到等待时保留失败结果，不要删除断言。若缺少本机 PostgreSQL 工具，先完成其余练习，单独标记 D32 未测。

<a id="d33"></a>

## D33 · 用岗位反馈决定是否做 MCP

### MCP 在本实验中多做了什么

直接调用时，一个函数传入设备号，返回 JavaScript 数组。换成 MCP 后，客户端先了解服务暴露了哪些工具以及需要什么输入，再通过协议发出请求。服务端解析请求，仍由原来的只读函数完成业务检查。

```text
客户端 → 列出工具 → 读取名称和参数结构
客户端 → 请求工具 → 服务端固定会话 → 原查询函数 → 序列化结果
```

`stdio` 表示用子进程的标准输入和输出传输消息。把普通调试文本写入 stdout 可能混进协议，所以普通日志走 stderr。把功能包装成工具不会自动产生站点授权，也不必让模型拥有数据库凭据。

**主任务**　选最近两次技术面重复出现的弱项。例如，关掉代码后画出 D32 两个事务的时序，用三分钟解释行锁、唯一约束和业务重放各解决什么问题。自己改一个条件，预测失败，再跑实验。若跳过 MCP，直接做 [D34](#d34) 的复盘，不需要安装 `labs/mcp` 依赖。

**选修**　有目标岗位要求 MCP 时，读 [TS 09 §9.1、9.2、9.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第09章-MCP协议.md)。今天只暴露一个只读查询。服务端持有 A 站测试身份，工具输入只能有 deviceId。使用本机 stdio，不开放网络端口。为保证本套示例可复现，独立实验固定使用下面的 SDK 版本，外部课程若采用不同版本，按本页的导入和测试运行。

#### 写入 `labs/mcp/package.json`

~~~json
{"name":"opsmind-lab","version":"1.0.0","private":true,"type":"module","dependencies":{"@modelcontextprotocol/sdk":"1.32.1","zod":"4.6.7"}}
~~~

#### 写入 `labs/mcp/server.mjs`

~~~js
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { listAlarms } from '../../server/agent/alarms.ts'
import { openLab } from '../../tests/lab.mjs'

const db = await openLab()
const server = new McpServer({ name: 'solar-readonly', version: '1.0.0' })
server.registerTool('listUnassignedAlarms', {
  description: '本机练习，仅查 A 站未建单告警',
  inputSchema: z.strictObject({ deviceId: z.string().regex(/^INV-[0-9]{3}$/) }),
}, async ({ deviceId }) => {
  try {
    const rows = await listAlarms(db, { site: 'A' }, deviceId)
    return { content: [{ type: 'text', text: JSON.stringify(rows) }] }
  }
  catch (error) {
    if (error.message !== 'FORBIDDEN') throw error
    return { isError: true, content: [{ type: 'text', text: 'FORBIDDEN' }] }
  }
})
process.stdin.once('end', () => { void db.close() })
await server.connect(new StdioServerTransport())
~~~

保存 `labs/mcp` 下的两个文件后，在工程根目录检查 `labs/mcp/package-lock.json`。有锁文件执行 `npm ci --prefix labs/mcp --ignore-scripts`，没有则执行 `npm install --prefix labs/mcp --ignore-scripts`。保留根依赖，服务端还会通过 `tests/lab.mjs` 加载 PGlite。stdout 用于协议消息，需要调试时写 stderr。客户端会启动这个进程，不用手动在另一窗口打开它。

<a id="d34"></a>

## D34 · 直调与 MCP 的结果一致吗？

### 用同一份输入验证适配层

对照实验应只改变调用方式。直调与 MCP 分别使用相同的虚构库、A 站身份和设备输入。先核对可见数据，再核对空列表、越权与额外参数。两边若都返回空数组，仍要追问它是合法空结果，还是适配层吞掉了拒绝错误。

没选 MCP 的同学用前两小时复测本周最薄弱的一项，写下旧结果、修改和新结果。选做 MCP 时新增客户端，观察实际工具列表和每个设备的结果。

#### 写入 `labs/mcp/client.mjs`

~~~js
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { openLab } from '../../tests/lab.mjs'
import { listAlarms } from '../../server/agent/alarms.ts'

const client = new Client({ name: 'solar-check', version: '1.0.0' })
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL('./server.mjs', import.meta.url))],
})
const db = await openLab()
try {
  await client.connect(transport)
  const names = (await client.listTools()).tools.map(t => t.name)
  assert.deepEqual(names, ['listUnassignedAlarms'])
  console.log('tools', names)
  const invoke = args => client.callTool({ name: names[0], arguments: args })
  const direct = device => listAlarms(db, { site: 'A' }, device)
  for (const deviceId of ['INV-001', 'INV-002']) {
    const result = await invoke({ deviceId })
    assert.ok(!result.isError)
    const rows = JSON.parse(result.content[0].text)
    assert.deepEqual(rows, await direct(deviceId))
    console.log(deviceId, rows.map(r => r.id))
  }
  await assert.rejects(direct('INV-003'), /FORBIDDEN/)
  const denied = await invoke({ deviceId: 'INV-003' })
  assert.equal(denied.isError, true)
  assert.equal(denied.content[0].text, 'FORBIDDEN')
  assert.equal((await invoke({ deviceId: 'INV-001', site: 'B' })).isError, true)
  console.log('PASS: FORBIDDEN, extra site rejected')
}
finally {
  await client.close()
  await db.close()
}
~~~

```powershell
node labs/mcp/client.mjs
```

预期只发现 listUnassignedAlarms，INV-001 返回 701，INV-002 返回空列表。A 站查询 INV-003 得到拒绝，额外传 site 也会被拒绝。直调和 MCP 进程各自初始化相同的虚构数据，比较的是行为，不代表二者共享内存或真实用户身份。

**后两小时**　复核视频和交接表，删掉没有运行依据的表述。用一次模拟面试，讲清什么时候普通函数已经足够，什么时候外部客户端需要统一发现和调用。保留半天机动。

<a id="d35"></a>

## D35 · 休息

留好能运行的源码、锁文件、三分钟演示和实测表。[第六周](../week-06/README.md)将对同一条查询设置总预算，并用告警数据练习统计、分页和执行计划。
