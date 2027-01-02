# TypeScript 企业 Agent 与 FDE 周教程

每天做一个可观察的实验，保留一次失败和修复记录。从空目录手写，或从已有的[练习工程](../projects/opsmind/)开始，按周在同一份代码上继续。对照包供独立复现。选读材料来自 [TypeScript AI 开发课程](https://github.com/hqxczjx/ai-dev-course-ts)，各周已标明具体小节。

**学习目标**　前三个月一边投递企业 AI 应用、一边补齐服务端与交付经验。用[每周一项 FDE 练习](./agent-track.md#delivery)从模拟访谈走到验收。光储工单练审批写入，销售分析练独立行业的只读对账。第 4～6 个月衔接[Python、FastAPI 与企业流程](./fde/README.md)，不影响 90 天内的 Node 验收。

**第一次学 SQL**　打开[SQL 零基础实战](./sql/README.md)，从查 A 站设备练到三表联查和按站统计。38 个主例和 13 个分步示例都可以按编号独立运行，适合在第二周 D08 前开始。

## 怎样只用 Markdown 搭建工程

**手写路线**　从[第一天](./week-01/README.md#d01)的新目录开始，不必先下载 ZIP。每天只把标题为“写入”的完整代码块保存到对应路径。同一个路径出现多次时，后面的版本替换前面的版本。其余文件保留。示意载荷、命令和局部实验用于理解代码，不要追加到源码末尾。先跑本节的最小实验，再做周末验收。

**自动对照路线**　下面的可选工具只读取各周 Markdown 中的完整文件块，不读取 ZIP、旧工程或本地配置。用 Node 24，从仓库根目录运行。命令的最后一个参数须为尚不存在的目录，避免覆盖你的手写内容。每次生成的是一个独立副本。想从某周开头做起，填前一周的周次。

```powershell
node Tutorials/from-markdown.mjs 2 ./opsmind-w02
if ($LASTEXITCODE -ne 0) { throw '请先检查目录是否已存在' }
Set-Location ./opsmind-w02
npm ci
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败，请先检查网络或本地缓存' }
node --test tests/*.test.mjs
```

也可以把第一个参数换成 `D01` 或 `D08`，得到截至这一天已给出的完整文件。同一文件跨天讲解时以首次给出全文的日期为准。按当日实验验收。比如 D02 用 `npm test` 检查四条迁移用例，D03 扩展到 14 项。D64 先用答题模式，D68 才写齐参考答案。完整回归请选择周末版本。

如果手上只有 Markdown，按目录结构保存各周的 README.md。想用生成器可将下方源码另存为 `Tutorials/from-markdown.mjs`。不保留锁文件附录时按工具提示执行 `npm install`。依赖版本解释见[第一周](./week-01/README.md#d01)。[基础锁文件](./locks/base.md)和[数据库版锁文件](./locks/database.md)是 npm 生成的安装数据，不需要手抄。

<details>
<summary>可选工具的完整源码 · Tutorials/from-markdown.mjs</summary>

~~~js
// 从周教程的完整文件块生成一份独立工程。只写新目录，不执行教程代码。
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

const [, , target, out] = process.argv
const day = /^D\d{1,2}$/i.test(target) ? Number(target.slice(1)) : undefined
const week = day === undefined ? Number(target) : Math.ceil(day / 7)
if (!out || !Number.isInteger(week) || week < 1 || week > 13 || day > 90)
  throw new Error('用法：node Tutorials/from-markdown.mjs <周次 1～13 或 D01～D90> <不存在的新目录>')

const files = new Map()
for (let i = 1; i <= week; i++) {
  const name = 'week-' + String(i).padStart(2, '0')
  const md = (await readFile(new URL('./' + name + '/README.md', import.meta.url), 'utf8')).replaceAll('\r\n', '\n')
  const before = files.size
  let found = false
  for (const section of md.split(/(?=<a id="d\d+"><\/a>)/)) {
    const n = Number(section.match(/^<a id="d(\d+)"/)?.[1] ?? 0)
    if (day !== undefined && n > day) break
    for (const [, path, code] of section.matchAll(/^#### 写入 `([^`\n]+)`\n\n~~~[\w-]+\n([\s\S]*?)\n~~~$/gm)) {
      if (!path.split('/').every(s => /^[\w.-]+$/.test(s) && !/^\.+$/.test(s)))
        throw new Error('不合法的文件名 ' + path)
      files.set(path, code + '\n')
      found = true
    }
  }
  if (!found && (day === undefined || i < week)) throw new Error(name + ' 找不到完整源码，请核对教程版本')
  console.log(name, '新增', files.size - before, '累计', files.size)
}
if (!files.has('package.json')) throw new Error('缺少根 package.json')
// 带锁文件附录时使用课程验证过的依赖树。手写路线可交给 npm install 生成。
const manifests = [...files.keys()].filter(path => /(^|\/)package\.json$/.test(path))
for (const path of manifests) {
  const dir = dirname(path)
  const label = dir === '.' ? (week === 1 ? 'base' : 'database') : dir.split(/[\\/]/).at(-1)
  const source = new URL('./locks/' + label + '.md', import.meta.url)
  const raw = await readFile(source, 'utf8').catch((err) => {
    if (err.code === 'ENOENT') return ''
    throw err
  })
  if (!raw) continue
  const lock = raw.replaceAll('\r\n', '\n').match(/^~~~json\n([\s\S]*?)\n~~~$/m)?.[1]
  if (!lock || !JSON.parse(lock).packages?.['']) throw new Error('请检查 ' + label + '.md')
  files.set(path.replace(/package\.json$/, 'package-lock.json'), lock + '\n')
}
const root = resolve(out)
await mkdir(root)
for (const [path, code] of files) {
  const file = join(root, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, code, { flag: 'wx' })
}
console.log('已生成', root, '。进入该目录运行', files.has('package-lock.json') ? 'npm ci' : 'npm install')
~~~

</details>

## 从 13 周正文重建最终版

已完成第一、二周练习的读者可以先按周往下学。想查看整条链路时，另开 PowerShell 7，从仓库根目录生成最终版。保留上面的周目录和全部[根依赖](./locks/database.md)、[PostgreSQL](./locks/pg.md)、[MCP](./locks/mcp.md)、[浏览器](./locks/browser.md)锁文件附录时，共得到 95 个文件。后三个实验各自在子目录安装依赖，根目录的验收不需要它们。

```powershell
node Tutorials/from-markdown.mjs 13 ./opsmind-final
if ($LASTEXITCODE -ne 0) { throw '创建失败，请检查教程路径或换一个新目录名' }
Set-Location ./opsmind-final
npm ci
if ($LASTEXITCODE -ne 0) { throw '安装失败，请核对 Node 24、锁文件和网络' }
node tests/restore.mjs
if ($LASTEXITCODE -ne 0) { throw '恢复中断，先定位第一条失败记录' }
node tests/recap.mjs 2027-03-31
```

先确认 `tests 96`、`pass 96` 和 `verified WO-701 null`，再打开本轮 `RESTORE PASS` 后面的目录，双击 `brief.html`，并打开 `sales.md` 核对全店变化 -300 元。想看动态页面，在同一工程运行 `npm run dev -- --port 3107`，打开 [问答首页](http://127.0.0.1:3107/) 或 [审批时间线](http://127.0.0.1:3107/timeline)。这条路径使用虚构样本和本地模拟，不需要模型密钥。

## 先选一条学习路线

- **从头手写**　按[第一周 D01](./week-01/README.md#d01)从空目录开始，按天修改同一份代码。单练某周时，可生成上一周的完成版作为起点。本周包是完成版，另放一个目录作对照。
- **先验证再拆解**　解压本周 ZIP，用 Node 24 和 PowerShell 7 进入含 package.json 的内层目录，执行下方命令。先跑通，再关掉答案重写一小段。单独复现最终成果可直接跳到[第十二周 D81](./week-12/README.md#d81)。
- **接续旧版**　保留自己的练习目录。第五周及以前的代码可以直接继续。已学到第六周以后，按 [D38～40](./week-06/README.md#sales)补齐销售实验的五个文件，再按进度对照 D57 的岗位统计、D80～81 的交接和 D85 的复盘模板。另存旧快照和个人笔记，避免覆盖。历史投递标签仍受支持。
- **临近面试**　先用[第九周离线页](./week-09/brief.html)讲清两个审批结果，再选[第十周一道题](./week-10/README.md#practice)独立作答。展示时标明实际完成和验证过的部分。

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败，先核对目录与 Node 版本' }
node --test tests/*.test.mjs
```

| 完成版周次 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 根测试累计用例 | 15 | 24 | 44 | 51 | 54 | 67 | 72 | 79 | 83 | 93 | 96 | 96 | 96 |

`npm test` 始终只跑第一周问答文件。上表按各周正文生成的完成版、关闭第十周答题模式的结果统计。命令行演示、HTTP 探针、浏览器、独立 PostgreSQL 和 MCP 有各自的验证入口。在线模型练习需自行配置，仅在明确选择时执行。

## 两个案例的四个入口

1. 第一周是浏览器问答，M1、M2 为虚构设备，R1 是问答证据。Nuxt 同时承载 Vue 页面和服务端接口。
2. 第二至六周主要从终端调服务函数，练习设备换成 INV-001，701 是告警编号，PV-A-v2-E17 是手册引用，WO-701 是工单号。PGlite 在本机进程里运行练习库，每次重新启动脚本都会重建数据。
3. [第六周 D38～40](./week-06/README.md#sales) 复用工具协议，按租户查询零售实收。`node tests/sales.mjs` 生成 `reports/sales.md`。用 `node --test tests/sales.test.mjs` 复查八种情况。
4. 第七周起可以看浏览器审批回放，交互式建单仍在[第四周终端演示](./week-04/README.md#d26)。第八周另有离线评测，题号 Q03 与告警编号无关。

## 逐周目录

| 周次 | 动手任务 | 可独立复现的成果 |
|---|---|---|
| [第 1 周 · D01～07](./week-01/README.md) | 模型问答、证据校验、取消与乱序 | [Nuxt 问答页面和十题回归](./week-01/week-01.zip) |
| [第 2 周 · D08～14](./week-02/README.md) | SQL、站点权限、工具调用与回填 | [光伏练习库和离线 Agent](./week-02/week-02.zip) |
| [第 3 周 · D15～21](./week-03/README.md) | 工具协议、超时与取消、手册检索和证据核验 | [双工具 Agent 与十题评测](./week-03/week-03.zip) |
| [第 4 周 · D22～28](./week-04/README.md) | 人工确认、版本冲突、事务回滚与断网重放 | [交互式工单审批与测试](./week-04/week-04.zip) |
| [第 5 周 · D29～35](./week-05/README.md) | 本机生产构建、双会话确认、MCP 选修 | [交付检查与独立实验](./week-05/week-05.zip) |
| [第 6 周 · D36～42](./week-06/README.md) | 总超时、日报、游标、索引与[跨行业迁移](./week-06/README.md#sales) | [请求预算、SQL 与零售实收](./week-06/week-06.zip) |
| [第 7 周 · D43～49](./week-07/README.md) | 事件去重、断线续接、切站撤权和长列表 | [Vue 时间线与浏览器测试](./week-07/week-07.zip) |
| [第 8 周 · D50～56](./week-08/README.md) | 逐题对照、异常归因、留出评测与日志检查 | [评测脚本与两套题集](./week-08/week-08.zip) |
| [第 9 周 · D57～63](./week-09/README.md) | 双案例演示、岗位职责分组与机会跟进 | [演示和统计脚本](./week-09/week-09.zip) · [审批快照](./week-09/brief.html) · [销售核对单](./week-09/sales.md) |
| [第 10 周 · D64～70](./week-10/README.md) | 工具循环、未处理告警 SQL、竞态和人工接管 | [限时答题区与参考实现](./week-10/week-10.zip) |
| [第 11 周 · D71～77](./week-11/README.md) | 终面、研发与面客比例、出差、薪资与异地成本 | [匿名条件比较](./week-11/week-11.zip) |
| [第 12 周 · D78～84](./week-12/README.md) | 空目录安装、恢复演练、交接与隐私 | [交接说明和复现脚本](./week-12/week-12.zip) |
| [第 13 周 · D85～90](./week-13/README.md) | 证据归档、到岗目标或新一轮求职 | [完整工程和复盘表](./week-13/week-13.zip) → [入职后集成练习](./fde/README.md) |

[13 周选读与验收](./agent-track.md) · [90 天逐日安排](../ai-learning-roadmap-2027.md) · [面试复盘](../ai-learning-roadmap-2027.md#review)

## 除了根测试，哪些实验要单独运行

第一周运行 `npm run dev`，第二周另外执行 `node tests/sql.mjs` 和 `node --test tests/agent.test.mjs`。第三、四周执行 `node --test tests/*.test.mjs` 跑累计测试，再分别运行 `node tests/week3.mjs` 和 `node tests/week4.mjs`。默认用脚本模型，无需密钥。

第五、六周继续用 `node --test tests/*.test.mjs`。另见[本机部署](./week-05/README.md#d31)、[独立 PostgreSQL 双会话实验](./week-05/README.md#d32)和[第六周验收命令](./week-06/README.md#d41)。

第七周按[启动与手动验收](./week-07/README.md#start7)打开时间线，浏览器测试的独立依赖见 [D47](./week-07/README.md#d47)。第八周运行 `node tests/week8.mjs` 生成离线报告，留出题等到 [D55](./week-08/README.md#d55) 再打开。

第九周按 [D57](./week-09/README.md#d57) 生成离线快照，个人求职记录放在工程外。第十周先看[答题区用法](./week-10/README.md#practice)，按天运行测试，最后再核对参考实现。

第十一周用 `node tests/terms.mjs` 核对样本。第十二、十三周按 [D81](./week-12/README.md#d81) 执行 `node tests/restore.mjs`。最后用 [D87](./week-13/README.md#d87) 的复盘表区分已验证的技能与下一步。
