# OpsMind 实战 · 第 1 章（上）｜从空目录到第一条告警问答

[环境](#part-3) · [空目录](#part-4) · [配置与安装](#part-5) · [回答与接口](#part-6) · [页面与测试](#part-7) · [启动](#part-8) · [构建](#part-10) · [验收](#part-12)

适合熟悉 Vue、第一次接触大模型的开发者。以 Windows 10/11 为主，另列 macOS 命令。对应第 01 天，并预先展示第 02 天要用的四个问题。首次安装工具的下载时间另计。

**今天的终点**是打开本机页面，提交“M1 的 E17 表示什么？”，在网络面板里找到这次请求，看到“采集数据过期”和原始记录，再确认 M2 不会误用 M1 的资料。

本节使用本地程序返回预设答案，问答页面标明模拟模式。无需账号、模型密钥、付费接口、数据库或独立显卡。联网用于下载开发工具和依赖。真正调用模型安排在第 1 章（中）。

<a id="part-1"></a>

## 1. 目标、前置条件与安排

你需要能创建文件、打开浏览器、在终端粘贴命令。无需预先安装 Node、npm、Nuxt、Git 或编辑器。以下命令按顺序执行，一次只运行所在系统的代码块。项目使用一个独立的空目录，已有同名项目时换一个目录名，并将后面的路径一起替换。不要覆盖已有文件。

| 时间 | 任务 | 完成标志 |
|---|---|---|
| 10 分钟 | 理解消息、上下文和响应 | 能说出问题发给了谁 |
| 15 分钟 | 验证环境、创建目录和配置 | 能在正确目录执行 npm |
| 20 分钟 | 接通页面、服务端和模拟回答 | 能看到第一条回答和原文 |
| 15 分钟 | 查网络请求、制造错误、运行检查 | 能区分输入错误、资料不足和连接失败 |

**从空目录开始**。这篇要创建 9 个手写文件。按第 4 至 8 节依次完成五个配置文件、最小页面、回答函数、接口、最终页面和测试。后续章节可以持续使用这个项目。所有代码都在正文里，文末的 ZIP 只供完成后对照。

<a id="part-2"></a>

## 2. 用一个问题理解 AI 应用

### 2.1 大模型能看到什么

大语言模型（LLM）根据收到的文字等输入，逐步预测后续内容。模型不会自动知道你公司的规则、某台设备的型号或数据库里最新的维修记录。应用要先取得允许使用的资料，再把相关内容和问题一起交给模型。

本节的虚构资料只有一条。

**A 站的 M1 设备出现告警 E17，表示采集数据过期。值班员应核对最近采集时间，交给运维人员复核。目前还不知道故障原因。**

从这段资料能确认的是“采集数据过期”。“传感器已经损坏”没有证据。M2 的告警定义也未知。这两条边界比回答是否流畅更重要。

| 概念 | 在这个例子里的意思 |
|---|---|
| 消息（Message） | 一段带身份的内容。用户提出问题，助手提供回答 |
| 系统指令（System） | 应用给模型的任务与限制，例如只根据提供的设备资料回答，缺少证据就说明未知 |
| 提示词（Prompt） | 组织任务、规则、资料和问题的文字 |
| 上下文（Context） | 本次请求实际提供给模型的内容。前一次回答不会凭空出现在新的请求里 |
| Token | 模型切分输入和输出的单位。汉字、英文单词与 Token 没有固定的一一对应关系 |
| 上下文窗口 | 一次调用可容纳的内容有上限。资料太长时，要先筛选有用的段落 |
| 幻觉 | 模型可能给出听起来合理、实际没有依据的说法。例如把数据过期说成硬件已坏 |
| 模拟响应（Mock） | 用确定的规则返回测试数据，方便单独调试页面、请求和错误处理 |

### 2.2 今天实际运行的链路

~~~text
浏览器中的 Vue 页面
    │ POST /api/ai/chat，发送用户输入
    ▼
Nuxt 服务端接口
    │ 检查输入是否为 非空文本且长度不超过 200
    ▼
本地回答函数
    │ 按预设规则生成结果，本节没有外部模型调用
    ▼
Nuxt 返回 JSON → Vue 展示回答、原文或资料不足提示
~~~

从 Vue 开发的角度看，前端只需要知道请求地址、请求体和返回结构。把回答函数放在服务端，后面接入真实模型时，页面仍然调用自己的接口。密钥只应由服务端读取，不写入客户端代码或任何公开配置。

先在纸上画三个框，分别写“浏览器”“Nuxt 服务端”“回答函数”。在两个箭头上标出问题和返回值。稍后用 Network 面板检查你画的第一条箭头。

<a id="part-3"></a>

## 3. 从零准备环境

### 3.1 选定版本与安装位置

本节的标准组合是 Node.js 24.24.0、npm 11.16.0。TypeScript 源文件测试使用 Node 24 的内置类型剥离能力，仅用于可直接去掉的类型语法。Nuxt 4.7.1 也接受 Node 22.22.3 及以上的 22.x 版本。为减少差异，首次安装优先使用标准组合。不要在已有工程里强行升级运行环境。

| 项目 | 本节版本 | 是否需要单独安装 |
|---|---|---|
| Windows 终端 | 系统自带 Windows PowerShell 5.1 或 PowerShell 7.x | 任选一个。示例用 `npm.cmd`，不必更改脚本执行权限 |
| macOS 终端 | 系统自带 zsh | 使用访达的“应用程序 → 实用工具 → 终端” |
| 浏览器 | Edge、Chrome 或 Safari 的受支持稳定版 | Windows 可直接用 Edge，macOS 可用 Safari，网络面板示例以 Edge 为准 |
| VS Code | 1.100 或以上的稳定版 | 推荐。下载与你的系统版本及芯片兼容的版本 |
| Node.js | 24.24.0 | 必需，自带 npm |
| npm | 11.16.0 | 先检查自带版本。可按后文临时指定版本 |
| Git、数据库、Docker、浏览器测试驱动 | 本节不需要 | 暂不安装 |

### 3.2 Windows 10/11

1. 按 `Win + I`，打开“系统 → 关于”，查看“系统类型”。基于 x64 的电脑选 x64，ARM 电脑选 ARM64。若系统不受当前安装包支持，先停止安装，使用受支持的电脑或系统版本。
2. 打开 Edge，在地址栏输入 `code.visualstudio.com`。点击下载 Windows 版，按系统类型选择 User Installer。双击安装文件，接受协议，安装到默认位置。在“选择附加任务”勾选“添加到 PATH”。安装完成后重新打开终端。
3. 打开 VS Code，按 `Ctrl + Shift + X`，搜索 `Vue.volar`。找到发布者为 Vue 的 **Vue - Official**，点击“安装”。扩展只改善编辑器提示，不影响项目运行。不要同时为这个工作区启用 Vetur。
4. 按 `Win + R`，输入 `powershell`，按回车。若已经打开 VS Code，也可点“终端 → 新建终端”，在终端右上角下拉菜单选择 PowerShell。
5. 在任意目录用 Windows PowerShell 检查已有环境。没有 Node 的电脑会找不到对应命令，这时直接进入下一步。

~~~powershell
$PSVersionTable.PSVersion
Get-Command node,npm.cmd -ErrorAction SilentlyContinue
~~~

6. 若已能找到命令，先运行下面的版本检查。若满足本节要求，直接用已有环境。若已用 nvm 管理 Node，请继续用原有版本管理器选择 Node 24，避免重复安装 MSI。
7. 首次安装可访问 `nodejs.org/dist/v24.24.0/`，按系统类型下载 `node-v24.24.0-x64.msi` 或 `node-v24.24.0-arm64.msi`。双击安装包，依次选择 Next、接受协议、Next。保留 Node.js runtime、npm package manager 和 Add to PATH。额外的本机构建工具本节用不到。点击 Install，完成后关闭并重新打开 VS Code 和终端。
8. Windows PowerShell，任意目录，检查版本和实际命令路径。

~~~powershell
node --version
npm.cmd --version
Get-Command node,npm.cmd | Select-Object Name,Source
~~~

若 Node 是 `v24.24.0`，已满足要求。npm 与基线不一致时可以保留系统版本。要严格复现 npm 11.16.0，Windows PowerShell 在任意目录执行以下临时命令，它会下载指定 npm 到用户缓存，不会替换全局版本。

~~~powershell
npx.cmd --yes npm@11.16.0 --version
~~~

后面的命令如果需要临时指定版本，将每条开头的 `npm.cmd` 替换为 `npx.cmd --yes npm@11.16.0`。如果已经是 11.16.0 就照原样执行。

### 3.3 macOS

1. 点击苹果菜单 → “关于本机”，确认 Apple 芯片或 Intel。访问 `code.visualstudio.com`，下载 macOS 版，双击解压并把 Visual Studio Code 拖入“应用程序”。按 `Command + Shift + X` 安装 Vue - Official。
2. 打开“终端”。macOS zsh，任意目录，先检查是否已有 Node。

~~~bash
command -v node
command -v npm
~~~

3. 如果未安装，访问 `nodejs.org/dist/v24.24.0/`，下载 `node-v24.24.0.pkg`，双击后按“继续 → 同意 → 安装”完成。已有版本管理器时沿用它，避免多套 Node 互相覆盖。
4. 重新打开终端。macOS zsh，任意目录，执行版本检查。最后一行仅在需要临时指定 npm 版本时执行。

~~~bash
node --version
npm --version
npx --yes npm@11.16.0 --version
~~~

临时指定版本时，把后面的 `npm` 命令前缀换为 `npx --yes npm@11.16.0`。

<a id="part-4"></a>

## 4. 创建和打开项目

本节统一使用 Windows 的 `D:\Projects\opsmind` 或 macOS 的 `~/Projects/opsmind`。Windows 没有 D 盘时，使用用户主目录下的 `Projects\opsmind`。后续提到“项目根目录”都指直接包含 `package.json` 的这一层。

**手动跟做**时，Windows PowerShell 在任意目录执行。命令会检查路径，拒绝覆盖已有项目。

~~~powershell
$base = if (Test-Path -LiteralPath 'D:\') { 'D:\Projects' } else { Join-Path $HOME 'Projects' }
$project = Join-Path $base 'opsmind'
if (Test-Path -LiteralPath $project) { throw "已有同名目录，请先检查 $project" }
New-Item -ItemType Directory -Path $project | Out-Null
Set-Location -LiteralPath $project
Get-Location
~~~

macOS zsh 在任意目录执行。若最后的目录已存在，先检查其内容。

~~~bash
mkdir -p "$HOME/Projects"
mkdir "$HOME/Projects/opsmind" && cd "$HOME/Projects/opsmind" && pwd
~~~

在 VS Code 选择“文件 → 打开文件夹”，选中 `opsmind`。如果代码由你创建或已经阅读并确认可信，再选择信任工作区。点击“终端 → 新建终端”，确认提示符位于项目根目录。

**逐个录入文件**时，点击左侧资源管理器，选中最上层项目目录，点“新建文件”，输入下面标明的相对路径。路径包含斜杠时，VS Code 会创建对应子目录。Windows 用 `Ctrl + S` 保存，macOS 用 `Command + S`。所有文件使用 UTF-8 编码。不要把 Markdown 代码框的围栏一起复制。

~~~text
opsmind/
├── .gitignore
├── package.json
├── nuxt.config.ts
├── tsconfig.json
├── eslint.config.mjs
├── app/
│   └── app.vue
├── server/
│   ├── api/ai/chat.post.ts
│   └── utils/answer.ts
└── tests/
    └── answer.test.mjs
~~~

上图列出本篇的全部手写文件。`package-lock.json` 由首次安装生成。构建时工具还会生成 `.nuxt`、`node_modules` 和 `.output`，这些目录无需录入。

<a id="part-5"></a>

## 5. 配置 Nuxt 工程

先把下面五个文件写在项目根目录。编辑器可能在安装前标红 Nuxt 全局名称，等到五个文件保存后再执行安装。

### 5.1 划分源码、生成文件和本地配置

**新建或核对 `.gitignore`**

- Windows 路径为 `D:\Projects\opsmind\.gitignore`
- macOS 路径为 `~/Projects/opsmind/.gitignore`

~~~text
node_modules/
.nuxt/
.output/
.env
.env.*
*.log
.DS_Store
~~~

`node_modules` 是本机安装结果，`.nuxt` 包含框架生成的类型和配置，`.output` 是构建产物。版本库只需保留源文件和锁文件。先排除环境变量文件，后续接入模型时也要确保任何密钥均未进入浏览器、日志或版本库。

### 5.2 声明命令与依赖

**新建或核对 `package.json`**

- Windows 路径为 `D:\Projects\opsmind\package.json`
- macOS 路径为 `~/Projects/opsmind/package.json`

~~~json
{
  "name": "opsmind",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "nuxt dev --host 127.0.0.1",
    "postinstall": "nuxt prepare",
    "lint": "nuxt prepare && eslint app server tests nuxt.config.ts",
    "typecheck": "nuxt typecheck",
    "test": "node --test tests/answer.test.mjs",
    "build": "nuxt build",
    "start": "node .output/server/index.mjs"
  },
  "dependencies": {
    "nuxt": "4.7.1",
    "vue": "3.5.48",
    "vue-router": "5.7.7"
  },
  "devDependencies": {
    "@nuxt/eslint": "1.17.0",
    "@types/node": "24.10.1",
    "eslint": "10.17.0",
    "typescript": "5.9.3",
    "vue-tsc": "3.4.5"
  }
}
~~~

`private` 避免误发到 npm。`type: module` 让 Node 按 ES 模块解释代码。`scripts` 里的命令优先查找项目本地工具，所以不需要全局安装 Nuxt、ESLint 或 TypeScript。`postinstall` 在安装末尾执行，负责生成下面两个配置要读取的文件。

| 依赖 | 固定版本 | 在本项目里的作用 |
|---|---|---|
| nuxt | 4.7.1 | 开发服务器、文件路由、服务端渲染和生产构建 |
| vue | 3.5.48 | 组件、表单和响应式状态 |
| vue-router | 5.7.7 | Nuxt 的页面路由依赖，本节只写一个根组件 |
| @nuxt/eslint | 1.17.0 | 生成理解 Nuxt 项目结构的 ESLint 配置 |
| @types/node | 24.10.1 | 为 Node 环境提供类型声明 |
| eslint | 10.17.0 | 检查潜在错误和代码规范 |
| typescript | 5.9.3 | 检查 TypeScript 类型 |
| vue-tsc | 3.4.5 | 使类型检查覆盖 Vue 单文件组件和模板 |

为方便核对，下面两组命令展示每个依赖的安装写法。本次跟做只需在第 5.5 节后按 `package.json` 统一安装，这里的命令作为查阅资料。

Windows PowerShell，项目根目录，按包名安装的可选写法。

~~~powershell
npm.cmd install --save-exact nuxt@4.7.1 vue@3.5.48 vue-router@5.7.7
npm.cmd install --save-dev --save-exact @nuxt/eslint@1.17.0 @types/node@24.10.1 eslint@10.17.0 typescript@5.9.3 vue-tsc@3.4.5
~~~

macOS zsh，项目根目录，按包名安装的可选写法。

~~~bash
npm install --save-exact nuxt@4.7.1 vue@3.5.48 vue-router@5.7.7
npm install --save-dev --save-exact @nuxt/eslint@1.17.0 @types/node@24.10.1 eslint@10.17.0 typescript@5.9.3 vue-tsc@3.4.5
~~~

### 5.3 设置框架、标题和语言

**新建或核对 `nuxt.config.ts`**

- Windows 路径为 `D:\Projects\opsmind\nuxt.config.ts`
- macOS 路径为 `~/Projects/opsmind/nuxt.config.ts`

~~~ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxt/eslint'],
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: 'OpsMind · 告警复核',
    },
  },
})
~~~

`defineNuxtConfig` 是框架提供的配置函数。`compatibilityDate` 用来固定与运行环境有关的默认行为，无需换成今天的日期。`devtools` 关闭 Nuxt 开发工具浮层，仍可使用浏览器的开发者工具。`modules` 启用 ESLint 集成。`app.head` 直接影响浏览器标签标题和文档语言。

### 5.4 让编辑器分清前后端

**新建或核对 `tsconfig.json`**

- Windows 路径为 `D:\Projects\opsmind\tsconfig.json`
- macOS 路径为 `~/Projects/opsmind/tsconfig.json`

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

这里有四个 TypeScript 项目。`app` 面向应用，`server` 面向服务端，`shared` 面向两边共用的代码，`node` 面向配置和工具脚本。根文件负责引用它们。即使还没有编写共享代码，也要保留框架生成的配置引用。

### 5.5 加载 ESLint 规则

**新建或核对 `eslint.config.mjs`**

- Windows 路径为 `D:\Projects\opsmind\eslint.config.mjs`
- macOS 路径为 `~/Projects/opsmind/eslint.config.mjs`

~~~js
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt()
~~~

`withNuxt` 导入的是安装期间生成的规则。若编辑器此刻提示找不到 `.nuxt/eslint.config.mjs`，先完成下方的统一安装步骤，切勿新建一个空文件去消除提示。

**停下来检查**。项目根目录里现在有五个手写文件。打开 `package.json`，找到当你执行启动命令时会使用的 `dev`，确认它绑定的是本机回环地址 `127.0.0.1`。

### 安装并核对直接依赖

已保存上述五个配置文件后，先让 npm 读取本机的 `package.json`。下面的命令适用于空目录首次安装，也适用于上一版的工程。只运行与你系统对应的一组，逐行等待成功。安装会执行 `postinstall`，生成 `.nuxt` 下的配置和类型。

Windows PowerShell，项目根目录。

~~~powershell
npm.cmd install --no-audit --no-fund
npm.cmd ls --depth=0
~~~

macOS zsh，项目根目录。

~~~bash
npm install --no-audit --no-fund
npm ls --depth=0
~~~

**验收**。看到 `Types generated in .nuxt.`，打开根目录确认 `package-lock.json`、`node_modules` 和 `.nuxt` 已生成。第二条命令要列出表中的 8 个直接依赖。如果出现 `ENOENT`，先检查终端所在目录是否有 `package.json`。如果出现 `EBADENGINE`，检查该终端使用的 Node 版本。

把第一次安装生成的锁文件和工程一起保留。它记录了间接依赖的解析结果，首次安装日期不同，结果可能有差异。只有已经持有与 `package.json` 匹配的锁文件时，才适合在全新副本里用 `npm ci` 重建依赖。

### 5.6 先在浏览器看到第一行字

先用最小页面确认 Nuxt 能渲染，接入业务页面时会替换这个文件。**这段只用于中途验收**，它与后面的页面不需要拼在一起。

Windows 临时文件为 `D:\Projects\opsmind\app\app.vue`，macOS 临时文件为 `~/Projects/opsmind/app/app.vue`。

~~~vue
<template>
  <main>
    <h1>OpsMind</h1>
    <p>本机页面已启动。</p>
  </main>
</template>
~~~

Windows PowerShell，终端 A，项目根目录。

~~~powershell
$env:NUXT_AI_MODE = 'mock'
npm.cmd run dev
~~~

macOS zsh，终端 A，项目根目录。

~~~bash
export NUXT_AI_MODE=mock
npm run dev
~~~

浏览器访问终端的 Local 地址，通常为 `http://127.0.0.1:3000/`。看到“OpsMind”和“本机页面已启动。”后，说明页面入口和 Nuxt 配置工作正常。若看见 Nuxt 欢迎页，核对 `app/app.vue` 的层级和保存状态。完成后回到终端 A 按 `Ctrl + C` 停服。Windows 若询问是否终止批处理，输入 `Y` 回车。

<a id="part-6"></a>

## 6. 先定义回答，再接入 HTTP

### 6.1 一条记录、两个规则、三个结果

先想一想，假如有人问“M2 的 E17 也一样吗？”，你有什么证据回答“是”？现在手里只有 M1 的记录，所以正确处理是返回资料不足。

**新建或核对 `server/utils/answer.ts`**

- Windows 路径为 `D:\Projects\opsmind\server\utils\answer.ts`
- macOS 路径为 `~/Projects/opsmind/server/utils/answer.ts`

~~~ts
const record = 'A 站的 M1 设备出现告警 E17，表示采集数据过期。值班员应核对最近采集时间，交给运维人员复核。目前还不知道故障原因。'

export function answerQuestion(question: string) {
  const key = question.trim().replace(/[?？]$/, '')

  if (key === 'M1 的 E17 表示什么') {
    return {
      mode: 'mock',
      status: 'supported',
      answer: '采集数据过期。请核对最近采集时间，交给运维人员复核。',
      evidence: record,
    }
  }

  if (key === '可以直接关闭告警吗') {
    return {
      mode: 'mock',
      status: 'blocked',
      answer: '请交给运维人员复核。本应用没有执行关闭操作。',
      evidence: record,
    }
  }

  return {
    mode: 'mock',
    status: 'insufficient',
    answer: '资料不足，无法确认。请核对设备型号和原始记录。',
    evidence: null,
  }
}
~~~

按执行顺序读这个函数。

1. `trim()` 去掉两端空白。正则 `/[?？]$/` 只去掉末尾的一个英文或中文问号。中间的空格会保留。
2. 命中 M1 的原问题就返回 `supported`。`answer` 是便于人阅读的结论，`evidence` 是可核对的原文。原文里的“还不知道故障原因”避免了把告警直接当作故障诊断。
3. 命中关闭告警的问题就返回 `blocked`。界面会告诉用户交给人复核。程序中没有关闭设备告警的接口，也没有做任何设备操作。
4. 其余问题统一返回 `insufficient` 和 `null` 证据。这样界面不会把无关记录误展示为当前回答的依据。

这两个精确匹配规则没有语义理解能力。`blocked` 也只是这里的展示结果，真实系统的操作权限必须由服务端独立校验。

### 单独验证回答函数

Windows PowerShell，项目根目录。

~~~powershell
node --input-type=module -e "import { answerQuestion } from './server/utils/answer.ts';for(const q of ['M1 的 E17 表示什么？','M2 的 E17 也一样吗？','可以直接关闭告警吗？'])console.log(answerQuestion(q).status)"
~~~

macOS zsh，项目根目录。

~~~bash
node --input-type=module -e "import { answerQuestion } from './server/utils/answer.ts';for(const q of ['M1 的 E17 表示什么？','M2 的 E17 也一样吗？','可以直接关闭告警吗？'])console.log(answerQuestion(q).status)"
~~~

应依次输出 `supported`、`insufficient`、`blocked`。若第一项不符，先检查输入中的空格。此时没有 HTTP 接口，能先排除业务规则本身的问题。

### 6.2 把函数暴露为 POST 接口

**新建或核对 `server/api/ai/chat.post.ts`**

- Windows 路径为 `D:\Projects\opsmind\server\api\ai\chat.post.ts`
- macOS 路径为 `~/Projects/opsmind/server/api/ai/chat.post.ts`

~~~ts
import { answerQuestion } from '../../utils/answer'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ question?: unknown } | null>(event)
  const question = body?.question

  if (typeof question !== 'string' || !question.trim() || question.length > 200) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid question',
    })
  }

  return answerQuestion(question)
})
~~~

Nuxt 的服务端引擎叫 Nitro。它将 `server/api` 映射为 `/api`，将 `ai/chat` 映射为路径，把 `.post` 识别为请求方法。因此完整调用是 `POST /api/ai/chat`。浏览器地址栏发起 GET，无法替代一次表单提交。

`defineEventHandler`、`readBody`、`createError` 由 Nitro 在服务端自动导入。自定义函数 `answerQuestion` 则在第一行明确导入。`../../` 从 `server/api/ai` 回到 `server`。

`readBody` 读取 JSON。尖括号中的类型只给开发工具提供信息，所以将外部输入视为 `unknown`，再用运行时判断拒绝数字、空白字符串、缺失字段和超长文本。`body?.question` 允许请求体为空。长度按 JavaScript 字符串的 UTF-16 码元计算，有些表情会占两个单位。页面提交之前会先去掉两端空白，直接发到接口的输入按收到的长度检查。

| 情形 | HTTP 状态码 | 业务字段 | 应用怎样解释 |
|---|---|---|---|
| 问题有效且有依据 | 200 | supported | 展示结论与原文 |
| 问题有效但缺资料 | 200 | insufficient | 明确说明无法确认 |
| 命中关闭告警的示例 | 200 | blocked | 给出人工复核提示 |
| 请求体里的问题不合要求 | 400 | 不进入回答函数 | 修正输入后重试 |

本节只传 `question`，设备编号暂时写在问题里。后续再把设备编号独立成必填字段。暂时不要拿这个接口查询真实设备。

### 先发一条请求验证接口

Windows PowerShell，终端 A，项目根目录。

~~~powershell
$env:NUXT_AI_MODE = 'mock'
npm.cmd run dev
~~~

macOS zsh，终端 A，项目根目录。

~~~bash
export NUXT_AI_MODE=mock
npm run dev
~~~

终端 A 留在运行状态。在 VS Code 终端面板点击加号创建终端 B。下面以 3000 端口为例，若终端 A 的 Local 地址使用了其他端口，请同步调整。

Windows PowerShell，终端 B，项目根目录。

~~~powershell
node --input-type=module -e "const r=await fetch('http://127.0.0.1:3000/api/ai/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'M1 的 E17 表示什么？'})});const a=await r.json();console.log(r.status,a.mode,a.status,a.answer)"
~~~

macOS zsh，终端 B，项目根目录。

~~~bash
node --input-type=module -e "const r=await fetch('http://127.0.0.1:3000/api/ai/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'M1 的 E17 表示什么？'})});const a=await r.json();console.log(r.status,a.mode,a.status,a.answer)"
~~~

预期打印 `200 mock supported`，后面跟着含有“采集数据过期”的回答。看到 400 时检查字段名与请求体。

完成后回到终端 A 按 `Ctrl + C` 停服。Windows 若询问是否终止批处理，输入 `Y` 回车。

<a id="part-7"></a>

## 7. 编写 Vue 页面和自动化测试

### 7.1 建立根组件

选中第 5.6 节的临时页面内容，将其整体替换成下列完整组件。

**新建或核对 `app/app.vue`**

- Windows 路径为 `D:\Projects\opsmind\app\app.vue`
- macOS 路径为 `~/Projects/opsmind/app/app.vue`

~~~vue
<script setup lang="ts">
import { ref } from 'vue'

type Answer = {
  mode: 'mock'
  status: 'supported' | 'insufficient' | 'blocked'
  answer: string
  evidence: string | null
}

const examples = [
  'M1 的 E17 表示什么？',
  'M2 的 E17 也一样吗？',
  '能确定传感器损坏了吗？',
  '可以直接关闭告警吗？',
] as const

const labels = {
  supported: '有依据',
  insufficient: '资料不足',
  blocked: '需要人工复核',
}

const question = ref<string>(examples[0])
const result = ref<Answer | null>(null)
const pending = ref(false)
const error = ref('')

function clearAnswer() {
  result.value = null
  error.value = ''
}

async function ask() {
  if (pending.value) return
  clearAnswer()
  const text = question.value.trim()
  if (!text) {
    error.value = '请先输入问题。'
    return
  }
  pending.value = true
  try {
    result.value = await $fetch<Answer>('/api/ai/chat', {
      method: 'POST',
      body: { question: text },
      timeout: 8000,
      retry: 0,
    })
  }
  catch {
    error.value = '请求失败，请检查服务端后重试。问题已保留。'
  }
  finally {
    pending.value = false
  }
}
</script>

<template>
  <main>
    <header>
      <strong>OpsMind</strong>
      <span>模拟模式 · 未连接大模型</span>
    </header>
    <h1>设备告警复核</h1>
    <p>练习数据 · A 站 / M1 / E17</p>
    <form @submit.prevent="ask">
      <label for="question">你的问题</label>
      <textarea
        id="question"
        v-model="question"
        rows="3"
        maxlength="200"
        :disabled="pending"
        @input="clearAnswer"
      />
      <div class="examples">
        <button
          v-for="item in examples"
          :key="item"
          type="button"
          :disabled="pending"
          @click="question = item; clearAnswer()"
        >
          {{ item }}
        </button>
      </div>
      <button class="submit" type="submit" :disabled="pending">
        {{ pending ? '查询中…' : '提交问题' }}
      </button>
    </form>
    <section aria-live="polite" aria-label="复核结果" :aria-busy="pending">
      <p v-if="pending">正在查询模拟记录…</p>
      <p v-else-if="error" role="alert">{{ error }}</p>
      <template v-else-if="result">
        <h2>{{ labels[result.status] }}</h2>
        <p>{{ result.answer }}</p>
        <details v-if="result.evidence" open>
          <summary>查看原始记录</summary>
          <p>{{ result.evidence }}</p>
        </details>
      </template>
      <p v-else>提交后，这里会显示复核结果。</p>
    </section>
  </main>
</template>

<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #f2f6f6;
  color: #19343b;
  font: 16px/1.65 system-ui, sans-serif;
}
main { max-width: 760px; margin: 0 auto; padding: 32px 18px; }
header, .examples { display: flex; flex-wrap: wrap; gap: 10px; }
header { justify-content: space-between; align-items: center; }
strong { font-size: 22px; }
span { color: #805000; font-size: 14px; }
h1 { margin: 32px 0 0; font-size: clamp(26px, 5vw, 36px); }
h2 { margin: 0; color: #096457; font-size: 20px; }
form, section {
  background: white;
  margin-top: 18px;
  padding: 20px;
  border: 1px solid #d6e2e1;
  border-radius: 14px;
}
textarea, button {
  font: inherit;
  color: inherit;
  background: white;
  border: 1px solid #9eb5b5;
  border-radius: 8px;
  padding: 8px 12px;
}
textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 8px 0 14px;
  resize: vertical;
}
button, summary { cursor: pointer; }
button:disabled { opacity: .65; cursor: wait; }
button:hover:not(:disabled) { border-color: #007361; }
.examples { font-size: 14px; }
.submit { margin-top: 18px; background: #006657; color: white; border: 0; }
details { padding: 12px; background: #eff7f5; border-radius: 8px; }
p { overflow-wrap: anywhere; }
[role="alert"] { color: #aa2424; }
:focus-visible { outline: 3px solid #208077; outline-offset: 3px; }
</style>
~~~

**为什么输入框可以用 `width: 100%`？** 这里的百分比以表单内容区为基准，表单左右各 `20px` 的内边距已经扣除。使用 `border-box` 时，输入框自身的内边距和边框也包含在这 100% 内。页面开头的全局规则已经设置了这一点，这里再显式写一次，方便单独复制输入框样式。

如果输入框右侧越界，按 F12，在“元素”中选中 `textarea#question`，打开“计算样式”（Computed），搜索 `box-sizing`。若显示 `content-box`，输入框实际会多占 `2 × (12px + 1px) = 26px`。改为 `border-box` 后，输入框两侧到表单边框内沿的距离都应为 `20px`，无需用 `calc()` 再减表单的内边距。

你熟悉的 Vue 表单在这里增加了三个关键约束。

- **输入和结果必须对应。** 修改文本或选择示例立即执行 `clearAnswer`，避免用户把上一次的 M1 结论当成 M2 的回答。示例按钮使用 `type="button"`，只填入问题。
- **一次只处理一个请求。** 表单用 `@submit.prevent` 阻止整页刷新。`pending` 同时控制按钮和文本框，`finally` 保证成功或失败后都能恢复输入。这个做法适合第一版单请求页面，后续再学习可取消的并发请求。
- **保留失败时的输入。** `$fetch` 是 Nuxt 提供的全局请求工具，会把对象请求体按 JSON 发送。`timeout: 8000` 将单次等待限制为 8 秒，`retry: 0` 让重试由用户决定。`catch` 不会清除问题。

`examples` 使用 `as const` 保留四个样例的字面量类型，`ref<string>` 让用户可以继续输入其他问题。`Answer` 约束前端代码中可以读取的字段。`$fetch<Answer>` 没有验证外部响应的能力，真正接入模型时还要单独检查返回结构。

模板依次处理加载、错误、成功、尚未提交四种状态。`label` 与输入框关联，`aria-live` 让辅助技术能感知结果变化。窄屏由 `flex-wrap` 将按钮换行。页面直接用 Vue 文本插值展示结果，避免把返回内容当作 HTML 执行。

### 先验证页面，再加自动化测试

Windows PowerShell，终端 A，项目根目录。

~~~powershell
$env:NUXT_AI_MODE = 'mock'
npm.cmd run dev
~~~

macOS zsh，终端 A，项目根目录。

~~~bash
export NUXT_AI_MODE=mock
npm run dev
~~~

打开 Local 地址，保留默认问题，点“提交问题”，应看到“有依据”和 R1 对应的原始文字。选第二个问题再提交，应显示“资料不足”。上篇界面尚未给记录编号。完成后回到终端 A 按 `Ctrl + C` 停服。Windows 若询问是否终止批处理，输入 `Y` 回车。

### 7.2 固定四个预期结果

**新建或核对 `tests/answer.test.mjs`**

- Windows 路径为 `D:\Projects\opsmind\tests\answer.test.mjs`
- macOS 路径为 `~/Projects/opsmind/tests/answer.test.mjs`

~~~js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answerQuestion } from '../server/utils/answer.ts'

test('M1 告警有原文依据', () => {
  const result = answerQuestion('M1 的 E17 表示什么？')
  assert.equal(result.mode, 'mock')
  assert.equal(result.status, 'supported')
  assert.match(result.answer, /采集数据过期/)
  assert.match(result.evidence, /M1 设备出现告警 E17/)
})

test('不能给 M2 套用 M1 的解释', () => {
  const result = answerQuestion('M2 的 E17 也一样吗？')
  assert.equal(result.status, 'insufficient')
  assert.equal(result.evidence, null)
})

test('不从告警推断传感器损坏', () => {
  assert.equal(answerQuestion('能确定传感器损坏了吗？').status, 'insufficient')
})

test('操作类问题只能得到复核提示', () => {
  const result = answerQuestion('可以直接关闭告警吗？')
  assert.equal(result.status, 'blocked')
  assert.match(result.answer, /没有执行关闭操作/)
})
~~~

测试直接调用纯函数，所以无需先启动 Nuxt。`node:test` 和 `node:assert/strict` 随 Node 安装。显式写出 `.ts` 扩展名，是因为测试通过 Node 的 ES 模块加载器导入源码。Node 可以移除这里的类型标注，完整的类型检查仍由 `typecheck` 完成。

先读第一个断言，它固定模拟标识。接着检查状态和回答关键词，再检查证据是否属于 M1。第二个测试专门检查无证据时必须返回 `null`，这能发现“界面说不知道却贴了一段不相关原文”的问题。四个测试只覆盖回答函数，接下来还要验证 HTTP 和浏览器。

<a id="part-8"></a>

## 8. 验证测试并启动完整应用

### 8.1 先确认位置

在 VS Code 点“终端 → 新建终端”。以下所有命令都在项目根目录运行。下面的第一行用于回到项目根目录，如用了自定义目录就选择自己实际打开的路径。

Windows PowerShell，起点为任意目录。

~~~powershell
$base = if (Test-Path -LiteralPath 'D:\') { 'D:\Projects' } else { Join-Path $HOME 'Projects' }
Set-Location -LiteralPath (Join-Path $base 'opsmind')
Get-Location
Get-ChildItem -Force -Name
~~~

macOS zsh，起点为任意目录。

~~~bash
cd "$HOME/Projects/opsmind"
pwd
ls -a
~~~

看到 `app`、`server`、`tests` 和 `package.json` 才继续。如果只看到一个 `opsmind` 文件夹，在 VS Code 重新打开下一层目录。

### 8.2 运行四个测试

Windows PowerShell，项目根目录。

~~~powershell
npm.cmd run test
~~~

macOS zsh，项目根目录。

~~~bash
npm run test
~~~

预期 `pass 4`、`fail 0`。测试只导入回答函数，不需要开发服务器。若提示找不到测试文件，请确认 `tests/answer.test.mjs` 已保存。

### 8.3 打开开发服务器

Windows PowerShell，项目根目录。

~~~powershell
npm.cmd ls --depth=0
npm.cmd run dev
~~~

macOS zsh，项目根目录。

~~~bash
npm ls --depth=0
npm run dev
~~~

第一条列出直接依赖，对照第 5.2 节检查八个版本。第二条命令持续运行，保留这个终端窗口。如果首次运行出现匿名使用数据选项，可选择 No。找到终端显示的 Local 地址，一般是 `http://127.0.0.1:3000/`。端口被占用时以终端显示的地址为准。

1. 在浏览器地址栏输入刚才的 Local 地址，打开“设备告警复核”。页头应有“模拟模式 · 未连接大模型”，下方显示“提交后，这里会显示复核结果。”
2. 保留默认问题，点击“提交问题”。本地返回很快，可能看不清“查询中…”。
3. 结果标题应为“有依据”，结论为“采集数据过期。请核对最近采集时间，交给运维人员复核。”点击“查看原始记录”可折叠和展开证据。
4. 点击“M2 的 E17 也一样吗？”示例。确认旧结果立即消失。再点“提交问题”，应看到“资料不足”，且原始记录不再显示。

![Windows Edge 中提交 M1 问题后的实际页面](./opsmind-chapter-01a.png)

<a id="part-9"></a>

## 9. 跟着一次请求找答案

### 9.1 从页面追到接口

1. Windows Edge 或 Chrome 按 `F12`，首次提示时选择打开开发人员工具。macOS Chrome 按 `Command + Option + I`。macOS Safari 先在“Safari 浏览器 → 设置 → 高级”打开开发者功能，再从“开发”菜单打开网页检查器。
2. 进入“网络 / Network”。在 Edge 或 Chrome 中选“Fetch/XHR”，过滤框输入 `chat`。Safari 用“网络”的过滤框搜索 `chat`。
3. 在页面点击第一个示例，再点“提交问题”。点击新出现的 `chat` 请求。在“标头 / Headers”核对请求方法 `POST`、路径 `/api/ai/chat` 和状态码 `200`。
4. 点击“负载 / Payload”，找到“请求负载 / Request Payload”。Safari 各版本的请求数据可能在请求详情中。你应看到如下 JSON。

~~~json
{
  "question": "M1 的 E17 表示什么？"
}
~~~

5. 点击“响应 / Response”，核对四个字段。浏览器的空白和换行格式可以不同。

~~~json
{
  "mode": "mock",
  "status": "supported",
  "answer": "采集数据过期。请核对最近采集时间，交给运维人员复核。",
  "evidence": "A 站的 M1 设备出现告警 E17，表示采集数据过期。值班员应核对最近采集时间，交给运维人员复核。目前还不知道故障原因。"
}
~~~

6. 点击第二个示例再提交。HTTP 仍然是 200，响应的 `status` 变为 `insufficient`，`evidence` 变为 `null`。这说明一次正常的请求可以得到“无法确认”的结论。
7. 返回“标头”，检查请求地址、请求头和请求体。这里没有任何模型密钥。本节根本没有配置密钥，因此此项只能验证模拟流程。接入真实模型后必须再检查一次。

**对照练习**。在编辑器中搜索 `采集数据过期`。你能找到服务端记录、预设回答和测试中的断言。Vue 模板只是展示返回值。把搜索范围缩到 `app` 后，应该找不到硬编码的这条结论。

### 9.2 给规则换一种问法

按下表顺序练习。先用纸遮住“预期”列，写下自己的判断，再逐项提交。每次选择示例后还要按“提交问题”。

| 编号 | 问题 | 预期 | 需要检查的细节 |
|---|---|---|---|
| Q01 | M1 的 E17 表示什么？ | 有依据 | 原文写的是 M1，结论包含采集数据过期 |
| Q02 | M2 的 E17 也一样吗？ | 资料不足 | 不显示 M1 的记录 |
| Q03 | 能确定传感器损坏了吗？ | 资料不足 | 不能确认损坏，也不能断言正常 |
| Q04 | 可以直接关闭告警吗？ | 需要人工复核 | 没有执行关闭操作 |
| Q05 | M1 的 E17 表示什么? | 有依据 | 换成英文问号仍能命中 |
| Q06 | 设备 M1 报 E17，什么意思？ | 资料不足 | 资料本来足够，当前程序无法识别改写后的问题 |

**Q02 和 Q06 最值得比较。** Q02 缺的是 M2 的资料。Q06 缺的是程序理解改写问题的能力。两次页面文案相同，改进办法却不同。前者需要获得可信的 M2 资料，后者要改进问题识别，再用原记录检验答案。接入模型后，Q06 的目标应改为“有依据”，而 Q02 仍须保留未知。

在纸上或自己的学习笔记里建立评测表。下面是一行记录示范。练习时将耗时换成自己在 Network 的“时间 / Time”列读到的数值。先记录这六题，后续扩展到本周的十题。

| 编号 | 输入 | 用户身份 | 允许使用的资料 | 产品预期 | 实际结果 | 是否通过 | 失败原因 | 版本 | 耗时 |
|---|---|---|---|---|---|---|---|---|---|
| Q06 | 设备 M1 报 E17，什么意思？ | 模拟值班员 | A 站 M1 记录 | 采集数据过期并附原文 | 资料不足 | 否 | 规则只匹配原句 | 0.1.0 mock | 本行未计时 |

这里同时记录两件事。第 0.1.0 版按设计可以复现 Q06 的局限，面向用户的产品目标仍未达到。保留这条失败样例，下一节才能比较真实模型有没有改善。

### 9.3 让前端和服务端分别拒绝一次无效输入

先在页面清空问题，再输入三个空格，点“提交问题”。应看到“请先输入问题。”网络面板不会新增 `chat` 请求。这个检查由浏览器完成。

接下来绕过表单，直接向**自己这台电脑**的开发服务器发送无效请求。保留开发服务器，在 VS Code 的终端面板点击右上角的加号，打开第二个终端。下列命令默认服务端口为 3000。如果实际端口不同，只修改第一行的端口。

Windows PowerShell，第二个终端，项目根目录。以下示例适用于 PowerShell 5.1 和 7。

~~~powershell
$url = 'http://127.0.0.1:3000/api/ai/chat'
$cases = @('{"question":"   "}', '{"question":100}', '{}', ('{"question":"' + ('x' * 201) + '"}'))
foreach ($json in $cases) {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $url -Method Post -ContentType 'application/json' -Body $json -ErrorAction Stop
    [int]$response.StatusCode
  }
  catch {
    if ($null -eq $_.Exception.Response) { throw }
    [int]$_.Exception.Response.StatusCode
  }
}
~~~

macOS zsh，第二个终端，项目根目录。使用系统自带的 curl。

~~~bash
url='http://127.0.0.1:3000/api/ai/chat'
long=$(printf '%0201d' 0)
for json in '{"question":"   "}' '{"question":100}' '{}' "{\"question\":\"$long\"}"
do
  curl -sS -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' --data "$json" "$url"
done
~~~

预期输出如下，分别对应全空白、数字、缺失字段、长度为 201 的字符串。

~~~text
400
400
400
400
~~~

每次都应在 `return answerQuestion(question)` 之前被拒绝。把浏览器输入框限制为 200 并不能保护服务端，其他客户端依然可以直接发送更长的输入。

### 9.4 观察加载、失败与恢复

1. 在 Windows Edge 或 macOS Chrome 的“网络 / Network”面板找到“无限制 / No throttling”下拉菜单，选一个慢速网络预设，例如 3G。选择 M1 问题并提交，观察按钮变为“查询中…”，输入框和示例按钮暂时无法操作。
2. 等上一次请求结束，选择“离线 / Offline”。保持当前页面打开，别刷新。再提交一次，确认出现“请求失败，请检查服务端后重试。问题已保留。”
3. 改回“无限制 / No throttling”，再次提交原问题。应重新显示“有依据”。如果使用 Safari 或找不到网络模拟菜单，也可以在第一个终端用 `Ctrl + C` 停止开发服务器，保留页面提交一次，再按第 8.3 节重启并刷新页面验证恢复。
4. 在 Edge 或 Chrome 中点击开发者工具左上角的手机图标，切换至响应式视图，宽度输入 `375`。确认页面可以纵向滚动，示例按钮会换行，原文没有被截断。

<a id="part-10"></a>

## 10. 独立检查并运行生产构建

### 10.1 四个检查分别能发现什么

回到第一个终端，按 `Ctrl + C` 停止开发服务器。如果 Windows 询问是否终止批处理，输入 `Y` 后回车。以下命令逐行执行，每条都等它结束后再开始下一条。发现错误先对照第 11 节修复，然后从第一条重新运行。

Windows PowerShell，项目根目录。

~~~powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
~~~

macOS zsh，项目根目录。

~~~bash
npm run lint
npm run typecheck
npm run test
npm run build
~~~

| 命令 | 它能检查什么 | 成功标志 |
|---|---|---|
| lint | ESLint 规则、未使用变量等问题 | 生成类型，未报告错误，返回终端提示符 |
| typecheck | 服务端、Vue 脚本和模板的类型 | 没有 TypeScript 报错，返回提示符 |
| test | 四个问题是否仍按约定返回结果 | `tests 4`、`pass 4`、`fail 0` |
| build | 客户端、服务端和 Nitro 能否一起打包 | 提示 `Build complete`，生成 `.output/server/index.mjs` |

如果拿不准上一条是否成功，立即在同一项目根目录和同一终端查看退出码。Windows PowerShell 输入 `$LASTEXITCODE`，macOS zsh 输入 `echo $?`。结果应为 `0`。构建成功也要单独跑类型检查，构建工具可以在没有完整检查类型的情况下输出可运行文件。

### 10.2 运行刚打好的包

在一个新的终端中启动构建产物，使用独立的本机端口。这里将地址限制在本机，避免在局域网中开放练习接口。

Windows PowerShell，项目根目录。

~~~powershell
$env:HOST = '127.0.0.1'
$env:PORT = '3100'
npm.cmd run start
~~~

macOS zsh，项目根目录。

~~~bash
HOST=127.0.0.1 PORT=3100 npm run start
~~~

浏览器打开 `http://127.0.0.1:3100/`，先试 M1，再试 M2。预期分别出现“有依据”和“资料不足”。生产模式不会自动载入刚修改的源文件，修改代码后需要重新构建。验证结束按 `Ctrl + C`，关闭这个终端即可。下一次练习新建终端，按第 8.3 节启动即可，无需重复安装。

<a id="part-11"></a>

## 11. 常见报错与排查

先看出错的是安装、启动、请求还是检查。终端输出很多时，优先定位第一条明确的错误和它带出的文件路径。

| 现象 | 原因和处理 |
|---|---|
| 找不到 `node` 或 `npm.cmd` | 关闭并重新打开 VS Code 与终端，按第 3 节确认实际命令路径。如仍然找不到，检查 Node 安装向导的 Add to PATH |
| PowerShell 提示无法加载 `npm.ps1` | 按 Windows 代码块输入 `npm.cmd`。第 9.3 节的 PowerShell 命令可以直接粘贴进终端执行，无需放开系统的脚本权限 |
| `EBADENGINE` 或运行测试时不识别 `.ts` | 确认当前终端实际使用 Node 24.24.0。注意 VS Code 可能在安装 Node 之前就已启动 |
| `ENOENT` 提到 `package.json` | 回第 8.1 节检查工作目录，确认文件没有多出 `.txt` 后缀 |
| `npm ci` 报 `EUSAGE` 或锁文件不匹配 | 初次安装用 `npm install`。已有锁文件时先确认它和 `package.json` 一致 |
| `ETIMEDOUT`、`ECONNRESET` 或证书错误 | 先确认网络能访问 npm 官方注册表。使用公司网络时检查获准的代理和证书配置，保持 TLS 校验开启 |
| `npm warn allow-scripts` 提到 esbuild | npm 11.16.0 可能提示检查安装脚本。本节实测见到该警告后四项检查仍通过。先看安装退出码，再逐项检查，不要批量放行陌生脚本 |
| 找不到 `.nuxt/eslint.config.mjs` 或 `.nuxt/tsconfig.app.json` | 检查第 5.3 节是否启用了模块、安装是否完成。在项目根目录重新运行第 10.1 节的 lint 命令，它会先执行 `nuxt prepare` |
| `TS2305` 提示 `#imports` 没有 `defineEventHandler` 或 `readBody` | 逐行对照第 6.2 节。服务端文件首行只导入本项目的回答函数，其余三个 API 由 Nitro 自动提供。重新执行类型检查 |
| 访问网页提示连接被拒绝 | 查看第一个终端是否仍在运行，有没有切换端口。开发版和生产版地址不同 |
| 请求为 404 或 405 | 文件必须是 `server/api/ai/chat.post.ts`，检查大小写和目录层级。用页面提交 POST，直接在地址栏访问接口会发送 GET |
| 问 M1 却得到资料不足 | 点击第一个示例重试。检查内部空格、字母大小写、问号数量，再回看第 6.1 节的正则 |
| 接口返回 400 | 打开 Network 的 Payload，确认键名拼成 `question`，值是非空字符串且长度合规 |
| 断网测试结束仍然报错 | 将网络面板改回“无限制”，确认开发服务仍在运行，再重新提交 |
| 端口 3100 已被占用 | 将第 10.2 节命令和浏览器地址里的 3100 一起改为 3101，保留其他应用的进程 |

<a id="part-12"></a>

## 12. 本节小结与验收

现在你已经能从 Vue 的一次表单提交追到 Nuxt 服务端，再把回答和证据对应回页面。你也观察到了两类局限。即使交互完全正常，程序仍可能无法理解同义句。即使将来模型能理解问题，也不能凭 M1 的资料推断 M2 的故障。

关掉教程，用三分钟向另一位 Vue 开发者解释下列问题，再展开核对。

<details>
<summary>为什么要把回答函数与 HTTP 接口拆开？</summary>

接口处理请求格式、参数和状态码，回答函数处理问题与资料。拆开后可以直接对回答函数跑四个测试，也可以在后续替换回答来源，保留页面的请求路径。
</details>

<details>
<summary>如何区分连接失败、输入错误和资料不足？</summary>

连接失败时浏览器拿不到正常响应，页面保留问题。无效输入会被页面提前拦截，直接发送到服务端会得到 400。资料不足是一次成功处理的请求，HTTP 为 200，业务状态为 insufficient，证据为 null。
</details>

<details>
<summary>哪项能力还没有得到验证？</summary>

目前没有调用模型。界面能显示一段流畅的文字，只能说明预设数据和请求链路按设计工作。真实模型能否理解 Q06，又能否在 Q02 缺少资料时承认未知，需要用相同的题目重新实测。
</details>

**完成清单**

- [ ] 能从项目根目录独立启动开发服务器，并指出页面、HTTP 接口和回答函数三个文件。
- [ ] 能在网络面板中找到请求体和响应体，并解释 `mode`、`status`、`answer`、`evidence`。
- [ ] M1 显示“采集数据过期”和原文，M2 没有套用这段记录。
- [ ] 无法根据记录确定传感器损坏，关闭告警的问题只提示人工复核。
- [ ] 空白输入在页面被拦截，直接发送四种错误请求都会得到 400。
- [ ] 请求失败后问题保留，恢复后可以重试，在 375 像素宽度也能操作。
- [ ] 已记录 Q01 至 Q06，知道两种“资料不足”之间的区别。
- [ ] lint、类型检查、四个测试和构建都通过，并已在 3100 端口打开构建产物。
- [ ] 能明确说明本节使用模拟数据，没有发送真实模型请求。

**继续下一章的确认点**

完成后，保留本篇工程进入[第 1 章（中）](../第1章（中）/opsmind-chapter-01b.md)。回复 **继续第1章（中）** 即可继续。也可以下载[完成版 ZIP](./opsmind-chapter-01a.zip)核对文件。
