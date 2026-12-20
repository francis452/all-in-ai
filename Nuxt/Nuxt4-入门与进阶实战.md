# Nuxt 4 入门与进阶实战｜从空目录到完整读书清单

[从零开始](#basic) · [继续第二阶段](#intermediate) · [从第 18 节继续](#advanced) · [独立实验](#optional) · [功能核对表](#audit) · [运行配套源码](./nuxt4-book-shelf/README.md) · [下载 PDF](./Nuxt4-入门与进阶实战.pdf)

**学习路线**　首次接触 Nuxt 请按顺序完成。主线预计 15–20 小时。第 1–9 节保留原来的 4 小时基础项目，第 10–17 节再用约 5–7 小时完善项目。第 18–26 节是第三阶段，约 6–9 小时，可分成多次练习。第 27 节是独立选修，第 28 节可当作查漏清单。时间为估算，不含下载等待。第 9 节的内存行为只适用于基础版。进阶版用浏览器保存收藏，用本地文件保存书目。全程无需打包或上线。

适合会写基础 HTML 和 JavaScript、能读懂数组和函数的读者。无需先学 TypeScript。准备一个编辑器、PowerShell 和浏览器。按顺序操作，每个代码块上方都写了文件路径。除特别标明的局部修改外，文件都要新建或全文替换，缺少的目录手动创建。

完成后，你可以搜索图书、打开详情、跨页面收藏、通过接口新增图书，并处理无效链接。只做本地开发。第一阶段用内存保存数据，在第 9 节验证刷新和重启的区别。

### 第一阶段 · 从零开发

| 时间 | 动手任务 | 完成标志 |
|---|---|---|
| 00:00–00:25 | 创建项目 | 浏览器看到首页 |
| 00:25–00:50 | 布局、路由、样式 | 两页共享导航 |
| 00:50–01:20 | Vue 模板与响应式 | 输入书名即时筛选 |
| 01:20–01:55 | 服务端接口与 SSR | 首页从接口读书 |
| 01:55–02:25 | 动态路由、错误、SEO | 每本书有独立地址 |
| 02:25–03:00 | 组件与共享状态 | 两页同步收藏 |
| 03:00–03:35 | 表单与 POST | 新书出现在首页 |
| 03:35–03:45 | 路由中间件 | 旧链接自动跳转 |
| 03:45–04:00 | 验收与排错 | 跑通完整流程 |

### 第二阶段 · 完善项目

| 第二阶段 | 预计 | 重点 |
|---|---:|---|
| 10–11 | 90–120 分钟 | 完整增删改查、服务端存储、共享类型 |
| 12–13 | 60–90 分钟 | 生命周期、持久化、嵌套路由、异步数据 |
| 14–15 | 60–90 分钟 | 配置、资源、插件、模块、错误恢复 |
| 16–17 | 90–120 分钟 | 渲染策略、缓存、调试、类型检查与测试 |

### 第三阶段 · 深入框架

| 章节 | 目标 | 验收入口 |
|---|---|---|
| 18–20 | 增加独立布局，优化加载，按需请求 | /lab |
| 21–23 | 观察执行顺序，导出数据，保护私人页面 | /catalog.txt、/desk |
| 24–25 | 复用项目层，开发本地模块，使用调试工具 | /tools |
| 26 | 运行浏览器回归测试 | tests 目录 |
| 27–28 | 按需尝试实验功能，对照官方目录查漏 | 单独练习 |

**已经跟完旧版？** 先在项目根目录运行 `node -v` 和 `npm.cmd ls nuxt vue vue-router`。若版本不一致，执行第 1 节的依赖安装行与第 17 节类型依赖安装行，保留自己的文件。若已完成第 14 节，核对 @nuxt/image 为 2.2.1，缺少时执行该节安装行。从第 18 节继续即可。完成版在 [配套源码](./nuxt4-book-shelf/README.md)，可以逐个文件对照。建议先自己实现再比对。

### 先看看成品

从 [GitHub 下载仓库](https://github.com/francis452/all-in-ai/archive/refs/heads/main.zip) 并解压，或直接使用已有的本地仓库。进入 `Nuxt/nuxt4-book-shelf` 目录打开 PowerShell。先按第 1 节核对 Node 版本，然后依次执行以下命令。

~~~powershell
npm.cmd ci
npm.cmd run setup
npm.cmd run dev
~~~

等终端出现 Ready，打开打印出来的地址。先在首页收藏一本书，进入阅读中心，再打开实验室试用手动查询。工作台需要访问码，使用本机 .env 中 `NUXT_DESK_CODE` 的值。请勿分享 .env，书目接口仍然公开，只用练习数据。

**跟练提示**　用 Ctrl+C 停掉成品服务，再到另一个空目录从第 1 节开始。成品代码保留到第 26 节，第 27 节的独立项目在 optional 目录。第 28 节作者页留给你自己练习。复制长命令时优先使用 Markdown 原文或示例文件，避免 PDF 自动折行影响粘贴。

<a id="basic"></a>

## 1　从空目录启动项目

在 PowerShell 中执行下面两行。

~~~powershell
node -v
npm.cmd -v
~~~

本教程按 Nuxt 4.7.1 编写。它要求 Node.js 满足 `^22.22.3 || ^24.15.0 || >=26.0.0`，推荐使用本次验证的 Node 24.24.0 或同一主版本的更新补丁。缺少 Node 或版本不符时，先从 [Node 官网](https://nodejs.org/) 安装符合范围的 LTS，关闭并重新打开终端，重新检查。若你正在用版本管理器，请切换到符合要求的版本。建议使用 npm 11。见 [Nuxt 4 安装要求](https://nuxt.com/docs/4.x/getting-started/installation)。

在准备存放项目的父目录执行以下命令。这里手动搭建最小项目，锁定 Nuxt 版本，便于复现后面使用的新 API。若已有 book-shelf 文件夹，请换个新名字并同步修改第二行。

~~~powershell
mkdir book-shelf
cd book-shelf
npm.cmd init -y
npm.cmd install --save-exact nuxt@4.7.1 vue@3.5.48 vue-router@5.7.6
npm.cmd pkg set "scripts.dev=nuxt dev" "scripts.postinstall=nuxt prepare" "type=module"
mkdir app
mkdir app/pages
~~~

用编辑器打开 book-shelf。根目录与 package.json 同级。创建根目录的 nuxt.config.ts，配置全站标题格式。

~~~ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      titleTemplate: '%s · 我的书架'
    }
  }
})
~~~

创建 app/app.vue。NuxtPage 是当前网址对应页面的展示位置。

~~~vue
<template>
  <NuxtPage />
</template>
~~~

创建 app/pages/index.vue。

~~~vue
<template>
  <h1>我的第一本书</h1>
</template>
~~~

在 book-shelf 目录执行以下命令。等到终端显示 Ready 再访问页面。保持这个终端运行，后面需要运行其他命令时另开终端。

~~~powershell
npm.cmd run dev
~~~

打开终端打印的本地地址，通常是 http://localhost:3000 。看到“我的第一本书”后，修改标题并保存，观察浏览器自动更新。以后按 Ctrl+C 停止，用同一条命令重新启动。

## 2　让两页共用导航

创建 app/pages/about.vue。

~~~vue
<script setup>
useHead({ title: '关于' })
</script>

<template>
  <section>
    <h1>关于书架</h1>
    <p>先收藏感兴趣的书，再挑一本开始读。</p>
  </section>
</template>
~~~

创建 app/layouts/default.vue。slot 是布局留给页面的插槽。

~~~vue
<template>
  <main>
    <nav>
      <NuxtLink to="/">书架</NuxtLink>
      <NuxtLink to="/about">关于</NuxtLink>
    </nav>
    <slot />
  </main>
</template>

<style>
body { margin: 0; background: #f6f5ef; color: #203e38; font: 17px/1.65 system-ui }
main { max-width: 680px; margin: 6vh auto; padding: 0 20px }
nav, article, form { display: flex; align-items: center; gap: 12px; flex-wrap: wrap }
nav { border-bottom: 1px solid #ccd6cd; padding-bottom: 12px }
a { color: #126751 }
.router-link-exact-active { font-weight: bold }
article { background: white; margin: 14px 0; padding: 18px; border-radius: 12px }
article button { margin-left: auto }
input, button { padding: 9px 12px; font: inherit; border: 1px solid #94afa5; border-radius: 8px }
button { background: #175848; color: white; cursor: pointer }
button:disabled { opacity: .6 }
</style>
~~~

替换 app/app.vue，启用默认布局。

~~~vue
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
~~~

**检查**　来回点击“书架”和“关于”。地址分别是 / 和 /about，导航始终存在。直接刷新 /about 也能打开。Nuxt 根据 pages 下的文件生成路由，NuxtLink 负责站内跳转。组件和 useHead 等常用函数由 Nuxt 自动导入。

## 3　先用两条数据学 Vue

替换 app/pages/index.vue。

~~~vue
<script setup>
useHead({ title: '书架' })
const books = ref([
  { id: 1, title: '小王子', author: '圣埃克苏佩里' },
  { id: 2, title: '呐喊', author: '鲁迅' }
])
const keyword = ref('')
const results = computed(() =>
  (books.value ?? []).filter(book => book.title.includes(keyword.value.trim()))
)
</script>

<template>
  <section>
    <h1>书架</h1>
    <input v-model="keyword" placeholder="按书名搜索" aria-label="按书名搜索">
    <button @click="keyword = ''">清空</button>
    <p>找到 {{ results.length }} 本书</p>
    <p v-if="!results.length">换个关键词试试。</p>
    <article v-for="book in results" :key="book.id">
      <strong>{{ book.title }}</strong>
      <span>{{ book.author }}</span>
    </article>
  </section>
</template>
~~~

**检查**　输入“小”剩一本，输入“海”出现提示，点清空恢复两本。再试着把 includes 前的 book.title 改为 book.author，搜索“鲁迅”，成功后改回。

| 写法 | 在这里做什么 |
|---|---|
| script setup | 每个组件实例创建时运行，顶层变量可直接用于模板 |
| ref、.value | 保存会变化的值。脚本中读写用 .value，模板中顶层 ref 自动解包 |
| computed | 当书目或关键词变化时重新计算结果 |
| v-model、@click | 双向绑定输入框，监听点击事件 |
| {{ }}、v-if | 显示表达式结果，按条件创建元素 |
| v-for、:key | 循环渲染，用唯一编号标识每一行。冒号是 v-bind 的简写 |

## 4　把数据移到 Nuxt 服务端

在项目根目录创建 server 文件夹，与 app 并列。Nuxt 内置的 Nitro 服务端会加载 server/api 的接口。

创建 server/utils/books.ts。这里导出一个数组，以后读写接口共用它。

~~~ts
let nextBookId = 4
export function allocateId() { return nextBookId++ }
export const shelf = [
  { id: 1, title: '小王子', author: '圣埃克苏佩里' },
  { id: 2, title: '呐喊', author: '鲁迅' },
  { id: 3, title: '边城', author: '沈从文' }
]
~~~

创建 server/api/books/index.get.ts。

~~~ts
import { shelf } from '../../utils/books'

export default defineEventHandler(() => shelf)
~~~

先打开 /api/books，确认浏览器显示三条 JSON 数据。文件名中的 index 对应目录本身，get 限定 HTTP 方法。若刚新增目录后没有生效，重启开发服务。

回到 app/pages/index.vue，只把从 const books = ref([ 到对应的 ]) 整段替换成下面一行。保留 keyword 和 results。

~~~js
const { data: books, status, error, refresh } = await useFetch('/api/books')
~~~

把模板中的“找到”段落和紧随其后的空结果段落替换为下面代码。

~~~vue
<p v-if="status === 'pending'">正在读取…</p>
<p v-else-if="error">加载失败 <button @click="refresh()">重试</button></p>
<p v-else-if="!results.length">换个关键词试试。</p>
<p v-else>找到 {{ results.length }} 本书</p>
~~~

**检查**　回首页应看到三本书。右键查看网页源代码，搜索“边城”，观察它出现在 article 标签内。首次直接访问时，Nuxt 默认在服务端取数并生成 HTML，浏览器接手后让按钮可交互，这一步叫水合。初次请求可能在服务端完成，所以浏览器网络面板未必显示 /api/books。

data: books 是 JavaScript 解构重命名。useFetch 返回响应式数据、状态、错误和刷新函数。数据尚未就绪时，前面的 ?? [] 给筛选提供空数组。若需要把多个异步操作合成一份页面数据，可用 useAsyncData 包装异步函数。先保留当前写法。参见 [数据获取](https://nuxt.com/docs/4.x/getting-started/data-fetching) 和 [服务端目录](https://nuxt.com/docs/4.x/directory-structure/server)。

## 5　一本书一个地址

用编辑器新建 server/api/books/[id].get.ts。方括号是文件名的一部分。若用 PowerShell 读取这种路径，使用 Get-Content -LiteralPath。

~~~ts
import { shelf } from '../../utils/books'

export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id')
  const book = shelf.find(item => String(item.id) === id)
  if (!book) {
    throw createError({ statusCode: 404, statusMessage: 'Book not found' })
  }
  return book
})
~~~

打开 /api/books/2 应返回《呐喊》。打开 /api/books/999 应得到 404。然后创建 app/pages/books/[id].vue。

~~~vue
<script setup>
const route = useRoute()
const { data: book, error } = await useFetch(
  () => '/api/books/' + encodeURIComponent(String(route.params.id))
)
if (error.value || !book.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Cannot load book',
    fatal: true
  })
}
useSeoMeta({
  title: () => book.value?.title,
  description: () => '阅读 ' + book.value?.author + ' 的《' + book.value?.title + '》'
})
</script>

<template>
  <section v-if="book">
    <h1>{{ book.title }}</h1>
    <p>作者 · {{ book.author }}</p>
    <NuxtLink to="/">返回书架</NuxtLink>
  </section>
</template>
~~~

在 app/pages/index.vue 中把整个 strong 元素替换为下行。

~~~vue
<NuxtLink :to="'/books/' + book.id">{{ book.title }}</NuxtLink>
~~~

**检查**　点“呐喊”，地址应为 /books/2，标签页标题应为“呐喊 · 我的书架”。手动访问 /books/999 应显示错误页，输入首页地址返回。客户端的 route.params.id 和服务端的 getRouterParam 分别读取各自网址中的参数。useSeoMeta 设置页面元信息。

## 6　抽出卡片，让收藏跨页同步

创建 app/composables/useFavorites.js。把一组状态和操作封装成可复用函数，这种函数叫 composable。

~~~js
export function useFavorites() {
  const ids = useState('favorite-ids', () => [])
  function toggle(id) {
    ids.value = ids.value.includes(id)
      ? ids.value.filter(item => item !== id)
      : [...ids.value, id]
  }
  return { ids, toggle }
}
~~~

创建 app/components/BookCard.vue。父页面传入书和收藏状态，子组件通过事件把书号传回父页面。

~~~vue
<script setup>
defineProps({ book: Object, saved: Boolean })
const emit = defineEmits(['toggle'])
</script>

<template>
  <article>
    <NuxtLink :to="'/books/' + book.id">{{ book.title }}</NuxtLink>
    <span>{{ book.author }}</span>
    <button :aria-pressed="saved" @click="emit('toggle', book.id)">
      {{ saved ? '取消收藏' : '收藏' }}
    </button>
  </article>
</template>
~~~

在首页和详情页各自的 script setup 结束标签前加同一行。

~~~js
const { ids, toggle } = useFavorites()
~~~

首页中将整个 article 块替换为下面内容。BookCard 文件名决定组件名。

~~~vue
<p>已收藏 {{ ids.length }} 本</p>
<BookCard
  v-for="book in results"
  :key="book.id"
  :book="book"
  :saved="ids.includes(book.id)"
  @toggle="toggle"
/>
~~~

在详情页作者段落下方加一个按钮。

~~~vue
<button @click="toggle(book.id)">
  {{ ids.includes(book.id) ? '取消收藏' : '收藏' }}
</button>
~~~

**检查**　在首页收藏《边城》，点击书名进入详情，应看到“取消收藏”。取消后用“返回书架”链接回首页，计数应为 0。相同键名的 useState 在同一次应用会话中共享状态，适用于服务端渲染。整页刷新会重新初始化。关键词只属于首页，所以继续用 ref。

## 7　通过表单新增图书

创建 server/api/books/index.post.ts。它与 GET 接口共用 /api/books，按请求方法区分。服务端独立检查输入，即使绕过浏览器表单也会检查。

~~~ts
import { shelf, allocateId } from '../../utils/books'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const author = typeof body?.author === 'string' ? body.author.trim() : ''
  if (!title || !author || title.length > 60 || author.length > 40) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid book' })
  }
  const book = { id: allocateId(), title, author }
  shelf.push(book)
  setResponseStatus(event, 201)
  return book
})
~~~

在 app/pages/index.vue 的 script setup 结束标签前加入下列内容。

~~~js
const title = ref('')
const author = ref('')
const saving = ref(false)
const message = ref('')

async function addBook() {
  if (saving.value) return
  saving.value = true
  message.value = ''
  try {
    await $fetch('/api/books', {
      method: 'POST',
      body: { title: title.value, author: author.value }
    })
    title.value = ''
    author.value = ''
    keyword.value = ''
    await refresh()
    message.value = error.value ? '已保存，请重试加载列表。' : '已添加到书架。'
  } catch (err) {
    message.value = err.statusCode === 400
      ? '请填写有效的书名和作者。'
      : '提交失败，请检查开发服务。'
  } finally {
    saving.value = false
  }
}
~~~

在首页 h1 下方、搜索框之前插入表单。

~~~vue
<form @submit.prevent="addBook">
  <input v-model="title" placeholder="书名" aria-label="书名" required maxlength="60">
  <input v-model="author" placeholder="作者" aria-label="作者" required maxlength="40">
  <button :disabled="saving">{{ saving ? '保存中…' : '新增' }}</button>
</form>
<p role="status">{{ message }}</p>
~~~

**检查**　输入“朝花夕拾”和“鲁迅”，按回车。应看到第四本书，点书名能打开详情。再输入只有空格的书名和正常作者，应该收到错误提示，书目数量不变。

@submit.prevent 阻止浏览器提交后整页刷新。点击触发的一次性写入用 $fetch，写完调用 useFetch 提供的 refresh 更新列表。打开浏览器开发者工具的网络面板，再提交一次，观察 POST 201 和随后的 GET 200。

## 8　用中间件兼容旧地址

假设以前分享过 /library 链接。创建 app/middleware/legacy.global.ts。

~~~ts
export default defineNuxtRouteMiddleware((to) => {
  if (to.path === '/library') {
    return navigateTo('/')
  }
})
~~~

创建 app/pages/library.vue，让旧路径匹配到页面。

~~~vue
<template>
  <p>正在返回书架…</p>
</template>
~~~

**检查**　直接访问 /library，地址应变成 /，访问 /about 仍能正常停留。文件名中的 .global 让它在每次页面导航前运行，条件限定了跳转范围。只想给单页使用时，可以去掉 .global，再在目标页 script setup 中用 definePageMeta({ middleware: 'legacy' }) 指定。此处保留全局版本。页面中间件无法保护 API，接口校验仍放在 server 中。参见 [路由中间件](https://nuxt.com/docs/4.x/directory-structure/app/middleware)。

## 9　最后 15 分钟验收

先完成所有文件修改，再按顺序验证。开发时修改服务端代码可能重载服务并清空内存。

- [ ] 从首页进入关于页再返回，导航和样式一致。
- [ ] 搜索“边”只显示《边城》，清空恢复全部。
- [ ] 打开 /api/books/1 得到 JSON，打开 /books/1 得到 HTML 页面。
- [ ] 新增一本书，收藏它，再通过站内链接进入详情，按钮显示“取消收藏”。
- [ ] 在该详情页刷新。新书仍在，收藏已清空。书保存在服务端进程中，收藏保存在当前页面应用中。
- [ ] 停止并重新启动开发服务，访问首页恢复初始三本。此练习中的书目由同一进程的访问者共享，仅适合本地演示。
- [ ] /books/999 返回 404，/library 跳回首页。

| 遇到的问题 | 先检查这里 |
|---|---|
| npm 提示找不到 package.json | 在 PowerShell 执行 Get-Location，确认当前目录为 book-shelf |
| 仍显示旧页面 | 核对 app/app.vue 是否包含 NuxtPage，确认打开的是终端打印的端口 |
| 接口 404 | server 与 app 同级，接口文件名是 index.get.ts 或 [id].get.ts |
| 找不到组件或函数 | 检查 app/components/BookCard.vue 与 app/composables/useFavorites.js 的拼写，保存后重启 |
| 新增后看不到新书 | 检查网络面板 POST 的响应和后续 GET 数据，确认搜索框已清空 |
| 点击后整页刷新 | 检查站内链接使用 NuxtLink，表单使用 @submit.prevent |

**最后试着自己讲一遍**　从点击《边城》到看到作者，数据经过了哪些文件？先自己回答，再对照下面的路线。

BookCard.vue 生成 /books/3 链接 → pages/books/[id].vue 读取编号 → useFetch 请求 /api/books/3 → server/api/books/[id].get.ts 查找 shelf → 页面显示作者并设置标题。能沿着这条路线定位问题，就完成了本次入门练习。

<a id="intermediate"></a>

## 10　把书目保存到本地文件

先停止开发服务。以下改造会从初始三本书开始，想保留的练习数据请先从 /api/books 复制出来。第 10 节完成前暂不启动，旧接口和新工具函数需要一起切换。

### 10.1　挂载存储并定义配置

替换根目录 nuxt.config.ts。保留之前的标题，增加 Nitro 的文件存储、公共配置和仅在服务端读取的配置。

~~~ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  app: { head: { htmlAttrs: { lang: 'zh-CN' }, titleTemplate: '%s · 我的书架' } },
  nitro: {
    devStorage: { library: { driver: 'fs', base: './.data/library' } }
  },
  runtimeConfig: {
    maxBooks: 100,
    public: { siteName: '我的书架' }
  }
})
~~~

在根目录新建 .env，已有文件则追加下面两行。把 .env 和 .data/ 各占一行写入根目录 .gitignore。

~~~dotenv
NUXT_MAX_BOOKS=100
NUXT_PUBLIC_SITE_NAME=周末书架
~~~

useRuntimeConfig(event) 在服务端读取运行时配置。public 下的字段会传到浏览器，私密字段放在 public 外。示例中的上限用于练习服务端配置。修改 .env 后重启。devStorage 只用于本地开发，写入目录相对项目根目录。

### 10.2　共用数据结构和校验

创建根目录 shared/types/book.ts。shared 可以被页面和服务端引用。type 只在开发时检查类型，运行时仍需要验证用户提交的数据。

~~~ts
export type Book = { id: number; title: string; author: string }
export type Library = { nextId: number; books: Book[] }
~~~

替换 server/utils/books.ts。每次读取先找文件，尚未写过时才使用初始值。编号和书目一起存，删除最后一本也不会复用编号。

~~~ts
import type { Library } from '~~/shared/types/book'

export async function loadLibrary(): Promise<Library> {
  const saved = await useStorage('library').getItem<Library>('catalog')
  return saved ?? {
    nextId: 4,
    books: [
      { id: 1, title: '小王子', author: '圣埃克苏佩里' },
      { id: 2, title: '呐喊', author: '鲁迅' },
      { id: 3, title: '边城', author: '沈从文' }
    ]
  }
}

export function saveLibrary(data: Library) {
  return useStorage('library').setItem('catalog', data)
}

export function findBook(data: Library, id?: string) {
  const book = data.books.find(b => String(b.id) === id)
  if (!book) throw createError({ statusCode: 404, statusMessage: 'Book not found' })
  return book
}

export function bookFields(body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const author = typeof input.author === 'string' ? input.author.trim() : ''
  if (!title || !author || title.length > 60 || author.length > 40)
    throw createError({ statusCode: 400, statusMessage: 'Invalid book' })
  return { title, author }
}
~~~

这里的 `~~` 指向项目根目录，`~` 指向 Nuxt 4 默认的 app 目录。server/utils 的导出在服务端自动导入。接下来的接口都使用这一约定。

### 10.3　替换原来的三个接口

替换 server/api/books/index.get.ts。查询字符串 q 可选，省略它时首页仍能拿到全量书目。

~~~ts
export default defineEventHandler(async event => {
  const { books } = await loadLibrary()
  const q = String(getQuery(event).q ?? '').trim().toLowerCase()
  return books.filter(b => (b.title + ' ' + b.author).toLowerCase().includes(q))
})
~~~

替换 server/api/books/[id].get.ts。

~~~ts
export default defineEventHandler(async event =>
  findBook(await loadLibrary(), getRouterParam(event, 'id'))
)
~~~

替换 server/api/books/index.post.ts。

~~~ts
export default defineEventHandler(async event => {
  const fields = bookFields(await readBody(event))
  const data = await loadLibrary()
  if (data.books.length >= Number(useRuntimeConfig(event).maxBooks))
    throw createError({ statusCode: 409, statusMessage: 'Shelf full' })
  const book = { id: data.nextId++, ...fields }
  data.books.push(book)
  await saveLibrary(data)
  setResponseStatus(event, 201)
  return book
})
~~~

回到首页 addBook 的 catch 内，原有 message.value 赋值前插入以下代码。return 后仍会执行 finally。

~~~js
if (err.statusCode === 409) {
  message.value = '书架已满，请先删除一本书。'
  return
}
~~~

**检查**　重新执行 npm.cmd run dev。访问 /api/books?q=鲁迅 应只返回《呐喊》。新增一本书，停止并重启服务后再看首页，这本书应仍在。要观察 409，可临时把 .env 中上限设成 3，重启并尝试添加，完成后恢复 100 并重启。

这个读、改、写流程适合单人顺序操作。两个请求同时写可能互相覆盖。多人使用还需要事务、身份验证及逐条授权，本教程仅在本机练习。参考 [运行时配置](https://nuxt.com/docs/4.x/guide/going-further/runtime-config) 和 [Nitro 存储](https://nitro.build/guide/storage)。

## 11　编辑与删除，完成 CRUD

新建 server/api/books/[id].put.ts。PUT 在这里替换全部可编辑字段，编号由服务端保留。

~~~ts
export default defineEventHandler(async event => {
  const fields = bookFields(await readBody(event))
  const data = await loadLibrary()
  const book = findBook(data, getRouterParam(event, 'id'))
  Object.assign(book, fields)
  await saveLibrary(data)
  return book
})
~~~

新建 server/api/books/[id].delete.ts。

~~~ts
export default defineEventHandler(async event => {
  const data = await loadLibrary()
  const book = findBook(data, getRouterParam(event, 'id'))
  data.books = data.books.filter(b => b.id !== book.id)
  await saveLibrary(data)
  return { deleted: book.id }
})
~~~

替换 app/pages/books/[id].vue。表单绑定副本，输入时不会提前改动页面标题。key 保证切换编号时重新初始化草稿。

~~~vue
<script setup>
definePageMeta({ key: route => route.path })
const route = useRoute()
const url = '/api/books/' + encodeURIComponent(String(route.params.id))
const { data: book, error } = await useFetch(url)
if (error.value || !book.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Cannot load book', fatal: true
  })
}
useSeoMeta({
  title: () => book.value?.title,
  description: () => book.value?.author + ' 的《' + book.value?.title + '》'
})
const { ids, toggle } = useFavorites()
const draft = reactive({ title: book.value.title, author: book.value.author })
const busy = ref(false)
const note = ref('')

async function change(remove) {
  if (busy.value) return
  if (remove && !window.confirm('确定删除这本书吗？')) return
  busy.value = true
  note.value = ''
  try {
    if (remove) {
      await $fetch(url, { method: 'DELETE' })
      ids.value = ids.value.filter(id => id !== book.value.id)
      return await navigateTo('/', { replace: true })
    }
    book.value = await $fetch(url, { method: 'PUT', body: { ...draft } })
    Object.assign(draft, book.value)
    note.value = '修改已保存'
  } catch (err) {
    note.value = err.statusCode === 404 ? '这本书已被删除' : '操作失败，请检查输入或网络'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section v-if="book">
    <h1>{{ book.title }}</h1>
    <p>作者 · {{ book.author }}</p>
    <button @click="toggle(book.id)">{{ ids.includes(book.id) ? '取消收藏' : '收藏' }}</button>
    <h2>编辑图书</h2>
    <form @submit.prevent="change(false)">
      <input v-model="draft.title" aria-label="书名" required maxlength="60">
      <input v-model="draft.author" aria-label="作者" required maxlength="40">
      <button :disabled="busy">保存</button>
      <button type="button" :disabled="busy" @click="change(true)">删除</button>
    </form>
    <p role="status">{{ note }}</p>
    <NuxtLink to="/">返回书架</NuxtLink>
  </section>
</template>
~~~

**检查**　新增一本测试书并记下编号。修改作者，保存并刷新。先取消删除，确认书还在，再确认删除，旧网址应返回 404。再新增一本，编号应更大。reactive 适合成组字段，直接用 draft.title 访问。修改成功时整体替换 book.value，也适用于浅层响应式数据。

## 12　让收藏在刷新后保留

替换 app/composables/useFavorites.js。此处只共享状态，读取和监听放到唯一的应用入口，避免每张卡片都注册监听器。

~~~js
export function useFavorites() {
  const ids = useState('favorite-ids', () => [])
  function toggle(id) {
    ids.value = ids.value.includes(id)
      ? ids.value.filter(item => item !== id)
      : [...ids.value, id]
  }
  return { ids, toggle }
}
~~~

如果第 6 节代码未动，可直接跳过上面的替换。替换 app/app.vue。

~~~vue
<script setup>
const { ids } = useFavorites()
const ready = ref(false)
const warning = ref('')
const key = 'book-shelf:favorites:v1'
onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) ids.value = [...new Set(saved.filter(Number.isSafeInteger))]
  } catch {
    warning.value = '未能读取本机收藏'
  }
  ready.value = true
})
watch(ids, value => {
  if (!ready.value) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    warning.value = '收藏只在本次打开期间有效'
  }
})
</script>

<template>
  <NuxtLoadingIndicator />
  <p v-if="warning" role="status">{{ warning }}</p>
  <NuxtLayout><NuxtPage /></NuxtLayout>
</template>
~~~

**检查**　收藏后刷新，计数应恢复。打开浏览器开发者工具 → 应用 → 本地存储，查看对应键。收藏只跟当前浏览器和站点地址关联，切换端口可能看到另一份数据。

- onMounted 在浏览器挂载后执行，避免服务端访问 localStorage。首次 HTML 的收藏数可能短暂显示 0。
- computed 返回派生值，watch 用于写存储等副作用。这里每次都替换数组，所以浅监听即可。
- 需要服务端也知道的轻量偏好可用 useCookie。下一节会实践。浏览器可修改的值不能用作权限依据。

## 13　用嵌套路由制作阅读中心

创建 app/pages/reader.vue。父页面保留标题和导航，子页面由里面的 NuxtPage 切换。

~~~vue
<template>
  <section>
    <h1>阅读中心</h1>
    <nav>
      <NuxtLink to="/reader">我的收藏</NuxtLink>
      <NuxtLink to="/reader/search">查作者</NuxtLink>
    </nav>
    <NuxtPage />
  </section>
</template>
~~~

在 app/layouts/default.vue 的 nav 内追加一行。

~~~vue
<NuxtLink to="/reader">阅读中心</NuxtLink>
~~~

创建 app/pages/reader/index.vue。演示 useAsyncData 配合 $fetch 和自定义数据变换。处理函数保持只读，返回数组而非 undefined。

~~~vue
<script setup>
useHead({ title: '我的收藏' })
const { ids, toggle } = useFavorites()
const compact = useCookie('compact', { default: () => false })
const { data, error, refresh } = await useAsyncData('reader-books', async () => {
  const books = await $fetch('/api/books')
  return [...books].sort((a, b) => b.id - a.id)
}, { default: () => [] })
const saved = computed(() => data.value.filter(b => ids.value.includes(b.id)))
</script>

<template>
  <section>
    <label><input v-model="compact" type="checkbox">只看标题</label>
    <button @click="refresh()">同步书目</button>
    <p v-if="error">同步失败</p>
    <p v-else-if="!saved.length">还没有收藏，去首页挑一本。</p>
    <ul v-else-if="compact">
      <li v-for="b in saved" :key="b.id">
        <NuxtLink :to="'/books/' + b.id">{{ b.title }}</NuxtLink>
      </li>
    </ul>
    <template v-else>
      <BookCard v-for="b in saved" :key="b.id" :book="b" saved @toggle="toggle" />
    </template>
  </section>
</template>
~~~

创建 app/pages/reader/search.vue。用地址栏记录查询条件，让结果页可以收藏和分享。

~~~vue
<script setup>
useHead({ title: '查作者' })
const route = useRoute()
const query = computed(() => ({ q: String(route.query.q ?? '') }))
const input = ref(query.value.q)
watch(() => query.value.q, q => { input.value = q })
const { data, status, error } = await useFetch('/api/books', {
  query, lazy: true, default: () => []
})
function search() {
  return navigateTo({ path: '/reader/search', query: { q: input.value.trim() } })
}
</script>

<template>
  <section>
    <form @submit.prevent="search">
      <input v-model="input" aria-label="书名或作者" placeholder="书名或作者">
      <button>查询</button>
    </form>
    <p v-if="status === 'pending'">查询中…</p>
    <p v-else-if="error">查询失败</p>
    <p v-else-if="!data.length">没有匹配的书</p>
    <ul v-else>
      <li v-for="b in data" :key="b.id">
        <NuxtLink :to="'/books/' + b.id">{{ b.title }} · {{ b.author }}</NuxtLink>
      </li>
    </ul>
  </section>
</template>
~~~

**检查**　在阅读中心切换“只看标题”后刷新，选择应保留。分别搜索两位作者，再按浏览器后退，地址、输入框和列表应一起恢复。query 是响应式选项，变化会触发 useFetch 重新请求。lazy 允许站内导航先显示页面再等待数据，直接刷新时仍可服务端取数。

**判断题**　两个组件用相同 useAsyncData 键，是否各有一份独立数据？它们共享 data、error 和 status，处理函数与重要选项应一致。需要手动同步已挂载的数据可用 refreshNuxtData('reader-books')，清除对应数据用 clearNuxtData('reader-books')。键不会让接口结果永久保存在磁盘。对需要转发当前请求 Cookie 的相对地址，优先用 useFetch 或在 setup 中取得 useRequestFetch()，普通服务端 $fetch 不会自动转发用户 Cookie。

## 14　区分资源、应用配置、插件和模块

### 14.1　静态文件与全局样式

创建根目录 public/help.txt，写入“在书架点击书名可以编辑图书”。访问 /help.txt 应直接看到原文。public 文件保留原路径，适合需要固定网址的文件。

创建 app/assets/css/theme.css。assets 文件通过构建工具处理，需要导入。

~~~css
:root { --accent: #126751 }
nav a { color: var(--accent) }
button:focus-visible, a:focus-visible { outline: 3px solid #df902f }
~~~

在 nuxt.config.ts 的 defineNuxtConfig({ 下方插入一行。

~~~ts
css: ['~/assets/css/theme.css'],
~~~

创建 app/app.config.ts，保存可公开的界面配置。

~~~ts
export default defineAppConfig({ shelf: { accent: '#713c89' } })
~~~

在 app/layouts/default.vue 顶部新增脚本。

~~~vue
<script setup>
const config = useRuntimeConfig()
const ui = useAppConfig()
</script>
~~~

把原来的 main 开始标签替换为以下两行，保留后面的 nav、slot 和结束标签。

~~~vue
<main :style="{ '--accent': ui.shelf.accent }">
  <strong>{{ config.public.siteName }}</strong>
~~~

**检查**　导航变成紫色，站点名称显示“周末书架”。修改 app.config.ts 可观察热更新。需要环境变量覆盖的值放在 runtimeConfig，公开的主题默认值可放在 app.config.ts。

### 14.2　插件提供可复用方法

创建 app/plugins/book-label.ts。插件在 Nuxt 应用初始化时执行，默认同时适用于服务端和客户端。

~~~ts
export default defineNuxtPlugin(() => ({
  provide: {
    bookLabel: (id: number) => '编号 ' + String(id).padStart(3, '0')
  }
}))
~~~

在 app/components/BookCard.vue 的 script setup 内加入以下一行。

~~~js
const { $bookLabel } = useNuxtApp()
~~~

在该组件 article 内的书名前插入下面一行。

~~~vue
<small>{{ $bookLabel(book.id) }}</small>
~~~

**检查**　第一本书显示“编号 001”。只能在浏览器初始化的第三方库可放入 xxx.client.ts。若模板依赖仅客户端提供的对象，应在客户端组件里使用它。纯格式化函数平时也可放在 app/utils，本例用来观察插件注入。

### 14.3　安装一个 Nuxt 模块

停止开发服务，在根目录执行以下命令，先单独执行第一条命令，再在 nuxt.config.ts 配置顶层加入 modules: ['@nuxt/image'], 这一行，保存后再执行第二条命令。已有 modules 数组就在里面追加模块名。

~~~powershell
npm.cmd install @nuxt/image@2.2.1
npm.cmd run dev
~~~

把自己的一张 JPG 图片复制为 public/cover.jpg。在 app/pages/about.vue 的 section 内插入下行。手边没有照片时，可以从配套源码复制 public/cover.svg，并将下面的扩展名改为 .svg。

~~~vue
<NuxtImg src="/cover.jpg" width="240" height="160" fit="cover" alt="我的阅读角" />
~~~

**检查**　访问 /about，查看图片是否显示，网络面板确认请求成功。模块在 Nuxt 初始化工程时扩展能力，插件在应用运行时提供功能。参考 [Nuxt Image 安装说明](https://image.nuxt.com/get-started/installation)。

## 15　自定义错误页与局部恢复

创建 app/error.vue，与 app.vue 同级。它是全屏错误入口，不依赖默认布局。

~~~vue
<script setup lang="ts">
import type { NuxtError } from '#app'
defineProps<{ error: NuxtError }>()
</script>

<template>
  <main>
    <h1>{{ error.statusCode }}</h1>
    <p>{{ error.statusCode === 404 ? '找不到这本书或页面' : '页面暂时无法打开' }}</p>
    <button @click="clearError({ redirect: '/' })">回到书架</button>
  </main>
</template>
~~~

打开 /books/999999 和 /missing-page，分别验证接口资源不存在和页面不存在。开发时如果出现错误浮层，关闭浮层后查看页面。点击按钮应清除错误状态并回首页。

**局部错误实验**　创建 app/components/RetryDemo.vue。

~~~vue
<script setup>
function fail() { throw new Error('演示局部错误') }
</script>
<template><button @click="fail">模拟组件异常</button></template>
~~~

在关于页 section 内加入以下片段。#error 是具名插槽，接收边界传入的清除函数。

~~~vue
<NuxtErrorBoundary>
  <RetryDemo />
  <template #error="{ clearError: reset }">
    <button @click="reset()">恢复这个组件</button>
  </template>
</NuxtErrorBoundary>
~~~

点击模拟按钮，页面导航应仍然可用，点击恢复后按钮重新出现。实验完成后移除这个边界片段和演示组件。NuxtErrorBoundary 处理客户端子组件错误。表单校验仍在表单附近提示，整页缺失再用 createError。参考 [错误处理](https://nuxt.com/docs/4.x/getting-started/error-handling)。

## 16　观察渲染、路由规则和请求生命周期

### 16.1　比较 SSR、CSR 与客户端组件

1. 直接打开 /about，查看网页源代码并搜索“先收藏感兴趣的书”，确认它出现在段落中。元素面板显示的是脚本运行后的 DOM，不能单独证明 SSR。
2. 在 nuxt.config.ts 顶层添加以下一行，等待开发服务重新启动。

~~~ts
routeRules: { '/about': { ssr: false } },
~~~

3. 强制刷新 /about。页面可见，但原始响应不再包含该服务端渲染的段落。首页仍保留 SSR。这种按路径选择渲染策略的方式属于混合渲染。
4. 删除刚才添加的 routeRules 行，恢复 SSR。要让单个区域只在浏览器出现，在关于页 section 内插入以下内容。

~~~vue
<ClientOnly fallback="正在读取浏览器信息…">
  <BrowserInfo />
</ClientOnly>
~~~

创建 app/components/BrowserInfo.client.vue。

~~~vue
<script setup>
const language = navigator.language
</script>
<template><p>浏览器语言 · {{ language }}</p></template>
~~~

**检查**　原始 HTML 有占位文字，挂载后显示语言。若遇到 hydration mismatch，先排查随机数、当前时间、浏览器专属 API 和不合法的 HTML 嵌套。需要首屏一致的值可通过 useState 在服务端生成并传给浏览器。

### 16.2　观察两种中间件

创建 server/middleware/trace.ts。

~~~ts
export default defineEventHandler(event => {
  const path = getRequestURL(event).pathname
  if (path.startsWith('/api/books')) console.info(event.method, path)
})
~~~

打开 /api/books，再在首页新增一本书，观察开发终端的 GET 和 POST。server/middleware 参与服务端请求处理，app/middleware 参与 Vue 页面导航。前者可设置 event.context 供接口使用，后者可重定向页面。日志这里只记录方法与路径。

### 16.3　最小缓存实验

创建 server/api/clock.get.ts。只缓存公开的演示数据，避免影响书目增删改查。

~~~ts
export default defineCachedEventHandler(() => ({ time: Date.now() }), {
  maxAge: 10, swr: false
})
~~~

在同一个 PowerShell 窗口依次执行以下命令，端口按实际调整。

~~~powershell
$url = 'http://localhost:3000/api/clock'
(Invoke-RestMethod $url).time
(Invoke-RestMethod $url).time
Start-Sleep -Seconds 11
(Invoke-RestMethod $url).time
~~~

前两次相同，第三次应更新。这里复用的是服务端响应，和第 13 节的页面数据键处在不同层次。实验结束后可移除 clock.get.ts。参考 [渲染模式](https://nuxt.com/docs/4.x/guide/concepts/rendering)。

## 17　类型检查、自动化测试与阶段验收

### 17.1　检查类型

停止服务，在根目录安装开发依赖。若手动搭建的项目没有 tsconfig.json，创建它。已有配置则先对照检查，避免覆盖其他设置。

~~~powershell
npm.cmd install -D typescript@5.9.3 vue-tsc@3.4.3 @types/node@24
npx.cmd nuxt prepare
~~~

根目录 tsconfig.json 使用 Nuxt 生成的项目引用。

~~~json
{
  "files": [],
  "references": [
    { "path": "./.nuxt/tsconfig.app.json" },
    { "path": "./.nuxt/tsconfig.server.json" },
    { "path": "./.nuxt/tsconfig.shared.json" },
    { "path": "./.nuxt/tsconfig.node.json" }
  ]
}
~~~

把 app/components/BookCard.vue 的整个脚本段替换为下列代码，保留 template。这样父组件传错书号类型时，编辑器可以提供提示。

~~~vue
<script setup lang="ts">
import type { Book } from '~~/shared/types/book'
defineProps<{ book: Book; saved: boolean }>()
const emit = defineEmits<{ toggle: [id: number] }>()
const { $bookLabel } = useNuxtApp()
</script>
~~~

执行检查，再启动服务。

~~~powershell
npx.cmd nuxt typecheck
npm.cmd run dev
~~~

先处理第一条报错。若找不到自动导入的类型，检查 .nuxt 文件是否生成并重启编辑器的 Vue 语言服务。不要手改 .nuxt。教程采用 JS 与 TS 混合写法，未开启 checkJs 时普通 JS 脚本的检查范围有限。参考 [Nuxt TypeScript](https://nuxt.com/docs/4.x/guide/concepts/typescript)。

### 17.2　用 Node 自带测试工具验证接口

保持开发服务运行。创建根目录 tests/books.test.mjs。测试只删除自己创建的临时记录。测试前至少留出一个书位，每次运行会消耗一个自增编号。

~~~js
import test from 'node:test'
import assert from 'node:assert/strict'

const base = (process.env.TEST_ORIGIN || 'http://localhost:3000') + '/api/books'
const send = (url, method, body) => fetch(url, {
  method, headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body)
})

test('空白书名被拒绝', async () => {
  const res = await send(base, 'POST', { title: ' ', author: '测试' })
  assert.equal(res.status, 400)
})

test('新增、查询、修改、删除、再次查询', async t => {
  const title = '临时书-' + Date.now()
  const created = await send(base, 'POST', { title, author: '测试' })
  assert.equal(created.status, 201)
  const book = await created.json()
  assert.ok(Number.isSafeInteger(book.id))
  const url = base + '/' + book.id
  let removed = false
  t.after(async () => {
    if (!removed) await fetch(url, { method: 'DELETE' })
  })
  const list = await (await fetch(base + '?q=' + encodeURIComponent(title))).json()
  assert.ok(list.some(b => b.id === book.id))
  const updated = await send(url, 'PUT', { title, author: '新作者' })
  assert.equal(updated.status, 200)
  assert.equal((await (await fetch(url)).json()).author, '新作者')
  const deleted = await fetch(url, { method: 'DELETE' })
  assert.equal(deleted.status, 200)
  removed = true
  assert.equal((await fetch(url)).status, 404)
})
~~~

另开终端，进入 book-shelf 根目录执行。若端口变化，先运行 $env:TEST_ORIGIN = 'http://localhost:3001' 并按实际修改。

~~~powershell
node --test tests/books.test.mjs
~~~

预期 pass 2、fail 0。收到 503 时，先确认开发服务已完成启动或热重载，再重跑。连接失败先核对开发服务和端口。收到 409 时检查上限。接口测试不覆盖浏览器交互，仍需完成以下验收。

### 17.3　第二阶段验收

| 操作 | 预期结果 | 出错时先看 |
|---|---|---|
| 新增、编辑后重启 | 最新书名与作者保留 | .data、PUT 响应、存储配置 |
| 收藏再刷新 | 收藏恢复，控制台无水合警告 | localStorage、onMounted |
| 删除已收藏的测试书 | 首页计数减少，原链接 404 | DELETE、ids、错误页 |
| 搜索后复制链接到新标签 | 条件与结果一致 | route.query、网络面板 |
| 访问 /library | 返回书架 | 页面中间件 |
| 点击关于页 | 封面与语言出现 | public 路径、模块注册 |
| 切换仅看标题再刷新 | 显示偏好保留 | 浏览器 Cookie |
| 运行接口测试 | 两项通过，列表没有临时书 | 开发终端与测试断言 |

**复盘**　试着独立添加“出版社”字段。先设计 Book 类型与旧数据缺省值，再修改 bookFields、创建表单、编辑草稿和卡片，最后补一条保存后重新读取的断言。能判断哪些改动属于 Vue、Nuxt 页面、Nitro 接口和存储层，就是这套教程的完成标准。

<a id="advanced"></a>

## 18　加一个独立布局，练习路由和过渡

后面的章节沿用第 17 节的目录。先确认首页能打开，`/api/books` 中至少有一本书。新页面集中放在导航的“实验室”里，避免把所有练习堆在首页。下文以项目根目录为起点。每次修改模块、插件或配置后等开发服务重新就绪，必要时重启。

### 18.1　编号校验、可选参数和多段路径

在 `app/pages/books/[id].vue` 中，把第 11 节的整行 `definePageMeta` 替换为下面这一段。若从旧版教程接着学，请确认仍有 `key` 这一项。

~~~js
definePageMeta({
  key: route => route.path,
  validate: route => /^[1-9]\d*$/.test(String(route.params.id))
})
~~~

打开 `/books/abc`，应在渲染页面前返回 404。再打开一个不存在的正整数编号，格式合法，接口查不到书才会返回 404。路由校验省掉无效请求，接口仍须自行检查。中间件里从 `to` 读目标地址，组件里用 Nuxt 的 `useRoute()`。

新建 `app/pages/guide/[...parts].vue`。只在 `/guide` 下接收多段路径，保留其他页面原有的 404 行为。

~~~vue
<script setup>
const route = useRoute()
const trail = computed(() => [route.params.parts].flat().filter(Boolean).join(' / '))
useHead({ title: '帮助' })
</script>

<template>
  <section>
    <h1>使用帮助</h1>
    <p>{{ trail || '目录' }}</p>
    <NuxtLink to="/lab">进入实验室</NuxtLink>
  </section>
</template>
~~~

新建 `app/layouts/focus.vue`。这个布局只给实验室使用，根节点使用真实元素包住插槽，便于设置过渡。

~~~vue
<template>
  <main class="focus">
    <nav>
      <NuxtLink to="/">返回书架</NuxtLink>
      <NuxtLink to="/lab">实验室</NuxtLink>
      <NuxtLink to="/lab/notes">便签</NuxtLink>
      <NuxtLink to="/guide/reader/search" prefetch-on="interaction">搜索帮助</NuxtLink>
    </nav>
    <slot />
  </main>
</template>

<style scoped>
.focus { border-left: 4px solid var(--accent); padding-left: 24px }
</style>
~~~

新建 `app/pages/lab/[[tab]].vue`。双层方括号允许省略最后一段。把这份文件保留下来，后面会在里面逐个插入组件。

~~~vue
<script setup>
definePageMeta({
  layout: 'focus',
  validate: to => !to.params.tab || to.params.tab === 'notes'
})
const route = useRoute()
const router = useRouter()
const notes = computed(() => route.params.tab === 'notes')
const draft = ref('')
const title = computed(() => notes.value ? '便签' : '实验室')
useSeoMeta({
  title, ogTitle: title,
  description: '探索书架的使用方法与阅读工具',
  robots: 'noindex, nofollow'
})
onBeforeRouteLeave(() => {
  if (draft.value && !window.confirm('离开将丢失未清空的便签，继续吗？')) return false
})
</script>

<template>
  <section>
    <h1>{{ title }}</h1>
    <template v-if="notes">
      <label>临时便签 <input v-model="draft"></label>
      <button @click="draft = ''">清除便签</button>
      <button @click="router.push('/')">返回首页</button>
    </template>
    <div v-else>
      <p>这里可以试用阅读工具。</p>
      <!-- 工具区 -->
    </div>
  </section>
</template>
~~~

在 `app/layouts/default.vue` 的 `</nav>` 前插入下面一行。

~~~vue
<NuxtLink to="/lab">实验室</NuxtLink>
~~~

**检查**　`/lab` 与 `/lab/notes` 共用一个页面文件，`/lab/other` 返回 404。输入便签后点“返回首页”，取消确认应留下内容。离开守卫只管站内离开当前路由记录，浏览器刷新不受它保护。同一路由记录内部改参数用 `onBeforeRouteUpdate`，要让同一个页面实例保留局部状态可在此页的 `definePageMeta` 中加 `key: 'lab'`。如需跨其他页面保留组件实例，可在该页开启 `keepalive: true`，用 `onActivated` 处理恢复，注意缓存的表单与列表可能过期。本练习不启用缓存。

点“搜索帮助”应看到 `reader / search`。`prefetch-on="interaction"` 在用户聚焦或悬停链接时准备资源。普通 `NuxtLink` 默认可在链接进入视口时预取。按条件预热可调用 `preloadRouteComponents('/about')`，它不会替你取回页面全部接口数据。参考 [页面约定](https://nuxt.com/docs/4.x/directory-structure/app/pages) 和 [NuxtLink](https://nuxt.com/docs/4.x/api/components/nuxt-link)。

### 18.2　页面过渡、布局过渡与可访问性

在 `nuxt.config.ts` 原有的 `app` 对象内、`head` 之前添加两项。不要新增第二个 app。

~~~ts
pageTransition: { name: 'page', mode: 'out-in' },
layoutTransition: { name: 'layout', mode: 'out-in' },
~~~

追加到 `app/assets/css/theme.css`。优先照顾系统中选择减少动态效果的用户。

~~~css
@media (prefers-reduced-motion: no-preference) {
  .page-enter-active, .page-leave-active,
  .layout-enter-active, .layout-leave-active { transition: opacity .16s ease }
  .page-enter-from, .page-leave-to, .layout-enter-from, .layout-leave-to { opacity: 0 }
}
nav a, button { min-height: 32px }
input, img { max-width: 100%; box-sizing: border-box }
~~~

在 `app/app.vue` 的 `<NuxtLoadingIndicator />` 前放一行 `<NuxtRouteAnnouncer />`。它会在站内导航时向读屏软件报告页面标题。给每个页面设置有意义的标题，让输入框有名称，让状态提示能被读到。纯图标按钮需要可访问名称。

**检查**　从首页去关于页观察页面过渡，再去实验室观察布局过渡。切换布局时以布局过渡为主。只用 Tab 和 Enter 走一遍导航，焦点轮廓应该可见。在控制台执行 `document.querySelector('meta[property="og:title"]')?.content`，实验室应返回当前标题。`robots` 影响搜索引擎的索引建议，私有内容还需要第 23 节的服务端校验。参考 [过渡](https://nuxt.com/docs/4.x/getting-started/transitions) 和 [可访问性](https://nuxt.com/docs/4.x/guide/best-practices/accessibility)。

## 19　按需加载、延迟水合与字体优化

### 19.1　把工具拆成两个组件

新建 `app/components/ReadingTip.vue`。这个组件会先输出 HTML，用户第一次操作时再接管交互。

~~~vue
<script setup>
const likes = ref(0)
</script>

<template>
  <aside>
    <p>每天读十分钟，先从短篇开始。</p>
    <button @click="likes++">有帮助 · {{ likes }}</button>
  </aside>
</template>
~~~

新建 `app/components/ReadingTimer.vue`。这个组件只在用户主动展开时才创建。切走时清理计时器。

~~~vue
<script setup>
const elapsed = ref(0)
let timer
onMounted(() => {
  const start = Date.now()
  timer = setInterval(() => { elapsed.value = Math.floor((Date.now() - start) / 1000) }, 1000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <p>本次阅读已过 {{ elapsed }} 秒</p>
</template>
~~~

在 `app/pages/lab/[[tab]].vue` 的 `</script>` 前加入 `const running = ref(false)`。在 `<!-- 工具区 -->` 后面追加下面的片段，保留注释。

~~~vue
<LazyReadingTip hydrate-on-interaction="click" />
<button :aria-expanded="running" @click="running = !running">
  {{ running ? '结束计时' : '开始计时' }}
</button>
<LazyReadingTimer v-if="running" />
~~~

**检查**　直接刷新 `/lab`，在网页源代码中找到提示正文，第一次点“有帮助”应变成 1。点开始后等待两秒再结束，再次开始应从 0 计时。`Lazy` 前缀让自动导入的组件异步加载，`v-if` 决定首次挂载时机，`hydrate-on-interaction` 控制已有 SSR 内容何时获得客户端交互。`v-show` 只切换样式。用延迟水合时要直接在模板中写属性，避免把整组配置放进 `v-bind` 对象。

### 19.2　让字体来源可复现

停止服务，在根目录执行下行。使用 npm 包里的字体，中文继续用系统字体。

~~~powershell
npm.cmd install @nuxt/fonts@1.2.2 @fontsource/roboto@5.3.1
~~~

在 `nuxt.config.ts` 的 `modules` 数组追加 `'@nuxt/fonts'`，在同一层级加以下配置。

~~~ts
fonts: {
  families: [{ name: 'Roboto', provider: 'npm', weights: [400] }]
},
~~~

追加到 `app/assets/css/theme.css`。

~~~css
article small { font-family: 'Roboto', system-ui, sans-serif; font-weight: 400 }
~~~

重启服务。打开首页网络面板，选择字体过滤器并刷新。卡片编号中的数字会用到 Roboto。查看元素的计算样式和浏览器实际渲染字体。若没有请求，确认有图书卡片、CSS 选择器生效且字体包已安装。字号与字重按需配置。对于第 14 节的大图，可将 `sizes="100vw sm:240px"` 和 `loading="lazy"` 加到首屏之外的 `NuxtImg`，首屏关键图片应优先加载。参考 [字体](https://nuxt.com/docs/4.x/getting-started/fonts)、[字体提供方](https://fonts.nuxt.com/get-started/providers) 和 [组件延迟水合](https://nuxt.com/docs/4.x/directory-structure/app/components)。

## 20　把请求写成可复用的组合式函数

### 20.1　建立统一的请求选项

新建 `app/composables/useShelfApi.ts`。使用 Nuxt 4.7.1 的编译宏，保持顶层导出，让 Nuxt 能识别它。旧版 Nuxt 没有该宏时，先按第 1 节对齐版本。

~~~ts
export const useShelfApi = createUseFetch({
  timeout: 8000,
  retry: 0
})
~~~

新建 `app/components/ResultCount.vue`。通过键读取另一个组件的数据，避免为了显示条数再发请求。

~~~vue
<script setup>
const { data } = useNuxtData('lab-search')
</script>

<template>
  <p role="status">上次查询得到 {{ data?.length ?? 0 }} 本书</p>
</template>
~~~

新建 `app/components/ManualSearch.vue`。使用 `immediate: false` 让请求等到点击才执行，`watch: false` 关闭输入变化引起的自动刷新。

~~~vue
<script setup>
const keyword = ref('')
const { data, status, error, execute, clear } = await useShelfApi('/api/books', {
  key: 'lab-search',
  query: computed(() => ({ q: keyword.value.trim() })),
  immediate: false,
  watch: false,
  default: () => []
})
function search() {
  return execute({ dedupe: 'cancel' })
}
function reset() {
  keyword.value = ''
  clear()
}
</script>

<template>
  <section>
    <h2>手动查询</h2>
    <form @submit.prevent="search">
      <input v-model="keyword" aria-label="实验室关键词">
      <button>执行查询</button>
      <button type="button" @click="reset">重置查询</button>
    </form>
    <p v-if="status === 'idle'">等待提交</p>
    <p v-else-if="status === 'pending'">读取中…</p>
    <p v-else-if="error">查询失败，请重试。</p>
    <ResultCount />
    <ul><li v-for="b in data" :key="b.id">{{ b.title }}</li></ul>
  </section>
</template>
~~~

在实验室页面的工具区加入 `<ManualSearch />`。打开网络面板，输入关键词应没有请求，按回车后才发出 GET。修改关键词再次提交，观察 URL 的 q 值和计数。重置后恢复等待提交的状态。`dedupe: 'cancel'` 在同一键有未完成请求时用新的请求取代旧请求，`'defer'` 则优先复用未完成请求。

### 20.2　弄清四种数据的寿命

| 目标 | 使用方式 | 观察方法 |
|---|---|---|
| 组件内输入状态 | `ref` 或 `reactive` | 卸载后重新挂载，回到初始值 |
| 同一次应用内共享 | `useState`、`clearNuxtState` | 在首页和详情页切换，查看收藏 |
| 拉取并共享异步结果 | `useFetch`、`useAsyncData`、`useNuxtData` | 对比第 13 节自动查询与本节手动查询 |
| 刷新后仍存在 | `useCookie`、浏览器存储或服务端存储 | 刷新，再换浏览器对比 |

在 `app/pages/lab/[[tab]].vue` 的 `</script>` 前插入以下代码。

~~~js
const firstVisit = useState('lab-start', () => '')
await callOnce('lab-clock', () => {
  firstVisit.value = new Date().toISOString()
})
~~~

在工具区插入 `<p>首次进入 <NuxtTime :datetime="firstVisit" locale="zh-CN" /></p>`。查看生成的 time 标签的 datetime 值，离开后站内返回应相同，整页刷新应变化。`callOnce` 适合一次性初始化或副作用，默认能避免服务端执行完后在水合时重复执行。需要返回数据时优先使用数据获取函数。`useState` 的值会随 SSR 载荷传给浏览器，不要放密钥、函数或数据库连接。模块顶层的可变全局变量可能让不同请求共享同一份状态。

**选做**　在第 13 节的 `useAsyncData` 内，两个互不依赖的请求可以用 `Promise.all` 并行等待。只要一个失败，整个 Promise 就会拒绝。若两个区域需要分别重试，保留两个独立的数据键。自定义异步处理器需要取消时，可从第二个参数解构 `signal` 并传给 `$fetch`。参考 [createUseFetch](https://nuxt.com/docs/4.x/api/composables/create-use-fetch)、[useNuxtData](https://nuxt.com/docs/4.x/api/composables/use-nuxt-data) 和 [callOnce](https://nuxt.com/docs/4.x/api/utils/call-once)。

## 21　跟踪 Nuxt 的执行顺序

### 21.1　先预测，再看日志

直接访问首页时，Nitro 收到请求，服务端中间件运行，Nuxt 为当前页面请求建立应用上下文，执行适用的插件、路由校验和页面中间件，渲染布局与页面并取数，最后发送 HTML 与载荷。浏览器创建客户端应用并水合已有页面。此后通过 NuxtLink 跳转时，通常只更新客户端路由和需要的数据。接口请求会独立经过服务端处理。

新建 `app/plugins/navigation.client.ts`。文件名限制它只在客户端加载。

~~~ts
export default defineNuxtPlugin({
  name: 'shelf-navigation',
  setup(nuxtApp) {
    if (!import.meta.dev) return
    nuxtApp.hook('app:mounted', () => console.info('[书架] 应用已挂载'))
    nuxtApp.hook('page:finish', () => console.info('[书架] 页面就绪', location.pathname))
  }
})
~~~

新建 `server/plugins/requests.ts`。Nitro 插件在服务实例初始化时注册钩子，每个匹配的请求都会触发回调。

~~~ts
export default defineNitroPlugin(nitro => {
  if (!import.meta.dev) return
  nitro.hooks.hook('request', event => {
    const path = getRequestURL(event).pathname
    if (path === '/' || path === '/lab' || path === '/catalog.txt') {
      console.info('[服务端]', event.method, path)
    }
  })
})
~~~

**检查**　打开浏览器控制台并筛选“书架”，刷新首页，随后点实验室。应用挂载通常只出现一次，页面就绪可出现多次。在实验室直接刷新，再比较开发终端。开发时可能有预取、热更新或内部请求，判断时以网络面板中的文档请求为准。

### 21.2　哪些代码能放在哪里

| 位置 | 典型任务 | 常见错误 |
|---|---|---|
| `modules/`、`nuxt.config.ts` | 项目初始化、扩展约定 | 在配置中读取当前用户 |
| `server/plugins/` | 为整个服务注册请求钩子 | 把用户信息留在服务级变量里 |
| `server/middleware/` | 处理单次请求，例如补充 `event.context` | 把页面跳转规则放在这里 |
| `app/plugins/` | 为每个 Nuxt 应用实例注入服务 | 忘记无后缀插件也会在服务端执行 |
| `app/middleware/` | 页面导航校验 | 以为直接请求 API 也会经过它 |
| `setup`、`onMounted` | 读取页面上下文、操作浏览器 | 在服务端访问 window |

`import.meta.server` 与 `import.meta.client` 区分运行环境，`import.meta.dev` 区分开发模式。需要只在某个页面存在期间监听钩子时，在该页的 setup 中使用 `useRuntimeHook('page:finish', () => console.info('页面完成'))`，组件卸载时自动移除。启动后延迟非关键客户端工作可以用 `onNuxtReady`。多个插件有依赖时，给被依赖者设置 `name`，在另一个对象式插件里设置 `dependsOn: ['名称']`。

**自动导入排错**　`app/composables/` 中的函数可以使用 Nuxt 上下文，`app/utils/` 适合独立纯函数，`shared/` 适合前后端都能使用的类型和逻辑。嵌套目录没有被扫描时，可从顶层文件重新导出或显式 import。`const config = useRuntimeConfig()` 应放在 setup、插件、中间件或它们同步调用的组合式函数里。先取出需要的值再交给定时器或事件回调。模块文件顶层没有当前请求对应的 Nuxt 应用。参考 [生命周期](https://nuxt.com/docs/4.x/guide/concepts/nuxt-lifecycle)、[自动导入](https://nuxt.com/docs/4.x/guide/concepts/auto-imports) 和 [钩子](https://nuxt.com/docs/4.x/guide/going-further/hooks)。

## 22　让服务端返回文件并接收表单

### 22.1　导出书目

新建 `server/assets/heading.txt`。这个文件只给服务端读。

~~~text
我的书架 · 书目清单
~~~

新建 `server/routes/catalog.txt.get.ts`。`server/routes` 中的路径直接从站点根开始。这里练习 Nuxt 4.7.1 的 `nuxt/server` 接口，在一个文件内使用同一套事件类型。前面已经能运行的 Nitro / H3 处理器可以原样保留。

~~~ts
import { defineHandler } from 'nuxt/server'

export default defineHandler(async event => {
  const heading = await useStorage('assets:server').getItem<string>('heading.txt')
  const { books } = await loadLibrary()
  const lines = books.map(b => [b.id, b.title, b.author].join(' · '))
  event.res.headers.set('Content-Type', 'text/plain; charset=utf-8')
  event.res.headers.set('Content-Disposition', 'attachment; filename="catalog.txt"')
  event.res.headers.set('Cache-Control', 'no-store')
  return [String(heading ?? '').trim(), ...lines].join('\n')
})
~~~

在实验室的工具区加入 `<NuxtLink to="/catalog.txt" external>下载书目</NuxtLink>`。`external` 让浏览器直接访问文件端点。点击下载，第一行应为清单标题，后面每行一本。直接访问 `/heading.txt` 应为 404，因为它位于 server/assets。对照第 14 节的 `/help.txt`。

### 22.2　上传刚下载的文本，只预览，不写入

新建 `server/api/preview.post.ts`。只用于本机小文件演示，解析后再检查大小无法限制请求在解析前占用的内存。真实上传还要在入口限制整个请求大小。

~~~ts
import { defineHandler, createError } from 'nuxt/server'

export default defineHandler(async event => {
  const file = (await event.req.formData()).get('catalog')
  if (!file || typeof file === 'string' || file.size > 65536 || !/\.txt$/i.test(file.name)) {
    throw createError({ status: 400, message: 'Expected a small text file' })
  }
  const lines = (await file.text()).trim().split(/\r?\n/)
  return { heading: lines[0], count: Math.max(0, lines.length - 1) }
})
~~~

新建 `app/components/CatalogPreview.vue`。

~~~vue
<script setup>
const result = ref('')
async function preview(event) {
  const body = new FormData(event.currentTarget)
  try {
    const data = await $fetch('/api/preview', { method: 'POST', body })
    result.value = data.heading + '，共 ' + data.count + ' 行书目'
  } catch {
    result.value = '请选择不超过 64 KiB 的 txt 文件'
  }
}
</script>

<template>
  <form @submit.prevent="preview">
    <label>书目文本 <input type="file" name="catalog" accept=".txt" required></label>
    <button>预览文件</button>
    <output>{{ result }}</output>
  </form>
</template>
~~~

在实验室工具区加入 `<CatalogPreview />`。选择刚才导出的文件，点击“预览文件”，行数应和书目总数一致。不要自己填写 multipart 的 Content-Type，浏览器会生成正确的分隔符。这里按行计数，格式约定为一行标题加若干行书目。预览后首页数据不变。参考 [请求体](https://nuxt.com/docs/4.x/api/server/body)、[响应](https://nuxt.com/docs/4.x/api/server/response) 和 [服务端资源](https://nuxt.com/docs/4.x/directory-structure/server/assets)。

## 23　用会话保护一个独立页面和接口

本节使用 `nuxt-auth-utils` 模块练习单人本地访问码、会话和退出。保护范围是 `/desk` 与 `/api/desk`。原来公开的书目读写接口仍然公开，方便继续执行第 17 节测试。只用练习数据，保持服务只监听本机。真实帐号系统还需要身份提供方、逐条授权、限速和跨站请求防护。

### 23.1　生成本机配置

先停止开发服务，执行以下命令。第一行安装模块。接着从 `@'` 到 `'@ | node` 整段复制到 PowerShell 执行，只追加缺少的配置，保留已有值。`NUXT_APP_SECRET` 用于保护会话，`NUXT_DESK_CODE` 是本机练习用访问码。打开本机 .env 查看后者即可，不要提交、截屏或发给其他人。

~~~powershell
npm.cmd install nuxt-auth-utils@0.6.5
@'
const fs = require('node:fs')
const crypto = require('node:crypto')
const path = '.env'
const text = fs.existsSync(path) ? fs.readFileSync(path, 'utf8') : ''
for (const key of ['NUXT_APP_SECRET', 'NUXT_DESK_CODE']) {
  if (text.split(/\r?\n/).some(line => line.trim().startsWith(key + '='))) continue
  const value = crypto.randomBytes(32).toString('hex')
  fs.appendFileSync(path, '\n' + key + '=' + value + '\n')
}
'@ | node
~~~

替换 `nuxt.config.ts`。这是前面所有配置合并后的版本。`deskCode` 在 public 外面，只有服务端读取。会话有效期设为一小时。若自己改过其他配置，保留它们。

~~~ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  modules: ['@nuxt/image', '@nuxt/fonts', 'nuxt-auth-utils'],
  fonts: {
    families: [{ name: 'Roboto', provider: 'npm', weights: [400] }]
  },
  css: ['~/assets/css/theme.css'],
  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    layoutTransition: { name: 'layout', mode: 'out-in' },
    head: { htmlAttrs: { lang: 'zh-CN' }, titleTemplate: '%s · 我的书架' }
  },
  nitro: {
    devStorage: { library: { driver: 'fs', base: './.data/library' } }
  },
  runtimeConfig: {
    maxBooks: 100,
    deskCode: '',
    session: { maxAge: 3600 },
    public: { siteName: '我的书架' }
  }
})
~~~

### 23.2　先实现服务端的权限检查

新建 `server/api/desk-login.post.ts`。先验证访问码，再创建会话。不要把访问码存进返回值或用户对象。

~~~ts
import { defineHandler, readBody, createError, useRuntimeConfig } from 'nuxt/server'

export default defineHandler(async event => {
  const { deskCode } = useRuntimeConfig()
  const body = await readBody<{ code?: string }>(event)
  if (!import.meta.dev || !deskCode || typeof body?.code !== 'string' || body.code !== deskCode) {
    throw createError({ status: 401, message: 'Invalid code' })
  }
  await replaceUserSession(event, { user: { name: '本机读者' } })
  return { ok: true }
})
~~~

新建 `server/api/desk.get.ts`。即使用户跳过页面，访问接口也必须先通过会话检查。

~~~ts
import { defineHandler } from 'nuxt/server'

export default defineHandler(async event => {
  event.res.headers.set('Cache-Control', 'private, no-store')
  await requireUserSession(event)
  const { books } = await loadLibrary()
  return { total: books.length, authors: new Set(books.map(b => b.author)).size }
})
~~~

### 23.3　让页面与会话同步

新建 `app/middleware/reader-only.ts`。这是按页面选用的具名中间件。

~~~ts
export default defineNuxtRouteMiddleware(() => {
  const { loggedIn } = useUserSession()
  if (!loggedIn.value) return navigateTo('/login', { replace: true })
})
~~~

新建 `app/pages/login.vue`。

~~~vue
<script setup>
useHead({ title: '读者登录' })
const code = ref('')
const message = ref('')
const { fetch: refreshSession } = useUserSession()
async function login() {
  try {
    await $fetch('/api/desk-login', { method: 'POST', body: { code: code.value } })
    await refreshSession()
    await navigateTo('/desk', { replace: true })
  } catch {
    message.value = '登录失败，请核对本机访问码与配置'
  } finally {
    code.value = ''
  }
}
</script>

<template>
  <section>
    <h1>读者登录</h1>
    <form @submit.prevent="login">
      <label>访问码 <input type="password" v-model="code" required autocomplete="off"></label>
      <button>登录</button>
    </form>
    <p role="status">{{ message }}</p>
  </section>
</template>
~~~

新建 `app/pages/desk.vue`。`useFetch` 使用相对地址时，服务端渲染也能带上当前请求的会话。用户退出时清除此页数据。

~~~vue
<script setup>
definePageMeta({ middleware: 'reader-only' })
useHead({ title: '读者工作台' })
const { clear: logout } = useUserSession()
const { data, error, clear } = await useFetch('/api/desk', { key: 'desk-summary' })
async function leave() {
  await logout()
  clear()
  await navigateTo('/login', { replace: true })
}
</script>

<template>
  <section>
    <h1>读者工作台</h1>
    <p v-if="error">无法读取，请重新登录。</p>
    <p v-else-if="data">共 {{ data.total }} 本书，{{ data.authors }} 位作者</p>
    <button @click="leave">退出登录</button>
  </section>
</template>
~~~

在默认布局 nav 里加 `<NuxtLink to="/desk">工作台</NuxtLink>`。重新运行 `npm.cmd run dev`。

**验收顺序**

1. 新开隐私窗口访问 `/api/desk`，看网络面板应为 401。直接打开 `/desk` 应跳到登录页。
2. 输入错误的访问码应留在原页。输入 .env 中 `NUXT_DESK_CODE=` 右边的值，成功后应看到工作台。
3. 刷新仍能看到统计。查看 `/api/desk` 的响应，应只有总数和作者数。不要把访问码放进查询参数。
4. 退出再直接请求 `/api/desk`，应为 401。退出会清除当前浏览器的 Cookie，如果业务需要强制撤销所有已复制的会话，还要维护服务端撤销状态。

本节适配所列模块版本。该版本采用 `NUXT_APP_SECRET`，旧教程里可能出现 `NUXT_SESSION_PASSWORD`。模块封装了 Nuxt 的会话能力。直接操作底层会话时可从 `nuxt/server` 导入 `useSession` 与 `clearSession`，同一会话应使用一致配置。参考 [Nuxt 会话 API](https://nuxt.com/docs/4.x/api/server/sessions) 和 [模块说明](https://github.com/atinux/nuxt-auth-utils)。

## 24　用 Layer 复用界面，用本地模块扩展项目

本节做一个“书架工具”页面。先让它使用项目层里的组件，再让本地模块自动加入可用函数和一个额外网址。

### 24.1　抽出项目层

新建 `layers/reading/nuxt.config.ts`。根目录的 layers 子目录中带有配置文件的层会自动注册。

~~~ts
export default defineNuxtConfig({})
~~~

新建 `layers/reading/app/components/ReadingPanel.vue`。

~~~vue
<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="panel">
    <h2>{{ title }}</h2>
    <slot />
    <footer><slot name="actions" /></footer>
  </section>
</template>

<style scoped>
.panel { padding: 20px; border: 1px solid #94afa5; border-radius: 10px }
footer { margin-top: 12px }
</style>
~~~

新建 `app/pages/tools.vue`。

~~~vue
<script setup>
useHead({ title: '书架工具' })
const { data, error } = await useFetch('/api/books')
</script>

<template>
  <section>
    <h1>书架工具</h1>
    <ReadingPanel title="书目概况">
      <p v-if="error">读取书目失败</p>
      <p v-else>当前有 {{ data?.length ?? 0 }} 本书</p>
      <template #actions>
        <NuxtLink to="/catalog.txt" external>保存一份书目</NuxtLink>
      </template>
    </ReadingPanel>
  </section>
</template>
~~~

重启并访问 `/tools`，应看到带边框的概况卡。观察默认插槽和具名插槽的内容分别来自哪里。把主项目的同名组件放到 `app/components/ReadingPanel.vue` 可以覆盖层里的默认实现。多个本地层按名称排序，字母顺序靠后的层优先级更高，主项目优先级最高。其他项目可通过 `extends: ['../reading']` 引入外部层，路径必须指向实际存在的层目录。此处保持自动注册。参考 [Nuxt Layers](https://nuxt.com/docs/4.x/getting-started/layers)。

### 24.2　编写本地 Nuxt Kit 模块

新建 `modules/shelf/runtime/count.ts`。函数只接收数据，便于单独测试。

~~~ts
export function countWriters(books: ReadonlyArray<{ author: string }>) {
  return new Set(books.map(b => b.author.trim()).filter(Boolean)).size
}
~~~

新建 `modules/shelf/index.ts`。使用 Nuxt 自带的 `nuxt/kit`。本地模块由 Nuxt 自动发现，无需在 modules 数组再写一次。

~~~ts
import { addImports, createResolver, defineNuxtModule } from 'nuxt/kit'

export default defineNuxtModule({
  meta: { name: 'shelf-tools' },
  setup(_, nuxt) {
    const resolver = createResolver(import.meta.url)
    addImports({ name: 'countWriters', from: resolver.resolve('./runtime/count') })
    nuxt.hook('pages:extend', pages => {
      const tools = pages.find(page => page.path === '/tools')
      if (tools) tools.alias = ['/toolbox']
    })
  }
})
~~~

将 `app/pages/tools.vue` 中整行 `<p v-else>` 替换为下行。

~~~vue
<p v-else>当前有 {{ data?.length ?? 0 }} 本书，{{ countWriters(data ?? []) }} 位作者</p>
~~~

在默认布局 nav 里加 `<NuxtLink to="/tools">工具</NuxtLink>`。重启，分别访问 `/tools` 和 `/toolbox`。应出现同一页，地址保留输入的形式。新增一本已有作者的书后，书目数增加，作者数不变。

**怎么选**　只在当前项目复用一个纯函数可放在 `app/utils`。跨项目复用组件、页面与配置用 Layer。要给 Nuxt 注册导入、路由或服务端处理器，用模块与 Kit。每次创建应用时注入客户端服务，用第 14 节的插件。只给单页加别名时可以直接在 `definePageMeta` 中设置 `alias`。需要改变 Vue Router 的滚动行为时可以新建 `app/router.options.ts`。参考 [本地模块](https://nuxt.com/docs/4.x/directory-structure/modules) 和 [自定义路由](https://nuxt.com/docs/4.x/guide/recipes/custom-routing)。

## 25　调试、检查与依赖维护

### 25.1　从具体故障查起

1. 在 `nuxt.config.ts` 顶层加 `devtools: { enabled: true },`，重启开发服务。在浏览器打开底部 Nuxt 图标或按 Shift + Alt + D。若有首次启用提示，按本机偏好选择。
2. 在路由列表搜索 `books`，核对动态路由与页面文件。在组件树定位 BookCard，点击收藏后检查 saved 属性。使用 Vue 或 Nuxt 开发工具查看应用状态。面板名称随版本变化，找不到时可以用下一步的检查方式。
3. 访问 `/lab`，打开浏览器网络面板，过滤 `/api/books`。对比 Network 中的请求、终端第 16 节的日志和页面计数。切换到离线模式再手动查询，应出现失败提示。恢复网络，重新提交，应恢复结果。
4. 面对“找不到函数”，在项目根目录执行下列命令。自动导入的声明可以查阅，修改源文件才能持久修复。

~~~powershell
npx.cmd nuxt info
npx.cmd nuxt prepare
Select-String -Path .nuxt/imports.d.ts -Pattern 'useFavorites|useShelfApi|countWriters'
Select-String -Path .nuxt/components.d.ts -Pattern 'BookCard|ReadingPanel'
~~~

若 `nuxt prepare` 提示文件被占用，停止服务后再执行。要检查服务端响应，可在服务运行时使用 `npx.cmd nuxt curl /api/books`，也可用 `Invoke-RestMethod http://localhost:3000/api/books`。上报问题时删掉本地路径、Cookie、密钥和私人数据。参考 [调试](https://nuxt.com/docs/4.x/guide/going-further/debugging) 和 [CLI](https://nuxt.com/docs/4.x/api/commands/overview)。

### 25.2　工程目录与版本更新

| 文件 | 什么时候看 |
|---|---|
| `package.json`、`package-lock.json` | 前者写脚本与直接依赖，后者固定实际依赖树。保留锁文件以便复现 |
| `nuxt.config.ts`、`app/app.config.ts`、`.env` | 分别管理框架选项、公开界面配置、环境变量 |
| `.nuxtignore` | 让 Nuxt 跳过不想被框架扫描的文件，例如暂存页面。它不会阻止 Git 提交 |
| `.gitignore` | 忽略 .env、.data、node_modules、.nuxt 等本地文件 |
| `.nuxtrc` | 了解已有项目中额外的 Nuxt 配置来源。跟练时不需要创建 |
| `.nuxt/` | 当前项目自动生成的类型、路由和导入信息 |

本教程固定主线依赖版本。准备升级时先做独立副本或提交当前状态，记录 `node -v`、`npm.cmd ls nuxt vue vue-router`，阅读目标版本的[升级指南](https://nuxt.com/docs/4.x/getting-started/upgrade)，再在副本中更新并执行第 26 节。`npx.cmd nuxt upgrade` 会改动依赖，跟练途中跳过。想增加代码规范检查可参考 [Nuxt ESLint](https://eslint.nuxt.com/packages/module)，类型检查和格式检查解决不同问题。

## 26　让组件、浏览器和接口分别给出证据

第 17 节的接口测试仍然保留。本节用一个 Nuxt 组件测试检查组件消息，再用真实浏览器走一遍跨页面流程。

### 26.1　用 Nuxt 的测试环境挂载组件

停止开发服务，在项目根目录运行以下命令。此处使用 npm 11。若 npm 10 在解析对等依赖时出现 `edgesOut` 错误，可以用 `npx.cmd --yes npm@11 install` 代替第一行开头的 `npm.cmd install`，其余参数保持不变。

~~~powershell
npm.cmd install -D @nuxt/test-utils@4.5.0 @vue/test-utils@2.6.0 vitest@4.1.12 happy-dom@21.0.4 @playwright/test@1.65.1
npx.cmd playwright install chromium
~~~

新建 `vitest.config.ts`。只选取对应文件，避免误执行另一个测试器的用例。

~~~ts
import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  test: {
    environment: 'nuxt',
    include: ['tests/**/*.nuxt.spec.ts']
  }
})
~~~

新建 `tests/card.nuxt.spec.ts`。`mountSuspended` 支持依赖 Nuxt 插件和异步 setup 的组件。

~~~ts
import { expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import BookCard from '~/components/BookCard.vue'

it('卡片显示编号并向父组件发送书号', async () => {
  const card = await mountSuspended(BookCard, {
    props: { book: { id: 7, title: '样书', author: '作者' }, saved: false }
  })
  expect(card.text()).toContain('编号 007')
  await card.get('button').trigger('click')
  expect(card.emitted('toggle')).toEqual([[7]])
  await card.setProps({ saved: true })
  expect(card.get('button').text()).toBe('取消收藏')
  card.unmount()
})
~~~

执行 `npx.cmd vitest run`，预期一个用例通过。若收到了 toggle 事件但按钮没有自行改变，回看第 6 节。父组件负责修改数据，子组件等待新的 saved 属性。

### 26.2　验证真正的页面交互

新建 `playwright.config.mjs`。通过环境变量支持其他本地端口。跟练时使用默认配置即可。

~~~js
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.browser.spec.mjs',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    baseURL: process.env.TEST_ORIGIN || 'http://localhost:3000',
    launchOptions: { executablePath: process.env.TEST_BROWSER || undefined }
  }
})
~~~

新建 `tests/shelf.browser.spec.mjs`。第一个用例需要至少一本书。用例只更改隔离浏览器中的收藏，不改真实书目。

~~~js
import { test, expect } from '@playwright/test'

test('收藏同步到详情，刷新后可取消', async ({ page }) => {
  await page.goto('/about')
  await expect(page.getByText(/浏览器语言/)).toBeVisible()
  await page.getByRole('link', { name: '书架', exact: true }).click()
  const card = page.locator('article').first()
  await card.getByRole('button', { name: '收藏', exact: true }).click()
  await expect(card.getByRole('button')).toHaveText('取消收藏')
  await card.getByRole('link').click()
  await expect(page).toHaveURL(/\/books\/\d+$/)
  await page.reload()
  await page.getByRole('button', { name: '取消收藏' }).click()
  await page.getByRole('link', { name: '返回书架' }).click()
  await expect(page.getByText('已收藏 0 本')).toBeVisible()
})

test('访客不能直接进入工作台或读取其接口', async ({ page }) => {
  const response = await page.request.get('/api/desk')
  expect(response.status()).toBe(401)
  await page.goto('/desk')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: '读者登录' })).toBeVisible()
})

test('模块别名和 Layer 组件都生效', async ({ page }) => {
  await page.goto('/toolbox')
  await expect(page.getByRole('heading', { name: '书目概况' })).toBeVisible()
  await expect(page.getByText(/当前有 \d+ 本书，\d+ 位作者/)).toBeVisible()
})
~~~

先运行 `npx.cmd nuxt typecheck`。通过后执行 `npm.cmd run dev`。等到终端显示 Ready，确认 `/api/books` 已返回 JSON，再另开终端进入同一项目，按实际地址运行以下三行。

~~~powershell
$env:TEST_ORIGIN = 'http://localhost:3000'
node --test tests/books.test.mjs
npx.cmd playwright test
~~~

**检查**　接口应有 2 项通过，浏览器有 3 项通过。浏览器初始化使用全新上下文，个人浏览器的登录与收藏不会带入。若用例超时，先观察报错中等待的文字与地址，再用 `npx.cmd playwright test --headed` 观察操作。首页被清空时，先新增一本书。参考 [Nuxt 测试](https://nuxt.com/docs/4.x/getting-started/testing)。

### 26.3　交付前自测

- [ ] `/lab` 的延迟水合按钮第一次点击就有反应。输入文字时不发请求，提交后刷新计数。
- [ ] `/guide/reader/search` 展示两段路径，错误的书号格式返回 404。
- [ ] 下载书目后重新上传，预览行数正确，书架没有多出记录。
- [ ] 在一个浏览器窗口登录工作台，另开独立隐私窗口仍是访客。登录窗口刷新后保留会话，退出后接口变为 401。
- [ ] `/tools` 和 `/toolbox` 结果相同。浏览器控制台没有意外的水合警告。
- [ ] 重新启动开发服务，书目数据仍存在，开发终端没有启动错误。

<a id="optional"></a>

## 27　独立选修：服务端组件、后台任务、SQLite 与 WebSocket

这些能力在本教程使用的版本中属于实验功能。单独建一个小项目，沿用上级目录的依赖，避免给书架加实验开关。可以略过本节，直接看第 28 节的功能索引。以下路径仍相对 book-shelf 根目录。配套源码的 `optional/` 已包含这些文件。

### 27.1　准备独立项目

新建 `optional/nuxt.config.ts`。最外层的 experimental 控制 Nuxt，nitro 内部的 experimental 控制服务端引擎。数据库显式使用 Node 24 自带的 SQLite 驱动，内存库会在服务重启时清空。

~~~ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  experimental: { componentIslands: true },
  nitro: {
    experimental: { tasks: true, database: true, websocket: true },
    devDatabase: {
      default: { connector: 'node-sqlite', options: { name: ':memory:' } }
    }
  }
})
~~~

新建 `optional/app/components/ReadingStamp.server.vue`。服务器生成一小块静态 HTML，组件本身不在浏览器绑定点击事件。

~~~vue
<script setup>
defineProps({ issue: Number })
</script>

<template>
  <strong>服务端生成的书签 · 第 {{ issue }} 期</strong>
</template>
~~~

新建 `optional/app/app.vue`。把交互放在普通父组件中。使用 Teleport 时，Nuxt 为 SSR 提供了专用的 `#teleports` 容器。

~~~vue
<script setup>
const issue = ref(1)
const open = ref(false)
useHead({ title: '阅读实验' })
</script>

<template>
  <main>
    <h1>阅读实验</h1>
    <ReadingStamp :issue="issue" />
    <button @click="issue++">下一期</button>
    <button @click="open = true">说明</button>
    <Teleport to="#teleports">
      <aside v-if="open">
        书签由服务器渲染。
        <button @click="open = false">关闭</button>
      </aside>
    </Teleport>
  </main>
</template>
~~~

从 book-shelf 根目录执行以下命令，保持终端运行。新项目直接使用 app.vue，没用 pages 时不需要 NuxtPage。后续命令在另一个终端执行。

~~~powershell
npx.cmd nuxt dev optional --host 127.0.0.1 --port 36790
~~~

访问 `http://127.0.0.1:36790/`。点击“下一期”，数字应该增加，网络面板可观察组件岛请求。点击“说明”，检查元素所在的 DOM 容器。第 19 节的延迟水合会在浏览器接管组件交互，本例把显示部分留在服务端渲染。组件岛会有自己的请求，不应把敏感值放在 props 中。参考 [服务端组件](https://nuxt.com/docs/4.x/guide/concepts/server-components) 和 [Teleport](https://nuxt.com/docs/4.x/api/components/teleports)。

### 27.2　用任务写入内存数据库

新建 `optional/server/tasks/seed.ts`。任务名对应文件名，固定主键和 INSERT OR IGNORE 让重复运行不产生重复记录。SQL 使用模板标签绑定参数。

~~~ts
export default defineTask({
  meta: { name: 'seed', description: '添加阅读样例' },
  async run() {
    const db = useDatabase()
    await db.sql`CREATE TABLE IF NOT EXISTS samples (id INTEGER PRIMARY KEY, title TEXT)`
    const title = '边城'
    await db.sql`INSERT OR IGNORE INTO samples (id, title) VALUES (1, ${title})`
    const { rows } = await db.sql`SELECT id, title FROM samples`
    return { result: rows }
  }
})
~~~

新建 `optional/server/api/samples.get.ts`。确保先创建表，即使没有运行任务也能返回空列表。

~~~ts
export default defineEventHandler(async () => {
  const db = useDatabase()
  await db.sql`CREATE TABLE IF NOT EXISTS samples (id INTEGER PRIMARY KEY, title TEXT)`
  const { rows } = await db.sql`SELECT id, title FROM samples ORDER BY id`
  return rows ?? []
})
~~~

全部保存后重启选修服务。在项目根目录另开终端，依次执行以下命令。

~~~powershell
npx.cmd nuxt task list optional --url http://127.0.0.1:36790
npx.cmd nuxt task run seed optional --url http://127.0.0.1:36790
Invoke-RestMethod http://127.0.0.1:36790/api/samples
~~~

**检查**　任务列表中有 seed，运行后返回一本《边城》。再执行一次仍只有一行。若结果变空，检查期间是否保存了服务端文件触发重载。需要周期运行时可在 `nitro` 下配置 `scheduledTasks: { '0 * * * *': ['seed'] }`，本次保留手动触发。任务会写数据，练习时只在本机使用 CLI。参考 [任务](https://nuxt.com/docs/4.x/directory-structure/server/tasks)、[任务命令](https://nuxt.com/docs/4.x/api/commands/task) 和 [数据库](https://nuxt.com/docs/4.x/guide/nitro/database)。

### 27.3　体验双向消息

新建 `optional/server/routes/reading-ws.ts`。只把短消息回给发送者。

~~~ts
export default defineWebSocketHandler({
  message(peer, message) {
    peer.send('已收到：' + message.text().slice(0, 80))
  }
})
~~~

重启选修服务，在另一个 PowerShell 终端运行以下命令。使用 Node 24 的内置 WebSocket 客户端。

~~~powershell
node -e "const w=new WebSocket('ws://127.0.0.1:36790/reading-ws');w.onopen=()=>w.send('reading');w.onmessage=e=>{console.log(e.data);w.close()};w.onerror=()=>process.exit(1)"
~~~

看到“已收到：reading”即成功。普通 HTTP 接口每次单独请求，WebSocket 建立连接后可持续发送和接收。这里没有登录与广播，仅用于本机了解事件处理。做完按 Ctrl+C 停止选修服务。参考 [WebSocket](https://nuxt.com/docs/4.x/guide/nitro/websocket)。

<a id="audit"></a>

## 28　按 Nuxt 4 官方目录查漏

核对范围是 [Nuxt 4 官方文档目录](https://nuxt.com/llms.txt) 中与本地应用开发有关的 Getting Started、Directory Structure、Key Concepts、主要实践指南及常用 API。这里用“能做出什么”来验收。章节号对应正文，方便跳回补练。

| 功能组 | 至少能独立完成 | 对应章节 |
|---|---|---|
| 安装与项目配置 | 创建项目，解释依赖版本、别名和自动生成目录 | 1、10、17、25 |
| 视图与组件 | 组合 app、layout、page、组件、插槽和事件 | 2、6、18、24 |
| 样式与资源 | 正确选择 public、assets、server/assets，使用全局和局部 CSS | 2、14、18、22 |
| 图片与字体优化 | 检查 Nuxt Image 请求，确认字体实际加载 | 14、19 |
| 路由 | 实现静态、动态、嵌套、可选、多段网址，校验参数并扩展别名 | 2、5、13、18、24 |
| 导航与守卫 | 正确使用 NuxtLink、navigateTo、路由器、具名与全局中间件 | 8、18、23 |
| SEO 与元信息 | 从书目生成 title、description 和社交分享标题 | 1、5、11、18 |
| 页面体验 | 切换布局、设置过渡、加载提示、读屏播报与键盘操作 | 12、18 |
| 数据获取 | 区分 SSR 读、用户写、自动与手动请求，处理失败、取消、共享和刷新 | 4、7、13、20 |
| 共享状态 | 选择 ref、useState、Cookie 和本机存储，避免跨请求泄漏 | 6、12、13、20 |
| 渲染与性能 | 对照页面源代码和 DOM，解释 SSR、CSR、混合渲染、水合、预取及延迟加载 | 4、16、18–20 |
| 错误恢复 | 区分表单错误、接口状态码、全屏错误、局部错误 | 5、7、15、18 |
| 应用上下文 | 说明插件注入、自动导入、组合式函数和运行时钩子何时执行 | 6、14、21 |
| Nitro 接口 | 从参数、query、JSON、multipart 读取输入，设置响应、下载文件 | 4、5、7、10、11、22 |
| 服务端组织 | 区分 api、routes、middleware、plugins、utils、assets 与 shared | 10、16、21、22 |
| 存储与缓存 | 保存数据、重启读取、验证缓存过期，避免缓存私有响应 | 10、16、20、23 |
| 环境与登录 | 区分 appConfig 与 runtimeConfig，验证服务端会话，退出并复测 | 10、14、23 |
| 扩展与复用 | 安装模块、使用 Layer、通过 Kit 注册自动导入和自定义路由 | 14、19、24 |
| TypeScript 与调试 | 共享类型，使用 DevTools、CLI 和自动生成的声明定位问题 | 10、17、25 |
| 测试与升级 | 跑通接口、组件和浏览器测试，列出升级复测步骤 | 17、25、26 |
| 实验能力 | 体验组件岛、任务、内存数据库和双向通信 | 27 |

### 28.1　四个容易混淆的边界

1. **页面数据键和服务端缓存。** 同一页面的两个组件用同一键就能共享数据。不同访客共用的公开结果才适合考虑服务端缓存。`swr` 可以先返回已有结果再后台更新，第 16 节关闭它是为了容易观测到期后的变化。
2. **路由规则和页面校验。** `routeRules` 能按路径设定渲染和缓存策略，`validate` 决定页面参数是否符合要求，具名页面中间件决定是否继续导航。最终数据权限由服务端验证。路由元信息与爬虫指令都无法代替这层检查。
3. **相对地址和外部服务。** 内部读取优先使用相对地址的 `useFetch`。需要自己组合多个内部请求并传递当前请求上下文时，在 setup 中先取 `const requestFetch = useRequestFetch()`。调用第三方时只转发必要字段。可用 `useRequestURL()` 获取当前网址，`useRequestHeader('accept-language')` 在服务端读取语言偏好，浏览器端可能得到 undefined。要保留两端初始结果一致，可用 `useState` 保存服务端选定的语言。
4. **预渲染和 SSR。** SSR 在请求时生成页面，预渲染提前为可枚举的路径生成静态内容。公开帮助页适合预渲染，登录后的工作台需要按当前会话生成。本教程止于开发服务，不生成静态产物，也不演示依赖托管平台的 ISR、打包、发布和运维。参考 [渲染模式](https://nuxt.com/docs/4.x/guide/concepts/rendering) 与 [预渲染](https://nuxt.com/docs/4.x/getting-started/prerendering)。

### 28.2　用一个新需求自测

**需求**　做一个“按作者查看图书”页面，地址可以复制，进入不存在的作者页时返回 404。尽量独立完成，再对照下面的参考实现。这个练习不改变已验收的完成版。

在 `app/pages/authors/[name].vue` 中写入以下代码。沿用第 10 节的 q 查询，再做一次精确作者匹配，避免把书名中同样出现的字也算进来。

~~~vue
<script setup>
definePageMeta({ key: route => route.path })
const name = String(useRoute().params.name).trim()
const { data, error } = await useFetch('/api/books', { query: { q: name } })
if (error.value) throw createError({ statusCode: 502, statusMessage: 'Books unavailable', fatal: true })
const works = computed(() => (data.value ?? []).filter(book => book.author === name))
if (!works.value.length) throw createError({ statusCode: 404, statusMessage: 'Unknown author', fatal: true })
useSeoMeta({ title: () => name + '的作品', description: () => name + '的书目清单' })
</script>

<template>
  <section>
    <h1>{{ name }}的作品</h1>
    <ul>
      <li v-for="book in works" :key="book.id">
        <NuxtLink :to="'/books/' + book.id">{{ book.title }}</NuxtLink>
      </li>
    </ul>
  </section>
</template>
~~~

把 `BookCard.vue` 中显示作者的 span 改为 `<NuxtLink :to="'/authors/' + encodeURIComponent(book.author)">{{ book.author }}</NuxtLink>`。卡片现在有两个链接，把第 26 节测试里的 `await card.getByRole('link').click()` 一并改成 `await card.locator('a[href^="/books/"]').click()`。点击“鲁迅”，应能看到《呐喊》。刷新、分享链接、访问不存在的作者、再跑一次浏览器测试。若原始数据已修改，选择实际存在的作者进行验证。

### 28.3　接下来按项目需求选择

主线覆盖常规本地 Nuxt 应用的主要开发能力。官方 API 索引还包含细粒度工具函数、实验开关、旧版本迁移和模块作者的底层接口。它们可以在需要时查阅。第三方生态按用途选择，例如复杂状态可评估 [Pinia](https://pinia.vuejs.org/ssr/nuxt.html)，多语言可评估 [Nuxt i18n](https://i18n.nuxtjs.org/)，Markdown 内容站可评估 [Nuxt Content](https://content.nuxt.com/)。当前项目无需安装这些模块。
