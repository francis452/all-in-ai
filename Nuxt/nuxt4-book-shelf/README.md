# Nuxt 4 读书清单 · 跟练完成版

[打开完整教程](../Nuxt4-入门与进阶实战.md) · [主项目配置](nuxt.config.ts) · [浏览器测试](tests/shelf.browser.spec.mjs) · [独立选修](optional/nuxt.config.ts)

这里保留第 26 节完成时的主项目和第 27 节的选修项目。第 28 节作者页留给你独立练习。关于页使用随附的书本 SVG，方便首次启动时直接看到配图。

## 快速启动

在本目录打开 PowerShell。验证环境使用 Node.js 24.24.0、npm 11 和 Nuxt 4.7.1。若系统默认仍是 Node 20，先按教程第 1 节切换版本，再打开终端。

~~~powershell
node -v
npm.cmd -v
npm.cmd ci
npm.cmd run setup
npm.cmd run dev
~~~

等终端出现 Ready，打开打印出的地址，通常为 [本地书架](http://127.0.0.1:3000/)。后续启动只需要最后一行。用 Ctrl+C 停止服务。请使用同一个主机名和端口，避免收藏和会话分散到不同的站点。

`setup` 仅补齐本地 .env 缺失的键，不修改已有值。打开工作台时，输入 .env 中 `NUXT_DESK_CODE` 的值。不要把 `NUXT_APP_SECRET` 当作访问码。只在自己的电脑上练习，避免提交 .env。示例只保护工作台及对应接口，公开书目可以被直接读写。请使用练习数据。

| 打开哪里 | 可以验证什么 | 源码 |
|---|---|---|
| / | 搜索、收藏、新增书目 | [首页](app/pages/index.vue) |
| /books/1 | 编辑和删除 | [详情页](app/pages/books/%5Bid%5D.vue) |
| /reader | 跨页收藏、界面偏好和嵌套搜索 | [阅读中心](app/pages/reader/index.vue) |
| /lab | 手动取数、计时、书目下载与预览 | [实验室](app/pages/lab/%5B%5Btab%5D%5D.vue) |
| /desk | 登录、查看统计和退出 | [工作台](app/pages/desk.vue) |
| /tools、/toolbox | 项目层、自动导入和路由别名 | [本地模块](modules/shelf/index.ts) |

书目保存在本地 `.data/library`，收藏放在当前浏览器。第 16 节的演示时钟接口也保留在这里。配套代码不带安装依赖、本地环境值或个人数据。

## 跑测试

首次运行浏览器测试前需要安装 Chromium。类型检查、组件测试可在启动开发服务前执行。

~~~powershell
npm.cmd run typecheck
npm.cmd run test:card
npx.cmd playwright install chromium
~~~

开发服务保持运行，确认 `/api/books` 已返回 JSON 后，在另一个终端执行下面三行。若端口变化，修改第一行。至少保留一本书和一个可用书位。接口测试会创建再清理一条临时记录，并消耗一个编号。

~~~powershell
$env:TEST_ORIGIN = 'http://127.0.0.1:3000'
npm.cmd run test:api
npm.cmd run test:browser
~~~

预期通过 1 个组件测试、2 个接口测试和 3 个浏览器测试。若收到 503，先看终端是否仍在启动或重新加载。若登录失败，确认已执行 setup 且已重启服务。

## 选修实验

在本目录另开终端执行 `npm.cmd run lab`，访问 [阅读实验](http://127.0.0.1:36790/)。它有自己的配置、服务端和内存数据库，具体命令见教程第 27 节。
