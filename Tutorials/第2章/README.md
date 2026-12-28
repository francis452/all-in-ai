# OpsMind 实战 · 第 2 章｜从设备查到告警，再查到工单

值班交接时，同事指着 M1 的第一页问：“只有一条没建单，为什么摘要写三条？”先别改数字。用本章的数据，你可以找出另外两条记录，还能解释为什么一条已经恢复的告警仍然算作未建单。

[下载完整源码](./opsmind-chapter-02.zip) · [下载验收表](./opsmind-chapter-02-eval.csv) · [回看第 1 章（下）](../第1章（下）/opsmind-chapter-01c.md)

## 开始前｜先跑通，再拆开看

沿用第一章的 Node.js 24 和 Nuxt。解压到独立目录，进入包含 package.json 的 opsmind-02 文件夹。Windows PowerShell 逐行执行，macOS 可把 npm.cmd 写成 npm。

~~~powershell
cd opsmind-02
npm.cmd ci
npm.cmd test
npm.cmd run sql
npm.cmd run dev
~~~

打开终端给出的本机地址。第一次请求会等待数据库启动。选 M1，先记下两条编号，点下一页，再数一遍未建单的记录。右上角可以切回第一章问答。默认无须模型密钥。

![375 像素宽的 M1 查询结果](./opsmind-chapter-02.png)

本章用 PGlite 在 Nuxt 服务端进程内运行 PostgreSQL。每次新进程首次查询时都会建立独立内存库，重启后重新载入样例。测试、命令行和网页各有自己的库。改完初始化脚本后停止并重启开发服务器，单独运行 sql 命令不会更新网页里的数据。

跟做时建议另解压一份作对照。按照下面的顺序读写 sql、server 和 app 三个目录。第一章的 app/app.vue 已移到 app/ChapterOne.vue，模型调用抽成了可复用的 complete 函数。依赖和锁文件以本章为准。

## 第 08 天 · 60 分钟｜从 W1 追到设备

先花 10 分钟画三张卡片，每张只写一个问题。谁在运行？什么时候发生了什么？谁在跟进这次告警？后两个问题分别对应事件和处理记录。今天先追踪处理状态，暂不记录负责人。

~~~text
devices.id       1 ─── 0..多  alarms.device_id
alarms.id        1 ─── 0..1   orders.alarm_id

W1.alarm_id = 103  →  告警 103.device_id = M1  →  设备 M1.site = A
~~~

用 30 分钟在 sql/init.sql 写出下面的建表部分。主键标识一行，外键要求引用的行存在。工单上的 UNIQUE 额外限制同一告警只能出现一次。若只是普通外键，给 103 再插一张工单也能成功，后面的联表统计就会重复计算它。

站点随设备存储，查询时从设备取。这里假定设备编号全局唯一且不会迁站。M1 和 M2 的型号都是 P-20，按型号关联会把两台设备的历史混在一起。时间用带时区的时间戳，写入时指定 +08，显示时统一转成北京时间。

最后 20 分钟，试着从 W2 反向追踪。答案应为 W2 → 201 → M2 → A。再想想没有工单的 104 应该保存在哪里。它仍有独立的告警行，无须创建空工单。

## 第 09 天 · 60 分钟｜造一组能暴露错误的数据

先用 10 分钟把下表抄到纸上，遮住最后一列自己算一次。

| 设备 | 告警编号 | 有工单 | 未建单数 |
|---|---|---|---:|
| A / M1 | 101、102、103、104 | 103 | 3 |
| A / M2 | 201、202 | 201 | 1 |
| B / M3 | 无 | 无 | 0 |

接下来 30 分钟补齐脚本。**脚本会清空 ops02 下的三张练习表。** 默认运行在新建的内存库。若用独立 PostgreSQL 服务，请专门创建空练习库 opsmind_lab，在源码根目录运行下列命令，勿连接业务库。

~~~powershell
createdb opsmind_lab
psql -X -v ON_ERROR_STOP=1 -d opsmind_lab -f sql/init.sql
psql -X -v ON_ERROR_STOP=1 -d opsmind_lab -f sql/check.sql
~~~

### sql/init.sql

~~~sql
BEGIN;
CREATE SCHEMA IF NOT EXISTS ops02;
SET LOCAL search_path TO ops02;
CREATE TABLE IF NOT EXISTS devices (
 id text PRIMARY KEY, site text NOT NULL, model text NOT NULL,
 status text NOT NULL, installed date NOT NULL
);
CREATE TABLE IF NOT EXISTS alarms (
 id integer PRIMARY KEY, device_id text NOT NULL REFERENCES devices(id),
 occurred_at timestamptz NOT NULL, title text NOT NULL, status text NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
 id text PRIMARY KEY, alarm_id integer UNIQUE NOT NULL REFERENCES alarms(id),
 created_at timestamptz NOT NULL, status text NOT NULL
);
TRUNCATE ops02.orders, ops02.alarms, ops02.devices;
INSERT INTO devices VALUES
 ('M1','A','P-20','运行','2026-01-01'),
 ('M2','A','P-20','运行','2026-02-01'),
 ('M3','B','P-30','备用','2026-03-01');
INSERT INTO alarms VALUES
 (101,'M1','2027-01-11 08:00+08','轴温偏高','已恢复'),
 (102,'M1','2027-01-11 09:00+08','流量偏低','待确认'),
 (103,'M1','2027-01-11 09:00+08','振动偏高','处理中'),
 (104,'M1','2027-01-11 10:00+08','出口压力波动','待确认'),
 (201,'M2','2027-01-11 08:10+08','通信中断','已恢复'),
 (202,'M2','2027-01-11 09:15+08','温度波动','待确认');
INSERT INTO orders VALUES
 ('W1',103,'2027-01-11 09:05+08','处理中'),
 ('W2',201,'2027-01-11 08:15+08','已关闭');
COMMIT;
~~~

BEGIN 和 COMMIT 把重置和写入放在同一事务中。只写 IF NOT EXISTS 能避免表重名，重复插入相同主键依然会失败。这里先一起清空相互引用的三张表，再按设备、告警、工单的顺序写入。修改列定义时要重建练习库或单独做迁移。

最后 20 分钟运行 npm.cmd test。打开 tests/db.test.mjs，找出两次故意失败的插入。M9 不存在，应触发 23503。W9 重复引用 103，应触发 23505。若去掉 UNIQUE 再开一个新测试进程，预测哪条断言会先失败，实验后恢复约束。

## 第 10 天 · 60 分钟｜零条和查不到有何区别

10 分钟写预期，30 分钟读查询，20 分钟用浏览器访问接口。把下表路径接到本机地址后面。

| 路径 | HTTP | 观察点 |
|---|---:|---|
| /api/devices/M1?actor=alice | 200 | total 为 4，第一页有两条 |
| /api/devices/M3?actor=bob | 200 | total 为 0，items 为空 |
| /api/devices/M9?actor=alice | 404 | 设备不存在 |
| /api/devices/M3?actor=alice | 404 | A 站身份看不到 B 站设备 |
| /api/devices/M1 | 403 | 缺少练习身份 |

先读 records 里的第一条 SELECT。站点和设备同时命中才会有设备分组。M3 有设备行，左连接保留了它，计数为零。M9 连设备行都没有，按 d.id 分组后没有任何组。若去掉 GROUP BY，空输入也会产生一行聚合结果，404 就容易被吞掉。

### server/utils/records.ts

~~~ts
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

export async function openLab() {
  const db = new PGlite()
  await db.exec(await readFile('sql/init.sql', 'utf8'))
  return db
}

export async function records(db: PGlite, site: string, device: string, page: number) {
  const info = await db.query<{ total: number, missing: number }>(`
    SELECT count(a.id)::int AS total,
           count(a.id) FILTER (WHERE o.id IS NULL)::int AS missing
    FROM ops02.devices d
    LEFT JOIN ops02.alarms a ON a.device_id=d.id
    LEFT JOIN ops02.orders o ON o.alarm_id=a.id
    WHERE d.site=$1 AND d.id=$2 GROUP BY d.id`, [site, device])
  const summary = info.rows[0]
  if (!summary) return null
  const list = await db.query<{
    id: number, title: string, time: string, status: string,
    ticket: string | null, progress: string | null
  }>(`
    SELECT a.id, a.title, a.status, o.id AS ticket, o.status AS progress,
           to_char(a.occurred_at AT TIME ZONE 'Asia/Shanghai','MM-DD HH24:MI') AS time
    FROM ops02.devices d JOIN ops02.alarms a ON a.device_id=d.id
    LEFT JOIN ops02.orders o ON o.alarm_id=a.id
    WHERE d.site=$1 AND d.id=$2
    ORDER BY a.occurred_at DESC, a.id DESC LIMIT 2 OFFSET $3`,
  [site, device, (page - 1) * 2])
  return { ...summary, items: list.rows }
}
~~~

$1、$2、$3 按顺序取参数数组里的值。设备编号只作为值传入。两次查询都限定站点，第一次算全量，第二次只取可见页。本章只有只读样例，若允许同时写入，需额外考虑两次查询之间数据变化的问题。

## 第 11 天 · 60 分钟｜找出被内连接丢掉的记录

先用 15 分钟给每条告警旁边写上对应工单。没有匹配项留空。接着用 25 分钟逐条运行下列查询。默认模式下可在 sql/check.sql 修改查询后运行 npm.cmd run sql，做完恢复原来三条查询及顺序，自动测试会读取它们。

~~~sql
SELECT a.id FROM ops02.alarms a JOIN ops02.orders o ON o.alarm_id=a.id ORDER BY a.id;
SELECT a.id FROM ops02.alarms a LEFT JOIN ops02.orders o ON o.alarm_id=a.id
WHERE o.id IS NULL ORDER BY a.id;
SELECT d.id, count(*) AS joined_rows, count(a.id) AS total
FROM ops02.devices d LEFT JOIN ops02.alarms a ON a.device_id=d.id
GROUP BY d.id ORDER BY d.id;
~~~

第一条只剩 103、201。第二条先保留全部告警，再筛选右表主键为空的行，所以结果是 **101、102、104、202**。101 已恢复，依然没有工单。是否需要补单还要看业务规则。

第三条对 M3 返回 joined_rows = 1、total = 0。把左连接产生的那行写成 (M3, NULL)，就能看出 COUNT(*) 数的是整行，COUNT(a.id) 只数非空编号。摘要中的 FILTER 也需配合 COUNT(a.id)，否则 M3 可能多出一条未建单记录。

最后 20 分钟，在第二条查询加上 AND a.device_id='M1'，确认只剩三条。再把 WHERE o.id IS NULL 移到 ON 条件里，观察为何六条都出现了。连接时要求非空主键为空，任何工单都匹配不上，左侧六条仍会全部保留。

## 第 12 天 · 60 分钟｜让两页拼起来刚好四条

用 15 分钟按时间倒序排列 M1。103 和 102 同为 09:00，刚好卡在两页之间。只写时间排序时，数据库可以把任何一条放在前面。即使连续运行十次顺序相同，也无法由此保证第十一次的顺序。再按唯一编号降序，103 就排在 102 前面。

接下来 25 分钟读接口。页码只接受 1 到 999999 的十进制正整数字符串，不允许前导零。每页两条，第 p 页跳过 (p − 1) × 2 条。先看从 actor 到 data 的部分，模型分支明天再读。

### server/api/devices/[id].get.ts

~~~ts
import { openLab, records } from '../../utils/records'
import { complete } from '../../utils/model'

let lab: ReturnType<typeof openLab> | undefined

export default defineEventHandler(async (event) => {
  const { actor, page = '1', demo, ai } = getQuery(event)
  const site = actor === 'alice' ? 'A' : actor === 'bob' ? 'B' : null
  if (!site) throw createError({ statusCode: 403 })
  if (typeof page !== 'string' || !/^[1-9]\d{0,5}$/.test(page))
    throw createError({ statusCode: 400 })
  if (demo === 'fail') throw createError({ statusCode: 503 })
  if (demo === 'slow') await new Promise(resolve => setTimeout(resolve, 2500))
  const device = getRouterParam(event, 'id')!
  lab ??= openLab().catch((error) => {
    lab = undefined
    throw error
  })
  const data = await records(await lab, site, device, Number(page))
  if (!data) throw createError({ statusCode: 404 })
  const fact = device + ' 共 ' + data.total + ' 条告警，其中 ' + data.missing + ' 条未建单。'
  let source = '本地模板'
  const config = useRuntimeConfig(event)
  if (ai === '1' && config.aiMode === 'live' && config.aiKey) {
    source = '模型未通过校验，使用模板'
    try {
      const reply = await complete([{ role: 'user', content:
        '输出 JSON 对象，唯一字段 summary 为字符串。根据以下已查询成功的数据，严格按“设备编号 共 N 条告警，其中 K 条未建单。”输出一句话。零也是有效数量。' +
        JSON.stringify({ device, N: data.total, K: data.missing }) }],
      config.aiKey, config.aiModel)
      if (JSON.parse(reply)?.summary === fact) source = '模型已核对'
    }
    catch { /* 保留数据库摘要 */ }
  }
  return { ...data, fact, source }
})
~~~

Alice 和 Bob 是本机教学用的身份开关，任何人都能改 actor。这里演示的是站点过滤，尚未实现登录鉴权。只在本机运行，部署前应从可信会话取得身份并移除故障开关。

最后 20 分钟，在 /api/devices/M1?actor=alice 后面依次追加下表参数。打开开发者工具的网络面板看 HTTP 状态码。

| 参数 | 状态 | items 中的编号 | total |
|---|---:|---|---:|
| &page=1 | 200 | 104、103 | 4 |
| &page=2 | 200 | 102、101 | 4 |
| &page=3 | 200 | 空 | 4 |
| &page=-1 | 400 | 无列表 | 无 |

第三页为空与 M3 的第一页为空含义不同。前者仍有四条历史记录。页面根据 total 控制下一页，接口仍需独立处理越界请求。

## 第 13 天 · 210 分钟｜让页面能说明数字的来历

### 上午 90 分钟｜先核对事实，再生成一句话

1. 先在 M1 第二页看摘要。若用 items.length，会得到 2。若只数本页 ticket 为空的行，也会得到 2。全设备的正确答案是 4 条告警、3 条未建单。
2. 选 M3，点“核对摘要”。默认以本地模板展示 0 和 0。把路径换为 M9 再请求，接口在调用模型前就返回 404。查询失败时没有可供生成的数字。
3. 想沿用第一章的真实模型时，只使用虚构数据。在项目根目录的本地 .env 中设置 NUXT_AI_MODE=live 和 NUXT_AI_KEY，重启服务。点击“核对摘要”会向第一章配置的服务发送设备编号和两个计数，可能收费。请勿把密钥放入页面或提交到仓库。第一章问答也会受该配置影响。
4. 观察来源标签。模型必须返回含 summary 的 JSON，内容须与本地句子完全一致。数字错误、格式错误、超时甚至标点不符都会回退。这个练习故意把允许的表达限制得很窄。只需要固定句式时，直接用模板即可。

例如 M3 的合格输出如下。

~~~json
{"summary":"M3 共 0 条告警，其中 0 条未建单。"}
~~~

练习时可以临时把接口中的 reply 改成固定的错误 JSON 字符串，并在本地测试副本里绕过模型配置条件，跳过 complete 调用。确认显示模板后恢复原文件。切勿把模型生成的数字直接覆盖 data.total。

### 下午 120 分钟｜把结果和当前设备绑定

先用 30 分钟只看 run 函数，再用 60 分钟跟写页面，最后 30 分钟分别触发下表四种状态。

| 操作 | 页面状态 | 不该看到的内容 |
|---|---|---|
| 点击慢查询 | 正在查询 | 上台设备的告警 |
| 切换到 M3 | 暂无告警 | 错误提示 |
| 点击模拟失败 | 数量未知、可重试 | 零条告警的结论 |
| M1 正常查询 | 摘要、详情和页码 | 旧设备的选中项 |

~~~vue
<script setup lang="ts">
import ChapterOne from './ChapterOne.vue'

const previous = ref(false)
const device = ref('M1')
const page = ref(1)
const selected = ref<number>()
const state = ref('loading')
const data = shallowRef<Awaited<ReturnType<typeof load>>>()
let seq = 0
function load(demo: string) {
  return $fetch<{ total: number, fact: string, source: string, items: { id: number, title: string, time: string, status: string, ticket: string | null, progress: string | null }[] }>('/api/devices/' + device.value, {
    query: { actor: device.value === 'M3' ? 'bob' : 'alice',
      page: page.value, demo, ai: demo === 'ai' ? '1' : '0' },
    retry: 0, timeout: 20000,
  })
}
async function run(next = 1, demo = '') {
  const mine = ++seq
  page.value = next
  selected.value = undefined
  data.value = undefined
  state.value = 'loading'
  try {
    const result = await load(demo)
    if (mine !== seq) return
    data.value = result
    state.value = result.items.length ? 'ready' : 'empty'
  }
  catch {
    if (mine === seq) state.value = 'error'
  }
}
onMounted(() => run())
</script>

<template>
  <div class="switch">
    <button @click="previous = !previous">{{ previous ? '返回设备台账' : '第 1 章问答' }}</button>
  </div>
  <ChapterOne v-if="previous" />
  <main v-else class="lab">
    <header>OPSMIND  / 02 设备台账</header>
    <h1>告警与工单</h1>
    <label>测试身份与设备
      <select v-model="device" @change="run()">
        <option value="M1">Alice · A 站 / M1</option>
        <option value="M2">Alice · A 站 / M2</option>
        <option value="M3">Bob · B 站 / M3</option>
      </select>
    </label>
    <section aria-live="polite">
      <p v-if="state === 'loading'">正在查询 {{ device }}…</p>
      <p v-else-if="state === 'error'">查询失败，数量未知。 <button @click="run(page)">重试</button></p>
      <template v-else-if="data">
        <p class="summary">{{ data.fact }} <small>{{ data.source }}</small></p>
        <p v-if="state === 'empty'">{{ data.total ? '本页没有记录' : '该设备暂无告警' }}</p>
        <article v-for="item in data.items" :key="item.id">
          <small>#{{ item.id }} {{ item.time }} 北京时间</small>
          <h2>{{ item.title }}</h2>
          <span>{{ item.ticket || '未建单' }} {{ item.progress }}</span>
          <button :aria-expanded="selected === item.id" @click="selected = selected === item.id ? undefined : item.id">详情</button>
          <p v-if="selected === item.id">{{ device }} → 告警 {{ item.id }}（{{ item.status }}） → {{ item.ticket || '无关联工单' }}</p>
        </article>
        <nav>
          <button :disabled="page === 1" @click="run(page - 1)">上一页</button>
          第 {{ page }} 页
          <button :disabled="page * 2 >= data.total" @click="run(page + 1)">下一页</button>
        </nav>
      </template>
    </section>
    <footer>
      <button @click="run(page, 'slow')">慢查询</button>
      <button @click="run(page, 'fail')">模拟失败</button>
      <button @click="run(page, 'ai')">核对摘要</button>
    </footer>
  </main>
</template>

<style scoped>
.lab,.switch{max-width:620px;margin:auto;padding:12px 16px;color:#17364a;font:16px/1.6 system-ui}
.switch{text-align:right;padding-bottom:0}
header,span{color:#007469;font-weight:700}
h1,h2{margin:6px 0 12px}
h2{font-size:19px}
small{color:#506379}
button,select{background:white;color:#174861;border:1px solid #abc2ce;border-radius:9px;min-height:44px;font:inherit;padding:6px 10px;cursor:pointer}
button:disabled{opacity:.45}
article,.summary{padding:16px;margin:12px 0;border:1px solid #dae3e9;border-radius:14px}
.summary{background:#e3f6f0}
article button{margin-left:16px}
nav,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin:18px 0}
footer button{background:#174861;color:white;font-size:14px}
</style>
~~~

run 的默认页码为 1，换设备直接调用 run()。重试传入当前 page，但不再传 fail。每次请求先清空选择和数据，再保存自己的序号。旧请求成功时不能写回列表，旧请求失败时也不能把新结果切换成错误页。序号检查只控制页面更新，已经发出的请求仍可能执行。

## 第 14 天 · 150 分钟｜在 375 像素宽度下做交接验收

**60 分钟做第一轮。** 打开浏览器开发者工具，切换设备模拟，设宽度为 375。用 Tab 键移到设备选择框，再用方向键切换。观察焦点是否可见，检查详情、按钮是否需要横向滚动。

1. M1 翻到第二页，展开 102，确认显示“无关联工单”。
2. 切到 M2。应回到第一页，出现 202 和 201，原先的详情收起。
3. 点慢查询，看到加载提示后立即切到 M3。等至少 3 秒，仍应显示 M3 暂无告警。
4. 点模拟失败。确认摘要消失，再点重试，M3 恢复为零条。
5. 回到 M1 第二页，再模拟失败并重试。预期仍在第二页，编号为 102 和 101。

**60 分钟做第二轮。** 刷新后重复以上动作，在验收表分别记录两轮结果。若失败，记下当时的设备、页码、网络面板返回顺序和 HTTP 状态。先确认响应内容，再看页面有没有被旧请求覆盖。

**30 分钟复述。** 合上代码，用英文说明 W1 的关联关系，再解释为什么首页只有一条未建单，摘要却写三条。

> Work order W1 refers to alarm 103. That alarm belongs to device M1 at site A. The first page shows two alarms, but the summary covers all four.

## 交付前自查

~~~powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd start
~~~

先停止开发服务器再启动构建版。请从项目根目录启动，保留 sql/init.sql，单独复制 .output 会缺少初始化脚本。若接口报 500，先检查终端当前目录和 SQL 文件。若出现 404，先检查身份和设备的组合。

**实测范围**　Windows、Node.js 24、PGlite 和 Edge。自动测试包含第一章回归与本章数据库练习。开发版和构建版均检查了 375 像素视口下的分页、切换、慢请求和失败重试。未调用付费模型，未在独立 PostgreSQL 服务、实体手机或 macOS 上验证。

**下一章**　当你能从 W1 追到 M1，并解释“没有工单”“没有告警”和“查询失败”的区别，就可以进入第 3 周，练习从设备手册里找出支持回答的原文段落。
