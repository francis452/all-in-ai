# 第一个月 · 从零搭建订单复核台

全程在同一个 order-review 目录中完成。每个文件框都是该步骤的完整内容。新建时先选父目录，替换时先在编辑区全选旧内容，再粘贴并保存。命令按标注分别在 PowerShell 终端 A、B 中执行。

[四版完整源码](output/order-review-from-zero.zip)　·　[HTML 跟练](第1个月-跟练教程.html)　·　[PDF 讲义](output/pdf/第1个月-订单复核台实战.pdf)

## 一个项目，四个连续版本

| 版本 | 本周交付 | 核对进度 | 实际用时 |
|---|---|---|---|
| V1 | 从空文件夹到第一张复核单 |　/ 15 |　分钟 |
| V2 | 让刷新后的页面找回记录 |　/ 11 |　分钟 |
| V3 | 重启服务也能找到原记录 |　/ 15 |　分钟 |
| V4 | 响应丢失后，重试只留一条 |　/ 13 |　分钟 |

每周预计 8 小时。按 1.1 开始，参考资料放在每版末尾。下面的项目图用于追踪最终版的一次请求。

## 一次保存经过哪些文件

K1 代指一次保存的完整 UUID，以下路径从 order-review 开始。

### 页面收集判断

`app/components/ReviewForm.vue`

选 A、未通过，填写“R101 仍在第 3 页”。页面生成编号 K1，点击保存后发送 POST /api/reviews。

> 按钮没反应，先查输入是否为空、busy 是否为真，再看网络面板有没有 POST。

### 服务端核对输入

`server/input.ts  →  server/api/reviews.post.ts`

输入为 requestId、caseCode、verdict、reason。校验通过后在 cases 查 A。编号 K1 在真实请求里是完整 UUID。

> 400 先看请求字段和理由。404 先核对案例编号和接口路径。

### 数据库决定写几行

`server/db/tables.ts  →  reviews + review_events`

同一个事务里插入复核和 saved 事件。两张表用相同的 request_id。服务端把数据库的 request_id 映射回 requestId。

> 按 K1 查库。首次创建 201，同编号原样重试 200，改内容沿用 K1 返回 409。

### 父页面重新读历史

`app/pages/index.vue  →  server/api/reviews.get.ts`

子组件成功后发出 saved，父页面调用 refresh，再用 GET /api/reviews 取回列表。找刚保存的 K1。

> 只有 POST 没有 GET，先看 @saved 是否调用 refresh。GET 没有 K1，再用 rows 对照数据库。

### 页面只展示当前案例

`app/pages/index.vue  →  app/components/HistoryList.vue`

visible 按 caseCode 过滤。A 页应出现 K1，切到 B 应隐藏，切回 A 应重现。原始初稿始终保留。

> GET 有 K1 而界面没有，核对下拉框当前值、过滤表达式和传给 HistoryList 的 rows。

## 第 1 周 · V1　从空文件夹到第一张复核单

准备一台 Windows x64 电脑，从零创建 order-review。先让首页亮起来，再给案例 A 写一张能保存、能回看的复核单。全月只改这一个工程，无需下载起始代码。

**先弄清要做的产品**

筛选前在第 3 页，筛选后只剩两条订单，本应回第 1 页。实际请求还带着 page=3，列表是空的，初稿却写着“通过”。我们要做一张让测试人员保留原始证据、纠正结论并能追溯的复核单。

> 空目录 → Nuxt 首页 → 证据卡片 → Vue 表单 → 本页历史

1.1–1.6 备好环境　·　1.7–1.10 跑通首页　·　1.11–1.13 完成表单　·　1.14–1.15 自动验收

### 1.1　先看终点，认清这张单要解决的问题

看下图的最终界面。测试员刚从订单第 3 页切到“待付款”，预期应回到第 1 页。证据 R101 里仍然请求第 3 页。先看一遍操作顺序，选 A → 对照预期和证据 → 改为未通过 → 填理由 → 保存 → 在历史里核对。

![最终界面](month-01/fromzero-demo.png)

- [ ] **核对结果**　你要保留初稿“通过”，再单独写入判断“未通过”和理由“R101 筛选后仍请求第 3 页”。第一版只做 A，第二版增加选择框，第三版能关机保留，第四版补上重试和演示区。

> **提示与排错**　截图仅供对照，现在不用启动服务。R101 是测试证据编号，A 是案例编号。最下面那串长编号标识一次保存，第二版才会出现。

### 1.2　准备 Windows、编辑器和命令行

按 Win+I → 系统 → 系统信息，确认是基于 x64 的 Windows。打开 Microsoft Edge。按 Win+R，输入 powershell 并回车，每次粘贴一行再按回车。若缺工具，从 [Node.js 下载页](https://nodejs.org/zh-cn/download) 选 24 LTS 的 Windows x64 安装包，保留 npm 和 PATH。安装 [VS Code 用户版](https://code.visualstudio.com/download) 时勾选添加到 PATH，关闭旧终端再开。

**Windows PowerShell**

```powershell
$env:PROCESSOR_ARCHITECTURE
node -v
npm.cmd -v
code.cmd --version
```

- [ ] **核对结果**　依次看到 X64 或 AMD64、Node 版本、npm 版本和编辑器版本。已装 Node 20.20.2 和 npm 10 的电脑也可跟练，后面项目自带 Node 24。

> **提示与排错**　在普通用户窗口操作。若 code.cmd 找不到，可以从开始菜单打开 VS Code，再用“文件 → 打开文件夹”。后面的自检要用本机 Edge。macOS、Linux 和 ARM 机器的依赖不同。

### 1.3　创建一个真正的空项目

继续在刚才的 PowerShell 执行。第一行把目录放在当前用户的主目录下。第二行检查是否重名。看到 False 后再执行建目录和打开编辑器两行。VS Code 询问是否信任时，确认路径是自己刚创建的目录。

**Windows PowerShell**

```powershell
$dir = Join-Path $HOME 'order-review'
Test-Path -LiteralPath $dir
```

**Windows PowerShell**

```powershell
New-Item -ItemType Directory -Path $dir
code.cmd -n $dir
```

- [ ] **核对结果**　左边资源管理器顶层显示 ORDER-REVIEW，里面暂时没有文件。此后所有路径都相对这个目录。

> **提示与排错**　看到 True 就先停下。可以打开之前做到一半的同一目录继续学习。要重新练，另选空的父目录，在其中新建 order-review。请保留已有工作。 没有 code.cmd 时，直接打开 VS Code 并选刚建的空文件夹。

### 1.4　开两个终端，建好项目目录

VS Code 顶部选“终端 → 新建终端”，面板右上角 + 旁的下拉菜单选 PowerShell，再开一个。右键终端名称 → 重命名，分别叫 A、B。A 只运行网页，B 用来装包、操作数据库和检查。先在两边各查一次位置，再在 B 建目录。

**终端 A**

```powershell
Get-Location
```

**终端 B**

```powershell
Get-Location
New-Item -ItemType Directory -Force -Path 'app/pages','app/components'
New-Item -ItemType Directory -Force -Path 'server/api','server/db','scripts','sql'
```

- [ ] **核对结果**　两个路径末尾都是 order-review。左侧出现 app、server、scripts、sql。app 显示界面，server 接收请求，scripts 放运行和测试脚本，sql 放建表语句。

> **提示与排错**　按 Ctrl+Shift+E 打开资源管理器。若终端路径不对，先用“文件 → 打开文件夹”打开 order-review，关掉旧终端，再新建两个 PowerShell。

### 1.5　新建 package.json，约定所有运行命令

在左侧空白处右键“新建文件”，输入 package.json。点进文件，把下面从第一个 { 到最后一个 } 的内容粘贴进去，按 Ctrl+S。网页读者展开“完整代码”再复制。文件名、代码框标题和三个反引号都不要粘进去。后续每个文件都这样保存。 在 VS Code 右下角确认编码为 UTF-8。保留原有引号与缩进，尤其是第 4 版会用到的单引号。

**order-review/package.json**

```json
{
  "name": "order-review",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "nuxt dev --host 127.0.0.1 --port 3111 --no-fork",
    "typecheck": "nuxt typecheck",
    "build": "nuxt build",
    "preview": "node scripts/preview.mjs",
    "db:start": "node scripts/db.mjs start && node scripts/provision.mjs",
    "db:stop": "node scripts/db.mjs stop",
    "db:load": "node scripts/load.mjs",
    "rows": "node scripts/rows.mjs",
    "check": "node scripts/check.mjs",
    "versioncheck": "node -v"
  },
  "dependencies": {
    "nuxt": "4.7.1",
    "vue": "3.5.48",
    "vue-router": "5.7.6",
    "drizzle-orm": "0.45.4",
    "postgres": "3.4.11",
    "zod": "4.6.7"
  },
  "devDependencies": {
    "@types/node": "24.19.5",
    "typescript": "5.9.3",
    "vue-tsc": "3.4.3",
    "@embedded-postgres/windows-x64": "17.12.0-beta.19",
    "playwright-core": "1.60.0",
    "node-win-x64": "24.24.0"
  }
}
```

- [ ] **核对结果**　package.json 与 app 同级。scripts 左边是命令简称，右边是实际程序。比如 run dev 会启动 Nuxt 并监听 3111。db:start、check、preview 指向后续要亲手写的脚本，暂时不要执行。

> **提示与排错**　dependencies 是运行时用的库。devDependencies 还带上 Windows 版 Node、PostgreSQL 工具和测试工具，后面无需另装数据库。JSON 的键和字符串使用英文双引号，最后一项后面没有逗号。

### 1.6　装依赖，确认用的是项目内的 Node

在 B 先确认当前目录存在清单，再安装。第一次需要联网，等待提示符返回后再继续。安装会创建 node_modules 和 package-lock.json，前者存放包，后者记录实际解析出的版本。最后让 npm 从项目的命令环境打印 Node 版本。 从这里开始，每行命令执行完再看结果，出现红色报错就先按提示处理。

**终端 B**

```powershell
Test-Path -LiteralPath './package.json'
npm.cmd install --ignore-scripts --no-audit --no-fund
$LASTEXITCODE
npm.cmd run versioncheck
```

- [ ] **核对结果**　Test-Path 输出 True，安装后紧接的退出码为 0，versioncheck 打印 v24.24.0。只在这三项成立时继续。

> **提示与排错**　全局 Node 20 安装时可能出现 EBADENGINE 警告。若安装退出码非零，先处理第一条 npm error。这里用 npm.cmd 运行，避免 PowerShell 执行策略和全局 Node 的差异。不要手写锁文件。 需要完全复现已测试的依赖版本时，可在首次安装前从源码包的 V1/order-review 取出 package-lock.json 放入根目录，改用附录的 ci 命令。

### 1.7　新建三个根目录文件，告诉 Nuxt 怎样启动

逐个新建并保存下方三个文件。nuxt.config.ts 设置中文、标题及兼容日期。tsconfig.json 指向 Nuxt 在首次运行时生成的类型配置。文件 .gitignore 用于排除安装目录、构建产物和本地环境文件。

**order-review/nuxt.config.ts**

```ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  app: { head: { htmlAttrs: { lang: 'zh-CN' }, title: '订单复核台' } }
})
```

**order-review/tsconfig.json**

```json
{
  "files": [],
  "references": [
    { "path": "./.nuxt/tsconfig.app.json" },
    { "path": "./.nuxt/tsconfig.server.json" },
    { "path": "./.nuxt/tsconfig.shared.json" },
    { "path": "./.nuxt/tsconfig.node.json" }
  ]
}
```

**order-review/.gitignore**

```text
node_modules/
.nuxt/
.output/
.env
*.log
```

- [ ] **核对结果**　三个文件和 package.json 平级。最后一个名字以点开头。此时根目录已有清单、锁文件、三份配置和前面创建的目录。

> **提示与排错**　初次启动之前 .nuxt 尚未生成，编辑器可能提示找不到配置。首次运行后再用 typecheck 判断。

### 1.8　写页面外壳和第一张首页

右键 app 文件夹新建 app.vue。再右键 app 下的 pages 新建 index.vue。文件标题以 order-review/ 开头是为了标明根目录，切勿再嵌套一层。Nuxt 把首页放到 NuxtPage 的位置，外壳负责所有页面共享的导航。

**order-review/app/app.vue**

```vue
<script setup lang="ts">
const ready = ref(false)
onNuxtReady(() => { ready.value = true })
</script>

<template>
  <header><div class="bar">
    <b>订单复核台</b>
    <nav><NuxtLink to="/">我的项目</NuxtLink></nav>
  </div></header>
  <p v-if="!ready" role="status">正在连接页面，稍候即可操作…</p>
  <main :data-ready="ready" :inert="!ready"><NuxtPage /></main>
</template>

<style src="./style.css"></style>
```

**order-review/app/pages/index.vue**

```vue
<template>
  <section>
    <h1>订单复核台已启动</h1>
    <p>第一笔复核从 R101 开始。</p>
  </section>
</template>
```

- [ ] **核对结果**　app/app.vue 里有 NuxtPage，app/pages/index.vue 里有“订单复核台已启动”。外壳还引用了下一步的 style.css，写完再运行。

> **提示与排错**　ref(false) 先让页面不能交互。等 onNuxtReady 把 ready 改为 true，页面才接受输入，测试程序也据此判断可以操作。

### 1.9　给首页和未来的表单加样式

在 app 下新建 style.css。复制整份样式。先找 header、main 和 section 三条规则，分别控制顶栏、内容宽度和白色卡片。后半段给复核表单、历史记录和窄屏预留样式。

**order-review/app/style.css**

```css
*{box-sizing:border-box}
body{margin:0;font:16px/1.6 "Microsoft YaHei",sans-serif;
  color:#15363d;background:#f2f6f4}
header{background:#123d40;color:white}
main,.bar{width:min(92%,800px);margin:auto}
.bar,nav,main>label{display:flex;align-items:center;gap:16px}
.bar{justify-content:space-between;height:64px}
.bar b{font-size:20px}
a{color:#07685e;font-weight:bold}
nav a{color:#b4d5cf;text-decoration:none;font-size:15px}
nav a.router-link-active{color:white;border-bottom:2px solid #efc177}
main{padding:21px 0 60px}
form,section{background:white;padding:21px 25px;
  border:1px solid #dae3e2;border-radius:14px;margin:14px 0}
h1,h2{font-size:22px;margin:5px 0 14px}
h2{font-size:18px}
small,code{color:#526872}
p{margin:8px 0}
strong{background:#fff1d6;color:#87470e;border-radius:5px;padding:3px 9px}
.proof{background:#edf7f3;padding:9px 11px;border-left:3px solid #218675}
label{display:block;color:#21404a;font-weight:700;margin-bottom:12px}
button,textarea,select{font:inherit;font-weight:400;
  color:#142e35;background:#fff;border:1px solid #a6bbb8;border-radius:7px;padding:7px 13px}
textarea{display:block;width:100%;margin-top:5px;min-height:64px;resize:vertical}
select{margin-left:8px}
button{background:#00685d;border:0;color:white;
  padding:9px 21px;cursor:pointer;font-weight:700}
button:disabled{opacity:.45;cursor:default}
form p{display:inline;margin-left:14px;color:#065948}
article{display:grid;grid-template-columns:92px 1fr;
  gap:6px;border-top:1px solid #e3e8e7;padding:10px 0;overflow-wrap:anywhere}
code{grid-column:2}
@media(max-width:540px){.bar b{font-size:16px}
nav{gap:10px}
nav a{font-size:14px}
form,section{padding:16px}
h1{font-size:19px}
article{grid-template-columns:70px 1fr}}
```

- [ ] **核对结果**　app.vue 与 style.css 在同一层。外壳最下方的 ./style.css 能找到刚建的文件。

> **提示与排错**　如果出现找不到样式文件，核对有没有误建为 app/pages/style.css 或 style.css.txt。

### 1.10　第一次运行，确认首页真的由你控制

在 A 执行下方命令，若出现匿名使用统计询问可选择 N。等终端显示服务地址，用 Edge 打开 http://127.0.0.1:3111。把 index.vue 的标题末尾加一个感叹号，保存并看浏览器，再撤销这次修改并保存。

**终端 A**

```powershell
npm.cmd run dev
```

**浏览器卡片**

```text
订单复核台已启动
第一笔复核从 R101 开始。
```

**首次启动后的目录 · 省略 node_modules 和 .nuxt**

```text
order-review/
  package.json            依赖和命令
  package-lock.json       npm 自动生成
  nuxt.config.ts          应用配置
  tsconfig.json           类型配置
  .gitignore              排除生成物
  app/
    app.vue               公共外壳
    style.css             全站样式
    pages/index.vue       当前首页
    components/           下步放卡片和列表
  server/                 V2 在这里写接口
  scripts/                V1 末尾写自检
  sql/                    V3 在这里建表
```

- [ ] **核对结果**　看到深色顶栏、“我的项目”和白色卡片。加感叹号时标题随之更新。确认效果后，在终端 A 按 Ctrl+C 停止服务。

> **提示与排错**　若提示是否终止批处理，输入 Y 回车。看到 PS 提示符说明已停止。如果端口变成 3112，先查看附录中的端口排查。

### 1.11　拆出证据卡片与历史列表

确认 A 已停止。右键 app/components，依次新建 CaseCard.vue 和 HistoryList.vue。前者只接收一个 item，后者接收一个 rows 数组。先观察模板中的 {{ }} 怎样显示文字，v-if 怎样决定空状态，v-for 怎样为每条记录生成一行。

**order-review/app/components/CaseCard.vue**

```vue
<script setup lang="ts">
defineProps<{ item: { code:string, requirement:string, evidence:string, draft:string } }>()
</script>

<template>
  <section>
    <small>回归测试　/　案例 {{ item.code }}</small>
    <h1>筛选订单后，页码重置了吗？</h1>
    <p><b>预期</b>　{{ item.requirement }}</p>
    <p class="proof"><b>证据</b>　{{ item.evidence }}</p>
    <p>原始初稿　<strong>{{ item.draft === 'pass' ? '通过' : item.draft === 'fail' ? '未通过' : '证据不足' }}</strong></p>
  </section>
</template>
```

**order-review/app/components/HistoryList.vue**

```vue
<script setup lang="ts">
defineProps<{ rows: { reason:string, verdict:string, requestId?:string }[] }>()
</script>

<template>
  <section class="history">
    <h2>复核记录　{{ rows.length }}</h2>
    <p v-if="!rows.length">还没有复核记录。</p>
    <article v-for="(r,i) of rows" :key="r.requestId ?? i">
      <b>{{ r.verdict==='fail' ? '未通过' : r.verdict==='pass' ? '通过' : '证据不足' }}</b>
      <span>{{ r.reason }}</span>
      <code v-if="r.requestId">{{ r.requestId }}</code>
    </article>
  </section>
</template>
```

- [ ] **核对结果**　两份文件都在 components 下。第一个组件不会改动原始初稿。第二个组件允许 requestId 缺省，所以第一版只有判断和理由也能用。

> **提示与排错**　defineProps 告诉 Vue 父页面会传入什么形状的数据。这里没有按钮，下一步由父页面把它们接起来。

### 1.12　整份替换首页，接通第一次保存

按 Ctrl+P 搜索 app/pages/index.vue，打开后在编辑区按 Ctrl+A，替换原来的欢迎页并保存。先沿着 v-model 找到 verdict 和 reason，再从表单的 @submit.prevent 找到 save。浏览器因此会执行函数并留在当前页。

**order-review/app/pages/index.vue**

```vue
<script setup lang="ts">
import { ref } from 'vue'

const item = {
  code: 'A',
  requirement: '筛选待付款后，应回到第 1 页，显示两条订单。',
  evidence: 'R101 · 请求 page=3，响应 total=2、items=[]，列表为空。',
  draft: 'pass'
}
const verdict = ref('unknown')
const reason = ref('')
const rows = ref<{ verdict: string, reason: string }[]>([])

function save() {
  const text = reason.value.trim()
  if (!text) return
  rows.value.unshift({ verdict: verdict.value, reason: text })
  reason.value = ''
}
</script>

<template>
  <CaseCard :item="item" />
  <form @submit.prevent="save">
    <label>我的结论
      <select v-model="verdict">
        <option value="pass">通过</option>
        <option value="fail">未通过</option>
        <option value="unknown">证据不足</option>
      </select>
    </label>
    <label>复核理由<textarea v-model="reason" maxlength="300"></textarea></label>
    <button :disabled="!reason.trim()">保存复核</button>
  </form>
  <HistoryList :rows="rows" />
</template>
```

- [ ] **核对结果**　save 先用 trim 去掉两端空白，unshift 把新对象放在数组最前，再清空输入框。模板里的 :rows 把变化后的数组交给 HistoryList，界面随之更新。

> **提示与排错**　脚本里通过 .value 读取或写入 ref。模板能自动解包这些顶层 ref。只有 reason 被清空，已选的结论仍保留。

### 1.13　保存两次，再用刷新找出第一版的限制

用 A 重新启动并打开首页。先输入三个空格，检查按钮。再选“未通过”，填“R101 仍在第 3 页”，点击保存。第二次填“R101 总数为 2，列表却为空”并保存。对照顺序，再按 F5。

**终端 A**

```powershell
npm.cmd run dev
```

- [ ] **核对结果**　空格时按钮不可用。两次保存后显示 2 条，第二条排在上方，原始初稿仍为通过。刷新后变成 0 条。

> **提示与排错**　想验证顺序由哪一行决定，可以把 unshift 暂改为 push，保存后重新录入两条，观察顺序反过来。实验后恢复 unshift 并保存。页面重新加载会创建新数组，所以刷新时记录消失。

### 1.14　新建自动检查脚本，替自己再点一遍

在 scripts 下新建 check.mjs。读到 fill 就想象输入文字，click 是点击，assert 是对结果做判断。脚本每次生成带 TEST 前缀的唯一理由，避免把之前留下的记录当作本次成功。

**order-review/scripts/check.mjs**

```js
import { chromium } from 'playwright-core'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const base = 'http://127.0.0.1:3111'
const demo = process.argv[2] === 'demo'
const v = demo ? 4 : Number(process.argv[2])
if (![1, 2, 3, 4].includes(v)) throw Error('指定 1、2、3、4 或 demo')
const note = 'TEST-' + randomUUID().slice(0, 8)
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage()
  const load = async () => {
    await p.goto(base + (demo ? '/demo' : '/'), { waitUntil: 'domcontentloaded' })
    await p.locator('main[data-ready="true"] textarea').waitFor()
  }
  await load()
  const form = p.locator('form')
  const button = form.getByRole('button', { name: '保存复核' })
  await form.locator('textarea').fill('   ')
  assert(await button.isDisabled(), '空格也能提交')
  await form.locator('select').selectOption('fail')
  await form.locator('textarea').fill(note)
  await button.click()
  const row = p.locator('.history article').filter({ hasText: note })
  await row.first().waitFor()
  assert.equal(await row.count(), 1)
  assert.match(await row.innerText(), /未通过/)
  await load()
  assert.equal(await row.count(), v === 1 ? 0 : 1)
  console.log('PASS UI')
  if (v >= 2) {
    const { checkHttp } = await import('./http.mjs')
    await checkHttp(p, base + (demo ? '/api/demo' : '/api'), v, demo)
  }
  if (v === 4) {
    const { retry } = await import('./retry.mjs')
    await retry(p)
  }
  console.log(demo ? 'PASS DEMO' : 'PASS V' + v)
} finally {
  await browser.close()
}
```

- [ ] **核对结果**　保存后 B 可以执行下一步。这里先写全月共用入口。参数 1 只执行 UI 部分，参数升级后才会载入后面的 http.mjs 和 retry.mjs。

> **提示与排错**　这是普通 JavaScript 模块。playwright-core 使用已安装的 Edge 在后台打开一个单独页面，不会占用手工填写的标签页。

### 1.15　验收 V1，保留这个项目进入下一周

A 继续运行。B 逐条执行，先看 UI 结果再检查类型。最后一行只代表紧挨着的 typecheck 命令。勾选本版前需要同时看到两项通过。

**终端 B**

```powershell
npm.cmd run check -- 1
npm.cmd run typecheck
$LASTEXITCODE
```

- [ ] **核对结果**　先输出 PASS UI 和 PASS V1，随后类型检查退出码为 0。能指出记录只存在 index.vue 的 rows 数组里。

> **提示与排错**　在 A 按 Ctrl+C。若提示终止批处理，输入 Y 回车。等 PowerShell 再次显示 PS 提示符。 即使隔天继续，也打开现在这个 order-review 目录。先留着所有文件，V2 只会替换首页并增加新文件。

### 本版验收

给 A 保存两条不同理由，最新的排在最上面。空白不能提交，刷新后记录清空。能说出状态为什么丢失。

### 免费跟学资料

- [Vue 中文 · 响应式基础](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html)　免费文档　看 ref 和 .value 的例子。把示例里的计数替换为记录数组。
- [Vue 中文 · 表单输入绑定](https://cn.vuejs.org/guide/essentials/forms.html)　免费文档　只看文本框与单选下拉框，回到 verdict、reason。
- [VS Code 终端入门](https://code.visualstudio.com/docs/terminal/getting-started)　免费文档　只看打开终端和新建终端。下方提供的操作已经够用。
- [Node.js · 下载](https://nodejs.org/zh-cn/download)　免费文档　第一次准备环境时选择 Windows x64 的 Node.js 24 LTS 安装程序，保留 npm。
- [VS Code · 下载](https://code.visualstudio.com/download)　免费文档　只在没有编辑器时使用。
- [Nuxt 4 · 安装与环境](https://nuxt.com/docs/4.x/getting-started/installation)　免费文档　核对运行环境。本课直接写配置文件，可以跳过脚手架命令。
- [Vue 中文 · 组件基础](https://cn.vuejs.org/guide/essentials/component-basics.html)　免费文档　对照 CaseCard 的 props，追踪父页面怎样把案例传给卡片。
- [Playwright · 浏览器](https://playwright.dev/docs/browsers)　免费文档　在 Microsoft Edge 小节找到 msedge，与检查脚本中的 channel 对照。

## 第 2 周 · V2　让刷新后的页面找回记录

这周把第一版的数组搬到 Nuxt 服务端。仍然用同一张复核单，增加 A、B、C 三个案例。表单提交后，页面必须从服务端重新读取历史。

**围绕一次保存设计接口**

浏览器靠请求读写数据。GET 负责读，POST 负责提交。约好路径、字段和返回值，下周换数据库时页面可以一行不动。

> 选择案例 → POST 写入 → 201 → GET 回读 → 按案例过滤

2.1–2.5 跑通三个接口　·　2.6–2.9 接回网页　·　2.10–2.11 验证重启

### 2.1　从同一个项目开始，先定下三个网址

打开上周的 order-review。A 如仍在运行就按 Ctrl+C，等提示符返回。B 用下面的命令核对起点。这个版本保留外壳、样式、证据卡片和历史列表。先写数据和接口，再用浏览器测试，最后接回页面。

**终端 B**

```powershell
Test-Path -LiteralPath 'app/pages/index.vue'
npm.cmd run versioncheck
```

**接口约定**

```text
GET   /api/cases      200  案例数组
GET   /api/reviews    200  复核数组
POST  /api/reviews    201  { created: true, review: ... }
```

**本版改动范围 · 沿用的文件不需要重写**

```text
新增  server/seed.json、memory.ts、input.ts
新增  server/api/cases.get.ts、reviews.get.ts、reviews.post.ts
新增  app/components/ReviewForm.vue、scripts/http.mjs
替换  app/pages/index.vue
沿用  app/app.vue、style.css、CaseCard.vue、HistoryList.vue
```

- [ ] **核对结果**　B 输出 True 和 v24.24.0。记下 POST 负责写入、GET 负责读取。同一个 /api/reviews 路径可以处理两种方法。

> **提示与排错**　在 VS Code 用“终端 → 新建终端”补回缺失的 A 或 B。只要 node_modules 还在，无需重新安装。

### 2.2　把一个写死的案例扩展成三份证据

在 server 下新建 seed.json。保留 A 的需求和证据，并给 B、C 加上不同的实际结果。先遮住 draft，只看 requirement 和 evidence，自己判断一次，再对照下方答案。

**order-review/server/seed.json**

```json
[
  {
    "code": "A",
    "requirement": "筛选待付款后，应回到第 1 页，显示两条订单。",
    "evidence": "R101 · 请求 page=3，响应 total=2、items=[]，列表为空。",
    "draft": "pass"
  },
  {
    "code": "B",
    "requirement": "筛选待付款后，应回到第 1 页，显示两条订单。",
    "evidence": "R102 · 请求 page=1，响应 total=2，页面显示两条待付款订单。",
    "draft": "pass"
  },
  {
    "code": "C",
    "requirement": "筛选待付款后，应回到第 1 页，显示两条订单。",
    "evidence": "R103 · 页面初始化超时，筛选尚未执行，没有筛选请求。",
    "draft": "fail"
  }
]
```

- [ ] **核对结果**　A 未通过，因为页码错误。B 通过，因为回到第 1 页并显示两条。C 证据不足，因为超时发生在筛选前，无法判断筛选功能。

> **提示与排错**　draft 是原始判断，录入 JSON 时保留原值。注意 keys 用英文双引号、最后一项不留逗号。

### 2.3　新建服务端数组和输入规则

在 server 下新建 memory.ts 与 input.ts。前者把数组放在模块顶层，让连续请求能读到同一份结果。后者用 Zod 写下允许的三个字段。前端禁用按钮只是第一层检查，任何 HTTP 客户端都可以单独发请求。

**order-review/server/memory.ts**

```ts
import { randomUUID } from 'node:crypto'

type Entry = {
  caseCode: string
  verdict: string
  reason: string
}
const rows: (Entry & { requestId: string })[] = []

export function list() {
  return rows
}

export function insert(data: Entry) {
  const review = { ...data, requestId: randomUUID() }
  rows.unshift(review)
  return review
}
```

**order-review/server/input.ts**

```ts
import { z } from 'zod'

export const input = z.object({
  caseCode: z.string().trim().min(1).max(32),
  verdict: z.enum(['pass', 'fail', 'unknown']),
  reason: z.string().trim().min(1).max(300)
}).strict()
```

- [ ] **核对结果**　在 memory.ts 找到生成 requestId 的地方。reason 会先去掉两端空白，再检查长度 1～300。verdict 只能取 pass、fail、unknown。strict 会拒绝额外字段。

> **提示与排错**　如果把 rows 放进 list() 内部，它每次都会重新初始化。当前内存只属于这个服务进程，开发时重新编译也可能让它清空。

### 2.4　把三条路由接到数据上

在 server/api 依次新建下面三个文件，文件名保留中间的 .get 或 .post。Nuxt 用文件名匹配请求方法与路径。读 POST 时从 readBody 开始，跟到 safeParse、案例是否存在、insert，最后再看响应状态。

**order-review/server/api/cases.get.ts**

```ts
import cases from '../seed.json'

export default defineEventHandler(() => cases)
```

**order-review/server/api/reviews.get.ts**

```ts
import { list } from '../memory'

export default defineEventHandler(() => list())
```

**order-review/server/api/reviews.post.ts**

```ts
import cases from '../seed.json'
import { input } from '../input'
import { insert } from '../memory'

export default defineEventHandler(async event => {
  const result = input.safeParse(await readBody(event))
  if (!result.success) throw createError({ statusCode: 400 })
  if (!cases.some(c => c.code === result.data.caseCode)) {
    throw createError({ statusCode: 404 })
  }
  const review = insert(result.data)
  setResponseStatus(event, 201)
  return { created: true, review }
})
```

- [ ] **核对结果**　接口只会在校验通过且案例存在后写入。字段错误返回 400，格式合法但案例不存在返回 404，首次保存返回 201 和刚创建的对象。

> **提示与排错**　../seed.json 从 api 向上退到 server。不要在 api 里面再套一层 server，也不要把这三个文件放到 app/pages。

### 2.5　先绕开表单，单独证明接口可写可读

A 启动后，在 Edge 地址栏分别打开 http://127.0.0.1:3111/api/cases 和 http://127.0.0.1:3111/api/reviews。再在 B 逐行运行请求，先拿到一条新记录的编号，然后查询所有记录。这里用固定的 ASCII 输入，避免终端编码影响结果。

**终端 A**

```powershell
npm.cmd run dev
```

**终端 B**

```powershell
$api = 'http://127.0.0.1:3111/api/reviews'
$body = '{"caseCode":"A","verdict":"fail","reason":"R101 page=3"}'
$type = 'application/json'
$reply = Invoke-RestMethod -Uri $api -Method Post -Body $body -ContentType $type
$reply.review
Invoke-RestMethod -Uri $api
```

- [ ] **核对结果**　第一个网址包含 A、B、C。新进程中的第二个网址最初返回 []。执行 B 后，两次查询能找到同一个 requestId，理由是 R101 page=3。

> **提示与排错**　地址栏只能直接发 GET。若路由全是 404，检查文件是否在 server/api，停掉 A 再重启。此刻首页还是 V1，稍后才换。

### 2.6　把保存表单独立成子组件

先停掉 A，刚才的测试记录会随进程释放。在 app/components 新建 ReviewForm.vue。把当前案例编号作为 code 传进来，点击保存时把它和 verdict、reason 一起交给 $fetch。请求成功后用 emit 通知父页面。

**order-review/app/components/ReviewForm.vue**

```vue
<script setup lang="ts">
const props = defineProps<{ code: string }>()
const emit = defineEmits(['saved'])
const verdict = ref('unknown')
const reason = ref('')
const message = ref('')

async function save() {
  try {
    await $fetch('/api/reviews', {
      method: 'POST',
      body: {
        caseCode: props.code, verdict: verdict.value, reason: reason.value
      }
    })
    reason.value = ''
    message.value = '已保存'
    emit('saved')
  } catch {
    message.value = '保存未确认，请刷新核对。'
  }
}
</script>

<template>
  <form @submit.prevent="save">
    <label>我的结论
      <select v-model="verdict">
        <option value="pass">通过</option>
        <option value="fail">未通过</option>
        <option value="unknown">证据不足</option>
      </select>
    </label>
    <label>复核理由<textarea v-model="reason" maxlength="300"></textarea></label>
    <button :disabled="!reason.trim()">保存复核</button>
    <p role="status">{{ message }}</p>
  </form>
</template>
```

- [ ] **核对结果**　成功时清空理由，提示“已保存”并发出 saved 事件。失败时保留输入并提示“保存未确认”。这一步不再调用 rows.unshift。

> **提示与排错**　父页面知道筛选哪个案例，子组件负责收集一次提交。saved 事件只意味着请父页面重新读一次历史。

### 2.7　整份替换首页，串起读取、提交和回读

替换 app/pages/index.vue。useFetch 分别加载案例和复核数组。下拉框绑定 code，item 找到当前案例，visible 只留下这个案例的记录。看模板底部，@saved 会调用获取复核数组时返回的 refresh。

**order-review/app/pages/index.vue**

```vue
<script setup lang="ts">
const { data: cases, error: caseError } = await useFetch('/api/cases')
const { data: rows, refresh, error } = await useFetch('/api/reviews')
const code = ref('A')
const item = computed(() => cases.value?.find(c => c.code === code.value))
const visible = computed(() =>
  (rows.value ?? []).filter(row => row.caseCode === code.value)
)
</script>

<template>
  <p v-if="caseError">案例读取失败，请检查终端 A。</p>
  <template v-else>
    <label>选择案例
      <select v-model="code">
        <option v-for="c in cases" :key="c.code" :value="c.code">
          {{ c.code }}
        </option>
      </select>
    </label>
    <CaseCard v-if="item" :item="item" />
    <ReviewForm :key="code" :code="code" @saved="refresh()" />
    <p v-if="error">历史读取失败，请刷新后核对。</p>
    <HistoryList v-else :rows="visible" />
  </template>
</template>
```

- [ ] **核对结果**　切换案例会改变 :key，表单重新创建，未保存的理由会丢弃。:rows 传给列表的是 visible，因此 A 的判断不会跑到 B 上。

> **提示与排错**　看见 ?. 和 ?? 时，想一下网络请求尚未成功的情况。没有数组时用 [] 来过滤，避免对空值调用 filter。

### 2.8　用 Edge 亲眼看见保存后的第二个请求

A 启动后打开首页，按 F12，选择“网络 / Network”并点 Fetch/XHR，清空面板，筛选 reviews。选 A、未通过，填“R101 仍发 page=3”，保存。点列表里第一条 reviews，看“标头”“负载”“响应”，再看第二条响应。

**终端 A**

```powershell
npm.cmd run dev
```

- [ ] **核对结果**　第一条 POST 是 201，负载含 caseCode、verdict 和 reason。响应中找到 review.requestId。第二条 GET 是 200，在数组里找到相同编号。按 F5 后 A 仍显示这条记录。

> **提示与排错**　首次打开时 Nuxt 可在服务端读取数据，浏览器可能看不到那两条初始 GET。观察点击保存后的请求。若只看见 POST，检查首页的 @saved 和组件的 emit。

### 2.9　切换 A、B、C，确认各自只显示自己的记录

选 B、通过，填“R102 已回第 1 页并显示两条”后保存。再选 C、证据不足，填“R103 超时，未发起筛选”后保存。最后切回 A，核对刚才的编号。直接打开 /api/reviews 查看三份数据。

- [ ] **核对结果**　GET 数组包含三份判断，网页选择 A 时只显示 A。数据都在服务端，页面用 filter 选择要展示的行。

> **提示与排错**　先填写再切换会丢失尚未提交的内容。每次等“已保存”出现后再切换。若 C 被写成未通过，回到证据里检查筛选有没有实际执行。

### 2.10　给检查入口补上 HTTP 测试

在 scripts 下新建 http.mjs。第一段切换下拉框并核对 R102、R103、R101。第二段直接发送空白理由、不存在的案例和额外字段。最后发送一个合法请求，按返回编号筛选 GET 数组。

**order-review/scripts/http.mjs**

```js
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export async function checkHttp(page, api, v, demo) {
  const pick = page.locator('main > label select')
  await pick.selectOption('B')
  await page.getByText(/R102/).first().waitFor()
  await pick.selectOption('C')
  await page.getByText(/R103/).first().waitFor()
  await pick.selectOption('A')
  await page.getByText(/R101/).first().waitFor()
  const send = body => fetch(api + '/reviews', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = {
    caseCode: 'A', verdict: 'fail', reason: '  R101 HTTP  ',
    ...(v === 4 ? { requestId: randomUUID() } : {})
  }
  assert.equal((await send({ ...data, reason: ' ' })).status, 400)
  assert.equal((await send({ ...data, caseCode: 'Z' })).status, 404)
  assert.equal((await send({ ...data, extra: true })).status, 400)
  const calls = v === 4 ? [send(data), send(data)] : [send(data)]
  const replies = await Promise.all(calls)
  const codes = replies.map(r => r.status).sort()
  assert.deepEqual(codes, v === 4 ? [200, 201] : [201])
  const id = (await replies[0].json()).review.requestId
  const rows = await (await fetch(api + '/reviews')).json()
  const seen = rows.filter(r => r.requestId === id)
  assert.equal(seen.length, 1)
  assert.equal(seen[0].reason, 'R101 HTTP')
  if (v === 4) {
    assert.equal(id, data.requestId)
    assert.equal((await send({ ...data, reason: 'changed' })).status, 409)
    console.log('PASS 201 + 200 / 409')
  }
  console.log('PASS HTTP')
  if (v >= 3) {
    const { checkDb } = await import('./db-check.mjs')
    await checkDb(id, v, demo)
  }
}
```

- [ ] **核对结果**　测试依次期待 400、404、400 和 201。带首尾空格的理由被读回时只剩 R101 HTTP。v 等于 2 时还不会运行数据库或并发分支。

> **提示与排错**　测试会留下模拟记录。只比较本次生成的编号，别用历史总数判断通过与否。

### 2.11　验收 V2，用重启定位数据丢失的位置

A 正常运行时执行 B 的检查。先留一条自己能认出的记录，记下编号。在 A 按 Ctrl+C，等提示符回来再执行下方 A 命令。回到浏览器按 F5，重新打开 /api/reviews。

**终端 B**

```powershell
npm.cmd run check -- 2
npm.cmd run typecheck
$LASTEXITCODE
```

**终端 A**

```powershell
npm.cmd run dev
```

- [ ] **核对结果**　重启前有 PASS UI、PASS HTTP、PASS V2，类型检查为 0。刷新保留记录，重启 A 后数组变成 []。即使浏览器不关闭，服务端数组也已重新创建。

> **提示与排错**　在 A 按 Ctrl+C。若提示终止批处理，输入 Y 回车。等 PowerShell 再次显示 PS 提示符。 下一步把存储改到磁盘，页面和请求地址全部保留。

### 本版验收

能在 Network 中看到 POST 和之后的 GET。刷新页面仍能找回同一编号，切换到 B 看不到 A 的记录。重启服务后内存数据清空。

### 免费跟学资料

- [Nuxt P25 · 服务端 API · 10:12](https://www.bilibili.com/video/BV19odDBrEmj/?p=25)　B 站 · 枫枫知道　边看边对应本版三个接口的文件名和网址。
- [Network 网络面板 · 30:46](https://www.bilibili.com/video/BV1WF41197oD/)　B 站 · 好朋友乐平　只找“请求细节”和“搜索和筛选”。能定位一个请求的状态码和响应即可停。
- [Nuxt P13 · useFetch 的参数和响应 · 09:55](https://www.bilibili.com/video/BV19odDBrEmj/?p=13)　B 站 · 枫枫知道　看请求结果如何用于显示加载状态和错误。
- [Nuxt · 服务端路由](https://nuxt.com/docs/4.x/directory-structure/server)　免费文档　对照 cases.get.ts 和 reviews.post.ts 如何对应网址。
- [Nuxt · 数据获取](https://nuxt.com/docs/4.x/getting-started/data-fetching)　免费文档　比较页面初始读取用的 useFetch 与点击后执行的 $fetch。
- [Zod · safeParse](https://zod.dev/basics)　免费文档　看校验成功和失败时返回值的区别。
- [Vue · 组件事件](https://cn.vuejs.org/guide/components/events.html)　免费文档　把子组件的 saved 与父页面的 refresh 对上。

## 第 3 周 · V3　重启服务也能找到原记录

保留整个 Vue 页面和三个接口地址，把服务端数组换成 PostgreSQL。用同一个编号对照网页、HTTP 响应和数据库，然后彻底重启验证。

**每张表代表什么**

cases 存原始证据，一条案例可以有多份复核。reviews 存每次判断。case_code 说明针对哪个案例，request_id 唯一标识一条记录，两个编号不能混用。

> 原表单 → 原接口 → Drizzle → PostgreSQL → 按时间回读

3.1–3.5 启动数据库　·　3.6–3.8 建表和查库　·　3.9–3.12 改接口　·　3.13–3.15 验证持久化

### 3.1　先确认数据库放在哪里

A 保持停止。B 检查数据库工具是否安装，并查看端口情况。用项目依赖提供的 PostgreSQL 17，无需额外安装服务。数据默认放到用户目录下的 .order-review-local 文件夹。页面用 3111，数据库只监听本机的 55441。

**终端 B**

```powershell
$pg = 'node_modules/@embedded-postgres/windows-x64/native/bin'
Test-Path "$pg/initdb.exe"
Get-NetTCPConnection -State Listen -LocalPort 55441 -ErrorAction SilentlyContinue
```

**只读示例 · 不用输入**

```text
order_review     数据库
  public         主项目使用的模式
    cases        一条案例，一份原始证据
    reviews      一次判断，一份复核记录
  demo           V4 单独创建的演示模式
```

- [ ] **核对结果**　第一项 True。第一次启动时端口查询通常没有输出。如果输出已监听的进程，先去附录辨认来源。下面的结构图帮助你区分数据库、模式与表。

> **提示与排错**　仅使用模拟订单。同一 Windows 用户下的多个本课项目默认共享该练习库。请保留数据目录及其口令文件，不要把它们放进源码包。

### 3.2　把连接参数写在同一个地方

在 scripts 下新建 local.mjs。先看 settings() 的默认值。普通脚本使用 review_app 连接 order_review。首次准备账号和库时才由 settings(true) 读取管理员配置。

**order-review/scripts/local.mjs**

```js
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'

export const home = process.env.ORDER_REVIEW_HOME ||
  join(homedir(), '.order-review-local')

export function settings(admin = false) {
  const file = join(home, admin ? 'admin.txt' : 'app.txt')
  return {
    host: '127.0.0.1', port: 55441, max: 1, connect_timeout: 4,
    database: admin ? 'postgres' : 'order_review',
    username: admin ? 'local_owner' : 'review_app',
    password: readFileSync(file, 'utf8').trim()
  }
}
```

- [ ] **核对结果**　文件中看不到实际口令。运行初始化脚本时才会在数据目录创建两个口令文件，后续按需读取。

> **提示与排错**　home 默认取 Windows 用户主目录下的专用文件夹。保持 ORDER_REVIEW_HOME 未设置，A、B 就会使用相同的位置。不要在浏览器代码中导入这个文件。

### 3.3　写出初始化、启动和停止数据库的脚本

新建 scripts/db.mjs。第一次启动时建立目录并随机生成口令，initdb 创建数据文件。以后看到 PG_VERSION 就跳过初始化。pg_ctl status 判断是否运行，start 带 -w 等待数据库就绪，stop 用于正常关停。

**order-review/scripts/db.mjs**

```js
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { home } from './local.mjs'

const data = join(home, 'data')
const bin = resolve('node_modules/@embedded-postgres/windows-x64/native/bin')
const cmd = process.argv[2]
function pg(name, args, quiet = false) {
  const exe = join(bin, name + '.exe')
  const r = spawnSync(exe, ['-D', data, ...args], {
    stdio: quiet ? 'ignore' : 'inherit', windowsHide: true
  })
  if (r.error) throw r.error
  if (!quiet && r.status !== 0) throw Error('检查 ' + join(home, 'pg.log'))
  return r.status === 0
}
const ready = () => existsSync(join(data, 'PG_VERSION'))
const active = () => ready() && pg('pg_ctl', ['status'], true)

if (cmd === 'start') {
  mkdirSync(home, { recursive: true })
  if (!ready()) {
    for (const name of ['admin.txt', 'app.txt']) {
      const path = join(home, name)
      if (!existsSync(path)) {
        writeFileSync(path, randomBytes(24).toString('hex') + '\n', { flag: 'wx' })
      }
    }
    pg('initdb', ['-U', 'local_owner', '-E', 'UTF8', '--locale=C',
      '-A', 'scram-sha-256', '--pwfile=' + join(home, 'admin.txt')])
  }
  if (!active()) pg('pg_ctl', ['start', '-l', join(home, 'pg.log'),
    '-o', '-h 127.0.0.1 -p 55441', '-w'])
  console.log('PostgreSQL 55441 ready')
} else if (cmd === 'stop') {
  if (active()) pg('pg_ctl', ['stop', '-m', 'fast', '-w'])
  console.log('stopped')
} else throw Error('start or stop')
```

- [ ] **核对结果**　命令还没运行。用眼睛核对 -D 后面是 data，-h 后面是 127.0.0.1，端口是 55441。不要把本机其他 PostgreSQL 服务的数据目录填进来。

> **提示与排错**　这里只负责把数据库进程开起来。下一步再创建业务账户。不要手动执行 initdb 或删除 PG_VERSION。

### 3.4　创建业务账户，再验证它真能登录

新建 scripts/provision.mjs。先通过系统目录检查角色和数据库是否存在，缺哪个建哪个。管理员连接在 finally 关闭。最后重新以 review_app 登录，执行一条查询，输出数据库和用户，确认普通业务连接可用。

**order-review/scripts/provision.mjs**

```js
import postgres from 'postgres'
import { settings } from './local.mjs'

const admin = postgres(settings(true))
try {
  const [role] = await admin`SELECT 1 FROM pg_roles WHERE rolname='review_app'`
  if (!role) {
    const password = settings().password
    if (!/^[a-f0-9]{48}$/.test(password)) throw Error('口令文件格式错误')
    await admin.unsafe("CREATE ROLE review_app LOGIN PASSWORD '" + password + "'")
  }
  const [db] = await admin`SELECT 1 FROM pg_database WHERE datname='order_review'`
  if (!db) await admin`CREATE DATABASE order_review OWNER review_app`
} finally {
  await admin.end()
}

const app = postgres(settings())
try {
  const [info] = await app`SELECT current_database() AS db, current_user AS role`
  console.log(info.db, info.role)
} finally {
  await app.end()
}
```

- [ ] **核对结果**　三个脚本已经齐全。打开 package.json 找 db:start，理解两个命令之间的 && 表示前一步成功后再执行下一步。

> **提示与排错**　脚本中的建角色语句只接收程序生成并按格式校验的口令。用户输入的复核理由将通过参数化查询传递。

### 3.5　第一次启动，检查两行关键结果

只在 B 执行。第一次初始化会有多行英文日志，等到终端提示符回来。下面两行可能夹在其他日志中。数据库在后台独立运行，留着它完成本周操作。

**终端 B**

```powershell
npm.cmd run db:start
```

**只读示例 · 不用输入**

```text
PostgreSQL 55441 ready
order_review review_app
```

- [ ] **核对结果**　看到 ready 和 order_review review_app。第一行说明数据库进程已就绪，第二行说明项目账户能登录。此时业务表还未创建。

> **提示与排错**　缺少 initdb.exe 就回到 V1 安装依赖。端口或启动报错按附录查看 pg.log。缺少 app.txt 时先核对用户目录和初始化是否完成。

### 3.6　把一对多关系写成两张表

在 sql 下新建 tables.sql。先创建 cases，让 code 成为每条证据的唯一标识。再创建 reviews，让每条记录有单独的 request_id。看 case_code 上的 REFERENCES，任何一条复核都必须指向已存在的案例。

**order-review/sql/tables.sql**

```sql
CREATE TABLE IF NOT EXISTS cases (
  code text PRIMARY KEY,
  requirement text NOT NULL,
  evidence text NOT NULL,
  draft text NOT NULL CHECK (draft IN ('pass','fail','unknown'))
);

CREATE TABLE IF NOT EXISTS reviews (
  request_id uuid PRIMARY KEY,
  case_code text NOT NULL REFERENCES cases(code),
  verdict text NOT NULL CHECK (verdict IN ('pass','fail','unknown')),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
```

- [ ] **核对结果**　A 可以对应多条复核，同一个 request_id 只能出现一次。created_at 由数据库自动记录，CHECK 对判断取值和理由长度做最后一道限制。

> **提示与排错**　保存 .sql 文件还不会改变数据库。下一步写脚本读取这份文件并执行。

### 3.7　用事务建表，导入 A、B、C

新建 scripts/load.mjs。它从 V2 的 seed.json 读取数据，在一个事务里先建表再逐条写入。没有额外参数时使用 public。V4 才会用到 demo 分支和 events.sql。脚本只读取本项目自己编写的 SQL 文件。

**order-review/scripts/load.mjs**

```js
import { readFileSync, existsSync } from 'node:fs'
import postgres from 'postgres'
import { settings } from './local.mjs'

const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
const cases = JSON.parse(read('server/seed.json'))
const demo = process.argv[2] === 'demo'
const sql = postgres({ ...settings(), onnotice: () => {} })
try {
  await sql.begin(async tx => {
    if (demo) {
      await tx`CREATE SCHEMA IF NOT EXISTS demo`
      await tx`SET LOCAL search_path TO demo`
    } else {
      await tx`SET LOCAL search_path TO public`
    }
    await tx.unsafe(read('sql/tables.sql')).simple()
    if (existsSync('sql/events.sql')) {
      await tx.unsafe(read('sql/events.sql')).simple()
    }
    for (const c of cases) {
      await tx`INSERT INTO cases(code, requirement, evidence, draft)
        VALUES(${c.code}, ${c.requirement}, ${c.evidence}, ${c.draft})
        ON CONFLICT(code) DO NOTHING`
    }
    const rows = await tx`SELECT code FROM cases ORDER BY code`
    console.log(demo ? 'demo' : 'public', rows.map(r => r.code).join(' '))
  })
} finally {
  await sql.end()
}
```

- [ ] **核对结果**　ON CONFLICT(code) DO NOTHING 让重复导入跳过已有案例。已有复核记录不受影响。中间出错时事务撤销本次修改。

> **提示与排错**　如果你修改 seed.json 后重复执行，旧行不会自动被新文字覆盖。继续使用教程的三条固定证据，便于和测试结果对照。

### 3.8　写一个绕过网页的查库工具

新建 scripts/rows.mjs，保存后在 B 运行下面两行。第一行执行建表和导入，第二行用 SELECT 查询。脚本只显示最近 10 条判断，第三个结果表在 V4 建立事件表后才出现。

**order-review/scripts/rows.mjs**

```js
import postgres from 'postgres'
import { settings } from './local.mjs'
const sql = postgres(settings())
try {
  console.table(await sql`SELECT code, draft FROM cases ORDER BY code`)
  console.table(await sql`SELECT request_id, case_code, verdict, reason
    FROM reviews ORDER BY created_at DESC LIMIT 10`)
  const [ev] = await sql`SELECT to_regclass('public.review_events') AS ok`
  if (ev.ok) {
    console.table(await sql`SELECT r.request_id, e.action
      FROM reviews r JOIN review_events e USING(request_id)
      ORDER BY r.created_at DESC LIMIT 10`)
  }
} finally {
  await sql.end()
}
```

**终端 B**

```powershell
npm.cmd run db:load
npm.cmd run rows
```

- [ ] **核对结果**　输出 public A B C。第一个表按 A、B、C 排列，初稿为 pass、pass、fail。全新练习库的第二个表为空。

> **提示与排错**　若出现 relation does not exist，先检查 db:load 是否执行成功以及 sql/tables.sql 是否在正确位置。

### 3.9　告诉 Drizzle 表名和列名怎样对应

在 server/db 目录下新建 tables.ts。对照 SQL，把代码中的 requestId 对应到数据库的 request_id，caseCode 对应 case_code。Drizzle 据此生成 SQL，并把结果转回前端习惯的字段名。

**order-review/server/db/tables.ts**

```ts
import { pgTable, text, uuid, timestamp } from 'drizzle-orm/pg-core'

export const cases = pgTable('cases', {
  code: text('code').primaryKey(),
  requirement: text('requirement').notNull(),
  evidence: text('evidence').notNull(),
  draft: text('draft').notNull()
})

export const reviews = pgTable('reviews', {
  requestId: uuid('request_id').primaryKey(),
  caseCode: text('case_code').notNull().references(() => cases.code),
  verdict: text('verdict').notNull(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
})

export const events = pgTable('review_events', {
  requestId: uuid('request_id').primaryKey().references(() => reviews.requestId),
  action: text('action').notNull()
})
```

- [ ] **核对结果**　在 reviews 里找到主键、外键和默认时间。文件也声明了下周要用的 events 映射，目前还没有任何接口访问那张表。

> **提示与排错**　修改 TypeScript 映射不会自动建表。本课由 SQL 文件负责真实表结构，两边名称必须一致。

### 3.10　让 Nuxt 复用数据库连接

同一文件夹新建 client.ts。服务端从 app.txt 读取业务口令，postgres 提供连接池，drizzle 提供查询接口。getDb() 默认指向 public，按模式缓存连接池，避免每个请求都再创建一组连接。

**order-review/server/db/client.ts**

```ts
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'

function connect(schema: 'public' | 'demo') {
  const root = process.env.ORDER_REVIEW_HOME ||
    join(homedir(), '.order-review-local')
  const sql = postgres({
    host: '127.0.0.1', port: 55441, database: 'order_review',
    username: 'review_app',
    password: readFileSync(join(root, 'app.txt'), 'utf8').trim(),
    connection: { search_path: schema },
    max: 4, idle_timeout: 15, connect_timeout: 4
  })
  return drizzle(sql)
}

type Pool = ReturnType<typeof connect>
const pools: Partial<Record<'public' | 'demo', Pool>> = {}
export function getDb(schema: 'public' | 'demo' = 'public') {
  return pools[schema] ??= connect(schema)
}
```

- [ ] **核对结果**　浏览器只访问 /api，接触不到数据库口令。脚本 local.mjs 与服务端 client.ts 的主机、端口、用户名和数据目录完全一致。

> **提示与排错**　后面的演示区调用 getDb('demo')。两个模式是同一数据库里的两组表，适合分开练习数据。

### 3.11　替换两个 GET，让地址保持不变

整份替换 server/api 里的 cases.get.ts 和 reviews.get.ts。第一条按案例字母排序，第二条按创建时间倒序。打开 V2 的 index.vue 对照，useFetch 仍读取原来的两个数组。

**order-review/server/api/cases.get.ts**

```ts
import { getDb } from '../db/client'
import { cases } from '../db/tables'

export default defineEventHandler(() =>
  getDb().select().from(cases).orderBy(cases.code)
)
```

**order-review/server/api/reviews.get.ts**

```ts
import { desc } from 'drizzle-orm'
import { getDb } from '../db/client'
import { reviews } from '../db/tables'

export default defineEventHandler(() =>
  getDb().select().from(reviews).orderBy(desc(reviews.createdAt))
)
```

**V3 目录核对 · 看清 API 到数据库的路径**

```text
server/
  db/
    client.ts           建立连接，选择模式
    tables.ts           定义列名怎样映射
  api/
    cases.get.ts        取回三份原始证据
    reviews.get.ts      取回所有复核记录
    reviews.post.ts     下一步替换写入逻辑
  input.ts              沿用 V2 的校验
  seed.json             由导入脚本读取
  memory.ts             切换完成后不再使用
```

- [ ] **核对结果**　两个 GET 都已从 db 目录导入内容。页面的 visible 仍然可以用 caseCode 过滤。不要改 app 文件夹。

> **提示与排错**　三个接口要一起切换，避免 POST 写入内存而 GET 去数据库读取。等下一步也改好再开 A。

### 3.12　替换 POST，把每一次判断写到数据库

整份替换 reviews.post.ts。保留 Zod 校验，先查案例，再由服务端生成 UUID。insert 负责写入，returning 把刚插入的记录取回来。响应里继续保留 created 和 review，表单无需修改。

**order-review/server/api/reviews.post.ts**

```ts
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { getDb } from '../db/client'
import { cases, reviews } from '../db/tables'
import { input } from '../input'

export default defineEventHandler(async event => {
  const result = input.safeParse(await readBody(event))
  if (!result.success) throw createError({ statusCode: 400 })
  const db = getDb()
  const [item] = await db.select().from(cases)
    .where(eq(cases.code, result.data.caseCode))
  if (!item) throw createError({ statusCode: 404 })
  const [review] = await db.insert(reviews)
    .values({ ...result.data, requestId: randomUUID() })
    .returning()
  setResponseStatus(event, 201)
  return { created: true, review }
})
```

- [ ] **核对结果**　三个接口都不再导入 memory.ts。旧文件留在原处便于比较，不会再被这些接口调用。V3 每收到一次合法 POST 都生成一个新编号。

> **提示与排错**　如果反馈超时，服务器有可能已经写入。这一版直接再点会多写一份，第四版再处理。

### 3.13　手工核对网页、接口和表中的同一个编号

数据库保持运行。A 启动后在首页选 A、未通过，填“R101 持久化验证 01”并保存。复制历史中的完整编号。打开 http://127.0.0.1:3111/api/reviews，用 Ctrl+F 找编号。B 再看数据库结果。

**终端 A**

```powershell
npm.cmd run dev
```

**终端 B**

```powershell
npm.cmd run rows
```

- [ ] **核对结果**　界面的编号、JSON 里的 requestId、SQL 结果里的 request_id 完全相同，理由也一样。写下这串编号供停机后比对。

> **提示与排错**　看不到记录时先确认选择的是 A。再看 Network 的 POST 状态和 GET 结果。若 GET 有记录但页面缺失，检查过滤条件。

### 3.14　增加直接查库的自动验证

新建 scripts/db-check.mjs。HTTP 检查会把刚才自动请求得到的编号传进来，脚本按主键直接查库，断言行数和理由。保存后运行 B 的检查，A 继续运行。

**order-review/scripts/db-check.mjs**

```js
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { settings } from './local.mjs'

export async function checkDb(id, v, demo) {
  const schema = demo ? 'demo' : 'public'
  const db = postgres({ ...settings(), connection: { search_path: schema } })
  try {
    const rows = await db`SELECT * FROM reviews WHERE request_id=${id}`
    assert.equal(rows.length, 1)
    assert.equal(rows[0].reason, 'R101 HTTP')
    console.log('PASS DB reviews=1')
    if (v === 4) {
      const events = await db`SELECT * FROM review_events WHERE request_id=${id}`
      assert.equal(events.length, 1)
      assert.equal(events[0].action, 'saved')
      const probe = randomUUID()
      await assert.rejects(db.begin(async tx => {
        await tx`INSERT INTO reviews(request_id,case_code,verdict,reason)
          VALUES(${probe},'A','fail','rollback')`
        await tx`INSERT INTO review_events(request_id,action)
          VALUES(${probe},'bad')`
      }), e => e.code === '23514')
      const rest = await db`SELECT * FROM reviews WHERE request_id=${probe}`
      assert.equal(rest.length, 0)
      console.log('PASS TX events=1 rollback=0')
    }
  } finally {
    await db.end()
  }
}
```

**终端 B**

```powershell
npm.cmd run check -- 3
npm.cmd run typecheck
$LASTEXITCODE
```

- [ ] **核对结果**　出现 PASS UI、PASS HTTP、PASS DB reviews=1、PASS V3，类型检查为 0。reviews=1 只统计刚才那一个编号。

> **提示与排错**　v === 4 内的断言稍后才会运行。看不懂事务时先读到 PASS DB 就可以。

### 3.15　停掉网页和数据库，再找回原来的判断

先在 A 按 Ctrl+C，等终端提示符回来。在 B 依次停止数据库、启动数据库、查询记录。最后在 A 重新启动网页，浏览器按 F5，在 A 案例下找到前面手写的理由和编号。

**终端 B**

```powershell
npm.cmd run db:stop
npm.cmd run db:start
npm.cmd run rows
```

**终端 A**

```powershell
npm.cmd run dev
```

- [ ] **核对结果**　stopped 之后能重新看到 ready。没有重新输入理由，原编号依旧存在。对比 V2，数据已经写入 PostgreSQL 数据目录。

> **提示与排错**　按 Ctrl+C 停止 A，等 PowerShell 返回提示符。马上做 V4 可保持数据库运行，隔天继续可在 B 用 npm.cmd run db:stop 收工。

### 本版验收

在页面、GET 响应和 SQL 结果中找到同一个编号。停止网页和数据库再启动后，它依然存在。

### 免费跟学资料

- [PostgreSQL P4 · 数据库的层级 · 03:47](https://www.bilibili.com/video/BV1AtQJB4E9o/?p=4)　B 站 · 枫枫知道　认清数据库、模式和表，跳过前面安装与 Docker 两集。
- [PostgreSQL P6 · 操作表 · 10:12](https://www.bilibili.com/video/BV1AtQJB4E9o/?p=6)　B 站 · 枫枫知道　认识 CREATE TABLE，跳过视频里和本工程无关的工具配置。
- [PostgreSQL P13 · 一对多关系 · 06:17](https://www.bilibili.com/video/BV1AtQJB4E9o/?p=13)　B 站 · 枫枫知道　画出一条案例与多条复核的关系。
- [PostgreSQL · 数据约束](https://www.postgresql.org/docs/17/ddl-constraints.html)　免费文档　查 Primary Keys、Foreign Keys 和 CHECK，逐一在建表代码里标出来。
- [Drizzle · 查询](https://orm.drizzle.team/docs/select)　免费文档　看 select、from 和 orderBy 如何组合。
- [Drizzle · 插入](https://orm.drizzle.team/docs/insert)　免费文档　找 returning，一个请求里把刚写入的行取回来。
- [PostgreSQL · initdb](https://www.postgresql.org/docs/17/app-initdb.html)　免费文档　在脚本旁找 -D、编码和口令文件选项。
- [PostgreSQL · pg_ctl](https://www.postgresql.org/docs/17/app-pg-ctl.html)　免费文档　把 start、status、stop 对应到启停脚本。

## 第 4 周 · V4　响应丢失后，重试只留一条

最后一周把系统做成可重复验收的完整项目。让一次保存请求在网络中断、并发重发时只产生一份报告和一条保存事件。

**把编号绑在一次保存上**

V3 每收到一次 POST 就发一个新编号。V4 在第一次点击时生成编号，未获确认且表单没改时继续用原编号。服务器据此识别重发。用户改了内容，或确认成功后重新提交，才代表新的一次保存。

> 表单保留编号 → 事务写入 → 重发时查原记录 → 回读历史

4.1–4.5 补上重试　·　4.6–4.7 模拟故障　·　4.8–4.10 生成演示区　·　4.11–4.13 构建和验收

### 4.1　先复现一个容易忽略的重复保存

仍用 V3 的代码。在 B 启动数据库，A 启动网页。选 A、未通过，填“R101 V3 重发实验”并保存。收到成功提示后重新填写同样理由，再次保存。对照列表里的编号。 如果从 V4 成品源码直接开始，请按附录的源码包步骤操作，跳过这个 V3 实验。

**终端 B**

```powershell
npm.cmd run db:start
```

**终端 A**

```powershell
npm.cmd run dev
```

- [ ] **核对结果**　两份内容完全相同，编号却不同。两次明确的独立提交可以都保留。难点在于第一次已经写入、但浏览器没有收到回执时，怎样让重发指向原来那次操作。

> **提示与排错**　在 A 按 Ctrl+C。若提示终止批处理，输入 Y 回车。等 PowerShell 再次显示 PS 提示符。 让 B 的数据库继续运行。下面把编号的生成时机从服务端收到请求，移到用户第一次点击。

### 4.2　给每次新保存增加一条事件

在 sql 下新建 events.sql，保存后 B 再执行 db:load。review_events 通过外键关联 reviews。request_id 同时是主键，一份复核至多关联一条这样的事件。下一步改接口，保证新增复核和事件一起提交。

**order-review/sql/events.sql**

```sql
CREATE TABLE IF NOT EXISTS review_events (
  request_id uuid PRIMARY KEY REFERENCES reviews(request_id),
  action text NOT NULL CHECK (action = 'saved')
);
```

**终端 B**

```powershell
npm.cmd run db:load
npm.cmd run rows
```

- [ ] **核对结果**　看到 public A B C。执行 rows 后能看见事件查询结果表，刚建好时可能没有行。V3 旧记录没有补写历史事件，新记录才会产生 saved。

> **提示与排错**　外键保证有事件时存在对应复核，单靠外键无法要求每份复核都有事件。这个要求由写入事务负责。

### 4.3　把 requestId 加进输入规则

整份替换 server/input.ts。此后每次 POST 都要带格式合法的 UUID。统一转成小写，理由继续去掉首尾空白。下表用 K1 代指同一个合法编号，实际请求由表单生成完整 UUID。

**order-review/server/input.ts**

```ts
import { z } from 'zod'

export const input = z.object({
  requestId: z.string().uuid().transform(s => s.toLowerCase()),
  caseCode: z.string().trim().min(1).max(32),
  verdict: z.enum(['pass', 'fail', 'unknown']),
  reason: z.string().trim().min(1).max(300)
}).strict()
```

**只读示例 · 不用输入**

```text
K1 + A + fail + 理由甲，第一次        201  新增
K1 + A + fail + 理由甲，原样重试      200  返回原记录
K1 + A + fail + 理由乙，沿用编号      409  拒绝改写
新编号 + A + fail + 理由甲             201  另一次提交
```

- [ ] **核对结果**　重新读一遍规则，能预测每一种响应。未升级的旧表单缺 requestId，会收到 400。先把接下来的接口和表单一起改完。

> **提示与排错**　400 表示字段校验不通过。404 在这里指格式合法但找不到案例。冲突实验要使用有效案例和有效理由，才能进入编号比较。

### 4.4　替换写入接口，让两次写入共同成功或撤销

整份替换 server/api/reviews.post.ts。进入 transaction 后只用 tx 发查询。先确认案例存在，再按主键尝试插入。returning 取回新行时，接着写入一条 saved 事件。两句都成功后回调结束，事务提交，接口才向客户端返回 201。

**order-review/server/api/reviews.post.ts**

```ts
import { eq } from 'drizzle-orm'
import { getDb } from '../db/client'
import { cases, reviews, events } from '../db/tables'
import { input } from '../input'

export default defineEventHandler(async event => {
  const result = input.safeParse(await readBody(event))
  if (!result.success) throw createError({ statusCode: 400 })
  const data = result.data
  const response = await getDb().transaction(async tx => {
    const [item] = await tx.select().from(cases)
      .where(eq(cases.code, data.caseCode))
    if (!item) throw createError({ statusCode: 404 })

    const [saved] = await tx.insert(reviews).values(data)
      .onConflictDoNothing({ target: reviews.requestId }).returning()
    if (saved) {
      await tx.insert(events).values({ requestId: data.requestId, action: 'saved' })
      return { created: true, review: saved }
    }

    const [old] = await tx.select().from(reviews)
      .where(eq(reviews.requestId, data.requestId))
    if (!old || old.caseCode !== data.caseCode ||
        old.verdict !== data.verdict || old.reason !== data.reason) {
      throw createError({ statusCode: 409 })
    }
    return { created: false, review: old }
  })
  setResponseStatus(event, response.created ? 201 : 200)
  return response
})
```

- [ ] **核对结果**　如果 request_id 已存在，onConflictDoNothing 会跳过插入。代码重新读取已有行，逐一比较案例、结论、理由。相同就回原记录并返回 200，不同就返回 409。

> **提示与排错**　先查询编号再无条件插入会让并发请求同时判断为不存在。这里利用唯一主键决定哪一次能插入。若事件写入报错，未完成的复核插入也会回滚。

### 4.5　替换表单，让未确认的操作沿用原编号

整份替换 app/components/ReviewForm.vue。第一次点击时 id 为空，||= 才生成编号。busy 在等待期间锁定输入和保存按钮。捕获异常时保留理由和编号，原样再次点击会把同一编号发回去。

**order-review/app/components/ReviewForm.vue**

```vue
<script setup lang="ts">
const props = defineProps<{ code: string }>()
const emit = defineEmits(['saved'])
const verdict = ref('unknown')
const reason = ref('')
const message = ref('')
const busy = ref(false)
let id = ''
watch([reason, verdict], () => { id = '' }, { flush: 'sync' })

async function save() {
  if (busy.value || !reason.value.trim()) return
  busy.value = true
  id ||= crypto.randomUUID()
  try {
    const res = await $fetch('/api/reviews', {
      method: 'POST',
      body: {
        requestId: id, caseCode: props.code,
        verdict: verdict.value, reason: reason.value
      }
    })
    reason.value = ''
    message.value = res.created ? '已保存' : '已确认上次保存'
    emit('saved')
  } catch {
    message.value = '保存未确认。先查历史，原样重试可复用编号。'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form @submit.prevent="save">
    <label>我的结论
      <select v-model="verdict" :disabled="busy">
        <option value="pass">通过</option>
        <option value="fail">未通过</option>
        <option value="unknown">证据不足</option>
      </select>
    </label>
    <label>复核理由
      <textarea v-model="reason" maxlength="300" :disabled="busy"></textarea>
    </label>
    <button :disabled="busy || !reason.trim()">保存复核</button>
    <p role="status">{{ message }}</p>
  </form>
</template>
```

- [ ] **核对结果**　成功后清空 reason，watch 同步清掉 id。修改理由或结论也会清掉 id。下一次提交由此获得新编号。收到已存在的记录时显示“已确认上次保存”。

> **提示与排错**　编号只保存在当前表单。出现“保存未确认”时可另开标签查看 /api/reviews，保持原标签未刷新、未切案例、未改内容，再原样重试。刷新、改动或切案例后要先核对历史，避免重复录入。

### 4.6　写一个能稳定模拟丢失响应的测试

在 scripts 新建 retry.mjs。Playwright 拦截这个测试页面的 POST，第一次先通过 route.fetch 真正发给服务端，确认收到了 201，再故意让页面收不到这次回复。它随后点击相同按钮，记录第二次请求的编号。

**order-review/scripts/retry.mjs**

```js
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

export async function retry(page) {
  const note = 'RETRY-' + randomUUID().slice(0, 8)
  const ids = []
  await page.route('**/api/**', async route => {
    const req = route.request()
    if (req.method() !== 'POST' || !req.url().endsWith('/reviews')) {
      return route.continue()
    }
    ids.push(req.postDataJSON().requestId)
    if (ids.length === 1) {
      const res = await route.fetch()
      assert.equal(res.status(), 201)
      return route.abort('failed')
    }
    return route.continue()
  })
  const form = page.locator('form')
  await form.locator('textarea').fill(note)
  await form.locator('button').click()
  await form.getByText(/保存未确认/).waitFor()
  await form.locator('button').click()
  await form.getByText('已确认上次保存').waitFor()
  const hit = page.locator('.history article').filter({ hasText: note })
  await hit.first().waitFor()
  assert.equal(ids.length, 2)
  assert.ok(ids[0] && ids[0] === ids[1])
  assert.equal(await hit.count(), 1)
  console.log('PASS RETRY')
}
```

- [ ] **核对结果**　脚本会等到“保存未确认”，再等到“已确认上次保存”。它断言两次请求编号相同且这条理由在界面上只有一行。

> **提示与排错**　直接拔网线可能会让请求压根没有送出。这里故意选在服务器确认写入之后中断，才能测试最容易造成重复记录的情况。

### 4.7　把并发、冲突、回滚和重试跑一遍

A 启动开发服务，首页加载后在 B 检查版本 4。打开 scripts/http.mjs 找 Promise.all，同时发送两次同编号请求。再打开 db-check.mjs 看故意把事件写成 bad 的独立事务。最后用 rows 对照两张表。

**终端 A**

```powershell
npm.cmd run dev
```

**终端 B**

```powershell
npm.cmd run check -- 4
npm.cmd run typecheck
$LASTEXITCODE
```

**终端 B**

```powershell
npm.cmd run rows
```

**check 命令的通过标记**

```text
PASS UI
PASS 201 + 200 / 409
PASS HTTP
PASS DB reviews=1
PASS TX events=1 rollback=0
PASS RETRY
PASS V4
```

- [ ] **核对结果**　检查输出包括下方标记，typecheck 为 0。201 和 200 出现顺序可以不同，测试只比较这组状态。events=1 表示查到一条事件，rollback=0 表示故意失败的事务没有留下复核。

> **提示与排错**　回滚实验直接检查数据库事务，丢失响应实验则贯穿页面和接口。若表不存在，回到本版建表步骤。若返回 400，先查 POST 是否含 requestId。

### 4.8　准备单独的成品演示区

先在 A 按 Ctrl+C，等待返回提示符。B 执行带 demo 参数的导入。load 脚本将搜索路径设到 demo，在这里创建相同表并写入三条案例。这样练习记录和展示记录分开保存。

**终端 B**

```powershell
npm.cmd run db:load -- demo
```

- [ ] **核对结果**　看到 demo A B C。公共模式 public 里刚才的记录仍在，演示区的复核历史从它自己的表读取。

> **提示与排错**　同一账号下两套表分开存放练习数据。演示区没有独立登录或权限控制，只用于本机演示。

### 4.9　从已经通过的代码生成演示页与三个接口

新建 scripts/demo.mjs，保存后在 B 执行下方命令。脚本读取你的最终版，生成下列五个文件。页面改用 DemoForm，API 统一加 /demo，服务端多退一级找依赖，并显式使用演示模式。

**order-review/scripts/demo.mjs**

```js
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

function copy(source, target, edit) {
  const code = edit(readFileSync(source, 'utf8'))
  if (existsSync(target)) {
    if (readFileSync(target, 'utf8') !== code) {
      throw Error('目标文件已被改动，请先核对 ' + target)
    }
    return
  }
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, code, { flag: 'wx' })
}

const useDemo = s => s.replaceAll("'/api/", "'/api/demo/")
copy('app/pages/index.vue', 'app/pages/demo.vue', s =>
  useDemo(s).replaceAll('ReviewForm', 'DemoForm'))
copy('app/components/ReviewForm.vue', 'app/components/DemoForm.vue', useDemo)

for (const name of ['cases.get.ts', 'reviews.get.ts', 'reviews.post.ts']) {
  copy('server/api/' + name, 'server/api/demo/' + name, s =>
    s.replaceAll("from '../", "from '../../")
      .replaceAll('getDb()', "getDb('demo')"))
}
console.log('Demo files ready')
```

**终端 B**

```powershell
node scripts/demo.mjs
```

**脚本生成的文件 · 无需手写**

```text
app/pages/demo.vue
app/components/DemoForm.vue
server/api/demo/cases.get.ts
server/api/demo/reviews.get.ts
server/api/demo/reviews.post.ts
```

- [ ] **核对结果**　看到 Demo files ready。用 Ctrl+P 打开 app/pages/demo.vue 确认 useFetch 指向 /api/demo/cases 和 /api/demo/reviews。再打开演示 POST，确认有 getDb('demo')。

> **提示与排错**　脚本按原文替换，主项目中的单引号和 getDb() 写法要与教程一致。若已有目标文件被手改，脚本会停下保护它。先用源码包对照，确定保留哪些改动。 以后若修改主项目，演示文件也需要同步核对。

### 4.10　补全导航，准备运行构建产物

整份替换 app/app.vue，新增通往 /demo 的导航。再在 scripts 下新建 preview.mjs，明确只监听本机的 3111。预览脚本加载 Nuxt 构建生成的服务器文件。现在先保存，不要启动。

**order-review/app/app.vue**

```vue
<script setup lang="ts">
const ready = ref(false)
onNuxtReady(() => { ready.value = true })
</script>

<template>
  <header><div class="bar">
    <b>订单复核台</b>
    <nav>
      <NuxtLink to="/">我的项目</NuxtLink>
      <NuxtLink to="/demo">成品演示</NuxtLink>
    </nav>
  </div></header>
  <p v-if="!ready" role="status">正在连接页面，稍候即可操作…</p>
  <main :data-ready="ready" :inert="!ready"><NuxtPage /></main>
</template>

<style src="./style.css"></style>
```

**order-review/scripts/preview.mjs**

```js
process.env.NITRO_HOST = '127.0.0.1'
process.env.NITRO_PORT = '3111'
await import('../.output/server/index.mjs')
```

- [ ] **核对结果**　顶栏有两个入口，“我的项目”去 /，“成品演示”去 /demo。preview.mjs 中的 ../ 从 scripts 退到根目录，再进入 .output。

> **提示与排错**　预览入口必须先构建才存在。开发服务和预览服务都用 3111，一次只开一个。

### 4.11　从源代码构建可运行的成品

保证 A 已停止、数据库仍运行。在 B 先执行类型检查，紧接着查看退出码。为 0 才执行第二框的构建。等它结束再看退出码和文件检查结果。

**终端 B**

```powershell
npm.cmd run typecheck
$LASTEXITCODE
```

**终端 B**

```powershell
npm.cmd run build
$LASTEXITCODE
Test-Path -LiteralPath '.output/server/index.mjs'
```

**最终项目 · 对照页面、接口与数据存放位置**

```text
app/pages/index.vue     →  /       →  ReviewForm.vue
app/pages/demo.vue      →  /demo   →  DemoForm.vue
server/api/             →  /api/       →  public
server/api/demo/        →  /api/demo/  →  demo
.output/server/index.mjs                最终服务器入口
```

- [ ] **核对结果**　两次退出码都是 0，最后打印 True。此时 .output/server/index.mjs 是生成的服务端入口。

> **提示与排错**　构建失败时先看第一条错误指向哪个文件，优先核对演示页的导入路径。已有旧产物时单看 True 不足以证明这次构建成功。

### 4.12　启动构建结果，亲自走完终验

在 A 执行 preview，打开 http://127.0.0.1:3111。按下方示例把三笔复核逐个保存。每次都等提示出现，再抄下编号。刷新后逐条核对。点“成品演示”，确认看不到主项目刚保存的这三个编号，再仅在演示区的 A 写入“演示区独有 R101”。

**终端 A**

```powershell
npm.cmd run preview
```

**终验输入 · 分别填入网页**

```text
A   未通过     R101 筛选后仍请求第 3 页
B   通过       R102 回到第 1 页并显示两条
C   证据不足   R103 初始化超时，筛选未执行
```

- [ ] **核对结果**　回到“我的项目”后找不到刚刚那条演示编号。两边的初稿始终未改。打开 /api/reviews 和 /api/demo/reviews 可以分别查这两组数据。

> **提示与排错**　若两边出现同一个新编号，先查演示组件的 POST 路径，再查三个演示接口的 getDb 参数。修改源码后要停止预览、重新 build、再 preview。

### 4.13　完成双份验收，留下可再次启动的项目

A 保持预览。B 逐行运行两套检查，每一条都要看到对应的 PASS。再执行 rows 核对主项目数据库。最后按顺序关闭服务，先在 A 按 Ctrl+C，确认返回提示符，再到 B 执行最后一个命令。

**终端 B**

```powershell
npm.cmd run check -- 4
npm.cmd run check -- demo
npm.cmd run rows
```

**B · 停止 A 之后再执行**

```powershell
npm.cmd run db:stop
```

- [ ] **核对结果**　主项目输出 PASS V4，演示区输出 PASS DEMO，停止数据库后出现 stopped。你已经从空目录做完可启动、可保存、可回查、可测试的本机应用。

> **提示与排错**　下次在 B 运行 npm.cmd run db:start，再到 A 运行 npm.cmd run preview 即可复看。继续改代码则改用 dev，准备展示前再 build。练习没有账号登录、权限管理或公网部署配置，只用模拟数据。

### 本版验收

在正式构建中走完 A、B、C，主页面和演示页各自通过检查。能从请求和数据库解释 201、200、400、404、409，并说清重试去重的适用范围。

### 免费跟学资料

- [PostgreSQL P16 · 事务 · 05:35](https://www.bilibili.com/video/BV1AtQJB4E9o/?p=16)　B 站 · 枫枫知道　分清提交与回滚。暂停视频，用本课脚本实际试一次。
- [Drizzle · 事务](https://orm.drizzle.team/docs/transactions)　免费文档　找 transaction 回调。标出这次必须一起成功的两次写入。
- [PostgreSQL · INSERT](https://www.postgresql.org/docs/17/sql-insert.html)　免费文档　查 ON CONFLICT DO NOTHING 与 RETURNING，解释没有插入时为何还要回查。
- [Network 网络面板 · 30:46](https://www.bilibili.com/video/BV1WF41197oD/)　B 站 · 好朋友乐平　只找“请求细节”和“搜索和筛选”。能定位一个请求的状态码和响应即可停。
- [Nuxt 4 · Node.js 部署](https://nuxt.com/docs/4.x/getting-started/deployment)　免费文档　找到构建产物 .output/server/index.mjs 和监听端口的环境变量。
- [npm · 按锁文件安装](https://docs.npmjs.com/cli/v10/commands/npm-ci)　免费文档　在新的解压目录中按锁文件还原依赖。

## 附录 A · 启动、暂停与排错

### 打开到哪一层

在 VS Code 打开含 package.json 的 order-review，终端 A、B 都要在这一层。若使用默认目录，分别执行下方命令。

```powershell
Set-Location -LiteralPath (Join-Path $HOME 'order-review')
Get-Location
Test-Path -LiteralPath './package.json'
```

### B · 下次开工

V1、V2 跳过本条。V3、V4 先启动练习库。数据库准备好后才开网页。第一次创建表或升级到 V4 时照正文再执行 db:load。

```powershell
npm.cmd run db:start
```

### A · 接着写代码

从 V1 到 V4 都用同一开发命令。打开 http://127.0.0.1:3111，先等页面加载完成，再测试。终端 A 要一直运行。

```powershell
npm.cmd run dev
```

### B · 检查正在做的版本

把数字换成当前版本，依次为 1、2、3、4。V4 演示区另用 demo。每次都会新增模拟记录。前一版的检查标准可能已不适用。

```powershell
npm.cmd run check -- 2
npm.cmd run typecheck
$LASTEXITCODE
```

### B · 按顺序收工

先在 A 按 Ctrl+C，必要时输入 Y。V1 刷新就清空，V2 停服务后清空。V3、V4 还要在 B 停止练习库。数据库关停后会保留记录。

```powershell
npm.cmd run db:stop
```

### A · 复看 V4 成品

前提是本机完成过 build 且 B 已启动数据库。若要展示最新改动，先停 A，在 B 重新构建。运行预览后，打开首页或 http://127.0.0.1:3111/demo。

```powershell
npm.cmd run preview
```

### 识别端口占用

3111 属于网页，55441 属于练习库。先看占用的进程号，在任务管理器“详细信息”中对照 PID。只关闭自己确认的旧练习服务。

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3111,55441 -ErrorAction SilentlyContinue |
  Select-Object LocalPort,OwningProcess
```

### 页面没更新，或接口突然 404

检查是否误开 /demo，修改的文件是否保存，终端是否运行 preview。新增接口后先在 A 按 Ctrl+C 再重启 dev。只有某条 POST 404 时，确认案例编号是 A、B、C 之一。

### B · 数据库无法连接

确认当前 Windows 用户和专用目录。启动失败先看最近日志。找不到表时看 db:load 的第一条错误。演示区还要单独执行 npm.cmd run db:load -- demo。

```powershell
Get-Content -LiteralPath "$HOME/.order-review-local/pg.log" -Tail 25
```

### B · 安装失败或检查找不到浏览器

缺依赖先确认 npm 可访问配置的包源。网络恢复后再执行 V1 的安装命令。测试提示 msedge 缺失时，先安装或修复 Microsoft Edge。

```powershell
npm.cmd config get registry
npm.cmd ping
```

### B · 从源码包单独复现某一版

解压 order-review-from-zero.zip，打开某一版的 V数字/order-review 文件夹。只在全新解压目录执行下方命令，ci 会重建依赖。四版是各自完整的源码，默认共用同一练习库和端口。 依赖锁定在 registry.npmmirror.com，需要能访问该镜像站。

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run versioncheck
```

### B · 运行解压后的源码

V1、V2 直接去 A 执行 dev。V3 在 B 先跑前两行。V4 三行全跑，再在 A 执行 dev。打开首页，用对应版本检查。想看正式构建再按 V4 最后三步操作。

```powershell
npm.cmd run db:start
npm.cmd run db:load
npm.cmd run db:load -- demo
```

### 换电脑或保存作品

保留项目源码、脚本、SQL、清单和锁文件。node_modules、.nuxt、.output 可在新电脑重新生成。练习库与口令留在本机，不放到分享包。新电脑初始化后只有案例，旧的复核历史不会随源码迁移。

## 附录 B · 学习记录模板

项目全程使用同一个目录和同一份业务证据。工程目录是 order-review。主页面是 /，V4 的演示页是 /demo。只记模拟编号和复核理由。

### 一次完整的保存

| 版本 | 记录在哪里 | 刷新后 | 重启后 | 已验收 / 用时 |
|---|---|---|---|---|
| V1 页面数组 | | | | |
| V2 接口与内存 | | | | |
| V3 数据库存储 | | | | |
| V4 幂等与事务 | | | | |

### 三个案例的最终结果

| 案例 | 原始证据 | 初稿 | 我的判断与理由 | 回读编号 |
|---|---|---|---|---|
| A · R101 | | | | |
| B · R102 | | | | |
| C · R103 | | | | |

点击按钮后，依次经过哪些文件 ____。哪一行触发了回读 ____。

### V1 和 V2 的边界

- 首次保存前的数组 ____　两次保存后的顺序 ____　刷新后的数组 ____
- 浏览器发送的三个字段 ____　POST 的状态码 ____　返回编号 ____
- GET 的结果 ____　按案例筛选的代码 ____　重启后的变化 ____
- 退回空白输入的逻辑 ____　服务器拒绝非法值的逻辑 ____

### V3 和 V4 的边界

| 实验 | 预期 | 实际 | 记录数或错误码 |
|---|---|---|---|
| 停机前后同一编号 | | | |
| 两次相同内容，不同编号 | | | |
| 同编号同时发两次 | | | |
| 同编号改变理由 | | | |
| 服务器已保存，响应丢失后重试 | | | |
| 事件约束失败后回滚 | | | |

### 调试记录

症状 ____　复现输入 ____　最先出错的层 ____　对应文件 ____　修复动作 ____　复测结果 ____。
