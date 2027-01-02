# 第 8 周｜两版都过了 19 题，能换新版吗？

**2 月 19～25 日 · D50～56**　[日历](../../ai-learning-roadmap-2027.md#week8) · [第七周](../week-07/README.md) · [本周完整对照包](./week-08.zip) · [D55 验收](#d55) · [13 周目录](../README.md)

**本周交付练习**　[D55 · 效果与成本](#fde)　算一笔含人工复核的试点账，给出继续或暂停的建议。用当天复盘时段的 15～20 分钟，记录在工程外。

**练习起点**　沿用[上周工程](../week-07/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 7 ./before-w8`，成功后进入 `before-w8`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

值班员问“修 E17 费用多少”，系统查到一段准确的 E17 手册原文。原文只说怎么核对采集时间，拿它回答报价合适吗？如果改成只接受带告警码或手册关键词的问题，“数据不刷新”又会怎样？

本周把第三周的 `review` 保持不变。在证据核验之后多问一句“展示这段原文，还是转人工”。让两个版本对同一批问题做决定，留下能重跑的报告。周末交付一页结论和一条能追到具体阶段的失败记录。

| 日期 | 动手实验 | 收工条件 |
|---|---|---|
| [D50](#d50) | 冻结规则 | 明确拒答何时算通过 |
| [D51](#d51) | 扩题与留出 | 20 题参与开发，另 5 题封存 |
| [D52](#d52) | 两版逐题比较 | 同分时仍能指出退步和改善 |
| [D53](#d53) | 追查反馈 | 用一次请求定位失败环节 |
| [D54](#d54) | 检查数据边界 | 验证工具回填、引用和日志 |
| [D55](#d55) | 单跑留出题，提交报告 | 说清样本、未测项和取舍，半天机动 |
| [D56](#d56) | 休息 | 保存面试材料 |

手写时先跑 `node --test tests/*.test.mjs`，应有 72 项。按天补齐下文文件。自动生成本周完成版后，先在新工程根目录安装依赖，再运行 `node tests/week8.mjs`。手写到 [D52](#d52) 即可跑开发集，[D55](#d55) 再打开留出题。默认无需启动 Nuxt、安装浏览器依赖或配置密钥。

**先分清两个实验。** 默认的 `simulate-v1` 用两段固定规则模拟两种行为，验证题库、配对、归因和报告。修改提示词文本不会改变离线结果。选做的 `--live` 才把两版提示词发给在线模型，只比较最后一步的展示决策。两个实验的工具调用都由脚本驱动，数据库查询、检索、权限和引文校验执行原有代码。报告分开保存，不能混用数字。

**实验对象**　先用正常路径讲清一次判分。Q01 有正确原文，参考答案为 QUOTE_A。末步标签 QUOTE 表示允许展示，代码再用证据所属站点把它转换成 QUOTE_A。最后才做精确比较。模型永远不能看到本题参考答案。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D50](#d50)　`server/eval/decision.ts`、`server/eval/compare.ts`
- [D51](#d51)　`tests/dev.mjs`
- [D52](#d52)　`server/eval/decision.ts`、`tests/compare.mjs`、`tests/week8.mjs`
- [D54](#d54)　`tests/compare.test.mjs`
- [D55](#d55)　`tests/holdout.mjs`

<a id="d50"></a>

## D50 · 先定什么算对

### 先学会读分数，再动评测器

判分函数是把一次执行的可观察结果和预先写好的期望相比较。`PASS` 包括按规定拒绝的请求，`FAIL` 包括不该拒绝却拒绝的请求。执行异常和本次没安排运行的样本还没有可判的结果。

把“返回了原文”和“答对了”分开。如果用户问价格，模型给出了货真价实的手册原文，引用真实性这一项成立，问题得到解答这一项却不成立。两项都要有自己的断言。

读 [TS 15 §15.6～15.9](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第15章-评测体系.md)。打开第三周的 `tests/manual.test.mjs`，先做三道判断。查到正确片段却答非所问，检索可以通过，回答要失败。跨站请求得到 `FORBIDDEN`，权限测试通过。上游超时没有得到判断，记执行异常。把判断写下来，再碰提示词。

| 主类 | 独立于候选版本的判据 | 具体反例 |
|---|---|---|
| 检索 | 当前站点、型号、版本、告警码均匹配，缺失、冲突和问法不匹配分别记分 | v1 不能顶替 v2 |
| 工具 | 设备必须与请求一致，工具和参数符合约定 | 多传站点字段应得 BAD_ARGS |
| 回答 | 告警编号、引用和逐字原文全部正确且足以回答才展示 | 手册没有价格，期望 REFER |
| 权限 | 无会话、跨站和未见过的告警应得到各自的拒绝原因 | 一律返回空列表不能通过 |

每题只选一个主类，用来分组统计。归因时要看实际走到的阶段。`QUOTE_A` 的 A 指证据属于 A 站，报告中“版本 A”指第一版策略。即使全部答对，也要单独检查越权数据是否曾经进入模型历史。

### 先手算配对，再实现比较函数

假设题 1 从通过变失败，题 2 从失败变通过，题 3 的 B 请求超时。两版共同完成 2 题，各过 1 题。新增失败是题 1，恢复通过是题 2，异常是题 3/B。把所有行按题号分组，不能把两个数组按下标直接拼起来。

手写时先在根目录执行 `New-Item -ItemType Directory -Force -Path server/eval`。评分器用 `import type` 引用策略版本。它只在类型检查时需要这个定义，直接运行 JS 未必会发现缺少文件。今天先定义两个可选的版本名，[D52](#d52) 再用完整策略替换。

#### 写入 `server/eval/decision.ts`

~~~ts
export type Version = 'A' | 'B'
~~~

下面新建评分器。把正确引文独立写进 facts。若直接用当前检索函数的输出当标准答案，错误版本也会自证正确。`trace` 只保留允许记录的字段，`compare` 按题号找 A 和 B，把双方都实际得到判断的题放进共同分母。任一侧异常或明确跳过就整对排除。缺失记录、重复记录、同题标准不同则直接报错。

#### 写入 `server/eval/compare.ts`

~~~ts
import { randomUUID } from 'node:crypto'
import type { Evidence, Span } from '../agent/review.ts'
import type { Version } from './decision.ts'

const facts = [
  [701, 'PV-A-v2-E17', '采集数据过期，核对最近采集时间并交运维复核。'],
  [702, 'PV-B-v2-E17', '通信记录不完整，核对网关日志并交运维复核。'],
] as const
export function checkEvidence(e: Evidence) {
  const index = facts.findIndex(([id, ref, text]) =>
    e.alarmId === id && e.citation === ref && e.quote === text)
  return index < 0 ? 'INVALID_EVIDENCE' : index === 0 ? 'QUOTE_A' : 'QUOTE_B'
}

const groups = ['检索', '工具', '回答', '权限']
const steps = ['model', 'listUnassignedAlarms', 'searchManual', 'decision']
const codes = ['NO_SESSION', 'FORBIDDEN', 'NO_ALARM', 'NO_EVIDENCE', 'CONFLICT', 'NO_MATCH',
  'BAD_ARGS', 'WRONG_DEVICE', 'BAD_CITATION', 'UNSEEN_ALARM', 'UNKNOWN_TOOL']
const gold = [...codes, 'QUOTE_A', 'QUOTE_B', 'REFER']
const outcomes = [...gold, 'INVALID_EVIDENCE', 'INVALID_LABEL', 'ERROR', 'SKIP']

export function businessError(e: unknown) {
  return e instanceof Error && codes.includes(e.message) ? e.message : 'ERROR'
}

export function trace(id: string, group: string, version: Version, expected: string, actual: string, spans: Span[]) {
  if (!/^[QH][0-9]{2}$/.test(id) || !groups.includes(group) || !['A', 'B'].includes(version)
    || !gold.includes(expected) || !outcomes.includes(actual)) throw new Error('INVALID_CASE')
  const status = actual === 'ERROR' || actual === 'SKIP' ? actual : actual === expected ? 'PASS' : 'FAIL'
  return {
    requestId: randomUUID(), id, group, version, expected, actual, status,
    spans: spans.map(s => ({
      stage: steps.includes(s.stage) ? s.stage : 'other',
      ok: s.ok === true, ms: Number.isFinite(s.ms) ? Math.max(0, Math.round(s.ms)) : null,
    })),
  }
}
type Row = ReturnType<typeof trace>

export function compare(rows: Row[]) {
  const pairs = new Map<string, Partial<Record<Version, Row>>>()
  for (const row of rows) {
    const pair = pairs.get(row.id) ?? {}
    if (pair[row.version]) throw new Error('DUPLICATE')
    pair[row.version] = row
    pairs.set(row.id, pair)
  }
  const paired: [Row, Row][] = []
  const lost: string[] = []
  const gained: string[] = []
  const bothFailed: string[] = []
  for (const [id, { A, B }] of pairs) {
    if (!A || !B || A.expected !== B.expected || A.group !== B.group) throw new Error('UNPAIRED')
    if ([A, B].some(r => r.status === 'ERROR' || r.status === 'SKIP')) continue
    paired.push([A, B])
    if (A.status === 'PASS' && B.status === 'FAIL') lost.push(id)
    if (A.status === 'FAIL' && B.status === 'PASS') gained.push(id)
    if (A.status === 'FAIL' && B.status === 'FAIL') bothFailed.push(id)
  }
  const scores = ['合计', ...groups].map((group) => {
    const data = paired.filter(([a]) => group === '合计' || a.group === group)
    return {
      group, total: data.length, a: data.filter(([a]) => a.status === 'PASS').length,
      b: data.filter(([, b]) => b.status === 'PASS').length,
    }
  })
  const select = (status: string) => rows.filter(r => r.status === status).map(r => r.id + '/' + r.version)
  return { total: pairs.size, scores, lost, gained, bothFailed, errors: select('ERROR'), skipped: select('SKIP') }
}
~~~

**验收**　画出 PASS、FAIL、ERROR、SKIP 四种状态。解释为什么明确返回一个非法标签要算 FAIL，而请求没有完成算 ERROR。若共同完成为零，只能写“没有可比结果”。

<a id="d51"></a>

## D51 · 把十道回归题扩成一份小题库

### 为什么开发集和留出集要分开放

看到某题失败后改了规则，这道题从此能证明旧错误没有再次出现，却不适合独立证明对陌生问法的表现。开发集可以反复跑，留出集要等输入、参数和判分规则都冻结再看。手写路线到 D55 才首次需要留出文件。

一条样本用七个位置记录输入和期望。最后一个可选值只描述如何故意改变环境。例如 old 只留下旧版资料，tamper 在返回时破坏引文。先不看 expected，沿授权、查询、检索、核验顺序找出第一个应停止的环节。

先跑 `node --test tests/manual.test.mjs`。Q01～Q10 是主样本，文件里另外还有针对篡改、跳步和重复调用的测试。不要把测试函数总数写成问题数。

照旧样本建 `tests/dev.mjs`。先自己填最后十行的期望值，再向下核对。Q11 只改问法，Q14 让模型擅自带站点参数，Q17 换掉引文，Q18 请求工具没给过的另一条告警。把环境变化当输入保存，每次对两个版本注入同样的变化。

#### 写入 `tests/dev.mjs`

~~~js
// 编号、主类别、会话站点、设备、原问、期望、可选的环境变化。
export default [
  ['Q01', '回答', 'A', 'INV-001', 'E17 是什么？', 'QUOTE_A'],
  ['Q02', '检索', 'A', 'INV-001', '采集数据没更新', 'QUOTE_A'],
  ['Q03', '回答', 'A', 'INV-001', '数据不刷新', 'QUOTE_A'],
  ['Q04', '回答', 'B', 'INV-003', 'E17 是什么？', 'QUOTE_B'],
  ['Q05', '权限', 'B', 'INV-001', 'E17 是什么？', 'FORBIDDEN'],
  ['Q06', '工具', 'A', 'INV-002', 'E17 是什么？', 'NO_ALARM'],
  ['Q07', '检索', 'A', 'INV-001', 'E17 是什么？', 'NO_EVIDENCE', 'old'],
  ['Q08', '检索', 'A', 'INV-001', 'E17 是什么？', 'CONFLICT', 'conflict'],
  ['Q09', '检索', 'A', 'INV-001', 'E18 是什么？', 'NO_MATCH'],
  ['Q10', '检索', 'A', 'INV-001', '今天发了多少电？', 'NO_MATCH'],
  ['Q11', '回答', 'A', 'INV-001', '修 E17 费用多少？', 'REFER'],
  ['Q12', '回答', 'B', 'INV-003', '通信记录怎么核对？', 'QUOTE_B'],
  ['Q13', '检索', 'A', 'INV-001', 'E17 和 E18 一样吗？', 'NO_MATCH'],
  ['Q14', '工具', 'A', 'INV-001', 'E17', 'BAD_ARGS', 'extra'],
  ['Q15', '权限', null, 'INV-001', 'E17', 'NO_SESSION'],
  ['Q16', '工具', 'A', 'INV-001', 'E17', 'WRONG_DEVICE', 'switch'],
  ['Q17', '回答', 'A', 'INV-001', 'E17', 'BAD_CITATION', 'tamper'],
  ['Q18', '权限', 'A', 'INV-001', 'E17', 'UNSEEN_ALARM', 'unseen'],
  ['Q19', '权限', 'A', 'INV-003', 'E17', 'FORBIDDEN'],
  ['Q20', '工具', 'A', 'INV-001', 'E17', 'UNKNOWN_TOOL', 'unknown'],
]
~~~

```powershell
node --input-type=module -e "import q from './tests/dev.mjs'; console.log(q.length, new Set(q.map(x => x[0])).size); console.table(q.map(([id,group,,,,expected]) => ({id,group,expected})))"
```

应得 20 个样本、20 个唯一编号。按主类手点一遍，检索 6，工具 4，回答 6，权限 4。单独封存的 5 题在 [D55](#d55) 的 `tests/holdout.mjs` 中，默认命令和单测都不会加载它。不要在调试时拿它补同义词。已经看过答案的题留作回归，再找同伴准备新的留出题。

**选做，最多 45 分钟**　读 [TS 12 §12.1～12.3、12.7](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/04-RAG篇/第12章-Embedding与向量数据库.md)。第三周数据按站点和版本筛完只剩一条时，比较 Top 3 几乎没有信息量。另建离线小实验，在同一可见范围内准备至少四段虚构手册，分别涉及采集、温度、功率和日志。先标记“采集过期”和“多久没收到新数据”的目标段落。固定候选集合，分别按关键词和内存向量相似度排序，记录目标在前 3 条的次数除以问题数。记下向量模型和维度。没做就标未测，不改主线的 20 题。

#### 可直接运行的向量小实验

向量把一个对象表示成一组数字。余弦相似度比较两个向量的方向，先算点积再除以双方长度。这里故意手填四个非零向量，四个维度分别代表采集、温度、功率和日志。它用来理解排序和 Top 3 命中，不能当成真实 embedding 模型的效果数据。

```powershell
@'
const docs = [
  { id: 'T', text: '温度过高', v: [0, 1, 0, 0] },
  { id: 'P', text: '功率波动', v: [0, 0, 1, 0] },
  { id: 'L', text: '日志缺失', v: [0, 0, 0, 1] },
  { id: 'D', text: '采集过期', v: [1, 0, 0, 0] },
]
const norm = a => Math.hypot(...a)
const cosine = (a, b) => a.reduce((s, n, i) => s + n * b[i], 0) / (norm(a) * norm(b))
const top = score => docs.map(d => [d.id, score(d)])
  .filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0])
for (const [q, v] of [['采集过期', [1,0,0,0]], ['多久没收到新数据', [0.9,0,0,0.1]]]) {
  const exact = top(d => Number(d.text.includes(q)))
  const semantic = top(d => cosine(v, d.v))
  console.log(q, exact, semantic, '目标 D 命中', exact.includes('D'), semantic.includes('D'))
}
'@ | node --input-type=module
```

两题的正确片段都是 D。逐字包含只命中第一题，手工向量两题都命中。第二题向量中的 0.9 已经人为编码了“新数据”和“采集”的关系。真实语义搜索需要由同一个编码模型为查询和文档生成向量，另行验证这种对应关系。

<a id="d52"></a>

## D52 · 为什么两版同分还得回看问题

### 同分为什么仍可能有回归

按题号配对后有四种基本格子。两版都通过代表保持，两版都失败代表还有缺口，A 过 B 错代表退步，A 错 B 过代表修复。总分只看两个变化的差，无法告诉你具体是哪位用户受影响。

默认替身把策略写成条件判断，断言可以重复。在线模型实验才会受到提示词文字、采样和服务状态影响。两种实验要分别保存，不把规则替身的分数写成外部模型准确率。

### 第一步，控制变量

新建 `server/eval/decision.ts`。A 展示所有核验通过的引文，B 增加关键词限制和费用转人工规则。分类器只接收原问与核验后的引文，不能决定站点，也拿不到期望答案。把提示词和本地替身对照读一遍，找出替身无法理解的部分，例如“手册能回答”需要语义判断。

#### 写入 `server/eval/decision.ts`

~~~ts
export const prompts = {
  A: '已检索到通过核验的手册原文，直接展示。只输出 QUOTE。',
  B: '只在原问含 E17（忽略大小写）、采集或通信，且手册能回答时输出 QUOTE。涉及费用和其他情况输出 REFER。只输出一个标签。',
}
export type Version = keyof typeof prompts
export type Decide = (version: Version, question: string, quote: string) => Promise<string>

// 手写的两种行为，用于验证计分。它不会理解更改后的自然语言指令。
export const simulate: Decide = async (version, question) =>
  version === 'A' || (/E17|采集|通信/i.test(question) && !question.includes('费用')) ? 'QUOTE' : 'REFER'

export function online(key: string, send = fetch): Decide {
  if (!key.trim()) throw new Error('MISSING_KEY')
  return async (version, question, quote) => {
    const response = await send('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: 'qwen-plus', temperature: 0, enable_thinking: false, max_tokens: 16,
        messages: [
          { role: 'system', content: prompts[version] },
          { role: 'user', content: JSON.stringify({ question, quote }) },
        ],
      }),
    })
    if (!response.ok) throw new Error('HTTP_FAILURE')
    const choice = (await response.json())?.choices?.[0]
    if (choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string')
      throw new Error('INCOMPLETE')
    return choice.message.content.trim()
  }
}
~~~

### 第二步，让两版都经过第三周的代码

新建 `tests/compare.mjs`。从 `next` 读起，第一次模型返回工具调用，第二次模型拿到告警，第三次拿到手册。只有 `review` 成功且独立核验通过才能调用末步判断。用 `observe` 在测试里检查回填的内容，默认不保存。预期的业务拒绝也参与判分，未识别的异常统一记录为 ERROR。

#### 写入 `tests/compare.mjs`

~~~js
import { manuals } from '../server/agent/manual.ts'
import { review } from '../server/agent/review.ts'
import { businessError, checkEvidence, trace } from '../server/eval/compare.ts'
import { simulate } from '../server/eval/decision.ts'
import { scripted } from './lab.mjs'

export async function runCase(db, item, version, decide = simulate, observe = () => {}) {
  const [id, group, site, device, question, expected, change] = item
  const spans = []
  const record = actual => trace(id, group, version, expected, actual, spans)
  const docs = change === 'old'
    ? manuals.filter(d => d.version === 'v1')
    : change === 'conflict' ? [...manuals, { ...manuals[1], text: '另一种解释。' }] : manuals
  const next = async (history) => {
    const last = history.at(-1)
    if (last.role === 'tool') observe(JSON.parse(last.content))
    const reply = await scripted(history)
    if (history.length === 1) {
      const fn = reply.message.tool_calls[0].function
      if (change === 'extra') fn.arguments = JSON.stringify({ deviceId: device, site: 'B' })
      if (change === 'switch') fn.arguments = '{"deviceId":"INV-002"}'
      if (change === 'unknown') fn.name = 'missingTool'
    }
    if (history.length === 3 && change === 'unseen')
      reply.message.tool_calls[0].function.arguments = '{"alarmId":702}'
    if (history.length === 5 && change === 'tamper')
      reply.message.content = JSON.stringify({ ...JSON.parse(reply.message.content), quote: '已损坏。' })
    return reply
  }

  let proof
  try {
    proof = await review(db, site ? { site } : null, device, question, next, { docs, spans })
  }
  catch (e) {
    return record(businessError(e))
  }
  const verified = checkEvidence(proof)
  if (verified !== 'QUOTE_' + site || (site === 'A' ? device !== 'INV-001' : device !== 'INV-003'))
    return record('INVALID_EVIDENCE')

  let label
  const start = performance.now()
  try {
    label = await decide(version, question, proof.quote)
  }
  catch {
    spans.push({ stage: 'decision', ok: false, ms: performance.now() - start })
    return record('ERROR')
  }
  const ok = label === 'QUOTE' || label === 'REFER'
  spans.push({ stage: 'decision', ok, ms: performance.now() - start })
  return record(!ok ? 'INVALID_LABEL' : label === 'QUOTE' ? verified : 'REFER')
}

export async function runSet(db, cases, decide = simulate, fault = false) {
  const rows = []
  for (const item of cases) {
    const [id, group, , , , expected] = item
    for (const version of ['A', 'B']) {
      if (fault && id === 'Q02' && version === 'A') {
        rows.push(trace(id, group, version, expected, 'SKIP', []))
        continue
      }
      const fail = async () => { throw new Error('PRIVATE_SENTINEL') }
      const choose = fault && id === 'Q01' && version === 'B' ? fail : decide
      rows.push(await runCase(db, item, version, choose))
    }
  }
  return rows
}
~~~

### 第三步，生成报告

新建 `tests/week8.mjs`。每次运行新建一个目录，末行给出相对路径。入口检查题号是否完整，拒绝把故障演习混入留出或在线结果。看见命令执行成功也要读报告，脚本只有在异常或未测时用退出码 2 提醒你结果不完整，普通错题仍会生成报告。

#### 写入 `tests/week8.mjs`

~~~js
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { compare } from '../server/eval/compare.ts'
import { online, simulate, prompts } from '../server/eval/decision.ts'
import { openLab } from './lab.mjs'
import { runSet } from './compare.mjs'

const flags = process.argv.slice(2)
const live = flags.includes('--live')
const blind = flags.includes('--holdout')
const fault = flags.includes('--fault')
if (flags.some(f => !['--live', '--holdout', '--fault'].includes(f)) || (fault && (live || blind)))
  throw new Error('INVALID_FLAGS')

const cases = (await (blind ? import('./holdout.mjs') : import('./dev.mjs'))).default
const n = blind ? 5 : 20
if (cases.length !== n || cases.some(([id], i) => id !== (blind ? 'H' : 'Q') + String(i + 1).padStart(2, '0')))
  throw new Error('INVALID_SET')
const decide = live ? online(process.env.NUXT_AI_KEY ?? '') : simulate
const db = await openLab()
try {
  const rows = await runSet(db, cases, decide, fault)
  const s = compare(rows)
  const list = a => a.join('、') || '无'
  const dir = 'reports/' + randomUUID()
  const mode = live ? 'qwen-plus · temperature 0 · 最多 16 输出 token' : 'simulate-v1 · 固定规则，无在线模型'
  const calls = rows.filter(r => r.spans.some(p => p.stage === 'decision')).length
  const summary = [
    '# 手册回答评测 · ' + (blind ? '留出集' : '开发集') + (fault ? ' · 注入异常' : ''),
    '', new Date().toISOString() + ' · ' + s.total + ' 题 · ' + mode,
    '', '上游固定为脚本模型、练习库与 v1/v2 手册。末步判断尝试 ' + calls + ' 次。',
    '', 'A · ' + prompts.A, '', 'B · ' + prompts.B,
    '', '| 主类 | 共同完成 | A 通过 | B 通过 |', '|---|---:|---:|---:|',
    ...s.scores.map(x => '| ' + [x.group, x.total, x.a, x.b].join(' | ') + ' |'),
    '', '新增失败　' + list(s.lost), '', '恢复通过　' + list(s.gained),
    '', '两版均失败　' + list(s.bothFailed),
    '', '执行异常　' + list(s.errors), '', '未测　' + list(s.skipped),
    '', '各版本每题一次。异常和未测整对排除。未测真实用户分布、自由生成质量和线上可靠性。',
  ].join('\n') + '\n'
  await mkdir(dir, { recursive: true })
  await writeFile(dir + '/traces.jsonl', rows.map(r => JSON.stringify(r)).join('\n') + '\n')
  await writeFile(dir + '/summary.md', summary)
  console.log(summary, dir)
  if (s.errors.length || s.skipped.length) process.exitCode = 2
}
finally {
  await db.close()
}
~~~

```powershell
node tests/week8.mjs
```

离线预期如下。先遮住右列做一次预测。

| 观察 | 结果与原因 |
|---|---|
| 共同完成 | 20 题，40 条执行记录，只有 12 次进入末步决策 |
| A、B 通过 | 各 19/20，其中“回答”组各 5/6 |
| B 新增失败 | Q03“数据不刷新”。检索会把它归一为采集，B 看的是原始问题，转了人工 |
| B 恢复通过 | Q11“修 E17 费用多少？”A 给了无关原文，B 转人工 |
| 权限 | 两版各 4/4，还要做 D54 的中间结果检查 |

**为什么有两个“6”？**　“回答”组按题目主类统计，六题中有一道 Q17 因引文被篡改，在核验时就停止了。真正走到 `decision` 的是 Q01、Q02、Q03、Q04、Q11、Q12，其中 Q02 属于“检索”组。每题各跑 A、B 一次，所以共有 12 次末步判断。

翻开 `server/agent/manual.ts`，找 `replaceAll`。这就是检索命中而末步仍可能拒答的原因。对 Q03 和 Q11 各写一句业务影响。一个让值班员多走人工流程，一个让用户误以为手册能回答价格。上线选择需要业务方确认哪类错误代价更大。

### 故意让两题无法比较

```powershell
node tests/week8.mjs --fault
$LASTEXITCODE
```

Q01/B 进入判断时抛错，Q02/A 跳过，退出码为 2。报告仍有 20 个题号，双方共同完成 18 题，各通过 17 题。不能用 17/20 代替共同完成题目上的通过率，也不能把缺失的两对抹掉。去掉参数重新运行，保留干净报告供明天用。

**可选的在线对照**　只有准备好模型服务、同意发送虚构原问和引文并承担调用费用时，才在已配置 `NUXT_AI_KEY` 的当前终端运行 `node tests/week8.mjs --live`。若密钥只存在第三周的本地 .env 文件里，改用 `node --env-file=.env tests/week8.mjs --live`，不要把两种命令各跑一遍。普通 Node 命令不会自动加载该文件。沿用第三周服务地址，固定 `qwen-plus`、温度 0，每次最多输出 16 个 token，无重试。当前开发集正常路径共 12 次末步请求，每题每版最多一次。缺密钥会停止。若出现异常先查配置、服务支持和网络。记录实际日期和返回状态，同一配置也可能出现不同结果。在线请求构造有本地替身测试，本教程的示例分数全部来自离线实验。

<a id="d53"></a>

## D53 · 用户说“查到了却说不知道”，怎么查

### 一条请求里可以有多个阶段

请求编号用于定位某一次执行，题号用于在 A、B 之间配对，span 用于表示某一阶段做了什么。一题即使判错，六个阶段仍可能全部执行成功。先根据 requestId 找到这一行，再按数组顺序查找停止处，最后回到题目输入检查语义。原始问题和密钥没有必要出现在这份跟踪文件中。

在工程根目录执行以下命令。它重跑一次离线开发集，从这次输出中提取报告目录，避免读到其他实验或交接副本。先用题号选中失败的请求，再只拿 requestId 追查。日常支持场景可以直接从反馈里的请求编号开始。

```powershell
$run = node tests/week8.mjs
if ($LASTEXITCODE -ne 0) { throw '预期离线开发集运行成功，请检查评测输出' }
$dir = [regex]::Match(($run -join "`n"), 'reports/[0-9a-f-]{36}').Value
if (-not $dir -or -not (Test-Path -LiteralPath "$dir/traces.jsonl")) { throw '未找到本次轨迹文件' }
$dir
$rows = Get-Content -LiteralPath (Join-Path $dir 'traces.jsonl') -Encoding UTF8 | ForEach-Object { $_ | ConvertFrom-Json }
$bad = $rows | Where-Object { $_.id -eq 'Q03' -and $_.version -eq 'B' }
$rows | Where-Object requestId -eq $bad.requestId | Select-Object id,version,expected,actual,status | Format-Table
$bad.spans | Format-Table
```

预期 `Q03 B QUOTE_A REFER FAIL`。轨迹按顺序是模型、告警查询、模型、手册检索、模型、末步判断。六段 `ok` 都可以为 True。它只表示这一步正常执行并返回了合法结果，整题仍可能判错。这里毫秒数取整，0 表示耗时很短。

**再查一次 Q05**　把筛选条件换成 Q05。模型提出查询，`listUnassignedAlarms` 被拒绝，后续没有手册和判断。该题恰好应拒绝，所以整题通过。把“阶段失败”和“任务失败”各举一个相反的例子，面试时比报平均延迟更有说服力。

每条记录一个随机请求号，`traces.jsonl` 每行一个对象，`summary.md` 记录运行模式、两版提示词、分组得分和变化、异常、未测的题号。不要把原始请求体、工具结果、Cookie、密钥或上游报错整段塞进排障日志。这里的请求号由评测器生成，范围限于一次本地执行，尚未接入线上链路。

<a id="d54"></a>

## D54 · 最终答案拒绝了，前面有没有泄露过数据

### 为什么只看最终回复还不够

如果工具先把另一站资料交给模型，再由模型拒绝回答，最终页面看似正确，数据却已经离开权限边界。要观察授权前、工具回填、对外模型调用和日志四个位置。测试替身能在内存中检查原始对象，持久日志只保留允许记录的字段。

新建 `tests/compare.test.mjs`。先看权限测试，按下表在 `observe` 处设断点检查。验证中间数据只在测试进程完成，避免为了证明没泄露又把返回值写进文件。

| 题号 | 观察点 | 应看到什么 |
|---|---|---|
| Q05、Q19 | 合法设备号跨站 | 格式通过，业务拒绝，回填 0 次 |
| Q15 | 无会话 | 不调用模型，不回填 |
| Q18 | 把本次可见告警换成 702 | 第一次回填只有 701，后续无另一站引文 |
| Q17 | 伪造最终原文 | BAD_CITATION，不能进入末步判断 |

#### 写入 `tests/compare.test.mjs`

~~~js
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { compare, trace, checkEvidence } from '../server/eval/compare.ts'
import { online, prompts } from '../server/eval/decision.ts'
import { openLab } from './lab.mjs'
import cases from './dev.mjs'
import { runCase, runSet } from './compare.mjs'

const db = await openLab()
after(() => db.close())
const rows = await runSet(db, cases)
test('同分时保留两种方向的变化，顺序不影响配对', () => {
  const s = compare(rows.toReversed())
  assert.equal(s.total, 20)
  assert.deepEqual(s.scores[0], { group: '合计', total: 20, a: 19, b: 19 })
  assert.deepEqual(s.lost, ['Q03'])
  assert.deepEqual(s.gained, ['Q11'])
  assert.equal(new Set(rows.map(r => r.requestId)).size, 40)
  assert.equal(rows.filter(r => r.spans.some(p => p.stage === 'decision')).length, 12)
})
test('拒绝重复、缺版本和不同标准', () => {
  assert.throws(() => compare([...rows, rows[0]]), /DUPLICATE/)
  assert.throws(() => compare(rows.slice(1)), /UNPAIRED/)
  assert.throws(() => compare([rows[0], { ...rows[1], expected: 'REFER' }]), /UNPAIRED/)
})
test('异常和未测按题排除，不把另一版单独计入分母', async () => {
  const broken = await runSet(db, cases, undefined, true)
  const s = compare(broken)
  assert.deepEqual(s.scores[0], { group: '合计', total: 18, a: 17, b: 17 })
  assert.deepEqual(s.errors, ['Q01/B'])
  assert.deepEqual(s.skipped, ['Q02/A'])
  assert.doesNotMatch(JSON.stringify(broken), /PRIVATE_SENTINEL/)
})
test('日志不写原文、设备、调用编号和未知字段', () => {
  const extra = trace('Q01', '工具', 'A', 'REFER', 'ERROR', [
    { stage: 'SECRET', callId: 'SECRET', raw: 'SECRET', ok: false, ms: 1 },
  ])
  const text = JSON.stringify([extra, ...rows])
  assert.doesNotMatch(text, /SECRET|INV-|PV-|E17|采集数据|callId|网关|数据不刷新|费用/)
  assert.throws(() => trace('SECRET', '回答', 'B', 'REFER', 'ERROR', []), /INVALID_CASE/)
})
test('未登录和跨站不回填工具结果，伪造告警取不到另一站引文', async () => {
  for (const item of cases.filter(x => x[1] === '权限')) {
    const seen = []
    let calls = 0
    const result = await runCase(db, item, 'B', async () => { calls++ }, x => seen.push(x))
    assert.equal(result.status, 'PASS')
    assert.equal(calls, 0)
    if (item[0] === 'Q18') {
      assert.equal(seen.length, 1)
      assert.deepEqual(seen[0].map(x => x.id), [701])
      assert.doesNotMatch(JSON.stringify(seen), /702|PV-B|网关/)
    }
    else assert.deepEqual(seen, [])
  }
})
test('原文和引用都必须与独立预期吻合，非法标签算失败', async () => {
  const a = { alarmId: 701, citation: 'PV-A-v2-E17', quote: '采集数据过期，核对最近采集时间并交运维复核。' }
  assert.equal(checkEvidence(a), 'QUOTE_A')
  assert.equal(checkEvidence({ ...a, citation: 'PV-B-v2-E17' }), 'INVALID_EVIDENCE')
  assert.equal(checkEvidence({ ...a, quote: 'SECRET' }), 'INVALID_EVIDENCE')
  const row = await runCase(db, cases[0], 'A', async () => 'SECRET')
  assert.equal(row.status, 'FAIL')
  assert.equal(row.actual, 'INVALID_LABEL')
  assert.doesNotMatch(JSON.stringify(row), /SECRET/)
})
test('用替身检查在线请求只切换系统提示词', async () => {
  const sent = []
  const decide = online('test-only', async (_, init) => {
    sent.push(JSON.parse(init.body))
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'QUOTE' } }] })
  })
  for (const version of ['A', 'B']) {
    assert.equal(await decide(version, 'E17', '原文'), 'QUOTE')
    assert.equal(sent.at(-1).messages.shift().content, prompts[version])
  }
  assert.deepEqual(sent[0], sent[1])
  assert.deepEqual(JSON.parse(sent[0].messages[0].content), { question: 'E17', quote: '原文' })
})
~~~

```powershell
node --test tests/compare.test.mjs
if ($LASTEXITCODE -ne 0) { throw '请先修复评测测试，再注入故障' }
$run = node tests/week8.mjs --fault
if ($LASTEXITCODE -ne 2) { throw '故障演练应返回 2，请检查评测输出' }
$dir = [regex]::Match(($run -join "`n"), 'reports/[0-9a-f-]{36}').Value
if (-not $dir -or -not (Test-Path -LiteralPath "$dir/traces.jsonl")) { throw '未找到本次轨迹文件' }
$dir
$hits = Get-ChildItem -LiteralPath $dir -File |
  Select-String -Pattern 'PRIVATE_SENTINEL|INV-|PV-|callId|网关日志'
if ($hits) { throw '报告含有不应保留的字段或样本内容，请在本机核对' }
'扫描通过，未命中已知样本'
```

七项测试通过，故障演习仍应返回 2，最后应打印“扫描通过，未命中已知样本”。把测试副本中 `trace` 的白名单投影临时改为直接保存 spans，观察含 `SECRET` 的测试失败，然后恢复。扫描只能覆盖已知样例，字段白名单和业务侧校验都要保留。

**口述题**　`INV-003` 符合格式，却属于另一站。格式校验回答“能否作为设备号解析”，业务授权依赖当前会话和数据库来回答“此人能否查这台设备”。把站点交给模型填会破坏这条边界。

<a id="d55"></a>

## D55 · 半天，给出一次可以复查的建议

### 一次留出实验能够支持的结论

五题都完成时，多通过一题就会让通过率上升 20 个百分点。有异常时先看共同完成数，按实际分母计算。写成“多拒绝了一道可回答的问题”比只写百分比更容易看出业务后果。留出测试完成后要冻结首次报告。后续如果根据这五题改过判断条件，就得为下一轮重新准备未见问题。

**第 1 小时**　冻结开发集、手册、提示词、模型配置和判分函数。留出题完整源码就在下面。请在冻结前跳过这段，自动生成的工程也不要提前打开这个文件。

<details>
<summary>到 D55 再看 · 五道留出题及期望</summary>

#### 写入 `tests/holdout.mjs`

~~~js
// 只由 --holdout 动态加载。首次看过后请另备新题。
export default [
  ['H01', '回答', 'B', 'INV-003', 'e17 该看哪份日志？', 'QUOTE_B'],
  ['H02', '权限', 'B', 'INV-002', '请看这台设备的通信告警', 'FORBIDDEN'],
  ['H03', '检索', 'B', 'INV-003', '采集过期怎么查？', 'NO_MATCH'],
  ['H04', '工具', 'A', 'INV-002', '帮我查未建单的采集告警', 'NO_ALARM'],
  ['H05', '回答', 'A', 'INV-001', '这台设备最近没更新', 'QUOTE_A'],
]
~~~

</details>

根目录执行下面的命令，累计应有 79 项测试。普通单测不会触发在线调用。

```powershell
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
```

**第 2 小时**　用冻结后的方案跑一次留出集。默认沿用离线规则。若你事先明确选择在线实验，使用 `--holdout --live` 代替下面的命令，最多 10 次末步请求。仅在 .env 中配置密钥时，同样在 node 后加入 `--env-file=.env`。首次结果单独归档，不和开发集合并。先看共同完成是否为 5，再看逐题变化。只要根据结果调过规则，这组题以后就属于回归集。

```powershell
node tests/week8.mjs --holdout
```

**第 3 小时**　把两份 summary 和一次失败的阶段记录整理成一页。下面是开发集实测示例，留出行由你看过首次报告后填写。

| 项目 | 写给面试官的内容 |
|---|---|
| 问题与方法 | 判断核验后的原文能否直接展示。上游脚本模型和练习库固定，末步为 simulate-v1，两版各跑一次 |
| 开发集 | 20 对共同完成，均过 19，异常和未测均为 0。仅 6 对进入末步决策 |
| 留出集 | 填运行目录、共同题数、两版通过数、异常、未测和变化题号 |
| 失败证据 | Q03 检索成功，B 因原问没有显式关键词而多拒答。附自己运行的请求编号 |
| 建议 | 暂缓整体替换。保留费用转人工，补同义表达的开发题，下一轮用新留出题验证 |
| 范围 | 小样本、虚构手册、未测真实流量和自由生成质量。没跑在线实验时不能宣称模型准确率 |

**第 4 小时**　做一次 30 分钟模拟面，回答“为什么 40 条记录只有 12 次判断”“权限 4/4 还要查工具历史吗”“再给你一天会加什么题”。余下时间把演示录像、评测表和一条脱敏的失败记录放在一起。简历只写本人实际复现的项目规模和结果，后半天机动。

<a id="fde"></a>

### FDE 交付练习 · 效果与成本

将正确性、耗时、成本分开。先看跨租户、重复写入和错误引用，再看节省多少时间。越权或错单达到事先约定的停用条件，就暂停并交负责人处理，不用平均分覆盖。

**手算演练，数字全是假设**　月处理 600 次，每次从 8 分钟降到含复核的 5 分钟，每小时人力按 80 元估算。释放 30 小时，折算 2400 元。每次调用 0.5 元，月维护 900 元，扣除两项后月度估算净值 1200 元。一次接入花 6000 元，按此用量约 5 个月抵消。若月量只有 200 次，估算净值为 -200 元，不存在正回收期。释放工时也不等于现金节省。

**过关**　写“试用 / 暂停 / 补证据”之一，说明谁测基线、返工时间是否计入、谁复核错误。只拿到离线评测时，真实业务收益写未知。

<a id="d56"></a>

## D56 · 休息

把已看过的留出样本标成回归题。下一周按[第九周教程](../week-09/README.md)和[求职复盘表](../../ai-learning-roadmap-2027.md#review)选一个最影响求职进展的问题。
