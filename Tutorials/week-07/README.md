# 第 7 周｜断网后，值班员还要再点一次确认吗？

**2 月 12～18 日 · D43～49**　[日历](../../ai-learning-roadmap-2027.md#week7) · [第六周](../week-06/README.md) · [本周完整对照包](./week-07.zip) · [D47 验收](#d47) · [13 周目录](../README.md)

**本周交付练习**　[D46 · 试用与撤权](#fde)　让接手人按步骤复现一次会话切换。用当天复盘时段的 15～20 分钟，记录在工程外。

值班员看到“已提交人工复核”就断网了。回来时同事已经审批，前端却还在转圈。你要让他能核对工单、看懂漏掉的步骤，并且换班后看不到上一人的草稿。面试时可以先演这 60 秒，再画图讲你怎么分配状态。

| 日期 | 动手实验 | 收工条件 |
|---|---|---|
| [D43](#d43) | 给时间线写状态转移 | 重复、缺号、旧请求都有测试 |
| [D44](#d44) | 给第四周的审批结果加回放页 | 断线续接、刷新和离开页面都可复现 |
| [D45](#d45) | 检查求职进展 | 选出下周最值得补的一项 |
| [D46](#d46) | 在接收中途换站、撤权 | 旧引用、旧草稿和迟到回调都不串站 |
| [D47](#d47) | 用浏览器自动复测 | 宽屏、窄屏各跑一遍 |
| [D48](#d48) | 测量长列表与系统设计模拟面 | 留一张有口径的表，半天机动 |
| [D49](#d49) | 休息 | 保留演示录像 |

首次运行只需要根依赖，浏览器自动化在 D47 单独安装。赶面试可先运行[D44](#start7)的完成版。

**练习起点**　沿用[上周工程](../week-06/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 6 ./before-w7`，成功后进入 `before-w7`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

**从终端回到页面。** 先在练习工程中执行 `node --test tests/*.test.mjs`。第六周起点应通过 67 项，本周完成版应通过 72 项。第四周的确认发生在练习数据库里，页面读取的是由审批服务生成的结果快照。下文把快照内容和原问答页都给全，手写时无需从压缩包搬文件。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D43](#d43)　`shared/timeline.ts`、`tests/timeline.test.mjs`
- [D44](#d44)　`tests/snapshot.mjs`、`server/fixtures/replay.json`、`server/api/replay.post.ts`、`app/ChatHome.vue`、`app/app.vue`、`app/pages/index.vue`、`app/pages/timeline.vue`
- [D47](#d47)　`labs/browser/package.json`、`labs/browser/check.mjs`

<a id="d43"></a>

## D43 · 如果第 4 条比第 3 条先到

### 什么是“由事件重建页面”

普通详情页拿到一个对象就能显示。执行时间线每次只拿到一小步，前端需要把上次状态和新事件合成新的状态。这样的函数常叫 reducer。它不发起网络请求，也不直接修改 DOM，所以可以用输入序列精准复现故障。

| 字段 | 回答的问题 | 不能拿来替代 |
|---|---|---|
| run | 这属于哪次任务 | 登录身份 |
| seq | 在这次任务中排第几 | 工单编号 |
| done | 生产者是否发出终态 | 网络是否刚好断开 |
| phase | 当前视图是接收中、暂停还是完成 | 后台审批状态 |

例如已收到 1、2，下一条却是 4。去重只能说明它没出现过，无法证明 3 已经收到。把游标推进到 4 就会失去补齐 3 的机会。

先看 [TS 20 §20.1～20.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第20章-AgenticUI与生成式界面.md)，只带一个问题回来。用户看见的“查到告警 701”和模型下一轮需要的工具调用 ID 是否应共用一个数组？再翻 [TS 14 §14.2、14.6](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第14章-上下文工程与记忆系统.md)，画三列。

| 数据 | 谁负责 | 何时丢弃 |
|---|---|---|
| 带工具参数和结果的模型历史 | 第三周 `review` 内的 history | 这次调用结束后，本实验不持久化 |
| 工单是否存在 | 第四周 `findOrder` 的查询结果 | 重新进入时向服务端核对快照 |
| 展示行和未保存的复核草稿 | 当前页面 | 切换身份、撤权或卸载 |

### 先用纸笔跑一个反例

假定当前任务为 a，连续收到 `a1 a2 a2 b3 a4`。如果只保存最大的序号，重连会说“我看到 4 了”，第 3 条就永远漏掉。今天约定同一任务从 1 连续递增，只有最后一条带 `done`。预期页面保留 1、2，状态为暂停，重连传 `after=2`。服务端重发 2、3、4，第二个 2 应被忽略。

先在根目录执行 `New-Item -ItemType Directory -Force -Path shared`。用 `initial(run)` 创建初始状态，让 `advance(view, event)` 返回下一帧。把判断顺序写在纸上再看实现。这里所有历史行都保留，所以行数恰好等于连续序号。以后裁剪历史，必须另存游标。

#### 写入 `shared/timeline.ts`

~~~ts
export type Site = 'A' | 'B'
export type StepEvent = { run: string, seq: number, label: string, done: boolean }
export type Snapshot = { run: string, site: Site, device: string, order: string | null }
export type View = { run: string, rows: StepEvent[], phase: 'running' | 'paused' | 'done' }

export function initial(run: string): View {
  return { run, rows: [], phase: 'running' }
}

export function advance(view: View, event: StepEvent): View {
  if (view.phase !== 'running' || event.run !== view.run || event.seq <= view.rows.length) return view
  if (!Number.isSafeInteger(event.seq) || event.seq !== view.rows.length + 1)
    return { ...view, phase: 'paused' }
  return { ...view, rows: [...view.rows, event], phase: event.done ? 'done' : 'running' }
}

// ReadableStream 的分块与协议行没有一一对应关系。
export async function readLines(body: ReadableStream<Uint8Array>, receive: (e: StepEvent) => void) {
  const reader = body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let buffer = ''
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      buffer += decoder.decode(chunk.value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()!
      for (const line of lines) {
        if (!line.trim()) continue
        const event = JSON.parse(line)
        if (event?.revoked === true) throw new Error('REVOKED')
        if (!event || typeof event.run !== 'string' || typeof event.label !== 'string'
          || !Number.isSafeInteger(event.seq) || event.seq < 1 || typeof event.done !== 'boolean')
          throw new Error('BAD_EVENT')
        receive(event)
      }
    }
    buffer += decoder.decode()
    if (buffer.trim()) throw new Error('INCOMPLETE_LINE')
  }
  finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
~~~

`readLines` 处理的是换行分隔的 JSON。网络块可能只包含半个汉字，也可能拼着三行。流式解码保留残缺字节，buffer 保留残行，只有收到换行才交给页面。连接结束仍有半行就报错，不能把断网画成成功。

#### 写入 `tests/timeline.test.mjs`

~~~js
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, initial, readLines } from '../shared/timeline.ts'

const first = { run: 'a', seq: 1, label: '核对原文', done: false }
const last = { ...first, seq: 2, label: '已完成', done: true }
test('重复、跨任务和终态后的事件都不能改写画面', () => {
  const one = advance(initial('a'), first)
  assert.equal(advance(one, first), one)
  assert.equal(advance(one, { ...last, run: 'b' }), one)
  const end = advance(one, last)
  assert.equal(end.phase, 'done')
  assert.equal(advance(end, { ...first, seq: 3 }), end)
  assert.deepEqual(end.rows.map(x => x.seq), [1, 2])
})
test('缺号先暂停，从最后连续位置恢复', () => {
  const gap = advance(initial('a'), last)
  assert.equal(gap.phase, 'paused')
  assert.equal(gap.rows.length, 0)
  const resumed = [first, last].reduce(advance, { ...gap, phase: 'running' })
  assert.equal(resumed.phase, 'done')
})

function stream(text) {
  const bytes = new TextEncoder().encode(text)
  return new ReadableStream({
    start(c) {
      for (let i = 0; i < bytes.length; i += 2) c.enqueue(bytes.slice(i, i + 2))
      c.close()
    },
  })
}
test('中文按两字节拆包也能还原两条消息', async () => {
  const rows = []
  await readLines(stream(JSON.stringify(first) + '\n' + JSON.stringify(last) + '\n'), e => rows.push(e))
  assert.deepEqual(rows, [first, last])
})
test('半行断开或结构错误均不能当作完成', async () => {
  await assert.rejects(readLines(stream('{"seq":1'), () => {}), /INCOMPLETE_LINE/)
  await assert.rejects(readLines(stream('{}\n'), () => {}), /BAD_EVENT/)
})

test('流中撤权，后续行不能再进入页面', async () => {
  const rows = []
  const body = stream('{"revoked":true}\n' + JSON.stringify(last) + '\n')
  await assert.rejects(readLines(body, e => rows.push(e)), /REVOKED/)
  assert.deepEqual(rows, [])
})
~~~

```powershell
node --test tests/timeline.test.mjs
```

预期 5 项通过。临时去掉 `event.run !== view.run`，验证第一项会变红，再恢复。面试追问“为什么不用 Set”时，用 a4 的例子解释去重和补缺分别解决什么问题。

<a id="d44"></a>

## D44 · 把真实审批逻辑的结果送到浏览器

### 从字节到可显示的一行

HTTP 的一个数据块可能只有半个汉字，也可能有两行半 JSON。NDJSON 约定每个 JSON 后面有换行。TextDecoder 先拼回多字节字符，buffer 再保留没有换行的尾巴，完整一行才交给 JSON.parse。若最后半行被截断，不能显示“完成”。

同一页面暂停后，已收到的行还在内存里，可以用连续位置续接。刷新后组件状态已经丢失，只能重新取得服务端快照、从零重放。用户尚未保存的草稿既没有发送给服务器，也没有持久化，因此不会恢复。

### 第一步，造出两个可核对的结局

在 `tests/snapshot.mjs` 里复用内存库、脚本模型和第四周服务。每次都新建练习库，A 站通过，B 站驳回。先核对审批状态，再核对工单。查不到单也可能是尚未处理，单靠空结果无法证明已驳回。六条展示文案由脚本根据结果整理，浏览器只能读到回放。最终快照会先于动画显示，已经建单的事实不必等到第六行才告诉用户。

#### 写入 `tests/snapshot.mjs`

~~~js
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { desk, operator, reviewer, target } from './desks.mjs'
import { lookup } from '../server/agent/lookup.ts'
import { change, createDraft, findOrder } from '../server/agent/workflow.ts'
import { scripted } from './lab.mjs'

const db = await desk()
const result = {}
try {
  for (const [site, device] of [['A', 'INV-001'], ['B', 'INV-003']]) {
    const author = { ...operator, site, id: 'writer-' + site }
    const reader = { ...reviewer, site, id: 'reader-' + site }
    const response = await lookup(db, author, device, 'E17 是什么？', scripted)
    assert.equal(response.kind, 'citation')
    const proof = response.evidence
    const draft = await createDraft(db, author, proof)
    const key = { ...target(draft.version), alarmId: proof.alarmId }
    const pending = await change(db, author, key, 'submit')
    const decision = await change(db, reader, { ...key, version: pending.version }, site === 'A' ? 'confirm' : 'reject')
    assert.equal(decision.state, site === 'A' ? 'created' : 'rejected')
    const order = await findOrder(db, reader, proof.alarmId)
    assert.equal(order, site === 'A' ? 'WO-701' : null)
    result[site] = {
      device, order, labels: [
        '查询设备 ' + device, '查到告警 ' + proof.alarmId, '引用 ' + proof.citation,
        proof.quote, '已提交人工复核', order ? '已创建 ' + order : '已驳回，未建单',
      ],
    }
  }
  const url = new URL('../server/fixtures/replay.json', import.meta.url)
  if (process.argv.includes('--write')) await writeFile(url, JSON.stringify(result, null, 2) + '\n')
  assert.deepEqual(JSON.parse(await readFile(url, 'utf8')), result)
  console.log('verified', result.A.order, result.B.order)
}
finally {
  await db.close()
}
~~~

先创建目录。**有快照时保留原文件**，这样才能发现审批逻辑变动。手写时可以把下方 `replay.json` 全文保存为基准，再执行验证。若想练习从零生成，留空该路径，下面的命令仅在文件不存在时写入。

```powershell
New-Item -ItemType Directory -Force -Path server/fixtures, app/pages
if (-not (Test-Path -LiteralPath server/fixtures/replay.json)) {
  node tests/snapshot.mjs --write
  if ($LASTEXITCODE -ne 0) { throw '初次生成失败，先检查审批流程' }
}
node tests/snapshot.mjs
if ($LASTEXITCODE -ne 0) { throw '快照不一致，请逐项比较差异' }
```

应见 `verified WO-701 null`。不带 `--write` 时，脚本会重新执行两站审批并与磁盘文件比对。刚由脚本生成的结果还要和下面的独立样本逐项核对，特别注意 B 站的 `order` 是 JSON 的 `null`，最后一行还要明确写出驳回。

#### 写入 `server/fixtures/replay.json`

~~~json
{
  "A": {
    "device": "INV-001",
    "order": "WO-701",
    "labels": [
      "查询设备 INV-001",
      "查到告警 701",
      "引用 PV-A-v2-E17",
      "采集数据过期，核对最近采集时间并交运维复核。",
      "已提交人工复核",
      "已创建 WO-701"
    ]
  },
  "B": {
    "device": "INV-003",
    "order": null,
    "labels": [
      "查询设备 INV-003",
      "查到告警 702",
      "引用 PV-B-v2-E17",
      "通信记录不完整，核对网关日志并交运维复核。",
      "已提交人工复核",
      "已驳回，未建单"
    ]
  }
}
~~~

### 第二步，明确重连协议

新建下面的接口。`enter` 选择虚构身份，`status` 核对会话和工单，`feed` 只收任务号和连续位置，`revoke` 撤销。每 360 ms 放一行，重连特意多发上一行。这个延迟只为方便手动操作。浏览器从未向 `change` 发送第二次确认。

#### 写入 `server/api/replay.post.ts`

~~~ts
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import samples from '../fixtures/replay.json'
import type { Site, Snapshot } from '../../shared/timeline'

type Ticket = { run: string, site: Site, until: number }
const tickets = new Map<string, Ticket>()
const cookie = 'opsmind_replay'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const body = await readBody(event)
  const id = getCookie(event, cookie) ?? ''
  for (const [key, ticket] of tickets) {
    if (ticket.until <= Date.now()) tickets.delete(key)
  }
  const show = (ticket: Ticket): Snapshot => ({
    run: ticket.run, site: ticket.site,
    device: samples[ticket.site].device, order: samples[ticket.site].order,
  })
  // 教学用角色切换器，只有两份虚构样本可选。
  if (body?.action === 'enter' && (body.site === 'A' || body.site === 'B')) {
    tickets.delete(id)
    if (tickets.size >= 100) throw createError({ statusCode: 429 })
    const token = randomUUID()
    const ticket = { run: randomUUID(), site: body.site, until: Date.now() + 600000 }
    tickets.set(token, ticket)
    setCookie(event, cookie, token, { path: '/', httpOnly: true, sameSite: 'strict', maxAge: 600 })
    return show(ticket)
  }
  const ticket = tickets.get(id)
  if (!ticket) throw createError({ statusCode: 401 })
  if (body?.action === 'status') return show(ticket)
  if (body?.run !== ticket.run) throw createError({ statusCode: 403 })
  if (body.action === 'revoke') {
    tickets.delete(id)
    deleteCookie(event, cookie, { path: '/' })
    return { revoked: true }
  }
  const { labels } = samples[ticket.site]
  if (body.action !== 'feed' || !Number.isInteger(body.after) || body.after < 0 || body.after > labels.length)
    throw createError({ statusCode: 400 })

  // 模拟至少一次投递：重连时先重发最后一条，故意让客户端去重。
  let i = Math.max(0, body.after - 1)
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async pull(controller) {
      await delay(360)
      if (tickets.get(id) !== ticket || Date.now() >= ticket.until) {
        controller.enqueue(encoder.encode('{"revoked":true}\n'))
        controller.close()
        return
      }
      const row = { run: ticket.run, seq: i + 1, label: labels[i], done: i + 1 === labels.length }
      controller.enqueue(encoder.encode(JSON.stringify(row) + '\n'))
      if (++i >= labels.length) controller.close()
    },
  })
  return new Response(stream, { headers: {
    'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'private, no-store',
  } })
})
~~~

### 第三步，把旧问答保留在首页

先把下面的旧问答页写进 `app/ChatHome.vue`。它与第一周末的组件内容相同，已有工程也可以复制原 `app/app.vue` 到这个新路径。**保留旧组件后再覆盖入口**，新入口只负责渲染匹配的路由。首页通过 import 把旧问答嵌回去，时间线拥有自己的挂载和卸载周期。

#### 写入 `app/ChatHome.vue`

~~~vue
<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { cases } from '../shared/cases'
import type { Answer, Input, Scenario } from '../shared/contract'

const modes: Record<Scenario, string> = {
  normal: '正常',
  missing: '缺少复核字段',
  wrongType: '布尔值变成字符串',
  invalid: '无法解析的文本',
  slow: '慢请求 · 2.2 秒',
  timeout: '超时 · 4.8 秒',
}
const labels = { supported: '有依据', insufficient: '资料不足', blocked: '需要人工复核' }
const hints: Record<string, string> = {
  INVALID_INPUT: '设备编号或问题不符合要求。',
  MOCK_ONLY: '真实模式请将实验场景切回正常。',
  CONFIG_ERROR: '请检查服务端模式、模型名和密钥配置。',
  INVALID_OUTPUT: '回答格式或证据不合要求，已拦截。',
  PROVIDER_AUTH: '请检查服务端密钥、地域及模型授权。',
  PROVIDER_ERROR: '模型服务异常，请检查服务端配置与网络。',
  RATE_LIMIT: '触发调用频率限制，请稍后重试。',
  MODEL_TIMEOUT: '模型服务响应超时。',
}

const deviceId = ref<Input['deviceId']>('M1')
const question = ref<string>(cases[0].question)
const scenario = ref<Scenario>('normal')
const state = ref<'idle' | 'pending' | 'success' | 'error'>('idle')
const result = ref<Answer | null>(null)
const error = ref('')
const elapsed = ref(0)
const submitted = ref('')
let version = 0
let current: AbortController | undefined

onBeforeUnmount(invalidate)

function invalidate() {
  version++
  current?.abort()
  current = undefined
  elapsed.value = 0
  result.value = null
  error.value = ''
  submitted.value = ''
  state.value = 'idle'
}

function choose(item: typeof cases[number]) {
  invalidate()
  deviceId.value = item.deviceId
  question.value = item.question
}

async function ask() {
  if (state.value === 'pending') return
  invalidate()
  const mine = version
  const input: Input = { deviceId: deviceId.value, question: question.value.trim(), scenario: scenario.value }
  if (!input.question) {
    state.value = 'error'
    error.value = '请先输入问题。'
    return
  }
  submitted.value = input.deviceId + ' · ' + input.question
  state.value = 'pending'
  const start = performance.now()
  const controller = new AbortController()
  current = controller
  const limit = input.scenario === 'timeout' ? 3000 : 18000
  const timer = setTimeout(() => controller.abort(), limit)
  try {
    const answer = await $fetch<Answer>('/api/ai/chat', {
      method: 'POST',
      body: input,
      signal: controller.signal,
      retry: 0,
    })
    if (mine !== version) return
    result.value = answer
    state.value = 'success'
  }
  catch (cause) {
    if (mine !== version) return
    const failure = cause as { data?: { statusMessage?: string } }
    const reason = failure?.data?.statusMessage ?? ''
    error.value = controller.signal.aborted
      ? '请求超时，问题已保留。'
      : hints[reason] ?? '请求失败，请检查网络与服务。'
    state.value = 'error'
  }
  finally {
    clearTimeout(timer)
    if (current === controller) current = undefined
    if (mine === version) elapsed.value = Math.round(performance.now() - start)
  }
}

function retryNormal() {
  scenario.value = 'normal'
  void ask()
}
</script>

<template>
  <main>
    <header><b>OpsMind</b><span>A 站 · 设备告警复核</span></header>
    <h1>核对告警与处理依据</h1>
    <p class="intro">仅输入虚构资料。实验场景仅供模拟模式使用，真实调用可能计费。</p>
    <div class="layout">
      <form @submit.prevent="ask">
        <div class="fields">
          <label>设备编号
            <select v-model="deviceId" @change="invalidate">
              <option>M1</option>
              <option>M2</option>
            </select>
          </label>
          <label>实验场景
            <select v-model="scenario" @change="invalidate">
              <option v-for="(name, key) in modes" :key="key" :value="key">{{ name }}</option>
            </select>
          </label>
        </div>
        <label for="question">你的问题</label>
        <textarea id="question" v-model="question" rows="3" maxlength="200" @input="invalidate" />
        <button class="primary" :disabled="state === 'pending'">
          {{ state === 'pending' ? '查询中…' : '提交问题' }}
        </button>
        <button v-if="state === 'pending'" type="button" @click="invalidate">停止等待</button>
        <details>
          <summary>选择练习题 · 10 题</summary>
          <button v-for="item in cases" :key="item.id" class="case" type="button" @click="choose(item)">
            {{ item.id }} · {{ item.question }}
          </button>
        </details>
      </form>
      <section aria-label="复核结果" aria-live="polite" :aria-busy="state === 'pending'">
        <div class="row">
          <b>复核结果</b>
          <small v-if="state === 'success' || state === 'error' && submitted">{{ elapsed }} ms</small>
        </div>
        <p v-if="submitted" class="asked">{{ submitted }}</p>
        <p v-if="state === 'idle'">提交后查看结论、原文和待核实事项。</p>
        <p v-else-if="state === 'pending'">正在查询。修改输入可发起新的请求。</p>
        <template v-else-if="state === 'error'">
          <p role="alert">{{ error }}</p>
          <button v-if="submitted" type="button" @click="retryNormal">以正常场景重试</button>
        </template>
        <template v-else-if="result">
          <span class="badge">{{ result.mode === 'mock' ? '模拟回答' : '真实模型' }} · {{ labels[result.status] }}</span>
          <h2>{{ result.conclusion }}</h2>
          <h3>原始记录{{ result.evidenceId ? ' · ' + result.evidenceId : '' }}</h3>
          <p>{{ result.evidence ?? '无可引用记录' }}</p>
          <h3>待核实事项</h3>
          <p>{{ result.needsReview ? result.reviewNote : '无' }}</p>
        </template>
      </section>
    </div>
  </main>
</template>

<style>
* { box-sizing: border-box; }
body { margin: 0; color: #15363b; background: #f1f6f5; font: 16px/1.65 system-ui, sans-serif; }
main { max-width: 1060px; margin: auto; padding: 32px 18px; }
header, .row { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
header { padding-bottom: 15px; border-bottom: 1px solid #cadad7; }
header b { color: #006657; font-size: 24px; }
h1 { font-size: clamp(25px, 4vw, 34px); margin: 32px 0 4px; }
.intro, small, .asked { color: #526d71; }
.intro { margin: 0 0 24px; }
.layout, .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
.fields { grid-template-columns: 1fr 2fr; gap: 12px; }
form, section { min-width: 0; padding: clamp(16px, 3vw, 26px); border: 1px solid #d4e2df; border-radius: 16px; background: white; }
label, h3 { font-size: 15px; font-weight: 650; }
h3 { border-top: 1px solid #dce8e5; padding-top: 14px; margin-bottom: 4px; }
h3 + p { margin-top: 0; }
p, h2 { overflow-wrap: anywhere; }
textarea, select, button { color: inherit; background: white; font: 400 16px/1.5 system-ui, sans-serif; border-radius: 8px; padding: 10px; border: 1px solid #89a8a4; }
textarea, select { width: 100%; display: block; margin: 7px 0 16px; }
button, summary { cursor: pointer; }
.primary { width: 100%; color: white; background: #006657; border-color: #006657; font-weight: 650; }
button:disabled { opacity: .65; cursor: wait; }
details { margin-top: 20px; }
summary, h2 { color: #006657; }
.case { display: block; width: 100%; margin-top: 8px; text-align: left; font-size: 14px; }
button:hover:not(:disabled) { border-color: #006657; box-shadow: 0 0 0 1px #006657; }
.badge { display: inline-block; background: #e1f4ed; color: #005647; border-radius: 6px; padding: 4px 9px; font-size: 14px; }
h2 { font-size: 22px; margin-top: 8px; }
[role="alert"] { color: #a12023; }
:focus-visible { outline: 3px solid #207974; outline-offset: 3px; }
@media (max-width: 760px) { .layout { grid-template-columns: 1fr; } }
@media (max-width: 420px) { .fields { grid-template-columns: 1fr; gap: 0; } }
</style>
~~~

接下来从上到下写入口、首页和时间线。先读 play 里的 after 和 pause，切站细节留给 D46。

#### 写入 `app/app.vue`

~~~vue
<template>
  <NuxtPage />
</template>
~~~

#### 写入 `app/pages/index.vue`

~~~vue
<script setup lang="ts">
import ChatHome from '../ChatHome.vue'
</script>

<template>
  <div>
    <nav style="padding: 1rem; text-align: center">
      <NuxtLink to="/timeline">打开告警执行时间线 →</NuxtLink>
    </nav>
    <ChatHome />
  </div>
</template>
~~~

#### 写入 `app/pages/timeline.vue`

~~~vue
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { advance, initial, readLines } from '../../shared/timeline'
import type { Site, Snapshot } from '../../shared/timeline'

const info = ref<Snapshot | null>(null)
const view = shallowRef(initial(''))
const note = ref('')
const message = ref('正在核对会话')
const switching = ref(false)
const busy = ref(false)
let version = 0
let controller: AbortController | undefined

function halt() {
  version++
  controller?.abort()
  controller = undefined
  busy.value = false
}

function clearLocal(text: string) {
  halt()
  info.value = null
  view.value = initial('')
  note.value = ''
  message.value = text
}

function pause() {
  if (!info.value || view.value.phase === 'done') return
  halt()
  view.value = { ...view.value, phase: 'paused' }
  message.value = '已暂停，可从连续位置重连'
}

async function play() {
  const active = info.value
  if (!active || view.value.phase === 'done') return
  halt()
  const mine = version
  controller = new AbortController()
  busy.value = true
  view.value = { ...view.value, phase: 'running' }
  message.value = '接收中'
  try {
    const response = await fetch('/api/replay', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'feed', run: active.run, after: view.value.rows.length }),
      signal: controller.signal,
    })
    if (mine !== version) return
    if ([401, 403].includes(response.status)) return clearLocal('会话已失效，请重新选择')
    if (!response.ok || !response.body) throw new Error('STREAM_ERROR')
    await readLines(response.body, (row) => {
      if (mine !== version) return
      view.value = advance(view.value, row)
      if (view.value.phase === 'paused') pause()
    })
    if (mine !== version) return
    if (view.value.phase !== 'done') return pause()
    message.value = '回放完成'
  }
  catch (e) {
    if (mine !== version) return
    if (e instanceof Error && e.message === 'REVOKED') clearLocal('权限已撤销')
    else pause()
  }
  finally {
    if (mine === version) busy.value = false
  }
}

async function choose(site?: Site, revoke = false) {
  if (switching.value) return
  switching.value = true
  const previous = info.value?.run
  clearLocal('正在核对会话')
  const mine = version
  try {
    const result = await $fetch<Snapshot | { revoked: true }>('/api/replay', {
      method: 'POST', retry: 0, timeout: 5000,
      body: revoke ? { action: 'revoke', run: previous } : site ? { action: 'enter', site } : { action: 'status' },
    })
    if (mine !== version) return
    if ('revoked' in result) {
      message.value = '权限已撤销'
      return
    }
    info.value = result
    view.value = initial(result.run)
    void play()
  }
  catch {
    if (mine === version) message.value = '未取得会话，请联网后选择演示身份'
  }
  finally {
    switching.value = false
  }
}

onMounted(() => { void choose() })
onBeforeUnmount(halt)

const samples = shallowRef<number[]>([])
const timing = ref('')
async function measure(limit: number) {
  samples.value = []
  await nextTick()
  const data = Array.from({ length: 3000 }, (_, i) => i + 1)
  const start = performance.now()
  samples.value = data.slice(-limit)
  await nextTick()
  timing.value = samples.value.length + ' 行 · ' + (performance.now() - start).toFixed(2) + ' ms'
}
</script>

<template>
  <main>
    <NuxtLink to="/">← 返回问答</NuxtLink>
    <header>
      <small>OPSMIND / 07 · 虚构数据 · 只读回放</small>
      <h1>告警执行时间线</h1>
      <p>切换演示身份会清空本页草稿。刷新后重新核对工单，从头回放。</p>
    </header>
    <nav aria-label="演示身份">
      <button :disabled="switching" @click="choose('A')">A 站 · 值班员</button>
      <button :disabled="switching" @click="choose('B')">B 站 · 值班员</button>
      <button :disabled="!info || switching" @click="choose(undefined, true)">撤销会话</button>
    </nav>
    <p role="status">{{ message }}</p>
    <section v-if="info" :key="info.run">
      <h2>{{ info.site }} 站 / {{ info.device }}</h2>
      <p data-testid="order">服务端快照 · {{ info.order ?? '未建单' }}</p>
      <button :disabled="!busy" @click="pause">暂停接收</button>
      <button :disabled="view.phase !== 'paused'" @click="play">重连</button>
      <ol aria-label="执行步骤">
        <li v-for="row in view.rows" :key="row.run + ':' + row.seq">{{ row.label }}</li>
      </ol>
      <label>复核草稿（仅本页）
        <textarea v-model="note" maxlength="300" rows="2" />
      </label>
    </section>
    <details>
      <summary>性能实验 · 3000 条模拟事件</summary>
      <p>测量更新到 Vue 完成 DOM 提交的间隔。截取最近 60 条会隐藏更早的内容。</p>
      <button @click="measure(3000)">显示全部</button>
      <button @click="measure(60)">最近 60 条</button>
      <output>{{ timing }}</output>
      <div class="sample">
        <div v-for="id in samples" :key="id">模拟事件 {{ id }}</div>
      </div>
    </details>
  </main>
</template>

<style scoped>
main { max-width: 760px; margin: 5vh auto; padding: 20px; font: 16px/1.65 system-ui, sans-serif; color: #163a39; }
header { margin-top: 24px; }
a, small, summary, [role=status] { color: #006b61; }
h1, h2 { line-height: 1.25; margin: .4em 0; }
section, details { border: 1px solid #cededb; border-radius: 14px; padding: 18px; margin-top: 18px; }
button { margin: 4px 8px 4px 0; background: #08645b; color: white; border: 0; padding: 10px 16px; border-radius: 8px; font: inherit; }
button, summary { cursor: pointer; }
button:disabled { opacity: .48; cursor: default; }
li { padding: 6px; border-bottom: 1px solid #e7efed; }
textarea { display: block; width: 100%; box-sizing: border-box; padding: 10px; font: inherit; }
.sample { max-height: 180px; overflow: auto; }
</style>
~~~

<a id="start7"></a>

### 启动与手动验收

```powershell
node tests/snapshot.mjs
npm run dev -- --port 3107
```

等开发服务编译完成，打开 [本机时间线](http://127.0.0.1:3107/timeline)。若刚启动出现 503，等终端显示就绪后再刷新。第一次提示未取得会话是正常的。先把开发者工具的 Network 打开，筛选 `replay`，按下面次序试。

| 操作 | Network 或页面证据 | 哪些东西保留 |
|---|---|---|
| 选 A 站，第二条出现时暂停，写一行草稿 | 快照已有 WO-701，列表停在已收行 | 草稿、列表、任务号 |
| Network 选 Offline，点重连 | 请求失败，页面仍可重连 | 已收行不能清空 |
| 切回在线，再重连 | `after` 等于暂停时的行数，最终六条，只有一行“已创建” | 草稿还在 |
| 刷新，或返回问答再进入 | 先请求 status，再从 0 播放 | 仅恢复会话对应的快照，草稿丢失 |
| 重启服务再刷新 | 内存会话丢失，需要重新选站 | 样本文件保留 |

若错过暂停时机，重新点 A 站启动一轮。回放结束后“暂停接收”和“重连”都会禁用。若一次出现六行，先直连本机端口，检查中间层是否缓冲响应。解释给面试官听时，分开讲“停止接收”和“取消业务任务”。这里停止的是读取，后台已经提交的写操作要用[第四周的查询与幂等处理](../week-04/README.md)核对。

<a id="d45"></a>

## D45 · 查一下求职卡在了哪一轮

### 先确定比较对象

投递数、实际面试数、已经知道结果的面试数代表三种不同集合。假设参加技术面五次，其中两次晋级、一次结束、两次待反馈。已出结果的晋级率是 2/3。若按所有参加过的技术面计算是 2/5。这两个值回答不同问题。先写出分母再解释表现。

只用自己的投递记录。按公司和岗位去重，同一岗位三次沟通只记一次。对最近已出结果的技术面，计算进入下一轮数除以已明确通过或淘汰的岗位数。待反馈单列，分母为零时填“待观察”。再对照面试笔记找两次以上被追问的同一问题。

| 地点与岗位 | 已出结果 / 待反馈 | 下一轮 / 已出结果 | 固定税前月薪 | 预计入职日 | 下一步和日期 |
|---|---|---|---|---|---|
| 苏州 / 自填 |  |  | 待核实 |  |  |
| 上海 / 自填 |  |  | 待核实 |  |  |

把固定月薪 20K 和奖金分开确认。上海单独列通勤或搬家成本、到岗要求，优先跟进有望在 3 月底前入职的机会。如果投递后很少有回应，先改首屏和演示链接。若连续两场卡在同一道题，把 D48 的模拟面换成那一题。

<a id="d46"></a>

## D46 · 切站后的最后一条 A 站消息

### 切账号后，哪个请求还可以写界面

假设 A 请求把一批消息解码到了内存，随后用户切 B。此时即使 TCP 连接已关闭，之前准备好的回调仍可能运行。清空可见内容只能解决当下。接下来还要让 A 的回调失去写权限。组件中的 version 保护本地回调，服务端 run 与票据保护数据来源。

回放页把切换前的草稿直接丢弃，所以需要在界面上说明。真实系统如果要求保留草稿，还需要独立设计保存、过期和按账号隔离的规则，不能把所有人的草稿放进同一个缓存键。

选 A，在刚出现第一行时输入“仅 A 可见”，马上选 B。等到回放结束，搜索 `WO-701`、`PV-A` 和 `INV-001`，都应消失。草稿应为空，当前证据是 `PV-B-v2-E17`，工单为“未建单”。然后撤销会话并刷新，不能自动恢复 B。

顺着代码读一次竞争条件。`clearLocal` 先递增 version、取消流、清空快照和草稿，才开始异步请求。即使旧请求已经解析完一批行，回调仍会比较 `mine`。旧请求的 `finally` 也得比较，否则它会关掉新请求的加载状态。服务端按会话核对 run，每次发下一行前再次查撤权。只在前端过滤标签挡不住直接请求。

**边界实验**　同一浏览器两个标签共享 Cookie。在第一个页面选 A，第二个页面刷新取得同一任务，趁流还在发送时在第二页撤销。第一页下一次收消息应清空。如果第一页早就播完了，它没有新的网络活动，直到再次核对前仍可能显示旧内容。要覆盖这种情况，可在重新获得焦点时隐藏旧内容并重新验权，再考虑跨标签通知。离线撤销失败也不能声称服务端已退出。这里的身份选择器允许任何本地使用者切站，票据只在单进程保存十分钟。仅用于本机虚构样本。

<a id="fde"></a>

### FDE 交付练习 · 试用与撤权

把界面操作写成给一线用户的三步说明。先在 A 查看摘要，切到 B，等待 A 的旧响应到达。请读者指出此时应该看到什么、旧内容何时必须消失、重新进入该找谁。没有试用者时自己演练，标注模拟。

用 `node --test --test-name-pattern=撤权 tests/sales.test.mjs` 验证销售追问也要重新授权。离线文件生成后不会跟随账号撤权，不能拿来证明浏览器缓存已清空。

**过关**　分别记下服务端拒绝、页面清除、已导出文件回收三项的责任人和实测范围。未实现回收时，讲清真实环境需要另设导出和保留规则。

<a id="d47"></a>

## D47 · 把会反复出错的动作变成测试

### 单元测试和浏览器测试的分工

传两次相同事件给 advance，可以证明 reducer 去重。它无法证明路由切换时清理函数真的执行了。浏览器脚本才会点击按钮、断网、更新 Cookie、重新进入。断言检查用户可见结果，例如最终行数和旧草稿消失。测试脚本不应只断言某个内部函数被调用过。

独立依赖的完整锁文件在[浏览器附录](../locks/browser.md)。自动生成工程时由工具一并写入。

先在终端一停止开发服务，改用生产构建，排除热更新干扰。浏览器检查放在独立目录，根依赖保持不变。

```powershell
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
$env:NITRO_HOST = '127.0.0.1'
$env:NITRO_PORT = '3107'
node .output/server/index.mjs
```

另开终端二，仍在项目根目录。手写时先执行 `New-Item -ItemType Directory -Force -Path labs/browser`，再创建下面两个文件。由 Markdown 生成时，只有同时保留[浏览器锁文件附录](../locks/browser.md)才会生成独立锁文件。

#### 写入 `labs/browser/package.json`

~~~json
{"name":"opsmind-browser","private":true,"type":"module","dependencies":{"playwright-core":"1.66.1"}}
~~~

#### 写入 `labs/browser/check.mjs`

~~~js
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const port = Number(process.argv[2] ?? 3107)
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535)
const base = 'http://127.0.0.1:' + port
const browser = await chromium.launch({
  headless: true,
  ...(process.env.LAB_BROWSER ? { executablePath: process.env.LAB_BROWSER } : { channel: 'msedge' }),
})
try {
  for (const width of [1280, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 850 } })
    const page = await ctx.newPage()
    page.setDefaultTimeout(9000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const text = value => page.getByText(value, { exact: false }).first().waitFor()
    const click = name => page.getByRole('button', { name }).click()
    const rows = page.locator('ol li')
    await page.goto(base + '/timeline')
    await text('未取得会话')
    await click('A 站')
    await rows.nth(1).waitFor()
    await click('暂停接收')
    const count = await rows.count()
    assert.ok(count >= 2 && count < 6)
    await ctx.setOffline(true)
    await click('重连')
    await text('已暂停')
    assert.equal(await rows.count(), count)
    await ctx.setOffline(false)
    await click('重连')
    await text('回放完成')
    assert.equal(await rows.count(), 6)
    assert.equal(new Set(await rows.allTextContents()).size, 6)
    await text('WO-701')
    await page.locator('textarea').fill('A站私有草稿')
    await page.reload()
    await text('WO-701')
    assert.equal(await page.locator('textarea').inputValue(), '')
    await rows.first().waitFor()
    await page.locator('textarea').fill('A站私有草稿')
    await click('B 站')
    await text('回放完成')
    assert.equal(await page.locator('textarea').inputValue(), '')
    assert.doesNotMatch(await page.locator('main').innerText(), /WO-701|PV-A|INV-001|A站私有草稿/)
    await text('PV-B-v2-E17')
    await text('未建单')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await click('撤销会话')
    await text('权限已撤销')
    assert.equal(await rows.count(), 0)
    await page.reload()
    await text('未取得会话')
    await click('A 站')
    await rows.first().waitFor()
    const post = data => ctx.request.post(base + '/api/replay', { data })
    const { run } = await (await post({ action: 'status' })).json()
    assert.equal((await post({ action: 'feed', run: 'stale', after: 0 })).status(), 403)
    assert.equal((await post({ action: 'revoke', run })).status(), 200)
    await text('权限已撤销')
    assert.equal(await rows.count(), 0)
    await click('A 站')
    await rows.first().waitFor()
    await page.getByRole('link', { name: /返回问答/ }).click()
    await page.waitForURL(base + '/')
    await page.getByRole('link', { name: /打开告警/ }).click()
    await text('WO-701')
    await page.locator('summary').click()
    const timings = []
    for (const label of ['显示全部', '最近 60 条']) {
      await click(label)
      const expected = label === '显示全部' ? 3000 : 60
      assert.equal(await page.locator('.sample > div').count(), expected)
      timings.push(await page.locator('output').innerText())
    }
    assert.deepEqual(errors, [])
    console.log('PASS', width, timings)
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
node labs/browser/check.mjs 3107
```

累计 72 项根测试。浏览器另见 `PASS 1280` 和 `PASS 375`。终端一的生产服务要保持运行。若提示连接失败，检查 `NITRO_PORT` 和检查脚本后的端口是否一致。脚本默认调用本机 Edge。如安装在其他路径，可先把 `$env:LAB_BROWSER` 设为本机 Chromium 系浏览器的可执行文件绝对路径。没有浏览器时保留单测结果，把浏览器项记作未测。计时值不用相等。

读一次 `ctx.request` 的断言。它共用当前上下文的 Cookie，尝试传旧任务号应得 403，再用当前任务号撤销，让正在接收的页面自行发现失效。自测时去掉一个清空草稿的赋值，看哪一步会失败。

### 选做 · 用 React 复用同一份状态转移

这道练习单独放在 `labs/react`。它只比较组件生命周期，使用定时器模拟一组有重复消息的输入。先在工程根目录执行以下命令建立隔离目录。依赖不写入主项目，选做文件不计入周末验收。

```powershell
New-Item -ItemType Directory -Force -Path labs/react
'{"private":true,"type":"module"}' | Set-Content -Encoding utf8 labs/react/package.json
npm install --prefix labs/react --save-exact react@19.3.1 react-dom@19.3.1 esbuild@0.28.2
```

把这段完整组件保存为 `labs/react/main.jsx`。

```jsx
import React, { useEffect, useReducer, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { advance, initial } from '../../shared/timeline.ts'
import samples from '../../server/fixtures/replay.json'

function Rows({ run }) {
  const [view, accept] = useReducer(advance, run, initial)
  useEffect(() => {
    const rows = samples[run].labels.map((label, i, list) => ({
      run, seq: i + 1, label, done: i === list.length - 1,
    }))
    const queue = [rows[0], ...rows]
    const timer = setInterval(() => {
      accept(queue.shift())
      if (!queue.length) clearInterval(timer)
    }, 300)
    return () => clearInterval(timer)
  }, [run])
  return <ol>{view.rows.map(row => <li key={row.seq}>{row.label}</li>)}</ol>
}

function App() {
  const [site, setSite] = useState('A')
  return <main>
    {['A', 'B'].map(s => <button key={s} onClick={() => setSite(s)}>{s} 站</button>)}
    <Rows key={site} run={site} />
  </main>
}
createRoot(document.getElementById('root')).render(<App />)
```

编译并打开本地页面，工具会把 Vue 项目里独立的 TS 函数和 JSON 打进同一个文件。

```powershell
./labs/react/node_modules/.bin/esbuild.cmd labs/react/main.jsx --bundle --outfile=labs/react/demo.js
'<!doctype html><meta charset="UTF-8"><div id="root"></div><script src="demo.js"></script>' | Set-Content -Encoding utf8 labs/react/index.html
```

打开 `labs/react/index.html`，A 播放中点 B。B 应只剩六行，最后一行是驳回。key 改变时旧组件卸载，effect 的清理函数停止定时器，新的 reducer 从空列表开始。再去掉 key 观察为何旧 run 会让 B 的消息被忽略，试完恢复。

<a id="d48"></a>

## D48 · 半天，解释“页面卡”究竟测到了什么

### “更快”必须带上代价

`nextTick` 可以等到 Vue 完成这一轮 DOM 更新。它无法说明显示器已经画完，也不能测模型首字延迟。截取最近 60 行减少了更新量，却隐藏了前 2940 行。虚拟滚动还需要让用户滚动时重新访问这些被移出可视区的数据。因此下面测的是列表截断的收益，不能据此宣称已实现虚拟滚动。

**第 1 小时**　在生产构建中展开“性能实验”，固定浏览器、视口和机器，预热一次。每组交替点五轮，抄下数字，排序取第三个作为中位数。检查 DOM 中的行数。测试脚本只取一次，不能直接当作中位数。

| 方案 | 五次耗时 ms | 中位数 | DOM 行数 | 读者能否回看第 1 行 |
|---|---|---|---|---|
| 显示全部 |  |  | 3000 | 能 |
| 最近 60 条 |  |  | 60 | 不能 |

**第 2 小时**　看 `measure` 的起止点。数组构造在计时外，计时包括切片和 Vue 更新到 `nextTick`，浏览器绘制、网络、模型延迟均未单独测。这里只演示截断，完整审计列表还需要回看入口。画一个按游标向前加载、滚动时只渲染可见区的方案，指出用户上滚时如何保持视窗位置。

**第 3 小时**　做 30 分钟系统设计模拟面。先画浏览器、会话、只读事件、工单表，再回答“历史只保留 60 行后为什么不能用 rows.length 重连”“两个请求先后结束时谁能关掉 loading”。剩余时间回听，给每个结论补一条测量或测试证据。

**第 4 小时**　录 60 秒演示。前 20 秒暂停并离线重连，中间 20 秒恢复网络、刷新核对工单，最后 20 秒切站、撤权，说明数据来自本地回放。把个人信息和开发者工具里的 Cookie 排除在画面外。后半天机动。

<a id="d49"></a>

## D49 · 休息

保留视频、状态转移图和一张计时表。[第八周](../week-08/README.md)会沿用第三周的题目，检查两个版本各自答错了什么。
