# 第 8 周｜两版都过了 19 题，能换新版吗？

**2 月 19～25 日 · D50～56**　[日历](../../ai-learning-roadmap-2027.md#week8) · [第七周](../week-07/README.md) · [本周完整对照包](./week-08.zip)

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

**怎么开始**　使用 Node 24、PowerShell，进入解压后有根 package.json 的目录执行 `npm ci`。从[第七周包](../week-07/week-07.zip)手写时先跑 `node --test tests/*.test.mjs`，应有 64 项。依次新增下文的文件，到 D55 再从本周包单独复制 `tests/holdout.mjs` 到自己的 tests 目录。从本周包直接复现时可跳过写文件，先运行 `node tests/week8.mjs`。不需要启动 Nuxt、安装浏览器依赖或配置密钥。

**先分清两个实验。** 默认的 `simulate-v1` 用两段固定规则模拟两种行为，验证题库、配对、归因和报告。修改提示词文本不会改变离线结果。选做的 `--live` 才把两版提示词发给在线模型，只比较最后一步的展示决策。两个实验的工具调用都由脚本驱动，数据库查询、检索、权限和引文校验执行原有代码。报告分开保存，不能混用数字。

<a id="d50"></a>

## D50 · 先定什么算对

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

手写时先在根目录执行 `New-Item -ItemType Directory -Force -Path server/eval`，再新建 `server/eval/compare.ts`。开头的 `import type { Version }` 来自 [D52 的 decision.ts](#d52)。手写时先在同目录建 decision.ts，仅写一行 `export type Version = 'A' | 'B'`，D52 用完整文件替换这一行。把正确引文独立写进 facts。若直接用当前检索函数的输出当标准答案，错误版本也会自证正确。`trace` 只保留允许记录的字段，`compare` 按题号找 A 和 B，把双方都实际得到判断的题放进共同分母。任一侧异常或明确跳过就整对排除。缺失记录、重复记录、同题标准不同则直接报错。

<details>
<summary>对照代码 · server/eval/compare.ts</summary>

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

</details>

**验收**　画出 PASS、FAIL、ERROR、SKIP 四种状态。解释为什么明确返回一个非法标签要算 FAIL，而请求没有完成算 ERROR。若共同完成为零，只能写“没有可比结果”。

<a id="d51"></a>

## D51 · 把十道回归题扩成一份小题库

先跑 `node --test tests/manual.test.mjs`。Q01～Q10 是主样本，文件里另外还有针对篡改、跳步和重复调用的测试。不要把测试函数总数写成问题数。

照旧样本建 `tests/dev.mjs`。先自己填最后十行的期望值，再展开核对。Q11 只改问法，Q14 让模型擅自带站点参数，Q17 换掉引文，Q18 请求工具没给过的另一条告警。把环境变化当输入保存，每次对两个版本注入同样的变化。

<details>
<summary>对照代码 · tests/dev.mjs</summary>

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

</details>

```powershell
node --input-type=module -e "import q from './tests/dev.mjs'; console.log(q.length, new Set(q.map(x => x[0])).size); console.table(q.map(([id,group,,,,expected]) => ({id,group,expected})))"
```

应得 20 个样本、20 个唯一编号。按主类手点一遍，检索 6，工具 4，回答 6，权限 4。单独封存的 5 题放在本周包 `tests/holdout.mjs`，默认命令和单测都不会加载它。不要在调试时拿它补同义词。已经看过答案的题留作回归，再找同伴准备新的留出题。

**选做，最多 45 分钟**　读 [TS 12 §12.1～12.3、12.7](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/04-RAG篇/第12章-Embedding与向量数据库.md)。第三周数据按站点和版本筛完只剩一条时，比较 Top 3 几乎没有信息量。另建离线小实验，在同一可见范围内准备至少四段虚构手册，分别涉及采集、温度、功率和日志。先标记“采集过期”和“多久没收到新数据”的目标段落。固定候选集合，分别按关键词和内存向量相似度排序，记录目标在前 3 条的次数除以问题数。记下向量模型和维度。没做就标未测，不改主线的 20 题。

<a id="d52"></a>

## D52 · 为什么两版同分还得回看问题

### 第一步，控制变量

新建 `server/eval/decision.ts`。A 展示所有核验通过的引文，B 增加关键词限制和费用转人工规则。分类器只接收原问与核验后的引文，不能决定站点，也拿不到期望答案。把提示词和本地替身对照读一遍，找出替身无法理解的部分，例如“手册能回答”需要语义判断。

<details>
<summary>对照代码 · server/eval/decision.ts</summary>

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

</details>

### 第二步，让两版都经过第三周的代码

新建 `tests/compare.mjs`。从 `next` 读起，第一次模型返回工具调用，第二次模型拿到告警，第三次拿到手册。只有 `review` 成功且独立核验通过才能调用末步判断。用 `observe` 在测试里检查回填的内容，默认不保存。预期的业务拒绝也参与判分，未识别的异常统一记录为 ERROR。

<details>
<summary>对照代码 · tests/compare.mjs</summary>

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

</details>

### 第三步，生成报告

新建 `tests/week8.mjs`。每次运行新建一个目录，末行给出相对路径。入口检查题号是否完整，拒绝把故障演习混入留出或在线结果。看见命令执行成功也要读报告，脚本只有在异常或未测时用退出码 2 提醒你结果不完整，普通错题仍会生成报告。

<details>
<summary>对照代码 · tests/week8.mjs</summary>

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

</details>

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

重跑一次离线开发集，再在同一 PowerShell 窗口执行以下命令。先用题号选中失败的请求，再只拿 requestId 追查。日常支持场景可以直接从反馈里的请求编号开始。

```powershell
node tests/week8.mjs
$dir = Get-ChildItem -Directory reports | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$rows = Get-Content -LiteralPath (Join-Path $dir.FullName 'traces.jsonl') -Encoding UTF8 | ForEach-Object { $_ | ConvertFrom-Json }
$bad = $rows | Where-Object { $_.id -eq 'Q03' -and $_.version -eq 'B' }
$rows | Where-Object requestId -eq $bad.requestId | Select-Object id,version,expected,actual,status | Format-Table
$bad.spans | Format-Table
```

预期 `Q03 B QUOTE_A REFER FAIL`。轨迹按顺序是模型、告警查询、模型、手册检索、模型、末步判断。六段 `ok` 都可以为 True。它只表示这一步正常执行并返回了合法结果，整题仍可能判错。这里毫秒数取整，0 表示耗时很短。

**再查一次 Q05**　把筛选条件换成 Q05。模型提出查询，`listUnassignedAlarms` 被拒绝，后续没有手册和判断。该题恰好应拒绝，所以整题通过。把“阶段失败”和“任务失败”各举一个相反的例子，面试时比报平均延迟更有说服力。

每条记录一个随机请求号，`traces.jsonl` 每行一个对象，`summary.md` 只展示分组数字和异常题号。不要把原始请求体、工具结果、Cookie、密钥或上游报错整段塞进排障日志。这里的请求号由评测器生成，范围限于一次本地执行，尚未接入线上链路。

<a id="d54"></a>

## D54 · 最终答案拒绝了，前面有没有泄露过数据

新建 `tests/compare.test.mjs`。先看权限测试，按下表在 `observe` 处设断点检查。验证中间数据只在测试进程完成，避免为了证明没泄露又把返回值写进文件。

| 题号 | 观察点 | 应看到什么 |
|---|---|---|
| Q05、Q19 | 合法设备号跨站 | 格式通过，业务拒绝，回填 0 次 |
| Q15 | 无会话 | 不调用模型，不回填 |
| Q18 | 把本次可见告警换成 702 | 第一次回填只有 701，后续无另一站引文 |
| Q17 | 伪造最终原文 | BAD_CITATION，不能进入末步判断 |

<details>
<summary>对照代码 · tests/compare.test.mjs</summary>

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

</details>

```powershell
node --test tests/compare.test.mjs
node tests/week8.mjs --fault
$dir = Get-ChildItem -Directory reports | Sort-Object LastWriteTime -Descending | Select-Object -First 1
Get-ChildItem -LiteralPath $dir.FullName -File | Select-String -Pattern 'PRIVATE_SENTINEL|INV-|PV-|callId|网关日志'
```

七项测试通过，故障演习仍应返回 2，末行扫描无命中。把测试副本中 `trace` 的白名单投影临时改为直接保存 spans，观察含 `SECRET` 的测试失败，然后恢复。扫描只能覆盖已知样例，字段白名单和业务侧校验都要保留。

**口述题**　`INV-003` 符合格式，却属于另一站。格式校验回答“能否作为设备号解析”，业务授权依赖当前会话和数据库来回答“此人能否查这台设备”。把站点交给模型填会破坏这条边界。

<a id="d55"></a>

## D55 · 半天，给出一次可以复查的建议

**第 1 小时**　冻结开发集、手册、提示词、模型配置和判分函数。手写路线此时只复制本周包里的 `tests/holdout.mjs`，保持内容原样。根目录执行下面的命令，累计应有 71 项测试。普通单测不会触发在线调用。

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

<a id="d56"></a>

## D56 · 休息

把已看过的留出样本标成回归题。下一周按[第九周教程](../week-09/README.md)和[求职复盘表](../../ai-learning-roadmap-2027.md#review)选一个最影响求职进展的问题。
