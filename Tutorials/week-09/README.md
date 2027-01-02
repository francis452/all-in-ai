# 第 9 周｜面试只剩三分钟，先给对方看什么？

**2 月 26 日～3 月 4 日 · D57～63**　[日历](../../ai-learning-roadmap-2027.md#week9) · [第八周](../week-08/README.md) · [完整对照包](./week-09.zip) · [离线演示页](./brief.html) · [D62 验收](#d62) · [13 周目录](../README.md)

**本周交付练习**　[D57 · 双案例演示](#fde)　用两份离线证据回答跨行业问题。用当天复盘时段的 15～20 分钟，记录在工程外。

面试官问“换个行业，哪些能力还能用？”从业务判断、代码复用和实测证据三个角度回答。先展示同一告警码在不同站点对应的不同手册和审批结局，再展示两个同分版本各自犯的错。用独立的销售核对单演示换行业时如何调整工具。说到过去任职经历时，只讲自己确实交付过的部分。

![两个站点的虚构审批结果和两版策略的开发集对照](./brief-1280.png)

| 日期 | 主要任务 | 今天留下什么 |
|---|---|---|
| [D57](#d57) | 断网演示，统计两个月的求职反馈 | 审批快照、销售核对单、录像和分组表 |
| [D58](#d58) | 重答一道没答好的题 | 两分钟录音和一条证据 |
| [D59](#d59) | 只修阻塞演示的问题，复查渠道 | 一张排障卡 |
| [D60](#d60) | 跟进在谈机会，定位最早的卡点 | 一项两周调整和复查时间 |
| [D61](#d61) | 按目标岗位做 90 分钟小练习 | 一个可验证的改动 |
| [D62](#d62) | 五分钟白板、三分钟演示 | 下周面试安排，半天机动 |
| [D63](#d63) | 休息 | 保留可运行版本 |

**时间安排**　D57～60 每天先给求职留 3 小时，项目 3 小时，选读半小时，复盘 1.5 小时。D61 起求职和面试占 5 小时，项目与复盘各 90 分钟。遇到真实面试时直接使用对照包，把手写练习让给面试。选读 [TS 22 §22.2～22.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第22章-毕业设计与求职冲刺.md)，只核对作品集、简历和面试准备。

起点是第八周的 79 项根测试。D57 先用虚构样本演练，无需模型密钥。做截图前先生成 HTML，投递统计可以独立练习。

| 想做什么 | 从哪里开始 | 得到什么 |
|---|---|---|
| 生成离线页 | [第一轮](#brief)，先复算审批快照 | `reports/brief.html` |
| 检查两种屏宽 | [第二轮](#screens)，需要第一轮的 HTML 和本机浏览器 | 两张截图 |
| 复核销售变化 | [双案例练习](#fde)，使用[销售样张](./sales.md)或重新生成 | `reports/sales.md` |
| 统计投递结果 | [第三轮](#jobs)，只需 Node 24 和本节四个文件 | 终端汇总表，不改演示页 |

**练习起点**　沿用[上周工程](../week-08/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 8 ./before-w9`，成功后进入 `before-w9`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

**区分展示材料和私人记录**　离线页和截图只使用虚构项目数据。个人投递记录保存在工程外，另用统计脚本读取匿名快照。录屏时只展示虚构案例，关闭求职记录。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D57](#d57)　`tests/brief.mjs`、`labs/browser/brief.mjs`、`tests/jobs.example.json`、`tests/jobs.ts`、`tests/jobs.mjs`、`tests/jobs.test.mjs`

<a id="d57"></a>

## D57 · 先生成演示页，再断网验证

### 什么样的网页能直接拿去断网演示

第七周的动态页面依赖 Nuxt 路由和会话，单独保存浏览器 HTML 未必能恢复。这里改用构建时生成静态页面。Node 先读样本、运行评测、核对关键断言，再把需要展示的数据写进一份包含样式的 HTML。打开文件时无需执行前端请求。

有两个容易忽视的边界。第一，状态快照只记录生成时的事实，不能替代实时查询。第二，模板中插入手册文本时要把尖括号等当作普通字符处理。留意 escape 放在哪里，思考假设手册中出现 `<button>` 字样，为什么浏览器应该显示文字而非按钮。

<a id="brief"></a>

### 第一轮，做出可以独立打开的证据

打开 `server/fixtures/replay.json`，找出两站的告警、引用、工单号。再打开 `tests/dev.mjs`，对照 Q03 与 Q11 的原问。先自己写下每个样本能证明的事，再读脚本。

`tests/brief.mjs` 从固定样本取审批结果，重跑第八周的开发集，检查变化题号后才写 HTML。页面没有外链脚本、图片、字体或接口。顶部的 A、B 指站点，底部的 A、B 指两种回答策略，两组实验相互独立。题集或策略改过时，先确认实测结果，再同步修改断言与解释，不能沿用旧截图。

#### 写入 `tests/brief.mjs`

~~~js
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { openLab } from './lab.mjs'
import cases from './dev.mjs'
import { runSet } from './compare.mjs'
import { compare } from '../server/eval/compare.ts'

const samples = JSON.parse(await readFile(new URL('../server/fixtures/replay.json', import.meta.url), 'utf8'))
const db = await openLab()
try {
  const rows = await runSet(db, cases)
  const report = compare(rows)
  const score = report.scores[0]
  assert.equal(score.total, 20)
  assert.equal(samples.A.order, 'WO-701')
  assert.equal(samples.B.order, null)
  assert.deepEqual(report.lost, ['Q03'])
  assert.deepEqual(report.gained, ['Q11'])
  const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  function card(site) {
    const x = samples[site]
    const steps = x.labels.map(s => '<li>' + escape(s) + '</li>').join('')
    return '<article><h2>' + site + ' 站 · ' + escape(x.order ?? '未建单') + '</h2><ol>' + steps + '</ol></article>'
  }
  const html = `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>告警复核 · 离线演示</title>
<style>
body{margin:0;background:#f1f5f3;color:#153f39;font:17px/1.6 system-ui,sans-serif}
main{max-width:960px;margin:4vh auto;padding:0 4vw}
header,section{padding:20px 24px;border-radius:16px;background:#103e38;color:white}
small{color:#b1efcd;letter-spacing:.1em}h1{font-size:clamp(24px,4vw,36px);margin:6px 0}
h2{font-size:21px;margin:0 0 10px}p{margin:4px 0}ol{margin:0;padding-left:26px}
div{display:grid;gap:16px;grid-template-columns:1fr 1fr;margin:16px 0}
article{padding:20px 24px;background:white;border-radius:16px;border-top:5px solid #18856a}
article+article{border-color:#bd7b27}li::marker{color:#477970;font-weight:bold}
section{background:#dbeae3;color:#153f39}footer{font-size:14px;margin:16px 0}
@media(max-width:680px){div{grid-template-columns:1fr}main{margin:12px auto}}
@media print{main{margin:0}header,section,small{background:white;color:black}}
</style>
<main>
<header><small>OPSMIND / 个人练习 · 离线快照</small>
<h1>同一告警码，两个审批结果</h1>
<p>站点授权 → 告警查询 → 手册原文 → 人工复核 → 工单核对</p></header>
<div>${card('A')}${card('B')}</div>
<section><h2>开发集 · 策略 A 通过 ${score.a}/${score.total}，策略 B 通过 ${score.b}/${score.total}</h2>
<p>Q03 · “数据不刷新”有依据，策略 B 却转给人工。</p>
<p>Q11 · “修 E17 费用多少？”缺报价依据，策略 B 正确转人工。</p></section>
<footer>虚构光储数据 · 审批回放与评测是两项独立实验 · 脚本模型与固定规则 · 未连接真实设备或线上模型</footer>
</main></html>`
  await mkdir('reports', { recursive: true })
  await writeFile('reports/brief.html', html)
  console.log('reports/brief.html', score)
}
finally {
  await db.close()
}
~~~

```powershell
node tests/snapshot.mjs
if ($LASTEXITCODE -ne 0) { throw '先核对第四周审批逻辑和快照' }
node tests/brief.mjs
if ($LASTEXITCODE -ne 0) { throw '评测与讲稿不一致，先查报告' }
# 用浏览器打开 reports/brief.html
```

第一条应打印 `verified WO-701 null`，第二条合计为 20、19、19。把 HTML 单独复制到另一个空目录，关闭本地服务，用浏览器打开它。问自己三个问题。

1. 为什么必须先限定可见站点才能找手册？同一 E17 在 A 查采集时间，在 B 查通信日志。设备型号、手册版本和站点都是检索条件。
2. 为什么 B 站没有工单？样本中复核人驳回了该次申请。不能根据 B 站的手册内容推断它一定应被驳回。
3. 为什么仍保留错题？同分可能掩盖故障。Q03 暴露同义表达被拒，Q11 暴露正确原文答非所问。

### 核对生成结果

下面是本周脚本生成的完整静态页。它是输出样本，无需存回源码目录。即使手边没有 Node，也能把代码块保存为 UTF-8 的 `brief.html` 本地查看。修改了上游实验时，以重新运行的结果为准。

~~~html
<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>告警复核 · 离线演示</title>
<style>
body{margin:0;background:#f1f5f3;color:#153f39;font:17px/1.6 system-ui,sans-serif}
main{max-width:960px;margin:4vh auto;padding:0 4vw}
header,section{padding:20px 24px;border-radius:16px;background:#103e38;color:white}
small{color:#b1efcd;letter-spacing:.1em}h1{font-size:clamp(24px,4vw,36px);margin:6px 0}
h2{font-size:21px;margin:0 0 10px}p{margin:4px 0}ol{margin:0;padding-left:26px}
div{display:grid;gap:16px;grid-template-columns:1fr 1fr;margin:16px 0}
article{padding:20px 24px;background:white;border-radius:16px;border-top:5px solid #18856a}
article+article{border-color:#bd7b27}li::marker{color:#477970;font-weight:bold}
section{background:#dbeae3;color:#153f39}footer{font-size:14px;margin:16px 0}
@media(max-width:680px){div{grid-template-columns:1fr}main{margin:12px auto}}
@media print{main{margin:0}header,section,small{background:white;color:black}}
</style>
<main>
<header><small>OPSMIND / 个人练习 · 离线快照</small>
<h1>同一告警码，两个审批结果</h1>
<p>站点授权 → 告警查询 → 手册原文 → 人工复核 → 工单核对</p></header>
<div><article><h2>A 站 · WO-701</h2><ol><li>查询设备 INV-001</li><li>查到告警 701</li><li>引用 PV-A-v2-E17</li><li>采集数据过期，核对最近采集时间并交运维复核。</li><li>已提交人工复核</li><li>已创建 WO-701</li></ol></article><article><h2>B 站 · 未建单</h2><ol><li>查询设备 INV-003</li><li>查到告警 702</li><li>引用 PV-B-v2-E17</li><li>通信记录不完整，核对网关日志并交运维复核。</li><li>已提交人工复核</li><li>已驳回，未建单</li></ol></article></div>
<section><h2>开发集 · 策略 A 通过 19/20，策略 B 通过 19/20</h2>
<p>Q03 · “数据不刷新”有依据，策略 B 却转给人工。</p>
<p>Q11 · “修 E17 费用多少？”缺报价依据，策略 B 正确转人工。</p></section>
<footer>虚构光储数据 · 审批回放与评测是两项独立实验 · 脚本模型与固定规则 · 未连接真实设备或线上模型</footer>
</main></html>
~~~

<a id="screens"></a>

### 第二轮，验证离线展示并留截图

本机有 Edge 时，复用[第七周 D47](../week-07/README.md#d47) 的 `labs/browser/package.json`。手写时若跳过了 D47，请先建 `labs/browser` 并保存那份依赖清单，再写下面的文件。先联网安装依赖，再运行检查。测试在离线浏览器上下文打开本地文件，检查关键字、十二行步骤和横向溢出。它不会改动系统网络设置。

#### 写入 `labs/browser/brief.mjs`

~~~js
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  headless: true,
  ...(process.env.LAB_BROWSER ? { executablePath: process.env.LAB_BROWSER } : { channel: 'msedge' }),
})
try {
  for (const width of [1280, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 860 }, offline: true })
    const page = await ctx.newPage()
    const external = []
    page.on('request', req => { if (!req.url().startsWith('file:')) external.push(req.url()) })
    await page.goto(pathToFileURL('reports/brief.html').href)
    const text = await page.locator('main').innerText()
    for (const s of ['WO-701', '已驳回，未建单', 'Q03', 'Q11', '19/20']) assert.ok(text.includes(s))
    assert.equal(await page.locator('li').count(), 12)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(external, [])
    await page.screenshot({ path: 'reports/brief-' + width + '.png', fullPage: true })
    console.log('OFFLINE PASS', width)
    await ctx.close()
  }
}
finally {
  await browser.close()
}
~~~

```powershell
if (Test-Path -LiteralPath labs/browser/package-lock.json) {
  npm ci --prefix labs/browser --ignore-scripts
} else {
  npm install --prefix labs/browser --ignore-scripts
}
if ($LASTEXITCODE -ne 0) { throw '浏览器依赖安装失败' }
node labs/browser/brief.mjs
```

应看到 `OFFLINE PASS 1280` 和 `OFFLINE PASS 375`。截图是 `reports/brief-1280.png` 和 `reports/brief-375.png`。无合适浏览器时直接做上一节的手动验证。要演示交互，按[第七周启动步骤](../week-07/README.md#start7)打开时间线，用本机录屏工具只录浏览器内容区。选 A 站后先指认快照里的 WO-701，等第二行出现就点“暂停接收”，重连到六行后换 B 站。若已经播完，重新选 A 站再试。末尾切回静态页，说出你要保留哪道失败。回放检查声音、字幕和可读性，不露账号、通知、Cookie 或前公司页面。

<a id="jobs"></a>

### 第三轮，只统计同一截止日的求职记录

先用样本算一次。每个公司岗位组合分配一个匿名编号，重复沟通更新原行。`date` 是首次正式投递日，`stage` 是截至盘点日到过的最远阶段。只统计匹配且确实投递的岗位。站内自动招呼没有后续沟通才记“自动招呼”。进入下一轮后即使最终未录用，仍算进入过下一轮。

#### 写入 `tests/jobs.example.json`

~~~json
[
  { "id": "P01", "date": "2027-01-05", "track": "AI应用", "via": "内推", "stage": "下一轮", "fixed": 21000 },
  { "id": "P02", "date": "2027-01-06", "track": "AI应用", "via": "平台", "stage": "自动招呼", "fixed": null },
  { "id": "P03", "date": "2027-01-15", "track": "FDE", "via": "平台", "stage": "沟通", "fixed": 18000 },
  { "id": "P04", "date": "2027-01-30", "track": "AI前端", "via": "平台", "stage": "未回", "fixed": null },
  { "id": "P05", "date": "2027-02-01", "track": "AI前端", "via": "内推", "stage": "面后待定", "fixed": null },
  { "id": "P06", "date": "2027-02-10", "track": "FDE", "via": "平台", "stage": "面后结束", "fixed": 20000 },
  { "id": "P07", "date": "2027-02-19", "track": "AI应用", "via": "内推", "stage": "下一轮", "fixed": 20500 },
  { "id": "P08", "date": "2027-02-22", "track": "AI应用", "via": "平台", "stage": "沟通", "fixed": null }
]
~~~

取 2 月 26 日为截止日，2 月 19 日已经满七天，2 月 22 日先单列。先算七个成熟样本中有几次有效回复。晋级率的分母是已参加技术面的岗位数减去面后待定数。固定税前月薪按元填，未确认填 `null`。月薪档位和奖金不要相加。

#### 写入 `tests/jobs.ts`

~~~ts
const stages = ['未回', '自动招呼', '沟通', '面后待定', '面后结束', '下一轮']
// 末三类兼容历史快照。原样保留旧标签，不推断岗位实际职责。
const tracks = ['AI应用', 'FDE', 'AI前端', '企业全栈', '能源前端', 'TS应用', '工业软件']
const sources = ['内推', '平台', '直投', '其他']
function day(value: string) {
  const ms = Date.parse(value + 'T00:00:00Z')
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== value)
    throw new Error('BAD_DATE')
  return ms / 86400000
}
function empty() {
  return { total: 0, auto: 0, replied: 0, tech: 0, pending: 0, next: 0, known: 0, meets: 0 }
}

export function summarize(input: unknown, asOf: string, by = 'week') {
  const today = day(asOf)
  const start = day('2027-01-01')
  if (!Array.isArray(input) || !['week', 'track', 'channel', 'period', 'all'].includes(by))
    throw new Error('BAD_INPUT')
  const seen = new Set<string>()
  const groups = new Map<string, ReturnType<typeof empty>>()
  let recent = 0
  for (const row of input) {
    if (!row || typeof row !== 'object' || Object.keys(row).sort().join() !== 'date,fixed,id,stage,track,via'
      || typeof row.id !== 'string' || !/^P[0-9]{2,5}$/.test(row.id)
      || !tracks.includes(row.track) || !sources.includes(row.via) || !stages.includes(row.stage)
      || (row.fixed !== null && (!Number.isSafeInteger(row.fixed) || row.fixed <= 0)))
      throw new Error('BAD_ROW')
    if (seen.has(row.id)) throw new Error('DUPLICATE')
    seen.add(row.id)
    const offset = day(row.date) - start
    if (offset < 0 || offset > today - start) throw new Error('OUT_OF_RANGE')
    if (today - day(row.date) < 7) {
      recent++
      continue
    }
    const labels = {
      week: 'W' + (Math.floor(offset / 7) + 1) + ' ' + row.track,
      track: row.track,
      channel: row.via,
      period: (offset < 30 ? 'D01–30 ' : 'D31+ ') + row.via,
      all: '合计',
    }
    const key = labels[by as keyof typeof labels]
    const item = groups.get(key) ?? empty()
    item.total++
    if (row.stage === '自动招呼') item.auto++
    if (stages.indexOf(row.stage) >= 2) item.replied++
    if (stages.indexOf(row.stage) >= 3) item.tech++
    if (row.stage === '面后待定') item.pending++
    if (row.stage === '下一轮') item.next++
    if (row.fixed !== null) {
      item.known++
      if (row.fixed >= 20000) item.meets++
    }
    groups.set(key, item)
  }
  const ratio = (x: number, y: number) => y ? x + '/' + y : '待观察'
  return {
    recent,
    rows: [...groups].map(([group, x]) => ({
      group, ...x, 回复率: ratio(x.replied, x.total), 技术面率: ratio(x.tech, x.total),
      晋级率: ratio(x.next, x.tech - x.pending), 薪资达标: ratio(x.meets, x.known),
    })),
  }
}
~~~

#### 写入 `tests/jobs.mjs`

~~~js
import { readFile } from 'node:fs/promises'
import { summarize } from './jobs.ts'

const [, , date = '2027-02-26', group = 'week', file] = process.argv
try {
  const data = await readFile(file || new URL('./jobs.example.json', import.meta.url), 'utf8')
  const report = summarize(JSON.parse(data.replace(/^\uFEFF/, '')), date, group)
  console.log(file ? '本地快照' : '虚构样例', date, '未满七天', report.recent)
  console.table(report.rows)
}
catch {
  console.error('检查日期、分组、文件路径、字段、重复岗位或未来日期。')
  process.exitCode = 1
}
~~~

#### 写入 `tests/jobs.test.mjs`

~~~js
import assert from 'node:assert/strict'
import { test } from 'node:test'
import sample from './jobs.example.json' with { type: 'json' }
import { summarize } from './jobs.ts'

const now = '2027-02-26'
test('自动招呼、面后待定与薪资未知分开处理', () => {
  const { rows, recent } = summarize(sample, now, 'all')
  assert.equal(recent, 1)
  assert.deepEqual(rows[0], {
    group: '合计', total: 7, auto: 1, replied: 5, tech: 4, pending: 1,
    next: 2, known: 4, meets: 3, 回复率: '5/7', 技术面率: '4/7', 晋级率: '2/3', 薪资达标: '3/4',
  })
})
test('第七天计入，六天仍单列，空分母保留待观察', () => {
  assert.equal(summarize([sample[6]], '2027-02-25').rows.length, 0)
  assert.equal(summarize([sample[6]], now).rows[0].total, 1)
  assert.equal(summarize([sample[1]], now).rows[0].晋级率, '待观察')
  assert.equal(summarize([], now).rows.length, 0)
})
test('分组只变视角，不改变成熟样本总数', () => {
  for (const key of ['week', 'track', 'channel', 'period']) {
    const { rows } = summarize(sample, now, key)
    assert.equal(rows.reduce((n, x) => n + x.total, 0), 7)
  }
  const legacy = { ...sample[0], track: '能源前端' }
  assert.equal(summarize([legacy], now, 'track').rows[0].group, '能源前端')
  assert.equal(summarize(sample, now, 'track').rows.find(x => x.group === 'FDE').tech, 1)
  assert.equal(summarize([{ ...legacy, track: '企业全栈' }], now, 'track').rows[0].total, 1)
  assert.throws(() => summarize([{ ...legacy, track: '公司全称' }], now), /BAD_ROW/)
  assert.equal(summarize([sample[3]], now, 'period').rows[0].group, 'D01–30 平台')
})
test('拒绝重复岗位、错误日期、额外字段和非法薪资', () => {
  assert.throws(() => summarize([sample[0], sample[0]], now), /DUPLICATE/)
  for (const patch of [{ date: '2027-02-29' }, { date: '2027-03-01' }, { name: 'private' }, { fixed: -1 }])
    assert.throws(() => summarize([{ ...sample[0], ...patch }], now))
})
~~~

```powershell
node --test tests/jobs.test.mjs
node tests/jobs.mjs 2027-02-26 all
node tests/jobs.mjs 2027-02-26 week
node tests/jobs.mjs 2027-02-26 track
```

预期 4 项通过。虚构样本总览如下。W1 从 1 月 1 日算起，每七天一组，和日历的学习周对齐。

| 未满七天 | 已满七天 | 有效回复 / 投递 | 技术面 / 投递 | 晋级 / 已出首面结果 | 固定月薪达标 / 已知 |
|---|---|---|---|---|---|
| 1 | 7 | 5/7 | 4/7 | 2/3 | 3/4 |

**用编号核对分母**　P08 暂不计入。P02 只有自动招呼，P04 未回，所以有效回复为 5。P03 只到沟通，剩下 4 个参加过技术面。P05 还在等结果，所以只有 P01、P06、P07 进入晋级率的分母。

**换自己的记录**　把模板复制到项目外，改成匿名记录。每行必须恰好保留 `id、date、track、via、stage、fixed` 六个字段名。编号用大写 P 加 2～5 位数字且不可重复。日期按 YYYY-MM-DD 填写，范围为 2027-01-01 至本次截止日。固定月薪只接受正整数元或 null。不要添加公司、联系人或链接字段。新投递的方向按实际职责填 `AI应用`、`FDE`、`AI前端`、`企业全栈` 之一。历史快照仍可使用 `能源前端`、`TS应用`、`工业软件`，单列保留。按 `track` 汇总时，每个岗位只算一个方向。样例中 AI应用、FDE、AI前端分别有 3、2、2 个成熟投递。

渠道用内推、平台、直投、其他之一。阶段只用样例中的六种。不要提交任何真实投递材料。下面第一条只在新建时执行，避免覆盖已有文件。

```powershell
$mine = Join-Path $HOME 'jobs-20270226.json'
if (-not (Test-Path -LiteralPath $mine)) { Copy-Item tests/jobs.example.json $mine }
# 编辑完成后再运行，下面的输出只留在自己电脑上
node tests/jobs.mjs 2027-02-26 week $mine
```

这是单日快照。后续盘点应另存当天文件，保留旧版。拿最新状态更换命令里的日期无法还原历史进展。

<a id="fde"></a>

### FDE 交付练习 · 双案例演示

运行 `node tests/sales.mjs`，打开 `reports/sales.md`。另按本页步骤生成 `reports/brief.html`。两份样本都来自本地演练。将原三分钟演示换成一个跨行业版本。

| 用时 | 讲什么 | 给对方看的证据 |
|---|---|---|
| 30 秒 | 两位用户分别要做什么决定 | 两张需求卡 |
| 60 秒 | 工单有写入风险，确认结果可以复查 | WO-701 与驳回样本 |
| 60 秒 | 零售只读，实收变化不等于原因 | 华东文具 -400、华南 +100、全店 -300 |
| 30 秒 | 复用了什么、还有什么没做过 | `parseStep`、服务端权限、真实上线和用户收益待验证 |

**过关**　演示后让对方复述两项不同的验收标准。只练了一个案例时只展示该案例，避免把参考实现写进个人履历。

<a id="d58"></a>

## D58 · 把一次没答好的面试压缩到两分钟

### 一个可信的面试答案如何组织

先把事实、推断和未验证假设各写一行。例如数据库有一张 WO-701 是可查事实。根据这张单推断本次提交成功，还要核对业务键和审核记录。从同一个进程里重复调用成功，推断并发也安全，则缺少并发实验。每讲到一个结论，都能指出它具体来自哪个用例，答案才经得起追问。

从笔记里挑一个让你停顿、说不清证据或被连续追问的问题。没有真实面试就用下面的模拟题。先不看答案录一遍，再打开 `server/agent/workflow.ts` 搜索 `reviewed_version` 和 `replay`。

**模拟题**　复核人确认后浏览器断网，再按一次确认会不会生成两张工单？

| 录音时间 | 该讲的事 | 可核对的细节 |
|---|---|---|
| 0～20 秒 | 先分清连接断开和事务结果 | 先按站点与告警查已有工单 |
| 20～55 秒 | 说清谁可以确认 | 作者与复核人分离，只能确认待复核的草稿版本 |
| 55～90 秒 | 拆开两种结果 | 未提交可按当前状态重新操作，同一复核人的同一已确认版本返回原工单 |
| 90～110 秒 | 给一条实测证据 | 第五周 ship 检查连续确认两次，数据库仍只有一张单 |
| 110～120 秒 | 主动限定结论 | 浏览器是只读回放，并发验证另见第五周独立实验 |

运行 `node --test tests/workflow.test.mjs`。挑出一句录音里无法由代码或经历支持的话删掉，再录第二遍。不要把浏览器去重说成数据库写入幂等，也不要把内存库顺序重放说成多进程压测。复盘表只留六格，原题、第一次回答、漏掉的条件、核实位置、重答时长、下次复查日。

<a id="d59"></a>

## D59 · 什么值得在面试前修

### 为什么“我的电脑能打开”还不够

把故障分成产物和环境两层。静态页在其他浏览器里也写错工单号，就先查生成器和样本。如果同一文件可以打开，而本机交互无法启动，再查依赖、端口、服务端环境。先做最便宜的区分实验，避免为了一个已知端口冲突重新安装整套依赖。

给自己 30 分钟，从项目根目录执行下面三条命令。失败只修妨碍展示或造成错误结论的问题。保存最小失败输入，修完跑原命令。新的动画、换框架和调主题都可以等。

```powershell
node tests/snapshot.mjs
if ($LASTEXITCODE -ne 0) { throw '快照不一致，先核对审批过程' }
node tests/brief.mjs
if ($LASTEXITCODE -ne 0) { throw '本轮导出失败，不要使用旧页面作为本轮结果' }
node tests/jobs.mjs 2027-02-28 period
```

| 现场现象 | 先查哪里 | 何时停止改动 |
|---|---|---|
| `WO-701` 对不上 | 第四周服务和只读样本是否来自同一版本 | 重新核对成功，或只讲已验证的历史版本 |
| 回放服务启动失败 | 第七周端口、依赖和本机访问地址 | 能用本地 HTML 与录屏讲清即可 |
| 开发集断言失败 | 第八周报告里新增失败和恢复通过的题号 | 结论与当前数据一致再展示 |
| 报表没有行 | 截止日、匿名编号和投递日期 | 确认没有成熟样本就写“待观察” |

`period` 把 D01～30 与 D31 起的投递按渠道拆开。用当天的个人快照作为第三个参数再跑。比较同一渠道的有效回复和技术面，记分子、分母。早期样本积累时间更长，岗位组合也可能不同，几条样本不能证明换渠道带来了提升。接下来只保留一个值得验证的猜想。

<a id="d60"></a>

## D60 · 三月第一天，先处理最接近下一步的机会

### 把投递看成不同时间进入流程的一组记录

今天投出去的岗位还没有一周前的岗位那么多时间得到回复。如果把两者全部放进同一个分母，新投递可能让回复率暂时下降。脚本按投递日划分学习周，把观察期不足七天的记录单列。这个选择只为让复盘口径一致，七天未回复也不能推断为淘汰。

同一岗位只保留一行，阶段记录截至当天走到的最远一步。参加过技术面的岗位也计入有效回复。想知道某一轮**用了几天**，还需要每一步实际发生的时间，现有快照无法还原。

**先排优先级。** 找出已经有技术面、后续轮次或约定反馈日的机会。按下一次明确动作排序。对每个职位核对工作地点、固定税前月薪、负责模块、下一轮内容、最早到岗时间和反馈日期。苏州优先。上海单列到岗频率、通勤或住宿成本和岗位职责，固定月薪 20K 及以上的目标单独保留。

可自行改写下面这段跟进稿。只保留真实信息，没有承诺过反馈时间就删去对应句子。

> 您好，我在〔日期〕参加了〔岗位〕的技术面。上次聊到〔具体问题〕，我整理了一个可以离线复现的例子。想了解一下下一轮安排和预计反馈时间，方便我提前准备。谢谢。

**再查一次失败。** 按[第八周 D53](../week-08/README.md#d53) 复跑 Q03。记录检索是否成功、末步输出和正确期望。用同一方法回看求职链路，先选最早受阻的一环，3 月 10 日做阶段复查，3 月 15 日满两周再确认结论。

| 看到的证据 | 未来两周只改一件事 | D69 看什么 |
|---|---|---|
| 成熟投递有量，几乎没沟通 | 把真实企业软件经历和个人 Agent 跨行业验证分为简历首屏两段 | 同方向岗位的有效回复 / 成熟投递 |
| 有沟通，没约技术面 | 核实学历专业、后端语言和地点要求，重写演示第一分钟 | 技术面 / 有效回复 |
| 进入技术面，重复卡 SQL | 拿两个 90 分钟时段练手写与反例 | 能否限时写对并解释边界 |
| 已进后续轮次 | 先按该团队追问准备一条真实项目取舍 | 下轮日期、固定月薪和可到岗日是否明确 |

没有成熟样本时先补真实岗位记录，暂缓判断渠道好坏。3 月 10 日盘点只把已满七天的新增投递计入分母，较新的机会继续跟进。

<a id="d61"></a>

## D61 · 90 分钟只做一道与目标团队相关的题

### 用一个完整小例子练分母选择

要回答“沟通过的岗位有多少走到了技术面”，分母是 replied。要回答“投递过的岗位有多少走到了技术面”，分母是 total。两者可能相差很大。下面先做一个**不改主项目**的可运行实验，借用原来的 summarize。直接在工程根目录粘贴。

```powershell
@'
import assert from 'node:assert/strict'
import sample from './tests/jobs.example.json' with { type: 'json' }
import { summarize } from './tests/jobs.ts'
function conversion(input) {
  const row = summarize(input, '2027-02-26', 'all').rows[0]
  if (!row || row.replied === 0) return '待观察'
  return row.tech + '/' + row.replied
}
assert.equal(conversion(sample), '4/5')
assert.equal(conversion([sample[1]]), '待观察')
assert.equal(conversion([]), '待观察')
console.log('投递转面', summarize(sample, '2027-02-26', 'all').rows[0].技术面率)
console.log('沟通转面', conversion(sample))
'@ | node --input-type=module
```

预期投递转面为 4/7，沟通转面为 4/5。再运行 `node tests/jobs.mjs 2027-03-01 all`，只改截止日。P08 恰好满七天，阶段为“沟通”，所以 `total` 与 `replied` 各加 1，`tech` 不变。表中的技术面率变为 4/8，用 `tech` 除以 `replied` 得 4/6。有效回复数为零时，沟通转面应显示“待观察”。

取最近两三份真正愿意去的岗位说明和面试笔记。先划出明确的硬条件，再选一行。没有证据指向新栈时，建议选 SQL 行，为第十周铺路。

| 目标岗位 | 具体改动 | 反例与收工标准 |
|---|---|---|
| Vue / AI 前端 | 给第七周时间线加一条卸载后晚到事件的测试 | 离开 A 页面后，旧回调不能覆盖新页面 |
| Node / TS 应用 | 给 `summarize` 的结果补“技术面 / 有效回复” | 样例应为 4/5，只有自动招呼时为待观察 |
| SQL / 工业软件 | 在第六周 SQL 实验中按站点统计未建单告警 | 从设备表出发，空设备可见，已建单告警不计数 |
| 明确要求 React | 用同一组 `StepEvent` 重做一个只读列表 | 收到重复行只显示一次，卸载后不再更新 |

**示范一轮**　选 Node 行时，前 15 分钟给 `jobs.test.mjs` 加两个期望，先看红灯。接下来 40 分钟在返回对象加 `沟通转面: ratio(x.tech, x.replied)`，同步补齐原有精确对象断言。20 分钟检查分组和零分母，最后 15 分钟录下为什么 4/5 和 4/7 都成立。前者描述已有沟通的岗位，后者描述全部成熟投递。保存练习副本，冻结演示版。

岗位沟通里再核对试用期限、试用期固定工资、转正标准、薪资结构和希望入职的日期。未知项保持待确认。

<a id="d62"></a>

## D62 · 半天，练出可随时中断的两段演示

### 三分钟演示与五分钟系统设计的区别

演示要让人看见一次输入产生什么输出，以及失败后用户还能做什么。系统设计要解释哪一层持有数据、哪些状态可以丢、哪里真正改变业务记录。前者从场景开始，后者从约束开始。两者都可以用 701 举例，但不能把静态演示当成在线写入。

**第 1 小时**　从空白纸开始。第一分钟画出人和服务，第二分钟补站点范围和工具返回，第三分钟连接手册、引用和草稿，第四分钟画人工确认和重放，最后一分钟标出超时、拒绝及离线回放。每画一条写入箭头，就说出操作人和前置条件。

**第 2 小时**　用倒计时练三分钟。跨行业岗位用 [D57 双案例版](#fde)。重点考查实时交互的岗位用下面的单案例版。前 30 秒交代个人职责和虚构数据。接着 60 秒展示两站的引用和审批。再用 45 秒演示暂停、重连和工单核对。最后 45 秒讲 Q03 与 Q11 的权衡。中途被打断时，先回答具体问题，再回到对应证据。

**第 3 小时**　跑验收命令。累计应有 83 项测试。用 [D57 第一轮](#brief) 的离线页和[第七周时间线](../week-07/README.md#start7)各演示一次。做过截图实验的，再只看截图复述一遍。对照包能通过，只说明参考实现可复现。把自己实际完成的部分单独列出来。

```powershell
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
```

**第 4 小时**　整理在谈岗位、下一轮日期、约定反馈日与待补问题，把下周已有面试先放入日历。留半天机动。

<a id="d63"></a>

## D63 · 休息

只保留一页快照、一段脱敏录像、一个下周最值得补的问题。个人表格留在项目外。[第十周](../week-10/README.md)开始限时答题。
