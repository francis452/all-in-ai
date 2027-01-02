# 第 12 周｜换一台电脑，别人能复现你的项目吗？

**3 月 19～25 日 · D78～84**　[日历](../../ai-learning-roadmap-2027.md#week12) · [第十一周](../week-11/README.md) · [完整对照包](./week-12.zip) · [D81 验收](#d81) · [13 周目录](../README.md)

**本周交付练习**　[D80 · 交接与回退](#fde)　给两位验收人分别写出成功条件和停止条件。用当天复盘时段的 15～20 分钟，记录在工程外。

把自己放在接手人的位置。只拿到一份源码、一页说明，面试前还有十五分钟。先找到能独立打开的展示材料，再判断源码是不是确实能跑。两者分开验收。

| 日期 | 今天的实验 | 收工条件 |
|---|---|---|
| [D78](#d78) | 无网演示 | 只留一份 HTML 也能讲 |
| [D79](#d79) | 对照团队技术栈 | 一道题和一条反例 |
| [D80](#d80) | 写一页交接说明 | 陌生人能找到入口与边界 |
| [D81](#d81) | 空目录安装与恢复 | 新副本产生独立复现记录 |
| [D82](#d82) | 提一个可验收的小任务 | 写出验收人和退回办法 |
| [D83](#d83) | 归档与排序 | 三件有日期的事，半天机动 |
| [D84](#d84) | 休息 | 保留版本 |

前五天继续优先安排面试和求职。已到岗就以团队任务为准。代码练习使用个人电脑、虚构样本和独立目录。本周用到的离线展示页可以从第九周正文取得或从工程重新生成。

**练习起点**　沿用[上周工程](../week-11/README.md)。单练时，在课程仓库根目录运行 `node Tutorials/from-markdown.mjs 11 ./before-w12`，成功后进入 `before-w12`。有 `package-lock.json` 用 `npm ci`，无锁文件用 `npm install`。后续命令默认在练习工程根目录执行。

**本周主线**　沿用 D76 验证过的工程，D80 写交接单，D81 用脚本把测试、快照和报告连起来。交接单中的“解压”也适用于按 Markdown 生成的独立副本。没有新增依赖。

### 本周文件怎么接起来

按日期保存“写入”下的完整文件。同名文件整份替换，其余文件保留。命令和局部实验单独运行。

- [D80](#d80)　`HANDOFF.md`
- [D81](#d81)　`tests/restore.mjs`

<a id="d78"></a>

## D78 · 面试现场连不上网

### 概念 · 静态副本保存的是哪一刻

交互页面会发请求、解析事件并更新状态。离线页则把一次已完成执行的结果写成 HTML，打开时不再重算。假设你现在修改检索权重，旧页面上的分数会不会变？不会。要先运行评测和导出，再打开新文件。看见页面只能说明文件可读，无法由此判断新版本能否运行。

**只看示例**　直接保存[第九周的离线页](../week-09/brief.html)。若要展示自己的本轮结果，先按[第九周第一轮](../week-09/README.md#brief)运行 `node tests/snapshot.mjs`，成功后再运行 `node tests/brief.mjs`。后者会重算开发集，审批部分则读取已有快照。

把选定的 `brief.html` 单独复制到本机空目录。关闭 Nuxt 服务，在浏览器本地打开。用 90 秒回答三个问题，再用同事的视角指出画面上哪一行是证据。

1. 为什么同一个 E17 有不同解释？指出两个站点的设备和手册编号，说明按可见范围筛选。
2. 为什么 A 有工单、B 没有？指出复核结局，解释确认和驳回的区别。
3. 开发集两版都通过 19 题，改动有什么代价？分别用 Q03 和 Q11 说明。

把浏览器缩到窄窗口再看一遍。如果现场不能运行 Node，演示静态结果和已录制的操作，明确说明是此前生成的快照。若面试官要看交互，回到[第七周启动步骤](../week-07/README.md#start7)。离线打开 HTML 不要求安装依赖，源码首次安装可能需要网络。

**求职记录**　按机会逐行写“最近一轮日期、对方给出的反馈时间、本人下一步、最晚处理日期”。已过约定日的与仍在等待的分开。没有给日期就记待确认。自行决定是否跟进，练习脚本不会联系任何人。

<a id="d79"></a>

## D79 · 从目标团队最近的一次需求倒推练习

### 概念 · 区分传输、分帧和业务状态

`fetch` 读到的是字节块，边界可以落在汉字中间。解码器负责拼成字符，分帧器判断一条消息何时结束，状态机才知道第 3 条之前是否缺了第 2 条。NDJSON 以换行分隔 JSON 记录，SSE 用空行结束一组事件字段。迁移协议时前两层需要按格式调整，最后一层依然可以用相同的序号规则验收。

例如先收到一行完整事件，再收到半行。暂时无新数据时保留半行等下一个块。若连接此刻就结束，不能把残缺的尾巴当作完成信号。对照时间线测试，指出这两种情况从哪一步开始分叉。

用实际职位描述或面试官原话填空，“团队希望我能独立处理 ______，验收时会看 ______”。选择下表最接近的一行，先说预期，再打开测试。若尚未安装依赖，在工程根目录按周首说明安装即可。

| 需求 | 执行命令 | 反例 |
|---|---|---|
| SSE 或其他流式界面 | `node --test tests/timeline.test.mjs` | 中文跨块、缺号或半行截断。项目使用 NDJSON，要说明协议差异 |
| 零售数据 | `node --test tests/sales.test.mjs` | 追问前撤销权限，旧报表能否继续当本次结果？ |
| 工具与检索 | `node --test tests/manual.test.mjs` | 引用了旧版本，如何阻止回填错误答案 |
| Node 与业务一致性 | `node --test tests/workflow.test.mjs` | 审批后丢响应，重试能否查回同一单 |
| 评测与排障 | `node --test tests/compare.test.mjs` | 一版超时如何处理共同分母 |

**90 分钟分配**　15 分钟画输入和预期，30 分钟跑一次失败，在练习副本里只改一个条件，25 分钟还原并核对，20 分钟口述。例子是把第七周对缺号的预期从 paused 改成 done，解释为什么测试拒绝这个预期。不要把副本里的错误断言带进归档。

待入职时另核对联系人、到岗地址、日期、资料提交渠道和设备安排。未确定时用这段时间准备下一场技术面。

<a id="d80"></a>

## D80 · 交接说明限制在一页

### 概念 · 交接单是一份可以复验的约定

先区分接手人的输入。只有静态文件时，承诺能看结果。拿到完整工程和依赖时，才承诺能重算。把每项承诺配成“入口、预期、失败去向”三列。例如 A 站工单号用快照脚本核对，结果不同时先查样本和代码版本。没有记录版本就无法知道结果属于哪一轮。

下面的交接单会提到明天才写的 `tests/restore.mjs`。今天先保存文档，检查已有入口，等 D81 文件写完再完整演练。

先关掉教程，在空白文档写出启动、成功标志、失败排查和未验证项。再读下方样例。把版本、复现日期和待解决问题填在自己的副本里，样例保留通用说明。

#### 写入 `HANDOFF.md`

~~~markdown
# 企业 Agent 练习 · 交接单

**用途**　复现两个虚构站点的手册检索、双人审批、只读时间线与评测，另复核虚构零售报表。练习库每次新建。没有连接真实设备、生产账号或付费模型。

**入口**　在解压后的根目录用 Node 24 和 PowerShell 执行 `npm ci`，再执行 `node tests/restore.mjs`。安装需要网络或完整缓存。已有离线副本时直接打开同目录的 brief.html，不能在展示副本里运行源码命令。

| 要核对的事 | 入口和预期 |
|---|---|
| 销售 | node tests/sales.mjs 复算 sales.md。华东 -400、华南 +100、全店 -300 元。只能描述变化 |
| 审批 | tests/snapshot.mjs 重新计算 A 站 WO-701、B 站无工单 |
| 回放 | npm run dev -- --port 3107，访问 http://127.0.0.1:3107/timeline |
| 回归 | node --test tests/*.test.mjs，答题模式关闭 |
| 评测 | tests/brief.mjs 只用开发集。两版各通过 19/20，Q03 退步，Q11 改善 |
| 故障 | tests/interview.test.mjs 的 D68 覆盖服务超时、越权及等待时已建单 |

**试用决策（演练）**　值班主管核对重复确认，业务分析员核对月份与租户。任一越权、重复建单或对账不符即暂停演示，回到人工查单或原报表。研发按失败用例定位，复测后交对应负责人核验。真实账号和业务收益尚未验证。

**恢复**　停止本地服务，另解压一份同周源码，按入口重跑。保存原失败记录，核对样本与依赖锁文件。不要用重写快照来消除不一致。

**边界**　恢复脚本验证本地结果和静态导出。浏览器、独立 PostgreSQL、MCP、真实模型与生产登录另行验证。测试记录不代表线上指标。

**待接手人填写**　源码版本 ______　复现日期 ______　执行人 ______　未验证项 ______　下一步 ______
~~~

请自己扮演接手人，按说明走一次。假设你只能拿到演示文件夹，看见 `brief.html` 应能直接打开。假设你拿到了工程根目录，应该先确认 `package.json`、`package-lock.json` 和 `tests` 都在。如果接手人需要猜执行位置，就在交接单上补一行。

**边界问题**　如果快照测试通过，能否证明生产账号撤权后所有标签页都已清空？不能。打开[第七周的撤权实验](../week-07/README.md#d46)，找出流结束后需要再次验权的情况，把它作为交接风险保留。

<a id="fde"></a>

### FDE 交付练习 · 交接与回退

把交接单交给两位模拟用户。值班主管只核对重试后有没有多一张工单。零售分析员只核对月份、授权和总额。请各自说出发现异常后如何暂停、原流程在哪里、复测结果交给谁。

**过关**　请接手人仅凭交接单找到两份结果。D81 再从源码复算。若输出有误，先保留失败记录并退回旧流程，不要用历史报告代替本次复算。

<a id="d81"></a>

## D81 · 从干净目录复现，再故意拿错一份文件

### 概念 · 任何一步失败就停止发布

如果用分号连续执行几条命令，前一条失败后，后一条仍可能拿着昨天的报告继续导出。这里用 `execFileSync` 依次执行子进程，子进程失败时抛错，后面的复制逻辑就不会运行。`process.execPath` 复用当前 Node，`cwd` 固定工作目录。三分钟超时是每次子进程的上限。

为什么既列出必需文件又扫描目录？只扫描会漏掉被误删的整组测试，只写死清单会漏掉自己新增的测试。先检查最小集合，再跑实际集合。所有结果核对通过之后，用 `mkdtemp` 创建新目录，防止旧文件混入本轮。

#### 写入 `tests/restore.mjs`

~~~js
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const env = { ...process.env, NUXT_AI_MODE: 'mock', NUXT_AI_KEY: '', PRACTICE_10: '0' }
function run(...args) {
  execFileSync(process.execPath, args, {
    cwd: root, env, stdio: 'inherit', timeout: 180000,
  })
}

const tests = (await readdir(join(root, 'tests'))).filter(f => f.endsWith('.test.mjs')).sort()
const required = [
  'agent', 'answer', 'budget', 'compare', 'deadline', 'interview', 'jobs',
  'lookup', 'manual', 'provider', 'sales', 'terms', 'timeline', 'workflow',
]
for (const name of required)
  assert.ok(tests.includes(name + '.test.mjs'), 'MISSING_TEST: ' + name)
run('--test', ...tests.map(f => 'tests/' + f))
run('tests/snapshot.mjs')
run('tests/brief.mjs')
run('tests/sales.mjs')
const reports = join(root, 'reports')
const sales = await readFile(join(reports, 'sales.md'), 'utf8')
for (const item of ['华东 | 1200 | 950 | 800 | -400', '华南 | 600 | 650 | 700 | 100',
  '文具 | 900 | 650 | 500 | -400', '全店变化 -300 元']) assert.ok(sales.includes(item))
const html = await readFile(join(reports, 'brief.html'), 'utf8')
for (const word of ['WO-701', '已驳回，未建单', 'Q03', 'Q11', '19/20']) assert.ok(html.includes(word))
await mkdir(reports, { recursive: true })
const folder = await mkdtemp(join(reports, 'handoff-'))
await copyFile(join(reports, 'brief.html'), join(folder, 'brief.html'))
await writeFile(join(folder, 'sales.md'), sales)
await copyFile(join(root, 'HANDOFF.md'), join(folder, 'HANDOFF.md'))
const receipt = [
  '本地复现记录 · ' + new Date().toISOString(),
  'Node ' + process.version + ' · 脚本模型 · 参考实现',
  '通过的测试文件数 ' + tests.length + '，用例数量见本次终端输出。',
  '审批快照、销售报表和开发集已复算。浏览器、生产环境及外部模型未由此命令验证。',
]
await writeFile(join(folder, 'CHECK.txt'), receipt.join('\n') + '\n')
assert.deepEqual((await readdir(folder)).sort(), ['CHECK.txt', 'HANDOFF.md', 'brief.html', 'sales.md'])
console.log('RESTORE PASS', folder)
~~~

### 第一次，从源码生成展示副本

**先选一份源码**　以下三种方式任选其一。只有最后一种需要运行生成命令。

- **自己的改动**　把源码和锁文件另存到新目录，保留 `HANDOFF.md` 和 `tests/restore.mjs`。不复制依赖目录、环境变量文件、报告或构建产物。
- **本周 ZIP**　解压到新目录，进入 `opsmind-week-12`，直接从下方 `node --version` 开始。
- **课程正文**　在课程仓库根目录运行下面的命令。生成器只读教程正文，不会带上个人改动。

```powershell
node Tutorials/from-markdown.mjs 12 ./opsmind-week-12
if ($LASTEXITCODE -ne 0) { throw '生成失败，请检查目录是否已存在' }
Set-Location ./opsmind-week-12
```

接下来统一在**新工程根目录**用 PowerShell 和 Node 24 执行。若已有与工程匹配的 `package-lock.json`，直接沿用。复现课程版本却缺锁文件时，只把[数据库版锁文件](../locks/database.md)中 JSON 代码块的内容存为根目录的 `package-lock.json`。若只保存了周正文，以下命令会在没有锁文件时用 `npm install` 生成一份。请记录实际版本。

```powershell
node --version
npm --version
if (Test-Path -LiteralPath package-lock.json) {
  npm ci
} else {
  npm install
}
if ($LASTEXITCODE -ne 0) { throw '根依赖安装失败，请先检查网络和安装日志' }
node tests/restore.mjs
if ($LASTEXITCODE -ne 0) { throw '从终端首个失败用例开始排查' }
```

脚本用当前 Node 的绝对路径执行各步骤，在子进程里关闭答题模式和在线模型配置。先确认前十一周的 14 个必需测试文件都存在，缺一个就以 MISSING_TEST 停止。随后跑全部匹配的测试文件，再验证审批样本并重新评测，最后从指定文件创建新目录。输出 `RESTORE PASS` 才能使用这一次的结果。它不会把整棵工程打包。

拿下面五项和**同一次运行**的输出对照。即使末行出现 `RESTORE PASS`，也要检查有没有少跑或跳过用例。

| 检查哪一步 | 课程完成版的预期 | 不一致时先做什么 |
|---|---|---|
| 根测试 | `tests 96`、`pass 96`，失败、取消、跳过、待办均为 0 | 对照 14 个必需测试文件。文件还在也可能少了单条用例 |
| 审批 | `verified WO-701 null` | 单跑 `node tests/snapshot.mjs`，保留原快照 |
| 开发集 | `total: 20`、`a: 19`、`b: 19` | 单跑 `node tests/week8.mjs`，按题号查差异 |
| 零售 | `全店变化 -300 元`，华东文具 -400，华南 +100 | 单跑 `node tests/sales.mjs`，先检查租户、月份和支付状态 |
| 展示副本 | 末行 `RESTORE PASS` 给出的 `reports/handoff-随机后缀` 目录里只有 `HANDOFF.md`、`CHECK.txt`、`brief.html` 和 `sales.md` | 按本次输出的绝对路径打开，避免看错旧目录 |

`CHECK.txt` 里记录的是测试文件数，终端里的 `tests` 才是用例数。展示副本不能用于重新构建，另保留完整源码和锁文件。

### 第二次，模拟误拿旧快照

只在独立练习副本操作。把 `server/fixtures/replay.json` 另存到工程外，临时把其中的 `WO-701` 改成 `WO-999`。运行 `node tests/snapshot.mjs`，应出现比较失败。此时旧的展示目录可能仍在，不能当作新版本已通过。从备份或[第七周 D44](../week-07/README.md#d44)中的 `server/fixtures/replay.json` 完整代码块恢复，再执行 `node tests/restore.mjs`。核对新目录后缀与新的 CHECK 时间。直接重写预期会掩盖真正的差异。

| 卡点 | 最小检查 | 可恢复到哪里 |
|---|---|---|
| 找不到根包 | 确认当前目录下有 package.json 和 tests | 回到新工程目录定位根包 |
| 安装失败 | 检查 Node 主版本、依赖源与网络，完整缓存才可离线安装 | 暂用已验证的离线页 |
| 脚本结果不符 | 单跑首次失败的文件，检查题库、快照和代码是否同版 | 按 Markdown 重新生成到新目录复测 |
| 页面启动失败 | 核对占用的端口、终端错误和浏览器地址 | 保留静态展示并标明交互未测 |

### 第三次，独立检查构建

```powershell
npm run lint
npm run typecheck
npm run build
```

有 Edge 时按[第九周 D57 第二轮](../week-09/README.md#screens)的命令安装独立浏览器依赖并检查两种宽度。该段会根据锁文件选择 `npm ci` 或 `npm install`。要复测生产服务的交互，沿用[第七周 D47](../week-07/README.md#d47)。记录实际测试环境。空目录复现无法代表其他操作系统。

**求职检查**　把书面职责、薪资组成、试用期标准、地点和日期逐项与沟通记录对照。发现冲突时保留双方表述并列出具体问题，等对方澄清再更新状态。

<a id="d82"></a>

## D82 · 把“我可以做 Agent”改成能验收的一件事

### 概念 · 把权限变化当成状态变化

上一次获得授权只说明那个时刻允许读取。切回标签页后可先进入“核验中”，旧内容暂时不可见。只有新的核验结果与当前会话、站点、请求版本都匹配，才允许恢复显示。超时和明确拒绝都不能直接回到展示状态，前者可以提示重试，后者应清理缓存并提示重新进入。

用纸笔演算一次。甲页开始复核 A，用户切到 B，A 的成功响应随后才回来。若回调只检查 `ok` 就有可能把 A 的数据带回 B。给验收卡再加一条“切站后旧响应到达”，指明需要阻止哪一次界面更新。

先填四格，谁遇到了什么、最小改动、验收场景、失败怎么退回。下面是一张用于讨论的示例卡，交接单里要标为提案。

| 项目 | 示例 |
|---|---|
| 使用者和问题 | 值班员从另一个标签页回来时，旧站点摘要可能仍可见 |
| 改动范围 | 页面重新获得焦点时先隐藏旧内容，再核对会话，权限失效就清除状态 |
| 验收 | 两标签同站、另一页撤权、回到第一页。补测离线和正常会话两种情况 |
| 退出与回退 | 核对失败保持隐藏，提供重试或重新进入。由前端和权限服务负责人共同验收 |

有实际去向就把示例替换为团队允许你接手的问题。尚无合适结果时，把卡片用于简历和岗位匹配复查。给熟悉企业应用交付的同行准备一句具体请教，例如“这个岗位最近一个迭代，前端会参与工具接口设计和评测吗？”自己选择合适联系人，避免附带任何内部资料。

<a id="d83"></a>

## D83 · 半天，分开归档三类材料

### 概念 · 把一次演示追溯到源码

用同一个版本号把源码、执行记录和展示页关联起来。只有日期时，当天的两次修复可能无法区分。`CHECK.txt` 记录执行时间和 Node 版本，没有自动记录 Git 提交。手工把提交号或个人副本编号写入展示目录的交接单。若有未提交改动，单靠提交号恢复不出来，另存修改过的源码。

做一次反向查找。`restore.mjs` 只保留展示副本，里面没有逐题轨迹。回到本轮源码目录，按[第八周 D53](../week-08/README.md#d53) 的命令重新运行离线开发集。用输出的目录找到 `summary.md` 和 `traces.jsonl`，在 `tests/dev.mjs` 找出 Q03 的输入。跟踪 B 版的 `searchManual` 和 `decision` 两步，对照 `server/agent/manual.ts` 的 `retrieve` 和 `server/eval/decision.ts` 的 `simulate`，解释为什么查到了正确的段落却选择转人工。把这次复跑的目录和原展示版本一起记下。

**第 1 小时**　源码保留版本号、锁文件和自己的变更。演示保留已核对的四个文件和脱敏录像。个人笔记、真实招聘资料、面试复盘留在私人目录。检查展示目录的每个文件，确认没有私密内容后再考虑分享。

**第 2 小时**　挑一条失败复盘，按“输入、原预期、实际、最先出错的阶段、修复、未覆盖情况”六列写完。例如旧请求的 finally 提前关闭了新请求的加载状态，对照[第十周 D67](../week-10/README.md#d67) 重跑。

**第 3 小时**　让自己只看一页交接说明，重新打开离线页，一分钟讲出两个站点结局、一条错题与一个边界。

**第 4 小时**　给下周排三件最重要的事，每件包含动作、对象、日期与完成证据。入职材料确认、技术面补答、岗位跟进按实际状态取舍。留半天机动。

<a id="d84"></a>

## D84 · 休息

保留可恢复的版本与个人清单。[第十三周](../week-13/README.md)只剩六天，按实际到岗或求职状态选择路线。
