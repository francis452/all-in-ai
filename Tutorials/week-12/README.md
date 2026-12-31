# 第 12 周｜换一台电脑，别人能复现你的项目吗？

**3 月 19～25 日 · D78～84**　[日历](../../ai-learning-roadmap-2027.md#week12) · [第十一周](../week-11/README.md) · [完整对照包](./week-12.zip)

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

前五天继续优先安排面试和求职。已到岗就以团队任务为准。代码练习使用个人电脑、虚构样本和独立目录。直接解压本周包即可。沿用[第十一周包](../week-11/week-11.zip)时，在根目录新增 `HANDOFF.md` 和 `tests/restore.mjs`。没有新增依赖。

<a id="d78"></a>

## D78 · 面试现场连不上网

先把[第九周的离线页](../week-09/brief.html)保存到本机一个空目录。关闭 Nuxt 服务，在浏览器本地打开。用 90 秒回答三个问题，再用同事的视角指出画面上哪一行是证据。

1. 为什么同一个 E17 有不同解释？指出两个站点的设备和手册编号，说明按可见范围筛选。
2. 为什么 A 有工单、B 没有？指出复核结局，解释确认和驳回的区别。
3. 开发集两版都通过 19 题，改动有什么代价？分别用 Q03 和 Q11 说明。

把浏览器缩到窄窗口再看一遍。如果现场不能运行 Node，演示静态结果和已录制的操作，明确说明是此前生成的快照。若面试官要看交互，回到[第七周启动步骤](../week-07/README.md#start7)。离线打开 HTML 不要求安装依赖，源码首次安装可能需要网络。

**求职记录**　按机会逐行写“最近一轮日期、对方给出的反馈时间、本人下一步、最晚处理日期”。已过约定日的与仍在等待的分开。没有给日期就记待确认。自行决定是否跟进，练习脚本不会联系任何人。

<a id="d79"></a>

## D79 · 从目标团队最近的一次需求倒推练习

用实际职位描述或面试官原话填空，“团队希望我能独立处理 ______，验收时会看 ______”。选择下表最接近的一行，先说预期，再打开测试。若尚未安装依赖，先到 [D81](#d81) 完成安装。

| 需求 | 执行命令 | 反例 |
|---|---|---|
| SSE 或其他流式界面 | `node --test tests/timeline.test.mjs` | 中文跨块、缺号或半行截断。项目使用 NDJSON，要说明协议差异 |
| 工具与检索 | `node --test tests/manual.test.mjs` | 引用了旧版本，如何阻止回填错误答案 |
| Node 与业务一致性 | `node --test tests/workflow.test.mjs` | 审批后丢响应，重试能否查回同一单 |
| 评测与排障 | `node --test tests/compare.test.mjs` | 一版超时如何处理共同分母 |

**90 分钟分配**　15 分钟画输入和预期，30 分钟跑一次失败，在练习副本里只改一个条件，25 分钟还原并核对，20 分钟口述。例子是把第七周对缺号的预期从 paused 改成 done，解释为什么测试拒绝这个预期。不要把副本里的错误断言带进归档。

待入职时另核对联系人、到岗地址、日期、资料提交渠道和设备安排。未确定时用这段时间准备下一场技术面。

<a id="d80"></a>

## D80 · 交接说明限制在一页

先关掉教程，在空白文档写出启动、成功标志、失败排查和未验证项。再读下方样例。把版本、复现日期和待解决问题填在自己的副本里，样例保留通用说明。

<details>
<summary>对照代码 · HANDOFF.md</summary>

~~~markdown
# 告警复核练习 · 交接单

**用途**　复现两个虚构站点的手册检索、双人审批、只读时间线与评测。练习库每次新建。没有连接真实设备、生产账号或付费模型。

**入口**　在解压后的根目录用 Node 24 和 PowerShell 执行 `npm ci`，再执行 `node tests/restore.mjs`。安装需要网络或完整缓存。已有离线副本时直接打开同目录的 brief.html，不能在展示副本里运行源码命令。

| 要核对的事 | 入口和预期 |
|---|---|
| 审批 | tests/snapshot.mjs 重新计算 A 站 WO-701、B 站无工单 |
| 回放 | npm run dev -- --port 3107，访问 http://127.0.0.1:3107/timeline |
| 回归 | node --test tests/*.test.mjs，答题模式关闭 |
| 评测 | tests/brief.mjs 只用开发集。两版各通过 19/20，Q03 退步，Q11 改善 |
| 故障 | tests/interview.test.mjs 的 D68 覆盖服务超时、越权及等待时已建单 |

**恢复**　停止本地服务，另解压一份同周源码，按入口重跑。保存原失败记录，核对样本与依赖锁文件。不要用重写快照来消除不一致。

**边界**　恢复脚本验证本地结果和静态导出。浏览器、独立 PostgreSQL、MCP、真实模型与生产登录另行验证。测试记录不代表线上指标。

**待接手人填写**　源码版本 ______　复现日期 ______　执行人 ______　未验证项 ______　下一步 ______
~~~

</details>

请自己扮演接手人，按说明走一次。假设你只能拿到演示文件夹，看见 `brief.html` 应能直接打开。假设你拿到了工程根目录，应该先确认 `package.json`、`package-lock.json` 和 `tests` 都在。如果接手人需要猜执行位置，就在交接单上补一行。

**边界问题**　如果快照测试通过，能否证明生产账号撤权后所有标签页都已清空？不能。打开[第七周的撤权实验](../week-07/README.md#d46)，找出流结束后需要再次验权的情况，把它作为交接风险保留。

<a id="d81"></a>

## D81 · 从干净目录复现，再故意拿错一份文件

### 第一次，从源码生成展示副本

先把本周 ZIP 解压到**新的空目录**。不复制旧的依赖目录、环境变量文件或构建产物。进入 `opsmind-week-12`，用 PowerShell 和 Node 24 执行。后续命令默认位于同一目录。

```powershell
node --version
npm --version
Test-Path -LiteralPath package-lock.json
npm ci
if ($LASTEXITCODE -ne 0) { throw '安装失败，先检查 Node 版本、网络与锁文件' }
node tests/restore.mjs
if ($LASTEXITCODE -ne 0) { throw '从终端首个失败用例开始排查' }
```

脚本用当前 Node 的绝对路径执行各步骤，在子进程里关闭答题模式和在线模型配置。先确认前十一周的 13 个必需测试文件都存在，缺一个就以 MISSING_TEST 停止。随后跑全部匹配的测试文件，再验证审批样本并重新评测，最后从指定文件创建新目录。输出 `RESTORE PASS` 才能使用这一次的结果。它不会把整棵工程打包。

<details>
<summary>对照代码 · tests/restore.mjs</summary>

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
  'lookup', 'manual', 'provider', 'terms', 'timeline', 'workflow',
]
for (const name of required)
  assert.ok(tests.includes(name + '.test.mjs'), 'MISSING_TEST: ' + name)
run('--test', ...tests.map(f => 'tests/' + f))
run('tests/snapshot.mjs')
run('tests/brief.mjs')
const reports = join(root, 'reports')
const html = await readFile(join(reports, 'brief.html'), 'utf8')
for (const word of ['WO-701', '已驳回，未建单', 'Q03', 'Q11', '19/20']) assert.ok(html.includes(word))
await mkdir(reports, { recursive: true })
const folder = await mkdtemp(join(reports, 'handoff-'))
await copyFile(join(reports, 'brief.html'), join(folder, 'brief.html'))
await copyFile(join(root, 'HANDOFF.md'), join(folder, 'HANDOFF.md'))
const receipt = [
  '本地复现记录 · ' + new Date().toISOString(),
  'Node ' + process.version + ' · 脚本模型 · 参考实现',
  '通过的测试文件数 ' + tests.length + '，用例数量见本次终端输出。',
  '快照和开发集已复算。浏览器、生产环境及外部模型未由此命令验证。',
]
await writeFile(join(folder, 'CHECK.txt'), receipt.join('\n') + '\n')
assert.deepEqual((await readdir(folder)).sort(), ['CHECK.txt', 'HANDOFF.md', 'brief.html'])
console.log('RESTORE PASS', folder)
~~~

</details>

参考包预期 88 项通过，`verified WO-701 null`，开发集 20 题、两版各 19 题。末行给出以 `reports/handoff-随机后缀` 结尾的本机绝对路径。只应看到 `HANDOFF.md`、`CHECK.txt` 和 `brief.html`。CHECK 记录的是测试**文件**数，终端里的 tests 才是测试**用例**数。文件清单无法发现有人删掉文件里的单个用例，仍要核对参考版 tests 与 pass 均为 88，fail、skipped 和 todo 均为 0。仅展示这三个文件时无法修改源码，另保留完整 ZIP。

### 第二次，模拟误拿旧快照

只在独立练习副本操作。把 `server/fixtures/replay.json` 另存到工程外，临时把其中的 `WO-701` 改成 `WO-999`。运行 `node tests/snapshot.mjs`，应出现比较失败。此时旧的展示目录可能仍在，不能当作新版本已通过。用原 ZIP 中的同名文件恢复，再执行 `node tests/restore.mjs`。核对新目录后缀与新的 CHECK 时间。直接重写预期会掩盖真正的差异。

| 卡点 | 最小检查 | 可恢复到哪里 |
|---|---|---|
| 找不到根包 | 确认当前目录下有 package.json 和 tests | 退回解压目录定位根包 |
| 安装失败 | 检查 Node 主版本、依赖源与网络，完整缓存才可离线安装 | 暂用已验证的离线页 |
| 脚本结果不符 | 单跑首次失败的文件，检查题库、快照和代码是否同版 | 重解压原 ZIP 复测 |
| 页面启动失败 | 核对占用的端口、终端错误和浏览器地址 | 保留静态展示并标明交互未测 |

### 第三次，独立检查构建

```powershell
npm run lint
npm run typecheck
npm run build
```

有 Edge 时可另跑 `npm ci --prefix labs/browser --ignore-scripts` 和 `node labs/browser/brief.mjs`，核对两种宽度。要复测生产服务的交互，沿用[第七周 D47](../week-07/README.md#d47)。记录实际测试环境。空目录复现无法代表其他操作系统。

**求职检查**　把书面职责、薪资组成、试用期标准、地点和日期逐项与沟通记录对照。发现冲突时保留双方表述并列出具体问题，等对方澄清再更新状态。

<a id="d82"></a>

## D82 · 把“我可以做 Agent”改成能验收的一件事

先填四格，谁遇到了什么、最小改动、验收场景、失败怎么退回。下面是一张用于讨论的示例卡，交接单里要标为提案。

| 项目 | 示例 |
|---|---|
| 使用者和问题 | 值班员从另一个标签页回来时，旧站点摘要可能仍可见 |
| 改动范围 | 页面重新获得焦点时先隐藏旧内容，再核对会话，权限失效就清除状态 |
| 验收 | 两标签同站、另一页撤权、回到第一页。补测离线和正常会话两种情况 |
| 退出与回退 | 核对失败保持隐藏，提供重试或重新进入。由前端和权限服务负责人共同验收 |

有实际去向就把示例替换为团队允许你接手的问题。尚无合适结果时，把卡片用于简历和岗位匹配复查。给熟悉工业软件的同行准备一句具体请教，例如“这个岗位最近一个迭代，前端会参与工具接口设计和评测吗？”自己选择合适联系人，避免附带任何内部资料。

<a id="d83"></a>

## D83 · 半天，分开归档三类材料

**第 1 小时**　源码保留版本号、ZIP 和自己的变更。演示保留已核对的三个文件和脱敏录像。个人笔记、真实招聘资料、面试复盘留在私人目录。检查展示目录的每个文件，确认没有私密内容后再考虑分享。

**第 2 小时**　挑一条失败复盘，按“输入、原预期、实际、最先出错的阶段、修复、未覆盖情况”六列写完。例如旧请求的 finally 提前关闭了新请求的加载状态，对照[第十周 D67](../week-10/README.md#d67)重跑。

**第 3 小时**　让自己只看一页交接说明，重新打开离线页，一分钟讲出两个站点结局、一条错题与一个边界。

**第 4 小时**　给下周排三件最重要的事，每件包含动作、对象、日期与完成证据。入职材料确认、技术面补答、岗位跟进按实际状态取舍。留半天机动。

<a id="d84"></a>

## D84 · 休息

保留可恢复的版本与个人清单。[第十三周](../week-13/README.md)只剩六天，按实际到岗或求职状态选择路线。
