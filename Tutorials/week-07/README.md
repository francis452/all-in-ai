# 第 7 周｜断网后，值班员还要再点一次确认吗？

**2 月 12～18 日 · D43～49**　[日历](../../ai-learning-roadmap-2027.md#week7) · [第六周](../week-06/README.md) · [本周完整对照包](./week-07.zip)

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

**起点**　沿用 Node 24、PowerShell。在[第六周包](../week-06/week-06.zip)解压后的项目根目录执行 `npm ci` 和 `node --test tests/*.test.mjs`，基线 59 项。赶面试可直接解压本周包，执行 `npm ci` 后从 [D44 启动页](#start7)开始，跳过所有创建、移动和写入样本的步骤。两种方式都无需模型密钥。

<a id="d43"></a>

## D43 · 如果第 4 条比第 3 条先到

先看 [TS 20 §20.1～20.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第20章-AgenticUI与生成式界面.md)，只带一个问题回来。用户看见的“查到告警 701”和模型下一轮需要的工具调用 ID 是否应共用一个数组？再翻 [TS 14 §14.2、14.6](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第14章-上下文工程与记忆系统.md)，画三列。

| 数据 | 谁负责 | 何时丢弃 |
|---|---|---|
| 带工具参数和结果的模型历史 | 第三周 `review` 内的 history | 这次调用结束后，本实验不持久化 |
| 工单是否存在 | 第四周 `findOrder` 的查询结果 | 重新进入时向服务端核对快照 |
| 展示行和未保存的复核草稿 | 当前页面 | 切换身份、撤权或卸载 |

### 先用纸笔跑一个反例

假定当前任务为 a，连续收到 `a1 a2 a2 b3 a4`。如果只保存最大的序号，重连会说“我看到 4 了”，第 3 条就永远漏掉。今天约定同一任务从 1 连续递增，只有最后一条带 `done`。预期页面保留 1、2，状态为暂停，重连传 `after=2`。服务端重发 2、3、4，第二个 2 应被忽略。

先在根目录执行 `New-Item -ItemType Directory -Force -Path shared`。用 `initial(run)` 创建初始状态，让 `advance(view, event)` 返回下一帧。把判断顺序写在纸上再展开。这里所有历史行都保留，所以行数恰好等于连续序号。以后裁剪历史，必须另存游标。

<details>
<summary>对照代码 · shared/timeline.ts</summary>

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

</details>

`readLines` 处理的是换行分隔的 JSON。网络块可能只包含半个汉字，也可能拼着三行。流式解码保留残缺字节，buffer 保留残行，只有收到换行才交给页面。连接结束仍有半行就报错，不能把断网画成成功。

<details>
<summary>对照代码 · tests/timeline.test.mjs</summary>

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

</details>

```powershell
node --test tests/timeline.test.mjs
```

预期 5 项通过。临时去掉 `event.run !== view.run`，验证第一项会变红，再恢复。面试追问“为什么不用 Set”时，用 a4 的例子解释去重和补缺分别解决什么问题。

<a id="d44"></a>

## D44 · 把真实审批逻辑的结果送到浏览器

### 第一步，造出两个可核对的结局

在 `tests/snapshot.mjs` 里复用内存库、脚本模型和第四周服务。每次都新建练习库，A 站通过，B 站驳回。先核对审批状态，再核对工单。查不到单也可能是尚未处理，单靠空结果无法证明已驳回。六条展示文案由脚本根据结果整理，浏览器只能读到回放。最终快照会先于动画显示，已经建单的事实不必等到第六行才告诉用户。

<details>
<summary>对照代码 · tests/snapshot.mjs</summary>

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

</details>

```powershell
New-Item -ItemType Directory -Force -Path server/fixtures, app/pages
node tests/snapshot.mjs --write
node tests/snapshot.mjs
```

应见 `verified WO-701 null`。第二条 Node 命令重新跑一遍审批并比较 `server/fixtures/replay.json`。若结果变化，先查 SQL 和审批逻辑，别用 `--write` 直接覆盖预期。

### 第二步，明确重连协议

新建下面的接口。`enter` 选择虚构身份，`status` 核对会话和工单，`feed` 只收任务号和连续位置，`revoke` 撤销。每 360 ms 放一行，重连特意多发上一行。这个延迟只为方便手动操作。浏览器从未向 `change` 发送第二次确认。

<details>
<summary>对照代码 · server/api/replay.post.ts</summary>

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

</details>

### 第三步，把旧问答保留在首页

从第六周手写时，先执行下面的移动命令一次，原组件内容不动。接着按顺序创建三个文件。先读 `play` 里的 `after` 和 `pause`，把切站的细节留到 D46。

```powershell
Move-Item -LiteralPath app/app.vue -Destination app/ChatHome.vue
```

<details>
<summary>对照代码 · app/app.vue</summary>

~~~vue
<template>
  <NuxtPage />
</template>
~~~

</details>

<details>
<summary>对照代码 · app/pages/index.vue</summary>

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

</details>

<details>
<summary>对照代码 · app/pages/timeline.vue</summary>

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

</details>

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

若一次蹦出六行，先直连本机端口，检查中间层是否缓冲响应。解释给面试官听时，分开讲“停止接收”和“取消业务任务”。这里停止的是读取，后台已经提交的写操作要用[第四周的查询与幂等处理](../week-04/README.md)核对。

<a id="d45"></a>

## D45 · 查一下求职卡在了哪一轮

只用自己的投递记录。按公司和岗位去重，同一岗位三次沟通只记一次。对最近已出结果的技术面，计算进入下一轮数除以已明确通过或淘汰的岗位数。待反馈单列，分母为零时填“待观察”。再对照面试笔记找两次以上被追问的同一问题。

| 地点与岗位 | 已出结果 / 待反馈 | 下一轮 / 已出结果 | 固定税前月薪 | 预计入职日 | 下一步和日期 |
|---|---|---|---|---|---|
| 苏州 / 自填 |  |  | 待核实 |  |  |
| 上海 / 自填 |  |  | 待核实 |  |  |

把固定月薪 20K 和奖金分开确认。上海单独列通勤或搬家成本、到岗要求，优先跟进有望在 3 月底前入职的机会。如果投递后很少有回应，先改首屏和演示链接。若连续两场卡在同一道题，把 D48 的模拟面换成那一题。

<a id="d46"></a>

## D46 · 切站后的最后一条 A 站消息

选 A，在刚出现第一行时输入“仅 A 可见”，马上选 B。等到回放结束，搜索 `WO-701`、`PV-A` 和 `INV-001`，都应消失。草稿应为空，当前证据是 `PV-B-v2-E17`，工单为“未建单”。然后撤销会话并刷新，不能自动恢复 B。

顺着代码读一次竞争条件。`clearLocal` 先递增 version、取消流、清空快照和草稿，才开始异步请求。即使旧请求已经解析完一批行，回调仍会比较 `mine`。旧请求的 `finally` 也得比较，否则它会关掉新请求的加载状态。服务端按会话核对 run，每次发下一行前再次查撤权。只在前端过滤标签挡不住直接请求。

**边界实验**　同一浏览器两个标签共享 Cookie。在第一个页面选 A，第二个页面刷新取得同一任务，趁流还在发送时在第二页撤销。第一页下一次收消息应清空。如果第一页早就播完了，它没有新的网络活动，直到再次核对前仍可能显示旧内容。要覆盖这种情况，可在重新获得焦点时隐藏旧内容并重新验权，再考虑跨标签通知。离线撤销失败也不能声称服务端已退出。这里的身份选择器允许任何本地使用者切站，票据只在单进程保存十分钟。仅用于本机虚构样本。

<a id="d47"></a>

## D47 · 把会反复出错的动作变成测试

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

另开终端二，仍在项目根目录。手写时先执行 `New-Item -ItemType Directory -Force -Path labs/browser`，再创建下面两个文件。解压本周包时已附独立锁文件。

<details>
<summary>对照代码 · labs/browser/package.json</summary>

~~~json
{"name":"opsmind-browser","private":true,"type":"module","dependencies":{"playwright-core":"1.66.1"}}
~~~

</details>

<details>
<summary>对照代码 · labs/browser/check.mjs</summary>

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

</details>

```powershell
if (Test-Path -LiteralPath labs/browser/package-lock.json) {
  npm ci --prefix labs/browser --ignore-scripts
} else {
  npm install --prefix labs/browser --ignore-scripts
}
if ($LASTEXITCODE -ne 0) { throw '浏览器依赖安装失败' }
node labs/browser/check.mjs 3107
```

累计 64 项根测试。浏览器另见 `PASS 1280` 和 `PASS 375`。默认调用本机 Edge。如安装在其他路径，可先把 `$env:LAB_BROWSER` 设为本机 Chromium 系浏览器的可执行文件绝对路径。没有浏览器时保留单测结果，把浏览器项记作未测。计时值不用相等。

读一次 `ctx.request` 的断言。它共用当前上下文的 Cookie，尝试传旧任务号应得 403，再用当前任务号撤销，让正在接收的页面自行发现失效。自测时去掉一个清空草稿的赋值，看哪一步会失败。

**React 岗选做**　只移植时间线。把同一组 `StepEvent` 喂给 `useReducer(advance, run, initial)`，父组件用 run 作为 key。把订阅放进 `useEffect`，清理函数设置失效标记并中止读取。对照 Vue 的 `onBeforeUnmount`，重复挂载两次后仍应只有六行。没有明确岗位要求就把时间留给投递。

<a id="d48"></a>

## D48 · 半天，解释“页面卡”究竟测到了什么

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
