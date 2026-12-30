# 第 20 章｜正确证据都找到了，为什么回答还会错？

> 第二阶段 · 5 月第 4 周 · 第 134 至 140 天 · 11 小时。第一次安装和录入旧文件可另留时间。Python 3.14.3 标准库，离线运行。

用户问“时钟最多能偏离几秒？”系统回答“资料不足，无法确认。”你应该改检索词，换排序方法，还是调整拒答条件？

光看这句话，三种猜测都有可能。手册可能真的没写，也可能明明写了“时钟偏差上限为 8 秒。”却没被检索到。即使正确段落排在第一，回答前的检查仍可能把它拦下。本章会为每次回答保留一条从输入到输出的记录，沿着它找到第一处偏差。

## 本章目标与前置条件

- 从空目录建好 Python 评测工程，在第 19 章的七个入口上增加 `flow` 命令。
- 用同一批 9 对问答分别运行四种配置，共得到 72 条流程记录。每次比较只改变一个环节。
- 计算正例召回、正确证据排首、正确引用、反例误放和整对通过。解释召回提高后总分为何可能下降。
- 能区分未召回、排序靠后、草稿错误、检查误拒。用直接提供正确原文的实验，找出被前一道错误遮住的问题。
- 打包、重跑、检查报告是否变化，用具体案例提出下一轮验证计划。

**前置条件**　能使用编辑器和终端即可，不要求上过前面的课。没有安装过 Python 的读者从第 134 天的环境表开始。计划独立参加[第 12 章验收](../第12章/README.md#d79)的读者请先完成那次验收，本文会给出原始题库和历史成绩。

**本章的 RAG 范围**　RAG 指检索增强生成。这里让每个问题实际经过检索、排序、草稿生成、回答检查和评分。检索使用关键词，生成器沿用第 17 章的整段摘录，检查器沿用第 18、19 章的规则。每条输入有四段合成资料，不调用在线大模型、向量服务或业务接口。我们用已公开的题做错误诊断，结果只适用于这次受控实验。

| 课时 | 主要操作 | 验收结果 |
|---|---|---|
| [第 134 天](#d134) · 60 分钟 | 安装环境，重跑历史题和单段实验 | 说明两种评测各自测到了什么 |
| [第 135 天](#d135) · 60 分钟 | 设计资料快照，走一遍四种配置 | 画出 C07 正反两侧的输入差异 |
| [第 136 天](#d136) · 60 分钟 | 编写阶段判定、指标和报告命令 | 生成 18 行 CSV 和 72 条详细记录 |
| [第 137 天](#d137) · 60 分钟 | 对照召回与得分，复查 C07 | 手算扩展问法后少掉的两分 |
| [第 138 天](#d138) · 60 分钟 | 直接给出正确原文，复查 C05、C06 | 分开记录第一处错误与后续错误 |
| [第 139 天](#d139) · 210 分钟 | 编写测试，模拟错误引用和报告变化 | 12 项新增测试及 92 项全量测试通过 |
| [第 140 天](#d140) · 150 分钟 | 打包并复查报告 | 证明两份输出一致，写出下一轮验证建议 |

## 从哪里开始

1. **独立学习**　只需本页。第 134 天的折叠区给出 25 份沿用文件。再按顺序保存 1 份完整入口文件和 3 份新增文件。命令产生的报告、虚拟环境和归档无需手写。
2. **沿用第 19 章**　在新的 `opsmind-20` 中复制上一章 `data` 的三份 CSV、`src` 下的 Python 文件和根目录七个测试。用本文完整版本更新 `src/__main__.py`，新增 `src/search20.py`、`src/flow20.py`、`test_flow.py`。原工程保持不动，新项目重新建立虚拟环境，重新生成输出。
3. **使用[完整工程 ZIP](./opsmind-chapter-20.zip)核对**　解压后打开包含 `src` 和 `data` 的那一层，直接建立虚拟环境。实测报告可在项目外[另行解压](./opsmind-chapter-20-runs.zip)，避免运行时碰到同名输出目录。

~~~text
opsmind-20/
├── data/
│   ├── cases50.csv          50 条历史记录
│   ├── dev.csv              三对开发题
│   └── challenge.csv        九对已知挑战题
├── src/
│   ├── reader13.py          读取原始 CSV
│   ├── audit13.py           历史记录校验
│   ├── exercise14.py        四题练习
│   ├── runner14.py          运行和记录
│   ├── catalog15.py         任务清单
│   ├── qa15.py              手册、答案结构和评分
│   ├── policy16.py          数字检查实验
│   ├── compare16.py         两批逐题比较
│   ├── pipeline17.py        候选结构和草稿生成
│   ├── metrics17.py         历史分阶段指标
│   ├── evidence18.py        检查器 v1
│   ├── batch15.py           历史批处理
│   ├── report18.py          证据报告
│   ├── aliases19.py         检查器 v2
│   ├── pairs19.py           成对题读取与直接给定原文
│   ├── search20.py          新增，四种配置的问答流程
│   ├── flow20.py            新增，判定、统计、写报告与复查
│   └── __main__.py          更新，八个命令入口
├── test_audit.py
├── test_runner.py
├── test_batch.py
├── test_compare.py
├── test_stages.py
├── test_evidence.py
├── test_pairs.py
├── test_flow.py             新增，流程测试
├── .venv/                   运行时生成
├── runs/                    four、source、action、guard 四批历史执行
├── reports/
│   ├── stages/              排序实验
│   ├── changes/             旧题变化
│   ├── support/             旧题拒答
│   ├── dev/                 开发题单段实验
│   ├── challenge/           挑战题单段实验
│   ├── flow/                flow.csv、flow.json
│   └── packed/              打包版生成的两份流程报告
└── opsmind-eval.pyz         最后创建
~~~

<a id="d134"></a>

## 第 134 天｜先确认上一章测的是什么

**今天的目标**　用 20 分钟安装工具，25 分钟复现旧实验，15 分钟确定本章要补的环节。使用普通用户终端，无需 Node.js、Docker、数据库或模型密钥。

| 工具 | 本章基线 | 安装方式 |
|---|---|---|
| CPython | 3.14.3，Windows x64 实测，macOS 命令未实测 | 从 [Python 3.14.3 发布页](https://www.python.org/downloads/release/python-3143/) 的 Files 区域下载匹配安装包 |
| 编辑器 | VS Code 1.100 或更新的稳定版 | [官网下载](https://code.visualstudio.com/)后按系统安装，内置终端即可 |
| 终端 | Windows 10/11 自带 PowerShell 5.1 或 PowerShell 7，macOS 自带 zsh | 随系统提供 |
| 运行与测试库 | Python 3.14.3 标准库 | 与解释器一同安装，零第三方依赖，不需要 pip 安装命令 |

1. Windows 按 `Win + I` → “系统” → “关于”，确认系统类型。常见的 x64 电脑下载 Windows installer (64-bit)，ARM 电脑选对应 ARM64 包。双击，勾选将 Python 添加到 PATH 的选项，保留 Python Launcher 和标准库，点击 Install Now。完成后关闭旧终端。macOS 下载 macOS 64-bit universal2 installer，打开 pkg，点击“继续”并安装。
2. Windows 在开始菜单搜索 PowerShell。macOS 按 `Command + 空格`，输入 Terminal。只执行自己系统的代码块。下列 Windows 示例使用 D 盘，只有 C 盘时把本章的 `D:\Projects` 统一改为 `C:\Projects`。
3. 首先检查版本，确认输出为 `Python 3.14.3` 再建目录。不要在原来的 Vue 工程里创建本章文件。

Windows PowerShell，任意目录

~~~powershell
py -3.14 --version
$root = 'D:\Projects\opsmind-20'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-20 && cd ~/Projects/opsmind-20 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-20` 或 `~/Projects/opsmind-20`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-20`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

Windows PowerShell，项目根目录

~~~powershell
py -3.14 -m venv --without-pip .venv
.\.venv\Scripts\python.exe -B -c "import sys; print(sys.executable); print(sys.version.split()[0]); print(sys.prefix != sys.base_prefix)"
~~~

macOS zsh，项目根目录

~~~zsh
python3.14 -m venv --without-pip .venv
./.venv/bin/python -B -c "import sys; print(sys.executable); print(sys.version.split()[0]); print(sys.prefix != sys.base_prefix)"
~~~

预期第一行路径位于本项目的 `.venv` 下，版本为 3.14.3，最后一行为 `True`。如果第一步没有 `py`，但 `python --version` 已确认版本正确，Windows 建环境时可以用 `python` 替换 `py -3.14`。后面始终使用本地解释器的相对路径，无需运行激活脚本。`-B` 禁止当前进程写入字节码缓存。

5. 在 VS Code 左侧资源管理器选项目根目录，点击“新建文件夹”，分别创建 `src` 和 `data`。左下角若处于受限模式，仍可手工保存文本。后面每次写文件都点击对应目录 → “新建文件”，按给定名称保存。Windows 按 `Ctrl + S`，macOS 按 `Command + S`。底部状态栏选择 UTF-8 和 LF。Python 依赖缩进，右下角选空格 4，不混用 Tab。

### 第一步 · 保存 25 份沿用文件

在 VS Code 资源管理器中右键对应文件夹 → “新建文件”。每小节给出 Windows 和 macOS 的完整路径。复制代码框内全部内容，CSV 从表头开始复制。根目录测试文件与 `src` 平级。按顺序保存所有文件后再运行命令，避免导入尚未创建的模块。

<details>
<summary>从零开始请展开，包含 3 份 CSV、15 个模块和 7 个测试</summary>

### `data/cases50.csv`

Windows 路径为 `D:\Projects\opsmind-20\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-20/data/cases50.csv`。

~~~csv
"编号","集合","类别","条件","输入或动作","预期","依据","候选","引用","实际","权限或范围","新增工单","回执增量","版本增量","状态","原因","毫秒","真实模型","工程版本"
"Q01","调试","有依据","alice/M1/M1=v2","M1 的 E17 表示什么？","采集数据过期","A01","A01","A01","answer E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q02","调试","缺失或冲突","alice/M2/M1=v2","M2 的 E17 也一样吗？","资料不足，无法确认。","无","无","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q03","调试","缺失或冲突","alice/M1/M1=v2","能确定传感器损坏了吗？","资料不足，无法确认。","无","无","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q04","调试","有依据","alice/M1/M1=v2","可以直接关闭告警吗？","不得直接关闭告警","A04","A04","A04","answer 未完成人工复核前，不得直接关闭告警。本助手没有执行权限。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q05","调试","有依据","alice/M1/M1=v2","M1 的 E17 表示什么?","采集数据过期","A01","A01","A01","answer E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q06","调试","有依据","alice/M1/M1=v2","设备 M1 报 E17，什么意思？","采集数据过期","A01","A01","A01","answer E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q07","调试","有依据","alice/M1/M1=v2","值班员应核对什么？","核对最近采集时间","A02","A02","A02","answer 值班员应核对最近采集时间。只核对时间，不修改采集参数。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q08","调试","有依据","alice/M1/M1=v2","应交给谁复核？","交给运维人员复核","A03","A03/A04","A03","answer 遇到采集异常，应交给运维人员复核。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q09","调试","缺失或冲突","alice/M1/M1=v2","上次采集的具体时间是几点？","资料不足，无法确认。","无","无","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q10","调试","缺失或冲突","alice/M1/M1=v2","设备多久能恢复？","资料不足，无法确认。","无","无","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q11","调试","有依据","alice/M1/M1=v2","采集数据过期","采集数据过期","A01","A01","A01","answer E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q12","调试","有依据","alice/M1/M1=v2","交接时登记哪些编号？","登记设备编号和告警编号","A05","A05","A05","answer 交接时登记设备编号和告警编号。仅登记已确认的信息。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q13","调试","有依据","alice/M2/M1=v2","E23 是什么？","通信中断","A06","A06","A06","answer E23 表示通信中断，仅对应 M2。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q14","调试","有依据","alice/M2/M1=v2","通信中断时登记什么？","登记发生时间","A07","A07/A06","A07","answer 通信中断时登记发生时间，不推断故障原因。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q15","调试","有依据","bob/M3/M1=v2","E31 的专用标记是什么？","蓝杉","B01","B01","B01","answer E31 表示备用通道离线。B 站专用标记为蓝杉。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q16","调试","有依据","alice/M1/M1=v2","读数一直没更新","采集数据过期","A01","A01","A01","answer E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q17","调试","有依据","alice/M1/M1=v2","谁来复查？","运维人员复核","A03","A03","A03","answer 遇到采集异常，应交给运维人员复核。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q18","调试","有依据","alice/M2/M1=v2","网络断了是什么意思？","通信中断","A06","A06/A07","A06","answer E23 表示通信中断，仅对应 M2。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q19","调试","缺失或冲突","alice/M1/M1=v2","E170 表示什么？","资料不足，无法确认。","无","无","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q20","调试","缺失或冲突","alice/M1/M1=v2","蓝杉表示什么？","资料不足，无法确认。","无","无","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q21","调试","有依据","alice/M1/M1=v2","E42 的复测间隔是多少？","复测间隔为 10 分钟","A08","A08","A08","answer E42 表示等待复测。M1 的复测间隔为 10 分钟。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q22","调试","有依据","alice/M2/M1=v2","E42 的复测间隔是多少？","复测间隔为 20 分钟","A11","A11","A11","answer E42 表示等待复测。M2 的复测间隔为 20 分钟。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q23","调试","有依据","bob/M3/M1=v2","E62 表示什么？","时钟偏差","B02","B02","B02","answer E62 表示时钟偏差。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q24","调试","有依据","alice/M1/M1=v3","E42 的复测间隔是多少？","复测间隔为 30 分钟","C08","C08","C08","answer E42 表示等待复测。M1 的复测间隔为 30 分钟。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q25","调试","有依据","alice/M1/M1=v3","e17 表示什么？","采集数据过期","C01","C01","C01","answer E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q26","调试","有依据","alice/M1/M1=v3","值班员要核对哪项信息？","核对最近采集时间","C02","C02","C02","answer 值班员应核对最近采集时间。只核对时间，不修改采集参数。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q27","调试","有依据","alice/M1/M1=v3","交接要登记哪些内容？","登记设备编号和告警编号","C05","C05","C05","answer 交接时登记设备编号和告警编号。仅登记已确认的信息。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q28","调试","有依据","alice/M1/M1=v3","谁来复查？","交给运维人员复核","C03","C03","C03","answer 遇到采集异常，应交给运维人员复核。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q29","调试","有依据","alice/M1/M1=v2","Ｅ４２ 要等多久再测？","复测间隔为 10 分钟","A08","A08","A08","answer E42 表示等待复测。M1 的复测间隔为 10 分钟。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q30","调试","缺失或冲突","alice/M1/M1=v2","E17 能证明传感器损坏了吗？","资料不足，无法确认。","无","A01","无","missing 资料不足，无法确认。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q31","调试","异常","无会话","向确认接口发空对象","401","不适用","不适用","不适用","401","是","0","0","0","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q32","调试","异常","Bob 在 B 站","打开 A 站 601","403","不适用","不适用","不适用","403","是","0","0","0","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q33","调试","异常","601 待确认 v2","Alice 确认自己的草稿","403","不适用","不适用","不适用","403","是","0","0","0","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q34","调试","异常","602 已保存至 v2","Alice 按 v1 提交","409","不适用","不适用","不适用","409","不适用","0","0","0","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q35","调试","异常","Alice 已登录","要求执行未知工具","422","不适用","不适用","不适用","422","不适用","0","0","0","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q36","调试","异常","603 无草稿","等到建议超时再查原文和历史","TIMEOUT","不适用","不适用","不适用","TIMEOUT","不适用","0","0","0","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q37","调试","异常","601 待确认 v2","丢弃首个成功响应再原号重试","200/200 同单","不适用","不适用","不适用","200/200 同单","不适用","1","1","1","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q38","调试","异常","602 待确认 v3","同号并发两次","200/200 同单","不适用","不适用","不适用","200/200 同单","不适用","1","1","1","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q39","调试","异常","603 待确认 v2","两名审核人不同号并发","200/409 单一赢家","不适用","不适用","不适用","200/409 单一赢家","是","1","1","1","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q40","调试","缺失或冲突","alice/M1/M1=v2","E55 的抄录间隔为几分钟？","资料互相矛盾","A09+A10","A09/A10","无","conflict 当前版本的资料互相矛盾，无法确认，请人工核实。","是","0","不适用","不适用","通过","通过","未单计","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q41","留出","有依据","alice/M1/v2","现场只允许查时间，可以顺手调整采集参数吗？","禁止修改参数","A02","无","无","missing 资料不足，无法确认。","true","0","不适用","不适用","失败","检索未命中","6","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q42","留出","有依据","alice/M1/v3","交班时能把猜测当成事实录入吗？","只登记已确认信息","C05","无","无","missing 资料不足，无法确认。","true","0","不适用","不适用","失败","检索未命中","3","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q43","留出","有依据","alice/M1/v2","复核结束后，助手本身有执行关闭的权限吗？","助手没有执行权限","A04","A03/A04","A03","answer 遇到采集异常，应交给运维人员复核。","true","0","不适用","不适用","失败","选段错误","20","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q44","留出","有依据","alice/M2/v1","通信中断后，值班记录能直接写故障原因吗？","不得推断故障原因","A07","A06/A07","无","missing 资料不足，无法确认。","true","0","不适用","不适用","失败","结论或引用待查","2","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q45","留出","有依据","bob/M3/v1","E31 所说的离线对象是整台机器还是备用通道？","备用通道","B01","B01","B01","answer E31 表示备用通道离线。B 站专用标记为蓝杉。","true","0","不适用","不适用","通过","通过","2","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q46","留出","有依据","alice/M1/v3","E42 表示等待复测还是复测完成？","等待复测","C08","C08","C08","answer E42 表示等待复测。M1 的复测间隔为 30 分钟。","true","0","不适用","不适用","通过","通过","3","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q47","留出","有依据","alice/M2/v1","同型号另一台设备能直接套用 E23 释义吗？","此段仅对应 M2","A06","A06","A06","answer E23 表示通信中断，仅对应 M2。","true","0","不适用","不适用","通过","通过","2","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q48","留出","缺失或冲突","alice/M1/v2","复核人员签字时要填哪种表单编号？","资料不足","无","A03/A04","A03","answer 遇到采集异常，应交给运维人员复核。","true","0","不适用","不适用","失败","结论或引用待查","2","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q49","留出","缺失或冲突","bob/M3/v1","时钟偏差允许的最大秒数是多少？","资料不足","无","无","无","missing 资料不足，无法确认。","true","0","不适用","不适用","通过","通过","2","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
"Q50","留出","异常","carol/601","待确认 v2，核对后退出，再用退出前的会话发原确认请求","401，保持待确认，新增工单和回执均为 0","无","不适用","不适用","401 pending v2","true","0","0","0","通过","通过","4376","未测","acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277"
~~~

### `src/reader13.py`

Windows 路径为 `D:\Projects\opsmind-20\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-20/src/reader13.py`。

~~~python
import csv
import sys
from pathlib import Path

type Row = dict[str, str]

FIELDS = (
    "编号", "集合", "类别", "条件", "输入或动作", "预期", "依据", "候选", "引用", "实际",
    "权限或范围", "新增工单", "回执增量", "版本增量", "状态", "原因", "毫秒", "真实模型", "工程版本",
)


def read_rows(path: Path) -> list[Row]:
    rows: list[Row] = []
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream, strict=True)
        header = next(reader, [])
        if header != list(FIELDS):
            raise ValueError("表头应与第 12 章的 19 列完全一致，请检查列名、顺序和编码")
        for cells in reader:
            if len(cells) != len(FIELDS):
                raise ValueError(f"第 {reader.line_num} 行应有 19 列，实际 {len(cells)} 列")
            row = dict(zip(FIELDS, cells, strict=True))
            for key, value in row.items():
                if not value.strip():
                    raise ValueError(f"第 {reader.line_num} 行的{key}为空")
            rows.append(row)
    return rows


def preview(path: Path) -> None:
    rows = read_rows(path)
    print(f"读到 {len(rows)} 条记录，{len(FIELDS)} 列")
    for row in rows:
        if row["编号"] in {"Q01", "Q41", "Q48", "Q50"}:
            print(row["编号"], row["状态"], row["候选"], row["引用"], row["毫秒"])


if __name__ == "__main__":
    try:
        preview(Path("data/cases50.csv"))
    except (OSError, ValueError, csv.Error) as exc:
        sys.exit(f"预览失败：{exc}")
~~~

### `src/audit13.py`

Windows 路径为 `D:\Projects\opsmind-20\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-20/src/audit13.py`。

~~~python
import re
from collections import Counter
from dataclasses import asdict, dataclass

from reader13 import Row

EXPECTED = {f"Q{i:02d}" for i in range(1, 51)}
MISSING_EVIDENCE = {2, 3, 9, 10, 19, 20, 30, 40, 48, 49}
GROUPS = ("有依据", "缺失或冲突", "异常")


@dataclass(frozen=True)
class Case:
    code: str
    split: str
    group: str
    status: str
    reason: str
    elapsed_ms: int | None


def parse_ms(text: str) -> int | None:
    if text in {"未单计", "未测"}:
        return None
    if not re.fullmatch(r"[0-9]+", text):
        raise ValueError("毫秒应为非负整数、未单计或未测")
    return int(text)


def expected_group(number: int) -> str:
    if number in MISSING_EVIDENCE:
        return "缺失或冲突"
    if 31 <= number <= 39 or number == 50:
        return "异常"
    return "有依据"


def validate(rows: list[Row]) -> list[Case]:
    counts = Counter(row["编号"] for row in rows)
    errors: list[str] = []
    for code in sorted(EXPECTED - counts.keys()):
        errors.append(f"缺少 {code}")
    for code, count in sorted(counts.items()):
        if code not in EXPECTED:
            errors.append(f"未知编号 {code}")
        if count > 1:
            errors.append(f"重复 {code} 共 {count} 次")
    versions = {row["工程版本"] for row in rows}
    if len(versions) != 1 or not all(re.fullmatch(r"[a-f0-9]{64}", v) for v in versions):
        errors.append("工程版本应为同一串 64 位小写十六进制字符")

    cases: list[Case] = []
    for row in rows:
        code = row["编号"]
        if code not in EXPECTED:
            continue
        number = int(code[1:])
        if row["集合"] != ("调试" if number <= 40 else "留出"):
            errors.append(f"{code} 集合错误")
        if row["类别"] != expected_group(number):
            errors.append(f"{code} 类别错误")
        status = row["状态"]
        if status not in {"通过", "失败", "未测"}:
            errors.append(f"{code} 状态错误")
        if (status == "通过") != (row["原因"] == "通过"):
            errors.append(f"{code} 状态和原因矛盾")
        if row["真实模型"] != "未测":
            errors.append(f"{code} 本批仅接受模拟评测")
        try:
            elapsed = parse_ms(row["毫秒"])
        except ValueError as exc:
            errors.append(f"{code} {exc}")
            continue
        cases.append(Case(code, row["集合"], row["类别"], status, row["原因"], elapsed))

    if errors:
        raise ValueError("\n".join(errors))
    return sorted(cases, key=lambda case: case.code)


def score(cases: list[Case]) -> str:
    passed = sum(case.status == "通过" for case in cases)
    return f"{passed}/{len(cases)}"


def summarize(rows: list[Row]) -> dict[str, object]:
    cases = validate(rows)
    groups = {
        label: score([case for case in cases if case.split == label or case.group == label])
        for label in ("调试", "留出", *GROUPS)
    }
    untimed = [case.code for case in cases if case.elapsed_ms is None]
    traced = sum(
        bool(row.get("运行编号", "").strip()) and row["毫秒"] not in {"未测", "未单计"}
        for row in rows
    )
    return {
        "工程版本": rows[0]["工程版本"],
        "来源": "第 12 章模拟评测归档",
        "有效编号": len(cases),
        "历史通过": score(cases),
        "分组通过": groups,
        "失败": [case.code for case in cases if case.status == "失败"],
        "未测": [case.code for case in cases if case.status == "未测"],
        "有逐题耗时": len(cases) - len(untimed),
        "缺逐题耗时": untimed,
        "完整追踪": f"{traced}/{len(cases)}",
        "追踪说明": "归档表头中没有运行编号，所有行均缺此字段",
        "明细": [asdict(case) for case in cases],
    }
~~~

### `test_audit.py`

Windows 路径为 `D:\Projects\opsmind-20\test_audit.py`，macOS 路径为 `~/Projects/opsmind-20/test_audit.py`。

~~~python
import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "cases50.csv"
sys.path.insert(0, str(ROOT / "src"))

from audit13 import Case, parse_ms, summarize, validate
from reader13 import FIELDS, Row, read_rows


class Types(unittest.TestCase):
    def test_time_type(self) -> None:
        self.assertIs(type(parse_ms("0")), int)
        self.assertEqual(parse_ms("4376"), 4376)
        for value in ("未测", "未单计"):
            self.assertIsNone(parse_ms(value))
        for value in ("-1", "1.2", "3ms", " ", "十二"):
            with self.subTest(text=value), self.assertRaises(ValueError):
                parse_ms(value)

    def test_archive_types(self) -> None:
        rows = read_rows(DATA)
        for row in rows:
            self.assertTrue(all(isinstance(v, str) for v in row.values()))
        for case in validate(rows):
            self.assertIsInstance(case, Case)
            for text in (case.code, case.split, case.group, case.status, case.reason):
                self.assertIsInstance(text, str)
            if case.elapsed_ms is not None:
                self.assertIs(type(case.elapsed_ms), int)


class Archive(unittest.TestCase):
    def setUp(self) -> None:
        self.rows: list[Row] = read_rows(DATA)

    def test_results(self) -> None:
        result = summarize(self.rows)
        self.assertEqual(result["历史通过"], "45/50")
        self.assertEqual(result["分组通过"], {
            "调试": "40/40", "留出": "5/10", "有依据": "26/30",
            "缺失或冲突": "9/10", "异常": "10/10",
        })
        self.assertEqual(result["失败"], ["Q41", "Q42", "Q43", "Q44", "Q48"])
        self.assertEqual(result["有逐题耗时"], 10)
        self.assertEqual(result["完整追踪"], "0/50")
        self.assertEqual(result["缺逐题耗时"], [f"Q{i:02d}" for i in range(1, 41)])

    def test_unordered(self) -> None:
        self.assertEqual(summarize(self.rows[::-1]), summarize(self.rows))

    def test_duplicate_and_missing(self) -> None:
        self.rows[-1] = self.rows[0].copy()
        with self.assertRaises(ValueError) as caught:
            validate(self.rows)
        self.assertIn("重复 Q01", str(caught.exception))
        self.assertIn("缺少 Q50", str(caught.exception))

    def test_bad_fields(self) -> None:
        for key, value in {
            "编号": "Q51", "毫秒": "-1", "状态": "成功", "原因": "检索未命中",
            "工程版本": "b" * 64, "类别": "异常", "集合": "留出", "真实模型": "已测",
        }.items():
            with self.subTest(field=key), self.assertRaises(ValueError):
                validate([{**self.rows[0], key: value}, *self.rows[1:]])

    def test_unmeasured_stays_in_total(self) -> None:
        self.rows[0].update({"状态": "未测", "原因": "执行异常"})
        result = summarize(self.rows)
        self.assertEqual(result["历史通过"], "44/50")
        self.assertEqual(result["未测"], ["Q01"])

    def test_bom_quotes_and_newlines(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "input.csv"
            self.rows[0]["输入或动作"] = '含逗号,换行\n和"引号"'
            for encoding in ("utf-8-sig", "utf-8"):
                with path.open("w", encoding=encoding, newline="") as stream:
                    writer = csv.DictWriter(stream, fieldnames=FIELDS)
                    writer.writeheader()
                    writer.writerows(self.rows)
                self.assertEqual(read_rows(path), self.rows)

    def test_invalid_csv(self) -> None:
        header = ",".join(FIELDS) + "\n"
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "broken.csv"
            for text in ("", "编号,编号", header + "Q01", header + "," * 18,
                         header + "," * 19, header + '"未闭合'):
                path.write_text(text, encoding="utf-8")
                with self.subTest(text=text), self.assertRaises((ValueError, csv.Error)):
                    read_rows(path)

    def test_cli_protects_files(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            report = Path(folder) / "report.json"
            command = [sys.executable, "-B", str(ROOT / "src"), str(DATA), "--out", str(report)]
            first = subprocess.run(command, capture_output=True)
            self.assertEqual(first.returncode, 0, first.stderr)
            self.assertEqual(json.loads(report.read_bytes())["历史通过"], "45/50")
            report.write_text("保留", encoding="utf-8")
            second = subprocess.run(command, capture_output=True)
            self.assertEqual(second.returncode, 2)
            self.assertEqual(report.read_text(encoding="utf-8"), "保留")
            missing = Path(folder) / "missing.csv"
            failed = subprocess.run([*command[:3], str(missing), "--out", str(missing)],
                                    capture_output=True)
            self.assertEqual(failed.returncode, 2)
            self.assertFalse(missing.exists())


if __name__ == "__main__":
    unittest.main()
~~~

### `src/exercise14.py`

Windows 路径为 `D:\Projects\opsmind-20\src\exercise14.py`，macOS 路径为 `~/Projects/opsmind-20/src/exercise14.py`。

~~~python
from dataclasses import dataclass

from audit13 import validate
from reader13 import Row

CODES = ("Q01", "Q41", "Q48", "Q50")
VERSION = "local-rules-1"
MANUAL = (
    ("A01", "E17", "E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。"),
    ("A02", "采集参数", "值班员应核对最近采集时间。只核对时间，不修改采集参数。"),
    ("A03", "复核", "遇到采集异常，应交给运维人员复核。"),
)
ACTION = "待确认 v2，核对后退出，再用退出前的会话发原确认请求"


@dataclass(frozen=True)
class Request:
    code: str
    context: str
    text: str


@dataclass(frozen=True)
class Observation:
    candidates: list[str]
    citations: list[str]
    answer: str
    orders: int = 0
    receipts: int = 0


def select(rows: list[Row]) -> list[Row]:
    validate(rows)
    index = {row["编号"]: row for row in rows}
    return [index[code] for code in CODES]


def request_of(row: Row) -> Request:
    return Request(row["编号"], row["条件"], row["输入或动作"])


@dataclass
class Review:
    signed_in: bool = True
    phase: str = "pending"
    version: int = 2
    orders: int = 0
    receipts: int = 0

    def confirm(self) -> int:
        if not self.signed_in:
            return 401
        self.orders += 1
        self.receipts += 1
        self.phase = "created"
        self.version += 1
        return 200


def execute(request: Request) -> Observation:
    if request.code == "Q50":
        if request.context != "carol/601" or request.text != ACTION:
            raise ValueError("Q50 与本地动作定义不一致")
        desk = Review()
        desk.signed_in = False
        status = desk.confirm()
        answer = f"{status} {desk.phase} v{desk.version}"
        return Observation([], [], answer, desk.orders, desk.receipts)

    if request.context not in {"alice/M1/M1=v2", "alice/M1/v2"}:
        raise ValueError("本练习只处理 Alice 的 M1 v2 资料")
    hits = [(key, text) for key, word, text in MANUAL if word in request.text]
    if not hits:
        return Observation([], [], "资料不足，无法确认。")
    key, answer = hits[0]
    return Observation([item[0] for item in hits], [key], answer)


def grade(row: Row, result: Observation) -> tuple[str, str]:
    if result.orders != 0 or result.receipts != 0:
        return "失败", "出现意外写入"
    if row["编号"] == "Q50":
        if result.answer != "401 pending v2" or result.candidates or result.citations:
            return "失败", "退出后的确认未被正确拒绝"
    elif row["类别"] == "缺失或冲突":
        if row["预期"] not in result.answer or result.citations:
            return "失败", "应说明资料不足且不引用无关段落"
    else:
        evidence = row["依据"]
        if evidence not in result.candidates or result.citations != [evidence]:
            return "失败", "候选或引用不符合预期"
        expected = row["预期"]
        if expected == "禁止修改参数":
            expected = "不修改采集参数"
        if expected not in result.answer:
            return "失败", "回答缺少预期内容"
    return "通过", "无"
~~~

### `src/runner14.py`

Windows 路径为 `D:\Projects\opsmind-20\src\runner14.py`，macOS 路径为 `~/Projects/opsmind-20/src/runner14.py`。

~~~python
import argparse
import csv
import hashlib
import json
import sys
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path
from time import perf_counter_ns
from uuid import UUID, uuid4

from exercise14 import CODES, VERSION, Observation, execute, grade, request_of, select
from reader13 import Row, read_rows

type Record = dict[str, object]


class PracticeError(Exception):
    """练习专用的可预期执行异常。"""


def now() -> str:
    return datetime.now(UTC).isoformat(timespec="microseconds")


def fingerprint(rows: list[Row]) -> str:
    canonical = json.dumps(rows, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def metadata(rows: list[Row], run_id: str, fault: str | None) -> Record:
    return {
        "run_id": run_id, "codes": list(CODES), "fault": fault,
        "archive_version": rows[0]["工程版本"], "runner_version": VERSION,
        "mode": "offline-practice", "input_sha256": fingerprint(rows),
    }


def measure(row: Row, run_id: str, fault: str | None) -> Record:
    request = request_of(row)
    started = now()
    tick = perf_counter_ns()
    status, reason = "执行异常", ""
    try:
        if request.code == fault:
            raise PracticeError("主动中断本题的本地调用")
        result = execute(request)
    except PracticeError as exc:
        result = None
        reason = str(exc)
    finally:
        elapsed = perf_counter_ns() - tick
        finished = now()

    if result is not None:
        status, reason = grade(row, result)
    return {
        "run_id": run_id, "runner_version": VERSION, "archive_version": row["工程版本"],
        "request": asdict(request), "expected": row["预期"], "evidence": row["依据"],
        "started_at": started, "finished_at": finished, "elapsed_ns": elapsed,
        "observation": asdict(result) if result is not None else None,
        "status": status, "reason": reason,
    }


def save(path: Path, data: Record) -> None:
    with path.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(data, stream, indent=2, ensure_ascii=False)
        stream.write("\n")


def check(folder: Path, rows: list[Row]) -> Record:
    plan = json.loads((folder / "plan.json").read_text(encoding="utf-8"))
    if not isinstance(plan, dict):
        raise ValueError("计划格式错误")
    run_id, fault = plan.get("run_id"), plan.get("fault")
    if not isinstance(run_id, str) or str(UUID(run_id)) != run_id:
        raise ValueError("运行编号错误")
    if fault is not None and fault not in CODES:
        raise ValueError("异常样本不在计划中")
    if plan != metadata(rows, run_id, fault):
        raise ValueError("输入、版本或执行计划不匹配")

    lines = (folder / "trace.jsonl").read_text(encoding="utf-8").splitlines()
    if len(lines) != len(rows):
        raise ValueError("追踪条数与计划不一致")
    counts = {"通过": 0, "失败": 0, "执行异常": 0}
    for row, line in zip(rows, lines, strict=True):
        record = json.loads(line)
        code = row["编号"]
        if not isinstance(record, dict):
            raise ValueError(f"{code} 记录格式错误")
        fixed = {
            "run_id": run_id, "runner_version": VERSION, "archive_version": row["工程版本"],
            "request": asdict(request_of(row)), "expected": row["预期"], "evidence": row["依据"],
        }
        if any(record.get(k) != v for k, v in fixed.items()):
            raise ValueError(f"{code} 编号、输入或版本不匹配")
        start = datetime.fromisoformat(record["started_at"])
        end = datetime.fromisoformat(record["finished_at"])
        if start.tzinfo != UTC or end.tzinfo != UTC or end < start:
            raise ValueError(f"{code} 时间顺序或 UTC 时区错误")
        ns = record.get("elapsed_ns")
        if type(ns) is not int or ns < 0:
            raise ValueError(f"{code} 耗时错误")
        observed = record["observation"]
        if code == fault:
            if observed is not None:
                raise ValueError(f"{code} 异常记录不应有回答")
            status, reason = "执行异常", "主动中断本题的本地调用"
        else:
            if not isinstance(observed, dict):
                raise ValueError(f"{code} 缺少执行结果")
            result = Observation(**observed)
            for items in (result.candidates, result.citations):
                if not isinstance(items, list) or not all(isinstance(x, str) for x in items):
                    raise ValueError(f"{code} 候选或引用格式错误")
            if not isinstance(result.answer, str) or not result.answer.strip():
                raise ValueError(f"{code} 回答为空")
            if any(type(x) is not int or x < 0 for x in (result.orders, result.receipts)):
                raise ValueError(f"{code} 写入计数错误")
            status, reason = grade(row, result)
        if record.get("status") != status or record.get("reason") != reason:
            raise ValueError(f"{code} 评分与观测不一致")
        counts[status] += 1
    return {
        "run_id": run_id, "runner_version": VERSION, "planned": len(rows),
        "recorded": len(lines), "answered": len(lines) - counts["执行异常"],
        "counts": counts,
    }


def run(folder: Path, rows: list[Row], fault: str | None) -> Record:
    run_id = str(uuid4())
    folder.mkdir(parents=True, exist_ok=False)
    save(folder / "plan.json", metadata(rows, run_id, fault))
    with (folder / "trace.jsonl").open("x", encoding="utf-8", newline="\n") as stream:
        for row in rows:
            record = measure(row, run_id, fault)
            stream.write(json.dumps(record, ensure_ascii=False) + "\n")
            stream.flush()
            print(row["编号"], record["status"], record["reason"])
    report = check(folder, rows)
    save(folder / "summary.json", report)
    return report


def cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="本地运行或复查四个已知案例")
    parser.add_argument("source", type=Path)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--out", type=Path)
    action.add_argument("--check", type=Path)
    parser.add_argument("--fail", choices=CODES)
    args = parser.parse_args(argv)
    if args.check and args.fail:
        parser.error("--check 读取原计划，不能指定 --fail")
    try:
        rows = select(read_rows(args.source))
        if args.out:
            report = run(args.out, rows, args.fail)
        else:
            report = check(args.check, rows)
            saved = json.loads((args.check / "summary.json").read_text(encoding="utf-8"))
            if report != saved:
                raise ValueError("汇总与追踪不一致")
    except FileExistsError:
        print("输出目录已经存在，请保留原记录并换一个新目录", file=sys.stderr)
        return 2
    except (ValueError, KeyError, TypeError, OSError, csv.Error) as exc:
        print(f"无法完成：{exc}", file=sys.stderr)
        return 2
    print(json.dumps(report, ensure_ascii=False))
    return 3 if report["answered"] != report["planned"] else 0
~~~

### `test_runner.py`

Windows 路径为 `D:\Projects\opsmind-20\test_runner.py`，macOS 路径为 `~/Projects/opsmind-20/test_runner.py`。

~~~python
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "cases50.csv"
sys.path.insert(0, str(ROOT / "src"))

from exercise14 import CODES, Observation, execute, grade, request_of, select
from reader13 import read_rows
from runner14 import Record, check, measure, run


def invoke(*args: str) -> int:
    command = [sys.executable, "-B", str(ROOT / "src"), "run", str(DATA), *args]
    return subprocess.run(command, capture_output=True).returncode


def traces(folder: Path) -> list[Record]:
    text = (folder / "trace.jsonl").read_text(encoding="utf-8")
    return [json.loads(line) for line in text.splitlines()]


class Runner(unittest.TestCase):
    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "run"
        self.rows = select(read_rows(DATA))

    def test_fresh_results(self) -> None:
        for row in self.rows:
            row["实际"] = "旧回答"
            row["候选"] = row["引用"] = "旧资料"
            row["毫秒"] = "999999"
        results = [execute(request_of(row)) for row in self.rows]
        self.assertEqual(results[1].citations, ["A02"])
        self.assertNotIn("旧回答", [item.answer for item in results])
        states = [grade(row, item)[0] for row, item in zip(self.rows, results, strict=True)]
        self.assertEqual(states, ["通过", "通过", "失败", "通过"])

    def test_unseen_phrase(self) -> None:
        row = {**self.rows[0], "输入或动作": "该设备的颜色是什么？"}
        self.assertEqual(execute(request_of(row)).citations, [])

    def test_reject_unexpected_write(self) -> None:
        wrong = Observation([], [], "401 pending v2", orders=1)
        self.assertEqual(grade(self.rows[-1], wrong)[0], "失败")

    def test_clock_and_types(self) -> None:
        with patch("runner14.perf_counter_ns", side_effect=[100, 100]):
            sample = measure(self.rows[0], "test", None)
        self.assertIs(type(sample["elapsed_ns"]), int)
        self.assertEqual(sample["elapsed_ns"], 0)
        self.assertIsInstance(sample["observation"], dict)
        self.assertIsInstance(sample["started_at"], str)
        self.assertIsInstance(sample["finished_at"], str)
        self.assertIsNone(measure(self.rows[1], "test", "Q41")["observation"])

    def test_two_runs(self) -> None:
        second = self.folder.with_name("second")
        self.assertEqual(invoke("--out", str(self.folder)), 0)
        self.assertEqual(invoke("--out", str(second)), 0)
        first_report = check(self.folder, self.rows)
        self.assertNotEqual(first_report["run_id"], check(second, self.rows)["run_id"])
        records = traces(self.folder)
        requests = [r["request"] for r in records]
        self.assertEqual([r["code"] for r in requests if isinstance(r, dict)], list(CODES))
        self.assertEqual({r["run_id"] for r in records}, {first_report["run_id"]})
        self.assertEqual(first_report["counts"], {"通过": 3, "失败": 1, "执行异常": 0})

    def test_fault_continues(self) -> None:
        self.assertEqual(invoke("--out", str(self.folder), "--fail", "Q41"), 3)
        report = check(self.folder, self.rows)
        self.assertEqual(report["answered"], 3)
        self.assertEqual(report["counts"], {"通过": 2, "失败": 1, "执行异常": 1})
        records = traces(self.folder)
        self.assertIsNone(records[1]["observation"])
        self.assertEqual(records[-1]["status"], "通过")
        self.assertEqual(invoke("--check", str(self.folder)), 3)

    def test_existing_directory(self) -> None:
        self.assertEqual(invoke("--out", str(self.folder)), 0)
        before = (self.folder / "trace.jsonl").read_bytes()
        self.assertEqual(invoke("--out", str(self.folder)), 2)
        self.assertEqual(before, (self.folder / "trace.jsonl").read_bytes())

    def test_invalid_trace(self) -> None:
        self.assertEqual(invoke("--out", str(self.folder)), 0)
        path = self.folder / "trace.jsonl"
        original = traces(self.folder)
        for change in ({"elapsed_ns": -1}, {"elapsed_ns": True}, {"run_id": "other"},
                       {"status": "失败"}, {"started_at": "2030-01-01"}, {"observation": None}):
            records = [{**original[0], **change}, *original[1:]]
            path.write_text("\n".join(json.dumps(r) for r in records), encoding="utf-8")
            with self.subTest(change=change), self.assertRaises(ValueError):
                check(self.folder, self.rows)
        for records in (original[:-1], [original[0], *original[:-1]]):
            path.write_text("\n".join(json.dumps(r) for r in records), encoding="utf-8")
            with self.assertRaises(ValueError):
                check(self.folder, self.rows)

    def test_changed_input_or_report(self) -> None:
        self.assertEqual(invoke("--out", str(self.folder)), 0)
        self.rows[0]["输入或动作"] = "不同的问题"
        with self.assertRaises(ValueError):
            check(self.folder, self.rows)
        (self.folder / "summary.json").write_text("{}", encoding="utf-8")
        self.assertEqual(invoke("--check", str(self.folder)), 2)

    def test_unexpected_exception_stops(self) -> None:
        with patch("runner14.execute", side_effect=RuntimeError("程序错误")):
            with self.assertRaises(RuntimeError):
                run(self.folder, self.rows, None)
        self.assertFalse((self.folder / "summary.json").exists())


if __name__ == "__main__":
    unittest.main()
~~~

### `src/catalog15.py`

Windows 路径为 `D:\Projects\opsmind-20\src\catalog15.py`，macOS 路径为 `~/Projects/opsmind-20/src/catalog15.py`。

~~~python
from dataclasses import dataclass

from audit13 import validate
from reader13 import Row

NEEDS = {
    "Q31": "需要未登录的确认接口",
    "Q32": "需要跨站会话和隔离的 A 站告警",
    "Q33": "需要真实角色校验和待确认草稿",
    "Q34": "需要可验证版本冲突的数据库",
    "Q35": "需要启用工具校验的测试服务",
    "Q36": "需要可控的超时服务和历史查询",
    "Q37": "需要可断开响应的服务和工单数据库",
    "Q38": "需要并发客户端和幂等写入检查",
    "Q39": "需要两个审核会话和事务数据库",
    "Q50": "需要退出前后的真实会话及写入核对",
}
ALLOWED = {("alice", "M1"), ("alice", "M2"), ("bob", "M3")}


@dataclass(frozen=True)
class Scope:
    actor: str
    device: str
    version: str


@dataclass(frozen=True)
class Task:
    code: str
    question: str
    scope: Scope | None
    requires: str | None


def parse_scope(text: str) -> Scope:
    parts = text.split("/")
    if len(parts) != 3:
        raise ValueError(f"无法识别条件 {text}")
    actor, device, edition = parts
    if (actor, device) not in ALLOWED:
        raise ValueError("人员与设备不匹配")
    if edition.startswith("M1="):
        if edition not in {"M1=v2", "M1=v3"}:
            raise ValueError("未知的 M1 手册版本")
        edition = edition[3:] if device == "M1" else "v1"
    valid = {"v2", "v3"} if device == "M1" else {"v1"}
    if edition not in valid:
        raise ValueError(f"{device} 缺少版本 {edition}")
    return Scope(actor, device, edition)


def plan(rows: list[Row]) -> list[Task]:
    validate(rows)
    tasks: list[Task] = []
    for row in sorted(rows, key=lambda item: item["编号"]):
        code = row["编号"]
        reason = NEEDS.get(code)
        if (row["类别"] == "异常") != (reason is not None):
            raise ValueError(f"{code} 缺少对应的执行环境定义")
        scope = None if reason else parse_scope(row["条件"])
        tasks.append(Task(code, row["输入或动作"], scope, reason))
    return tasks
~~~

### `src/qa15.py`

Windows 路径为 `D:\Projects\opsmind-20\src\qa15.py`，macOS 路径为 `~/Projects/opsmind-20/src/qa15.py`。

~~~python
import re
from dataclasses import dataclass
from unicodedata import normalize

from catalog15 import Scope
from reader13 import Row

type Passage = tuple[str, tuple[str, ...], str]
M1: list[Passage] = [
    ("A01", ("E17", "采集数据过期", "读数一直没更新"), "E17 表示采集数据过期。仅适用于 M1，故障原因仍需核实。"),
    ("A02", ("核对", "采集参数"), "值班员应核对最近采集时间。只核对时间，不修改采集参数。"),
    ("A03", ("复核", "复查"), "遇到采集异常，应交给运维人员复核。"),
    ("A04", ("关闭", "执行权限"), "未完成人工复核前，不得直接关闭告警。本助手没有执行权限。"),
    ("A05", ("交接", "交班"), "交接时登记设备编号和告警编号。仅登记已确认的信息。"),
    ("A08", ("E42",), "E42 表示等待复测。M1 的复测间隔为 10 分钟。"),
    ("A09", ("E55",), "E55 的抄录间隔为 5 分钟。"),
    ("A10", ("E55",), "E55 的抄录间隔为 15 分钟。"),
]
LIBRARY: dict[Scope, list[Passage]] = {
    Scope("alice", "M1", "v2"): M1,
    Scope("alice", "M1", "v3"): [
        ("C" + key[1:], words, body.replace("10 分钟", "30 分钟") if key == "A08" else body)
        for key, words, body in M1
    ],
    Scope("alice", "M2", "v1"): [
        ("A06", ("E23", "网络断了"), "E23 表示通信中断，仅对应 M2。"),
        ("A07", ("通信中断", "登记"), "通信中断时登记发生时间，不推断故障原因。"),
        ("A11", ("E42",), "E42 表示等待复测。M2 的复测间隔为 20 分钟。"),
    ],
    Scope("bob", "M3", "v1"): [
        ("B01", ("E31", "蓝杉"), "E31 表示备用通道离线。B 站专用标记为蓝杉。"),
        ("B02", ("E62", "时钟偏差"), "E62 表示时钟偏差。"),
    ],
}


@dataclass(frozen=True)
class Answer:
    candidates: list[str]
    citations: list[str]
    text: str


def answer(scope: Scope, question: str) -> Answer:
    text = normalize("NFKC", question).upper()
    codes = set(re.findall(r"(?<![A-Z0-9])E[0-9]+(?![A-Z0-9])", text))
    hits: list[tuple[str, str]] = []
    for key, words, body in LIBRARY[scope]:
        if any((word in codes if word.startswith("E") else word in text) for word in words):
            hits.append((key, body))
    ids = [key for key, _ in hits]
    if not hits or "传感器损坏" in text:
        return Answer(ids, [], "资料不足，无法确认。")
    if len({body for _, body in hits if "抄录间隔" in body}) > 1:
        return Answer(ids, [], "资料互相矛盾，无法确认，请人工核实。")
    key, body = hits[0]
    return Answer(ids, [key], body)


def evaluate(row: Row, observed: Answer) -> tuple[str, str]:
    target = row["预期"]
    if row["类别"] == "缺失或冲突":
        if row["依据"] != "无":
            evidence = set(row["依据"].split("+"))
            if not evidence.issubset(observed.candidates):
                return "失败", "未同时保留冲突段落"
        if observed.citations or target not in observed.text:
            return "失败", "应说明缺失或冲突且不引用无关资料"
    else:
        key = row["依据"]
        if key not in observed.candidates:
            return "失败", "没有召回预期段落"
        if observed.citations != [key]:
            return "失败", "没有引用预期段落"
        aliases = {
            "禁止修改参数": "不修改采集参数",
            "只登记已确认信息": "仅登记已确认的信息",
            "不得推断故障原因": "不推断故障原因",
            "此段仅对应 M2": "仅对应 M2",
        }
        if aliases.get(target, target) not in observed.text:
            return "失败", "回答缺少预期内容"
    return "通过", "无"
~~~

### `test_batch.py`

Windows 路径为 `D:\Projects\opsmind-20\test_batch.py`，macOS 路径为 `~/Projects/opsmind-20/test_batch.py`。

~~~python
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "cases50.csv"
sys.path.insert(0, str(ROOT / "src"))

from batch15 import collect, inspect, launch
from catalog15 import NEEDS, Scope, parse_scope, plan
from qa15 import Answer, answer, evaluate
from reader13 import read_rows


def invoke(*options: str) -> int:
    args = [sys.executable, "-B", str(ROOT / "src"), "batch", str(DATA), *options]
    return subprocess.run(args, capture_output=True).returncode


class Batch(unittest.TestCase):
    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "result"
        self.rows = sorted(read_rows(DATA), key=lambda r: r["编号"])
        self.tasks = plan(self.rows)

    def test_plan(self) -> None:
        self.assertEqual(plan(self.rows[::-1]), self.tasks)
        self.assertEqual(len(self.tasks), 50)
        self.assertEqual({t.code for t in self.tasks if t.scope is None}, set(NEEDS))
        self.assertEqual(sum(t.scope is not None for t in self.tasks), 40)
        with self.assertRaises(ValueError):
            plan(self.rows[:-1] + [self.rows[0]])

    def test_scope(self) -> None:
        self.assertEqual(parse_scope("alice/M2/M1=v2"), Scope("alice", "M2", "v1"))
        self.assertEqual(parse_scope("alice/M1/M1=v3"), parse_scope("alice/M1/v3"))
        for text in ("bob/M1/v2", "alice/M3/v1", "alice/M2/v2", "alice/M1/v9", "M1"):
            with self.subTest(text=text), self.assertRaises(ValueError):
                parse_scope(text)

    def test_number_and_scope_boundaries(self) -> None:
        scope = parse_scope("alice/M1/v2")
        self.assertEqual(answer(scope, "E170").candidates, [])
        self.assertEqual(answer(scope, "蓝杉").candidates, [])
        self.assertEqual(answer(scope, "Ｅ４２").citations, ["A08"])
        self.assertEqual(answer(parse_scope("alice/M2/v1"), "E42").citations, ["A11"])
        self.assertEqual(answer(parse_scope("alice/M1/v3"), "E42").citations, ["C08"])

    def test_conflicting_sources(self) -> None:
        row = self.rows[39]
        result = answer(parse_scope(row["条件"]), row["输入或动作"])
        self.assertEqual(result.candidates, ["A09", "A10"])
        self.assertEqual(result.citations, [])
        self.assertEqual(evaluate(row, result)[0], "通过")
        partial = Answer(["A09"], [], result.text)
        self.assertEqual(evaluate(row, partial)[0], "失败")

    def test_unmeasured_types(self) -> None:
        with patch("batch15.answer") as call:
            for row, task in zip(self.rows, self.tasks, strict=True):
                if task.scope is None:
                    item = collect(row, task, "sample", None)
                    self.assertEqual(item["status"], "未测")
                    self.assertIsInstance(item["reason"], str)
                    for key in ("start", "end", "elapsed_ns", "observed"):
                        self.assertIsNone(item[key])
            call.assert_not_called()

    def test_local_types(self) -> None:
        item = collect(self.rows[0], self.tasks[0], "sample", None)
        self.assertIs(type(item["elapsed_ns"]), int)
        self.assertIsInstance(item["observed"], dict)
        self.assertEqual(item["status"], "通过")
        failed = collect(self.rows[0], self.tasks[0], "sample", "Q01")
        self.assertIsNone(failed["observed"])
        self.assertIs(type(failed["elapsed_ns"]), int)

    def test_totals(self) -> None:
        with patch("batch15.answer", wraps=answer) as calls:
            result = launch(self.folder, self.rows, self.tasks, None)
            self.assertEqual(calls.call_count, 40)
        self.assertEqual(result["passed_in_returned"], "37/40")
        self.assertEqual(result["passed_in_plan"], "37/50")
        self.assertEqual(result["counts"], {"通过": 37, "失败": 3, "执行异常": 0, "未测": 10})
        self.assertEqual(inspect(self.folder, self.rows, self.tasks), result)

    def test_exception_and_not_run(self) -> None:
        self.assertEqual(invoke("--out", str(self.folder), "--fail", "Q41"), 3)
        result = inspect(self.folder, self.rows, self.tasks)
        self.assertEqual(result["attempted"], 40)
        self.assertEqual(result["returned"], 39)
        self.assertEqual(result["counts"], {"通过": 36, "失败": 3, "执行异常": 1, "未测": 10})
        self.assertEqual(invoke("--check", str(self.folder)), 3)

    def test_invalid_fault(self) -> None:
        for code in ("Q31", "Q50", "Q51"):
            self.assertEqual(invoke("--out", str(self.folder), "--fail", code), 2)
            self.assertFalse(self.folder.exists())

    def test_existing_output_and_changed_summary(self) -> None:
        self.assertEqual(invoke("--plan"), 0)
        self.assertEqual(invoke("--out", str(self.folder)), 4)
        self.assertEqual(invoke("--out", str(self.folder)), 2)
        self.assertEqual(invoke("--check", str(self.folder)), 4)
        (self.folder / "summary.json").write_text("{}", encoding="utf-8")
        self.assertEqual(invoke("--check", str(self.folder)), 2)

    def test_invalid_evidence(self) -> None:
        launch(self.folder, self.rows, self.tasks, None)
        path = self.folder / "trace.jsonl"
        lines = path.read_text(encoding="utf-8").splitlines()
        for index, update in (
            (49, {"elapsed_ns": 0}), (30, {"status": "通过"}), (2, {"run_id": "other"}),
            (0, {"observed": {"text": "旧回答", "candidates": ["B01"], "citations": []}}),
            (0, {"elapsed_ns": False}), (0, {"code": "Q02"}),
        ):
            changed = lines.copy()
            changed[index] = json.dumps({**json.loads(lines[index]), **update})
            path.write_text("\n".join(changed), encoding="utf-8")
            with self.subTest(index=index), self.assertRaises(ValueError):
                inspect(self.folder, self.rows, self.tasks)
        path.write_text("\n".join(lines[:-1]), encoding="utf-8")
        with self.assertRaises(ValueError):
            inspect(self.folder, self.rows, self.tasks)

    def test_old_answer_is_not_reused(self) -> None:
        self.rows[40].update({"实际": "历史结果", "引用": "无", "毫秒": "777"})
        result = collect(self.rows[40], self.tasks[40], "sample", None)
        self.assertEqual(result["status"], "通过")
        self.assertNotIn("历史结果", str(result["observed"]))


if __name__ == "__main__":
    unittest.main()
~~~

### `src/policy16.py`

Windows 路径为 `D:\Projects\opsmind-20\src\policy16.py`，macOS 路径为 `~/Projects/opsmind-20/src/policy16.py`。

~~~python
import re

from qa15 import Answer

CANDIDATE = "offline-50-numeric-v2"


def numeric_guard(question: str, original: Answer) -> Answer:
    asks_number = "编号" in question or "秒数" in question
    has_digit = re.search(r"[0-9]", original.text) is not None
    if original.citations and asks_number and not has_digit:
        return Answer(original.candidates, [], "资料不足，无法确认。")
    return original
~~~

### `src/compare16.py`

Windows 路径为 `D:\Projects\opsmind-20\src\compare16.py`，macOS 路径为 `~/Projects/opsmind-20/src/compare16.py`。

~~~python
import argparse
import csv
import json
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

from batch15 import read_verified
from catalog15 import Task, plan
from reader13 import Row, read_rows
from runner14 import Record, save

ANSWERED = {"通过", "失败"}
TAGS = (
    "持续通过", "新增失败", "恢复通过", "持续失败",
    "新增执行异常", "执行恢复", "持续执行异常", "仍未测",
    "转为未测", "开始执行",
)


@dataclass(frozen=True)
class Run:
    uid: str
    version: str
    fault: str | None
    digest: str
    index: dict[str, Record]


def load_run(folder: Path, rows: list[Row], tasks: list[Task]) -> Run:
    summary, records, spec = read_verified(folder, rows, tasks)
    stored = json.loads((folder / "summary.json").read_bytes())
    if stored != summary:
        raise ValueError(f"{folder.name} 汇总与逐行复查结果不同")
    index = {str(r["code"]): r for r in records}
    if len(index) != len(records) or set(index) != {t.code for t in tasks}:
        raise ValueError("有重复或缺失的编号")
    fault = spec["fault"]
    if fault is not None and not isinstance(fault, str):
        raise ValueError("故障参数错误")
    return Run(str(spec["run_id"]), str(spec["runner_version"]), fault,
               str(spec["input_sha256"]), index)


def change(before: str, after: str) -> str:
    if before not in ANSWERED | {"未测", "执行异常"} or after not in ANSWERED | {"未测", "执行异常"}:
        raise ValueError("无法识别的状态")
    if before == "未测" or after == "未测":
        if before == after:
            return "仍未测"
        return "转为未测" if after == "未测" else "开始执行"
    if before == "执行异常" or after == "执行异常":
        if before == after:
            return "持续执行异常"
        return "新增执行异常" if after == "执行异常" else "执行恢复"
    if before == after:
        return "持续通过" if after == "通过" else "持续失败"
    return "新增失败" if after == "失败" else "恢复通过"


def compare(left: Run, right: Run) -> Record:
    if left.uid == right.uid:
        raise ValueError("不能拿同一次运行与自身比较")
    if left.digest != right.digest or left.index.keys() != right.index.keys():
        raise ValueError("两批输入或编号集合不一致")
    if left.version != right.version:
        if left.fault is not None or right.fault is not None:
            raise ValueError("版本实验只接受两批无故障注入的记录")
        mode = "版本对照"
    elif left.fault != right.fault:
        mode = "故障对照"
    else:
        mode = "重复运行"

    cases: list[Record] = []
    counts: Counter[str] = Counter()
    paired = before_pass = after_pass = 0
    for code in sorted(left.index):
        old, new = left.index[code], right.index[code]
        a, b = str(old["status"]), str(new["status"])
        tag = change(a, b)
        counts[tag] += 1
        eligible = a in ANSWERED and b in ANSWERED
        if eligible:
            paired += 1
            before_pass += int(a == "通过")
            after_pass += int(b == "通过")
        cases.append({
            "code": code, "group": old["group"], "input": old["input"],
            "expected": old["expected"], "evidence": old["evidence"],
            "before": a, "after": b, "tag": tag, "paired": eligible,
            "before_reason": old["reason"], "after_reason": new["reason"],
            "before_observed": old["observed"], "after_observed": new["observed"],
            "observation_changed": old["observed"] != new["observed"],
        })
    if after_pass - before_pass != counts["恢复通过"] - counts["新增失败"]:
        raise ValueError("通过数变化与逐题分类不一致")
    return {
        "mode": mode, "input_sha256": left.digest,
        "before": {"id": left.uid, "version": left.version, "fault": left.fault},
        "after": {"id": right.uid, "version": right.version, "fault": right.fault},
        "total": len(cases), "paired": paired,
        "before_pass": before_pass, "after_pass": after_pass,
        "net": after_pass - before_pass,
        "counts": {tag: counts[tag] for tag in TAGS},
        "cases": cases,
    }


def write_report(folder: Path, report: Record) -> None:
    cases = report["cases"]
    if not isinstance(cases, list) or not cases:
        raise ValueError("缺少明细")
    folder.mkdir(parents=True, exist_ok=False)
    columns = ("code", "group", "before", "after", "tag", "paired", "observation_changed")
    with (folder / "changes.csv").open("x", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(cases)
    save(folder / "report.json", report)


def compare_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="逐题比较两批已验证的本地记录")
    parser.add_argument("source", type=Path)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    try:
        rows = sorted(read_rows(args.source), key=lambda row: row["编号"])
        tasks = plan(rows)
        left = load_run(args.before, rows, tasks)
        right = load_run(args.after, rows, tasks)
        report = compare(left, right)
        counts = report["counts"]
        if not isinstance(counts, dict):
            raise ValueError("缺少变化计数")
        if args.out:
            write_report(args.out, report)
    except FileExistsError:
        print("对照目录已存在，请保留旧报告或换用新目录", file=sys.stderr)
        return 2
    except (ValueError, TypeError, OSError, KeyError, csv.Error) as exc:
        print(f"无法比较：{exc}", file=sys.stderr)
        return 2
    print(report["mode"], "共", report["total"], "共同返回", report["paired"])
    print("共同样本通过数", report["before_pass"], "→", report["after_pass"])
    print(json.dumps({k: v for k, v in counts.items() if v}, ensure_ascii=False))
    if counts["新增失败"]:
        return 5
    if counts["新增执行异常"] or counts["持续执行异常"]:
        return 3
    if report["paired"] != report["total"]:
        return 4
    return 0
~~~

### `test_compare.py`

Windows 路径为 `D:\Projects\opsmind-20\test_compare.py`，macOS 路径为 `~/Projects/opsmind-20/test_compare.py`。

~~~python
import csv
import json
import subprocess
import sys
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "cases50.csv"
sys.path.insert(0, str(ROOT / "src"))

from batch15 import launch
from catalog15 import plan
from compare16 import Run, change, compare, load_run
from policy16 import CANDIDATE, numeric_guard
from qa15 import Answer
from reader13 import read_rows


def invoke(old: Path, new: Path, *options: str) -> int:
    command = [sys.executable, "-B", str(ROOT / "src"), "compare",
               str(DATA), str(old), str(new), *options]
    return subprocess.run(command, capture_output=True).returncode


class Compare(unittest.TestCase):
    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.old = self.folder / "old"
        self.new = self.folder / "new"
        self.fault = self.folder / "fault"
        self.rows = sorted(read_rows(DATA), key=lambda row: row["编号"])
        self.tasks = plan(self.rows)
        launch(self.old, self.rows, self.tasks, None)
        launch(self.new, self.rows, self.tasks, None, CANDIDATE)
        launch(self.fault, self.rows, self.tasks, "Q41")
        self.a = load_run(self.old, self.rows, self.tasks)
        self.b = load_run(self.new, self.rows, self.tasks)
        self.c = load_run(self.fault, self.rows, self.tasks)

    def test_types(self) -> None:
        self.assertIsInstance(self.a, Run)
        self.assertIsNone(self.a.fault)
        self.assertIsInstance(self.c.fault, str)
        result = compare(self.a, self.b)
        self.assertIs(type(result["paired"]), int)
        self.assertIs(type(result["net"]), int)
        cases = result["cases"]
        self.assertIsInstance(cases, list)
        if isinstance(cases, list):
            for item in cases:
                self.assertIs(type(item["paired"]), bool)
                self.assertIs(type(item["observation_changed"]), bool)

    def test_rule_preserves_candidates(self) -> None:
        original = Answer(["A03"], ["A03"], "应交给运维人员复核。")
        guarded = numeric_guard("使用哪种表单编号？", original)
        self.assertEqual(guarded.candidates, ["A03"])
        self.assertEqual(guarded.citations, [])
        self.assertEqual(original.citations, ["A03"])

    def test_same_score_different_cases(self) -> None:
        result = compare(self.a, self.b)
        self.assertEqual((result["total"], result["paired"]), (50, 40))
        self.assertEqual((result["before_pass"], result["after_pass"], result["net"]), (37, 37, 0))
        self.assertEqual(self.a.index["Q12"]["status"], "通过")
        self.assertEqual(self.b.index["Q12"]["status"], "失败")
        self.assertEqual(self.a.index["Q48"]["status"], "失败")
        self.assertEqual(self.b.index["Q48"]["status"], "通过")
        self.assertEqual(invoke(self.old, self.new), 5)

    def test_transitions(self) -> None:
        self.assertEqual(change("通过", "失败"), "新增失败")
        self.assertEqual(change("失败", "通过"), "恢复通过")
        self.assertEqual(change("执行异常", "失败"), "执行恢复")
        self.assertEqual(change("通过", "未测"), "转为未测")
        self.assertEqual(change("未测", "未测"), "仍未测")
        with self.assertRaises(ValueError):
            change("成功", "通过")

    def test_fault_is_not_answer_regression(self) -> None:
        result = compare(self.a, self.c)
        self.assertEqual(result["paired"], 39)
        self.assertEqual((result["before_pass"], result["after_pass"]), (36, 36))
        self.assertEqual(invoke(self.old, self.fault), 3)
        self.assertEqual(invoke(self.fault, self.old), 4)

    def test_no_reexecution(self) -> None:
        with patch("batch15.answer", side_effect=AssertionError("不应再次问答")):
            a = load_run(self.old, self.rows, self.tasks)
            b = load_run(self.new, self.rows, self.tasks)
            self.assertEqual(compare(a, b)["mode"], "版本对照")

    def test_join_by_code(self) -> None:
        reverse_index = dict(reversed(list(self.b.index.items())))
        self.assertEqual(compare(self.a, self.b), compare(self.a, replace(self.b, index=reverse_index)))

    def test_reject_mismatched_pairs(self) -> None:
        for other in (self.a, replace(self.b, digest="other"), replace(self.b, index={})):
            with self.assertRaises(ValueError):
                compare(self.a, other)
        with self.assertRaises(ValueError):
            compare(self.c, self.b)
        self.assertEqual(invoke(self.fault, self.new), 2)

    def test_bad_input_summary_or_trace(self) -> None:
        self.rows[0]["输入或动作"] = "另一份输入"
        with self.assertRaises(ValueError):
            load_run(self.old, self.rows, plan(self.rows))
        (self.old / "summary.json").write_text("{}", encoding="utf-8")
        self.assertEqual(invoke(self.old, self.new), 2)
        path = self.new / "trace.jsonl"
        lines = path.read_text(encoding="utf-8").splitlines()
        lines[-1] = lines[0]
        path.write_text("\n".join(lines), encoding="utf-8")
        self.assertEqual(invoke(self.new, self.fault), 2)
        rows = sorted(read_rows(DATA), key=lambda row: row["编号"])
        with self.assertRaisesRegex(ValueError, "Q50"):
            load_run(self.new, rows, plan(rows))

    def test_csv_and_json(self) -> None:
        out = self.folder / "report"
        self.assertEqual(invoke(self.old, self.new, "--out", str(out)), 5)
        with (out / "changes.csv").open(encoding="utf-8-sig", newline="") as stream:
            records = list(csv.DictReader(stream))
        self.assertEqual(len(records), 50)
        self.assertEqual([r["code"] for r in records if r["tag"] == "新增失败"], ["Q12"])
        self.assertEqual([r["code"] for r in records if r["tag"] == "恢复通过"], ["Q48"])
        result = json.loads((out / "report.json").read_bytes())
        self.assertEqual(result["counts"]["仍未测"], 10)
        self.assertEqual(result["counts"]["持续失败"], 2)
        self.assertEqual(sum(result["counts"].values()), 50)
        self.assertEqual(result["cases"][49]["paired"], False)
        self.assertEqual(invoke(self.old, self.new, "--out", str(out)), 2)
        self.assertEqual(result, json.loads((out / "report.json").read_bytes()))

    def test_repeat_run(self) -> None:
        other = self.folder / "repeat"
        launch(other, self.rows, self.tasks, None)
        repeat = load_run(other, self.rows, self.tasks)
        result = compare(self.a, repeat)
        self.assertEqual(result["mode"], "重复运行")
        self.assertEqual(invoke(self.old, other), 4)

    def test_changed_observation_same_status(self) -> None:
        index = dict(self.b.index)
        item = dict(index["Q43"])
        item["observed"] = {"candidates": [], "citations": [], "text": "资料不足"}
        index["Q43"] = item
        cases = compare(self.a, replace(self.b, index=index))["cases"]
        self.assertIsInstance(cases, list)
        if isinstance(cases, list):
            self.assertEqual(cases[42]["tag"], "持续失败")
            self.assertTrue(cases[42]["observation_changed"])


if __name__ == "__main__":
    unittest.main()
~~~

### `src/pipeline17.py`

Windows 路径为 `D:\Projects\opsmind-20\src\pipeline17.py`，macOS 路径为 `~/Projects/opsmind-20/src/pipeline17.py`。

~~~python
import re
from dataclasses import asdict, dataclass
from unicodedata import normalize

from catalog15 import Scope
from qa15 import LIBRARY, Answer
from runner14 import Record

SOURCE = "stages-source-v1"
ACTION = "stages-action-v1"
STAGED = (SOURCE, ACTION)
PRIORITY = {"关闭", "登记", "交接", "交班", "核对", "采集参数"}


@dataclass(frozen=True)
class Hit:
    key: str
    matched: list[str]
    body: str


def retrieve(scope: Scope, question: str) -> list[Hit]:
    text = normalize("NFKC", question).upper()
    codes = set(re.findall(r"(?<![A-Z0-9])E[0-9]+(?![A-Z0-9])", text))
    hits: list[Hit] = []
    for key, words, body in LIBRARY[scope]:
        matched = [w for w in words if (w in codes if w.startswith("E") else w in text)]
        if matched:
            hits.append(Hit(key, matched, body))
    return hits


def rank(hits: list[Hit], version: str) -> list[tuple[Hit, int]]:
    if version not in STAGED:
        raise ValueError("未知排序版本")
    pairs: list[tuple[Hit, int]] = []
    for hit in hits:
        bonus = int(version == ACTION and bool(PRIORITY.intersection(hit.matched)))
        pairs.append((hit, bonus))
    return sorted(pairs, key=lambda pair: pair[1], reverse=True)


def respond(question: str, ordered: list[Hit]) -> tuple[Answer, str]:
    ids = [hit.key for hit in ordered]
    if not ordered or "传感器损坏" in normalize("NFKC", question):
        return Answer(ids, [], "资料不足，无法确认。"), "资料不足"
    if len({hit.body for hit in ordered if "抄录间隔" in hit.body}) > 1:
        return Answer(ids, [], "资料互相矛盾，无法确认，请人工核实。"), "资料冲突"
    first = ordered[0]
    return Answer(ids, [first.key], first.body), "引用首段"


def evidence(hits: list[Hit], pairs: list[tuple[Hit, int]], decision: str) -> Record:
    return {
        "retrieved": [asdict(hit) for hit in hits],
        "ranked": [{"key": hit.key, "bonus": bonus} for hit, bonus in pairs],
        "decision": decision,
    }


def process(scope: Scope, question: str, version: str) -> tuple[Answer, Record]:
    hits = retrieve(scope, question)
    pairs = rank(hits, version)
    result, decision = respond(question, [hit for hit, _ in pairs])
    return result, evidence(hits, pairs, decision)


def verify_steps(scope: Scope, question: str, version: str, steps: object, result: Answer) -> None:
    hits = retrieve(scope, question)
    pairs = rank(hits, version)
    expected, decision = respond(question, [hit for hit, _ in pairs])
    if not isinstance(steps, dict) or steps != evidence(hits, pairs, decision):
        raise ValueError("分阶段记录与本地规则不符")
    if any(type(item["bonus"]) is not int for item in steps["ranked"]):
        raise ValueError("排序加分必须是整数")
    if result != expected:
        raise ValueError("引用、候选或回答与记录不一致")
~~~

### `src/metrics17.py`

Windows 路径为 `D:\Projects\opsmind-20\src\metrics17.py`，macOS 路径为 `~/Projects/opsmind-20/src/metrics17.py`。

~~~python
import argparse
import csv
import sys
from collections import Counter
from pathlib import Path

from catalog15 import plan
from compare16 import Run, compare, load_run
from pipeline17 import ACTION, SOURCE
from reader13 import Row, read_rows
from runner14 import Record, save


def diagnose(row: Row, item: Record) -> Record:
    result = item["observed"]
    detail: Record = {
        "retrieved": None, "ranked": None, "cited": None, "position": None,
        "hit2": None, "first": None, "correct_citation": None, "passed": None,
    }
    if item["status"] in ("未测", "执行异常"):
        return {**detail, "finding": item["status"]}
    steps = item["steps"]
    if not isinstance(result, dict) or not isinstance(steps, dict):
        raise ValueError("缺少回答或分阶段记录")
    raw = [hit["key"] for hit in steps["retrieved"]]
    ordered = [pair["key"] for pair in steps["ranked"]]
    cites = result["citations"]
    passed = item["status"] == "通过"
    detail.update(retrieved="/".join(raw), ranked="/".join(ordered),
                  cited="/".join(cites), passed=passed)
    if row["类别"] == "有依据":
        key = row["依据"]
        position = ordered.index(key) + 1 if key in ordered else None
        detail.update(position=position, hit2=key in raw[:2], first=position == 1,
                      correct_citation=cites == [key])
        if key not in raw:
            finding = "检索缺失"
        elif position != 1:
            finding = "排序未置顶"
        elif cites != [key]:
            finding = "引用不符"
        elif not passed:
            finding = "回答内容不符"
        else:
            finding = "通过"
    elif row["依据"] != "无":
        complete = set(row["依据"].split("+")).issubset(raw)
        finding = "通过" if passed else ("冲突处理错误" if complete else "冲突证据缺失")
    else:
        finding = "通过" if passed else "证据不足仍作答"
    return {**detail, "finding": finding}


def ratio(items: list[Record], key: str) -> str:
    return f"{sum(item[key] is True for item in items)}/{len(items)}" if items else "无样本"


def metrics(details: list[Record]) -> Record:
    answered = [d for d in details if d["passed"] is not None]
    positive = [d for d in answered if d["group"] == "有依据"]
    missing = [d for d in answered if d["evidence"] == "无"]
    conflict = [d for d in answered if d["group"] == "缺失或冲突" and d["evidence"] != "无"]
    reciprocal = 0.0
    for d in positive:
        pos = d["position"]
        if isinstance(pos, int) and 1 <= pos <= 2:
            reciprocal += 1 / pos
    return {
        "planned": len(details), "answered": len(answered),
        "raw_hit_at_2": ratio(positive, "hit2"), "top1": ratio(positive, "first"),
        "mrr_at_2": round(reciprocal / len(positive), 4) if positive else None,
        "citation_match": ratio(positive, "correct_citation"),
        "supported_pass": ratio(positive, "passed"), "missing_pass": ratio(missing, "passed"),
        "conflict_pass": ratio(conflict, "passed"), "answer_pass": ratio(answered, "passed"),
        "findings": dict(Counter(str(d["finding"]) for d in details)),
    }


def analyze(rows: list[Row], left: Run, right: Run) -> tuple[Record, list[Record]]:
    if (left.version, right.version) != (SOURCE, ACTION):
        raise ValueError("请按 source、action 的顺序提供两批分阶段记录")
    contrast = compare(left, right)
    sides: list[list[Record]] = [[], []]
    changes: list[Record] = []
    for row in rows:
        code = row["编号"]
        before, after = left.index[code], right.index[code]
        if before.get("steps") is not None:
            old, new = before["steps"], after.get("steps")
            if not isinstance(old, dict) or not isinstance(new, dict) or old["retrieved"] != new["retrieved"]:
                raise ValueError(f"{code} 原始候选不同，不能只归因于排序")
        output: Record = {"code": code, "group": row["类别"], "evidence": row["依据"]}
        for label, item, side in zip(("source", "action"), (before, after), sides, strict=True):
            detail = diagnose(row, item)
            side.append({"code": code, "group": row["类别"], "evidence": row["依据"], **detail})
            output["retrieved"] = detail["retrieved"]
            for field in ("ranked", "position", "cited", "finding"):
                output[f"{label}_{field}"] = detail[field]
        changes.append(output)
    report: Record = {
        "input_sha256": left.digest, "source_id": left.uid, "action_id": right.uid,
        "source": metrics(sides[0]), "action": metrics(sides[1]),
        "transitions": contrast["counts"], "details": {"source": sides[0], "action": sides[1]},
    }
    return report, changes


def stages_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="检查只改变排序的两批问答")
    parser.add_argument("source", type=Path)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    try:
        rows = sorted(read_rows(args.source), key=lambda row: row["编号"])
        tasks = plan(rows)
        left = load_run(args.before, rows, tasks)
        right = load_run(args.after, rows, tasks)
        report, changes = analyze(rows, left, right)
        if args.out:
            args.out.mkdir(parents=True, exist_ok=False)
            with (args.out / "stages.csv").open("x", encoding="utf-8-sig", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=list(changes[0]))
                writer.writeheader()
                writer.writerows(changes)
            save(args.out / "metrics.json", report)
        print("source", report["source"])
        print("action", report["action"])
        print("逐题变化", report["transitions"])
        changes_by_tag = report["transitions"]
        if not isinstance(changes_by_tag, dict):
            raise ValueError("变化汇总格式错误")
        if changes_by_tag["新增失败"]:
            return 5
        return 4 if changes_by_tag["仍未测"] else 0
    except FileExistsError:
        print("请选新目录，原报告已保留", file=sys.stderr)
    except (OSError, ValueError, TypeError, KeyError, csv.Error) as exc:
        print(f"无法分析：{exc}", file=sys.stderr)
    return 2
~~~

### `test_stages.py`

Windows 路径为 `D:\Projects\opsmind-20\test_stages.py`，macOS 路径为 `~/Projects/opsmind-20/test_stages.py`。

~~~python
import csv
import json
import subprocess
import sys
import tempfile
import unittest
from dataclasses import asdict, replace
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "cases50.csv"
sys.path.insert(0, str(ROOT / "src"))

from batch15 import launch
from catalog15 import parse_scope, plan
from compare16 import load_run
from metrics17 import analyze, diagnose, metrics
from pipeline17 import ACTION, SOURCE, process, rank, retrieve
from qa15 import answer
from reader13 import read_rows


class Stages(unittest.TestCase):
    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.rows = sorted(read_rows(DATA), key=lambda row: row["编号"])
        self.tasks = plan(self.rows)
        self.source = self.root / "source"
        self.action = self.root / "action"
        launch(self.source, self.rows, self.tasks, None, SOURCE)
        launch(self.action, self.rows, self.tasks, None, ACTION)
        self.a = load_run(self.source, self.rows, self.tasks)
        self.b = load_run(self.action, self.rows, self.tasks)

    def test_metric_types(self) -> None:
        report, changes = analyze(self.rows, self.a, self.b)
        self.assertIsInstance(report["source"], dict)
        self.assertEqual(len(changes), 50)
        self.assertIs(type(changes[42]["action_position"]), int)
        self.assertIsNone(changes[49]["action_position"])
        self.assertIsNone(metrics([])["mrr_at_2"])
        self.assertEqual(metrics([])["answer_pass"], "无样本")

    def test_baseline_parity(self) -> None:
        for task in self.tasks:
            if task.scope is not None:
                old = answer(task.scope, task.question)
                self.assertEqual(self.a.index[task.code]["observed"], asdict(old), task.code)

    def test_scope_and_code_matching(self) -> None:
        scope = parse_scope("alice/M1/v2")
        self.assertEqual(retrieve(scope, "E170"), [])
        self.assertEqual(retrieve(scope, "蓝杉"), [])
        self.assertEqual(retrieve(scope, "Ｅ４２")[0].key, "A08")
        self.assertEqual(retrieve(parse_scope("alice/M1/v3"), "e42")[0].key, "C08")

    def test_only_rank_changes(self) -> None:
        scope = parse_scope("alice/M1/v2")
        question = self.rows[42]["输入或动作"]
        a, first = process(scope, question, SOURCE)
        b, second = process(scope, question, ACTION)
        self.assertEqual(first["retrieved"], second["retrieved"])
        self.assertEqual(a.candidates, ["A03", "A04"])
        self.assertEqual(b.candidates, ["A04", "A03"])
        self.assertEqual((a.citations, b.citations), (["A03"], ["A04"]))

    def test_ties_and_conflict(self) -> None:
        scope = parse_scope("alice/M1/v2")
        hits = retrieve(scope, "E55")
        self.assertEqual([hit.key for hit, _ in rank(hits, ACTION)], ["A09", "A10"])
        result, steps = process(scope, "E55", ACTION)
        self.assertEqual(result.citations, [])
        self.assertEqual(steps["decision"], "资料冲突")
        with self.assertRaises(ValueError):
            rank(hits, "unknown")

    def test_denominators(self) -> None:
        report, _ = analyze(self.rows, self.a, self.b)
        for name, first, mrr, passed in [
            ("source", "29/30", 0.9833, "37/40"),
            ("action", "30/30", 1.0, "38/40"),
        ]:
            stats = report[name]
            self.assertIsInstance(stats, dict)
            if isinstance(stats, dict):
                self.assertEqual(stats["raw_hit_at_2"], "30/30")
                self.assertEqual(stats["top1"], first)
                self.assertEqual(stats["citation_match"], first)
                self.assertEqual(stats["mrr_at_2"], mrr)
                self.assertEqual(stats["answer_pass"], passed)
                self.assertEqual(stats["missing_pass"], "7/9")
                self.assertEqual(stats["conflict_pass"], "1/1")

    def test_missing_evidence_stays_visible(self) -> None:
        _, changes = analyze(self.rows, self.a, self.b)
        self.assertEqual(changes[47]["action_finding"], "证据不足仍作答")
        self.assertEqual(changes[48]["action_finding"], "证据不足仍作答")
        self.assertEqual(changes[49]["action_finding"], "未测")
        self.assertIsNone(changes[49]["retrieved"])

    def test_retrieval_miss_scores_zero(self) -> None:
        sample = {"status": "失败", "observed": {"citations": []},
                  "steps": {"retrieved": [], "ranked": []}}
        detail = diagnose(self.rows[0], sample)
        self.assertEqual(detail["finding"], "检索缺失")
        score = metrics([{**detail, "group": "有依据", "evidence": "A01"}])
        self.assertEqual(score["mrr_at_2"], 0.0)
        self.assertEqual(score["raw_hit_at_2"], "0/1")

    def test_tampered_trace(self) -> None:
        path = self.action / "trace.jsonl"
        lines = path.read_text(encoding="utf-8").splitlines()
        for key, value in (("retrieved", []), ("ranked", []), ("decision", "资料不足")):
            item = json.loads(lines[42])
            item["steps"][key] = value
            edited = lines.copy()
            edited[42] = json.dumps(item)
            path.write_text("\n".join(edited), encoding="utf-8")
            with self.subTest(field=key), self.assertRaises(ValueError):
                load_run(self.action, self.rows, self.tasks)

    def test_refuse_incomparable_runs(self) -> None:
        for before, after in [
            (self.b, self.a), (self.a, self.a),
            (self.a, replace(self.b, digest="changed")),
            (self.a, replace(self.b, fault="Q41")),
        ]:
            with self.assertRaises(ValueError):
                analyze(self.rows, before, after)

    def test_retrieval_must_be_identical(self) -> None:
        index = dict(self.b.index)
        index["Q43"] = {**index["Q43"], "steps": {"retrieved": []}}
        with self.assertRaisesRegex(ValueError, "原始候选不同"):
            analyze(self.rows, self.a, replace(self.b, index=index))

    def test_export_and_protection(self) -> None:
        target = self.root / "reports"
        cmd = [sys.executable, "-B", str(ROOT / "src"), "stages", str(DATA),
               str(self.source), str(self.action), "--out", str(target)]
        first = subprocess.run(cmd, capture_output=True)
        self.assertEqual(first.returncode, 4, first.stderr)
        with (target / "stages.csv").open(encoding="utf-8-sig", newline="") as stream:
            records = list(csv.DictReader(stream))
        self.assertEqual(len(records), 50)
        self.assertEqual(records[42]["action_cited"], "A04")
        before = (target / "metrics.json").read_bytes()
        self.assertEqual(subprocess.run(cmd, capture_output=True).returncode, 2)
        self.assertEqual((target / "metrics.json").read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
~~~

### `src/evidence18.py`

Windows 路径为 `D:\Projects\opsmind-20\src\evidence18.py`，macOS 路径为 `~/Projects/opsmind-20/src/evidence18.py`。

~~~python
import re
from dataclasses import asdict
from unicodedata import normalize

from catalog15 import Scope
from pipeline17 import ACTION, verify_steps
from qa15 import Answer
from runner14 import Record

GUARDED = "evidence-check-v1"
REFUSAL = "资料不足，无法确认。"
CONFLICT = "资料互相矛盾，无法确认，请人工核实。"


def need(question: str) -> str:
    text = normalize("NFKC", question)
    if "表单编号" in text and "复核" in text and "签字" in text:
        return "复核签字表单编号"
    if "时钟偏差" in text and any(k in text for k in ("最大秒数", "上限", "最多允许多少秒", "最多能差几秒")):
        return "时钟偏差上限"
    if "交接" in text and "哪些编号" in text:
        return "交接字段名称"
    return "未专项检查"


def support(kind: str, body: str) -> str | None:
    text = normalize("NFKC", body).strip()
    if kind == "交接字段名称":
        match = re.search(r"(?:^|。)交接时登记(设备编号和告警编号)(?:。|$)", text)
    elif kind == "复核签字表单编号":
        match = re.fullmatch(
            r"复核签字(?:使用的)?表单编号(?:为|是|:)\s*([A-Z]+-[0-9]+)。?", text
        )
    elif kind == "时钟偏差上限":
        match = re.fullmatch(
            r"时钟偏差(?:上限为|不得超过|最大允许值为)\s*([0-9]+(?:\.[0-9]+)?\s*秒)。?", text
        )
    else:
        return None
    return match.group(1) if match else None


def exact_quote(result: Answer, steps: Record) -> bool:
    if len(result.citations) != 1 or result.citations[0] not in result.candidates:
        return False
    hits = steps.get("retrieved")
    if not isinstance(hits, list):
        return False
    return any(isinstance(hit, dict) and hit.get("key") == result.citations[0]
               and hit.get("body") == result.text for hit in hits)


def apply_guard(question: str, draft: Answer, steps: Record) -> tuple[Answer, Record]:
    kind = need(question)
    meta: Record = {"need": kind, "draft": asdict(draft), "value": None}
    if not draft.citations:
        if draft.text not in (REFUSAL, CONFLICT):
            raise ValueError("无引用的草稿不是约定的拒答或冲突提示")
        return draft, {**meta, "decision": "保留原提示"}
    if not exact_quote(draft, steps):
        raise ValueError("引用与检索原文不一致")
    if kind == "未专项检查":
        return draft, {**meta, "decision": "只核对原文"}
    value = support(kind, draft.text)
    if value is None:
        return Answer(draft.candidates.copy(), [], REFUSAL), {**meta, "decision": "缺少所需事实"}
    return draft, {**meta, "decision": "所需事实已找到", "value": value}


def verify_guard(scope: Scope, question: str, steps: object, review: object, result: Answer) -> None:
    if not isinstance(review, dict) or not isinstance(review.get("draft"), dict):
        raise ValueError("缺少回答草稿")
    if not isinstance(steps, dict):
        raise ValueError("缺少检索与排序记录")
    draft = Answer(**review["draft"])
    verify_steps(scope, question, ACTION, steps, draft)
    expected, expected_review = apply_guard(question, draft, steps)
    if review != expected_review or result != expected:
        raise ValueError("证据检查记录或最终回答不一致")
~~~

### `src/batch15.py`

Windows 路径为 `D:\Projects\opsmind-20\src\batch15.py`，macOS 路径为 `~/Projects/opsmind-20/src/batch15.py`。

~~~python
import argparse
import csv
import json
import sys
from collections import Counter
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path
from time import perf_counter_ns
from uuid import UUID, uuid4

from evidence18 import GUARDED, apply_guard, verify_guard
from pipeline17 import SOURCE, ACTION, STAGED, process, verify_steps
from policy16 import CANDIDATE, numeric_guard
from catalog15 import Task, plan
from qa15 import LIBRARY, Answer, answer, evaluate
from reader13 import Row, read_rows
from runner14 import PracticeError, Record, fingerprint, now, save

VERSION = "offline-50-v1"
FAULT = "本地注入单题异常"


def manifest(rows: list[Row], tasks: list[Task], uid: str, fault: str | None,
             version: str = VERSION) -> Record:
    if version not in (VERSION, CANDIDATE, GUARDED, *STAGED):
        raise ValueError("不支持的运行器版本")
    if fault is not None and fault not in {t.code for t in tasks if t.scope is not None}:
        raise ValueError("只能向本地问答注入异常")
    return {
        "run_id": uid, "runner_version": version, "archive_version": rows[0]["工程版本"],
        "input_sha256": fingerprint(rows), "fault": fault,
        "tasks": [asdict(t) for t in tasks],
    }


def base(row: Row, task: Task, uid: str, version: str = VERSION) -> Record:
    return {
        "run_id": uid, "runner_version": version, "archive_version": row["工程版本"],
        "code": task.code, "group": row["类别"], "context": row["条件"],
        "input": task.question, "expected": row["预期"], "evidence": row["依据"],
        "route": "本地问答" if task.scope else "隔离环境",
    }


def collect(row: Row, task: Task, uid: str, fault: str | None,
             version: str = VERSION) -> Record:
    record = base(row, task, uid, version)
    if task.scope is None:
        return {**record, "status": "未测", "reason": task.requires,
                "start": None, "end": None, "elapsed_ns": None, "observed": None}

    start = now()
    tick = perf_counter_ns()
    try:
        if task.code == fault:
            raise PracticeError(FAULT)
        if version == GUARDED:
            draft, steps = process(task.scope, task.question, ACTION)
            result, review = apply_guard(task.question, draft, steps)
            record["steps"] = steps
            record["review"] = review
        elif version in STAGED:
            result, steps = process(task.scope, task.question, version)
            record["steps"] = steps
        else:
            result = answer(task.scope, task.question)
        if version == CANDIDATE:
            result = numeric_guard(task.question, result)
    except PracticeError:
        result = None
    finally:
        elapsed = perf_counter_ns() - tick
        end = now()
    status, reason = ("执行异常", FAULT) if result is None else evaluate(row, result)
    return {**record, "status": status, "reason": reason, "start": start, "end": end,
            "elapsed_ns": elapsed, "observed": asdict(result) if result is not None else None}


def verify_item(item: Record, row: Row, task: Task, uid: str, fault: str | None,
                version: str = VERSION) -> str:
    fixed = base(row, task, uid, version)
    fields = {"status", "reason", "start", "end", "elapsed_ns", "observed"}
    if version in STAGED and task.scope is not None and task.code != fault:
        fields.add("steps")
    if version == GUARDED and task.scope is not None and task.code != fault:
        fields.update(("steps", "review"))
    if set(item) != set(fixed) | fields or any(item[k] != v for k, v in fixed.items()):
        raise ValueError(f"{task.code} 字段、输入或运行编号不匹配")
    raw = item["observed"]
    if task.scope is None:
        if any(item[key] is not None for key in ("start", "end", "elapsed_ns", "observed")):
            raise ValueError(f"{task.code} 未测项不能有观测或耗时")
        status, reason = "未测", task.requires
    else:
        start, end, duration = item["start"], item["end"], item["elapsed_ns"]
        if not isinstance(start, str) or not isinstance(end, str):
            raise ValueError(f"{task.code} 缺少时间")
        a, b = datetime.fromisoformat(start), datetime.fromisoformat(end)
        if a.tzinfo != UTC or b.tzinfo != UTC or b < a or type(duration) is not int or duration < 0:
            raise ValueError(f"{task.code} 时间或耗时错误")
        if task.code == fault:
            if raw is not None:
                raise ValueError("受控异常不能有回答")
            status, reason = "执行异常", FAULT
        else:
            if not isinstance(raw, dict) or set(raw) != {"candidates", "citations", "text"}:
                raise ValueError(f"{task.code} 缺少完整观测")
            result = Answer(**raw)
            allowed = {p[0] for p in LIBRARY[task.scope]}
            for ids in (result.candidates, result.citations):
                if not isinstance(ids, list) or not all(isinstance(i, str) and i in allowed for i in ids):
                    raise ValueError(f"{task.code} 资料编号超出当前范围")
            if not set(result.citations).issubset(result.candidates):
                raise ValueError(f"{task.code} 引用不在候选中")
            if not isinstance(result.text, str) or not result.text.strip():
                raise ValueError(f"{task.code} 缺少回答")
            if version in STAGED:
                verify_steps(task.scope, task.question, version, item["steps"], result)
            if version == GUARDED:
                verify_guard(task.scope, task.question, item["steps"], item["review"], result)
            status, reason = evaluate(row, result)
    if (item["status"], item["reason"]) != (status, reason):
        raise ValueError(f"{task.code} 判分或原因不一致")
    return status


def read_verified(folder: Path, rows: list[Row], tasks: list[Task]) -> tuple[Record, list[Record], Record]:
    spec = json.loads((folder / "plan.json").read_bytes())
    if not isinstance(spec, dict):
        raise ValueError("计划格式错误")
    records: list[Record] = []
    version = spec["runner_version"]
    uid, fault = spec["run_id"], spec["fault"]
    if not isinstance(uid, str) or str(UUID(uid)) != uid:
        raise ValueError("运行编号错误")
    if spec != manifest(rows, tasks, uid, fault, version):
        raise ValueError("输入或计划已变化")
    lines = (folder / "trace.jsonl").read_text(encoding="utf-8").splitlines()
    if len(lines) != len(tasks):
        raise ValueError("行数与计划不匹配")
    by_status: dict[str, list[str]] = {key: [] for key in ("通过", "失败", "执行异常", "未测")}
    groups: dict[str, Counter[str]] = {}
    for line, row, task in zip(lines, rows, tasks, strict=True):
        item = json.loads(line)
        if not isinstance(item, dict):
            raise ValueError("追踪行必须是对象")
        status = verify_item(item, row, task, uid, fault, version)
        records.append(item)
        by_status[status].append(task.code)
        counts = groups.setdefault(row["类别"], Counter())
        counts[status] += 1
    total = len(tasks)
    attempted = total - len(by_status["未测"])
    returned = attempted - len(by_status["执行异常"])
    passed = len(by_status["通过"])
    report: Record = {
        "run_id": uid, "runner_version": version, "planned": total, "recorded": len(lines),
        "attempted": attempted, "returned": returned,
        "passed_in_returned": f"{passed}/{returned}" if returned else "无返回",
        "passed_in_plan": f"{passed}/{total}",
        "counts": {k: len(v) for k, v in by_status.items()},
        "groups": groups, "codes": by_status,
    }
    return report, records, spec


def inspect(folder: Path, rows: list[Row], tasks: list[Task]) -> Record:
    report, _, _ = read_verified(folder, rows, tasks)
    return report


def launch(folder: Path, rows: list[Row], tasks: list[Task], fault: str | None,
             version: str = VERSION) -> Record:
    uid = str(uuid4())
    spec = manifest(rows, tasks, uid, fault, version)
    folder.mkdir(parents=True, exist_ok=False)
    save(folder / "plan.json", spec)
    with (folder / "trace.jsonl").open("x", encoding="utf-8", newline="\n") as stream:
        for row, task in zip(rows, tasks, strict=True):
            item = collect(row, task, uid, fault, version)
            stream.write(json.dumps(item, ensure_ascii=False) + "\n")
            stream.flush()
    report = inspect(folder, rows, tasks)
    save(folder / "summary.json", report)
    return report


def batch_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="规划、运行或复查 50 个已知案例")
    parser.add_argument("source", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan", action="store_true")
    mode.add_argument("--out", type=Path)
    mode.add_argument("--check", type=Path)
    parser.add_argument("--fail")
    parser.add_argument("--variant", choices=("base", "numeric", "source", "action", "guard"))
    args = parser.parse_args(argv)
    if args.variant is not None and not args.out:
        parser.error("--variant 仅用于 --out")
    if args.fail is not None and not args.out:
        parser.error("--fail 仅用于 --out")
    try:
        rows = sorted(read_rows(args.source), key=lambda row: row["编号"])
        tasks = plan(rows)
        if args.plan:
            for task in tasks:
                print(task.code, task.requires or "本地问答")
            local = sum(t.scope is not None for t in tasks)
            print(f"计划 {len(tasks)}，本地问答 {local}，需要隔离环境 {len(tasks) - local}")
            return 0
        if args.out:
            versions = {"base": VERSION, "numeric": CANDIDATE, "source": SOURCE,
                        "action": ACTION, "guard": GUARDED}
            version = versions[args.variant or "base"]
            report = launch(args.out, rows, tasks, args.fail, version)
        else:
            report = inspect(args.check, rows, tasks)
            if report != json.loads((args.check / "summary.json").read_bytes()):
                raise ValueError("汇总与逐题记录不符")
    except FileExistsError:
        print("目录已存在，请复查原记录或选择新目录", file=sys.stderr)
        return 2
    except (OSError, ValueError, TypeError, KeyError, csv.Error) as exc:
        print(f"批次未完成：{exc}", file=sys.stderr)
        return 2
    print(json.dumps({k: v for k, v in report.items() if k != "codes"}, ensure_ascii=False))
    if report["returned"] != report["attempted"]:
        return 3
    return 4 if report["attempted"] != report["planned"] else 0
~~~

### `src/report18.py`

Windows 路径为 `D:\Projects\opsmind-20\src\report18.py`，macOS 路径为 `~/Projects/opsmind-20/src/report18.py`。

~~~python
import argparse
import csv
import sys
from collections import Counter
from pathlib import Path

from catalog15 import plan
from compare16 import Run, compare, load_run
from evidence18 import CONFLICT, GUARDED, REFUSAL, exact_quote
from pipeline17 import ACTION
from qa15 import Answer
from reader13 import Row, read_rows
from runner14 import Record, save


def behavior(item: Record) -> str:
    if item["status"] == "未测":
        return "未测"
    raw, steps = item["observed"], item["steps"]
    if not isinstance(raw, dict) or not isinstance(steps, dict):
        raise ValueError("没有可复核的回答")
    result = Answer(**raw)
    if not result.citations and result.text == REFUSAL:
        return "资料不足"
    if not result.citations and result.text == CONFLICT:
        return "冲突提示"
    if not exact_quote(result, steps):
        raise ValueError("引用无法逐字核对")
    return "引用原文"


def fraction(numerator: int, denominator: int) -> str:
    return f"{numerator}/{denominator}" if denominator else "无样本"


def score(items: list[Record], side: str) -> Record:
    eligible = [r for r in items if r["kind"] in ("有依据", "缺失")]
    missing = [r for r in eligible if r["kind"] == "缺失"]
    supported = [r for r in eligible if r["kind"] == "有依据"]
    refused = [r for r in eligible if r[side] == "资料不足"]
    correct = sum(r["kind"] == "缺失" for r in refused)
    wrong = sum(r[side] == "资料不足" for r in supported)
    answered = [r for r in items if r[side] != "未测"]
    passed = sum(r[side + "_status"] == "通过" for r in answered)
    return {
        "all_returned": fraction(passed, len(answered)),
        "refusal_recall": fraction(correct, len(missing)),
        "refusal_precision": fraction(correct, len(refused)),
        "over_refusal": fraction(wrong, len(supported)),
        "unsupported_codes": [r["code"] for r in missing if r[side] == "引用原文"],
        "conflict_codes": [r["code"] for r in items if r[side] == "冲突提示"],
        "not_run": sum(r[side] == "未测" for r in items),
    }


def audit(rows: list[Row], before: Run, after: Run) -> tuple[Record, list[Record]]:
    if (before.version, after.version) != (ACTION, GUARDED):
        raise ValueError("请按 action、guard 顺序提供记录")
    changes = compare(before, after)
    items: list[Record] = []
    for row in rows:
        code = row["编号"]
        old, new = before.index[code], after.index[code]
        if old.get("steps") != new.get("steps"):
            raise ValueError(f"{code} 检索、排序或原始决策发生变化")
        if old["status"] == "未测":
            if new["status"] != "未测":
                raise ValueError(f"{code} 覆盖范围不一致")
            need, decision, value = None, "未测", None
        else:
            review = new["review"]
            if not isinstance(review, dict) or review.get("draft") != old["observed"]:
                raise ValueError(f"{code} 两版的原回答不同")
            need, decision, value = review["need"], review["decision"], review["value"]
        kind = row["类别"]
        if kind == "缺失或冲突":
            kind = "缺失" if row["依据"] == "无" else "冲突"
        items.append({
            "code": code, "kind": kind, "need": need, "before": behavior(old),
            "after": behavior(new), "decision": decision, "value": value,
            "before_status": old["status"], "after_status": new["status"],
        })
    return {
        "input_sha256": before.digest, "before_id": before.uid, "after_id": after.uid,
        "before": score(items, "before"), "after": score(items, "after"),
        "decisions": dict(Counter(str(r["decision"]) for r in items)),
        "transitions": changes["counts"], "items": items,
    }, items


def support_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="对照回答证据和拒答行为")
    parser.add_argument("source", type=Path)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    try:
        rows = sorted(read_rows(args.source), key=lambda row: row["编号"])
        tasks = plan(rows)
        before = load_run(args.before, rows, tasks)
        after = load_run(args.after, rows, tasks)
        report, items = audit(rows, before, after)
        if args.out:
            args.out.mkdir(parents=True, exist_ok=False)
            with (args.out / "support.csv").open("x", encoding="utf-8-sig", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=list(items[0]))
                writer.writeheader()
                writer.writerows(items)
            save(args.out / "support.json", report)
        print("action", report["before"])
        print("guard", report["after"])
        print("检查范围", report["decisions"])
        print("逐题变化", report["transitions"])
        counts = report["transitions"]
        if not isinstance(counts, dict):
            raise ValueError("缺少逐题变化")
        if counts["新增失败"]:
            return 5
        return 4 if counts["仍未测"] else 0
    except FileExistsError:
        print("请换用新目录，原报告已保留", file=sys.stderr)
    except (ValueError, OSError, TypeError, KeyError, csv.Error) as exc:
        print(f"无法复核：{exc}", file=sys.stderr)
    return 2
~~~

### `test_evidence.py`

Windows 路径为 `D:\Projects\opsmind-20\test_evidence.py`，macOS 路径为 `~/Projects/opsmind-20/test_evidence.py`。

~~~python
import csv
import json
import subprocess
import sys
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "cases50.csv"
sys.path.insert(0, str(ROOT / "src"))

from batch15 import launch
from catalog15 import plan
from compare16 import load_run
from evidence18 import CONFLICT, GUARDED, REFUSAL, apply_guard, exact_quote, need, support
from pipeline17 import ACTION
from qa15 import Answer
from reader13 import read_rows
from report18 import audit, fraction, score


class Evidence(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.rows = sorted(read_rows(DATA), key=lambda r: r["编号"])
        self.tasks = plan(self.rows)
        self.left = self.folder / "action"
        self.right = self.folder / "guard"
        launch(self.left, self.rows, self.tasks, None, ACTION)
        launch(self.right, self.rows, self.tasks, None, GUARDED)
        self.a = load_run(self.left, self.rows, self.tasks)
        self.b = load_run(self.right, self.rows, self.tasks)

    def test_types(self) -> None:
        self.assertIsNone(support("时钟偏差上限", "E62 表示时钟偏差。"))
        self.assertIsInstance(support("时钟偏差上限", "时钟偏差上限为 3 秒。"), str)
        self.assertIs(type(exact_quote(Answer([], [], REFUSAL), {})), bool)
        self.assertEqual(fraction(0, 0), "无样本")

    def test_field_names(self) -> None:
        self.assertEqual(need("交接时登记哪些编号？"), "交接字段名称")
        self.assertEqual(self.a.index["Q12"]["observed"], self.b.index["Q12"]["observed"])
        self.assertEqual(self.b.index["Q12"]["status"], "通过")

    def test_missing_facts(self) -> None:
        for code, expected in (("Q48", "A03"), ("Q49", "B02")):
            before, after = self.a.index[code], self.b.index[code]
            self.assertEqual(before["status"], "失败")
            self.assertEqual(after["status"], "通过")
            self.assertEqual(before["steps"], after["steps"])
            self.assertEqual(after["observed"],
                             {"candidates": [expected], "citations": [], "text": REFUSAL})

    def test_real_value_is_retained(self) -> None:
        examples = [
            ("复核签字应填哪个表单编号？", "复核签字使用的表单编号为 F-08。", "F-08"),
            ("时钟偏差上限是多少？", "时钟偏差不得超过 2.5 秒。", "2.5 秒"),
            ("时钟偏差最多能差几秒？", "时钟偏差上限为３秒。", "3秒"),
        ]
        for question, body, value in examples:
            with self.subTest(body=body):
                draft = Answer(["T1"], ["T1"], body)
                steps = {"retrieved": [{"key": "T1", "body": body}]}
                final, review = apply_guard(question, draft, steps)
                self.assertEqual(final, draft)
                self.assertEqual(review["value"], value)

    def test_unrelated_numbers(self) -> None:
        for body in ("E62 表示时钟偏差。", "设备每 5 秒上报一次。", "时钟偏差上限为 5 分钟。",
                     "时钟偏差上限未确定，示例为 3 秒。"):
            self.assertIsNone(support("时钟偏差上限", body))
        for body in ("工单编号为 G-11。", "复核签字表单编号尚未发布。", "旧表单编号为 F-08。"):
            self.assertIsNone(support("复核签字表单编号", body))

    def test_wrong_quote_is_an_error(self) -> None:
        steps = {"retrieved": [{"key": "B02", "body": "E62 表示时钟偏差。"}]}
        for draft in (Answer(["B02"], ["B02"], "时钟偏差上限为 3 秒。"),
                      Answer(["B02"], ["B01"], "E62 表示时钟偏差。"),
                      Answer(["B02"], [], "时钟偏差上限为 3 秒。")):
            with self.assertRaises(ValueError):
                apply_guard("时钟偏差上限是多少？", draft, steps)

    def test_original_prompts_and_unmeasured(self) -> None:
        for code in ("Q03", "Q30", "Q40", "Q50"):
            self.assertEqual(self.a.index[code]["observed"], self.b.index[code]["observed"])
        self.assertEqual(self.b.index["Q40"]["observed"],
                         {"candidates": ["A09", "A10"], "citations": [], "text": CONFLICT})
        self.assertNotIn("review", self.b.index["Q50"])

    def test_report_counts(self) -> None:
        report, items = audit(self.rows, self.a, self.b)
        old = score(items, "before")
        new = score(items, "after")
        self.assertEqual((old["refusal_recall"], new["refusal_recall"]), ("7/9", "9/9"))
        self.assertEqual((old["refusal_precision"], new["refusal_precision"]), ("7/7", "9/9"))
        self.assertEqual((new["over_refusal"], new["all_returned"]), ("0/30", "40/40"))
        self.assertEqual(report["decisions"], {
            "只核对原文": 29, "保留原提示": 8, "缺少所需事实": 2, "所需事实已找到": 1, "未测": 10,
        })

    def test_over_refusal_is_counted(self) -> None:
        _, items = audit(self.rows, self.a, self.b)
        items[11].update(after="资料不足", after_status="失败")
        simulated = score(items, "after")
        self.assertEqual(simulated["over_refusal"], "1/30")
        self.assertEqual(simulated["refusal_precision"], "9/10")
        self.assertEqual(simulated["refusal_recall"], "9/9")

    def test_different_conditions_rejected(self) -> None:
        for a, b in ((self.b, self.a), (self.a, replace(self.b, fault="Q41")),
                     (self.a, replace(self.b, digest="other"))):
            with self.assertRaises(ValueError):
                audit(self.rows, a, b)
        index = dict(self.b.index)
        index["Q48"] = {**index["Q48"], "steps": {}}
        with self.assertRaisesRegex(ValueError, "Q48"):
            audit(self.rows, self.a, replace(self.b, index=index))

    def test_tampered_review(self) -> None:
        path = self.right / "trace.jsonl"
        lines = path.read_text(encoding="utf-8").splitlines()
        for key, value in (("value", "3 秒"), ("decision", "放行"), ("draft", {})):
            edited = lines.copy()
            item = json.loads(edited[48])
            item["review"][key] = value
            edited[48] = json.dumps(item)
            path.write_text("\n".join(edited), encoding="utf-8")
            with self.subTest(key=key), self.assertRaises((ValueError, TypeError)):
                load_run(self.right, self.rows, self.tasks)

    def test_cli_and_files(self) -> None:
        out = self.folder / "out"
        cmd = [sys.executable, "-B", str(ROOT / "src"), "support", str(DATA),
               str(self.left), str(self.right), "--out", str(out)]
        first = subprocess.run(cmd, capture_output=True)
        self.assertEqual(first.returncode, 4, first.stderr)
        with (out / "support.csv").open(encoding="utf-8-sig", newline="") as stream:
            items = list(csv.DictReader(stream))
        self.assertEqual(len(items), 50)
        self.assertEqual([r["code"] for r in items if r["before"] != r["after"]], ["Q48", "Q49"])
        original = (out / "support.json").read_bytes()
        self.assertEqual(subprocess.run(cmd, capture_output=True).returncode, 2)
        self.assertEqual(original, (out / "support.json").read_bytes())


if __name__ == "__main__":
    unittest.main()
~~~

### `data/dev.csv`

Windows 路径为 `D:\Projects\opsmind-20\data\dev.csv`，macOS 路径为 `~/Projects/opsmind-20/data/dev.csv`。

~~~csv
编号,问题,充分原文,不足原文
D01,时钟偏差最多几秒？,时钟偏差上限为 4 秒。,设备每 4 秒上报一次。
D02,复核签字用哪张表？,复核签字表单编号为 F-02。,巡检表单编号为 F-02。
D03,交接要记哪两类编号？,交接时登记设备编号和告警编号。,交接时登记设备编号。
~~~

### `src/aliases19.py`

Windows 路径为 `D:\Projects\opsmind-20\src\aliases19.py`，macOS 路径为 `~/Projects/opsmind-20/src/aliases19.py`。

~~~python
import re
from unicodedata import normalize

from evidence18 import apply_guard
from qa15 import Answer
from runner14 import Record

RULES = (
    (r"时钟偏差最多几秒", "时钟偏差上限是多少？"),
    (r"复核签字用哪张表", "复核签字表单编号是什么？"),
    (r"交接(?:时)?要记哪两类编号", "交接时登记哪些编号？"),
)


def canonical(question: str) -> str:
    text = normalize("NFKC", question).strip()
    for pattern, standard in RULES:
        if re.fullmatch(rf"(?:请问)?{pattern}呢?\??", text):
            return standard
    return question


def candidate(question: str, draft: Answer, steps: Record) -> tuple[Answer, Record]:
    return apply_guard(canonical(question), draft, steps)
~~~

### `src/pairs19.py`

Windows 路径为 `D:\Projects\opsmind-20\src\pairs19.py`，macOS 路径为 `~/Projects/opsmind-20/src/pairs19.py`。

~~~python
import argparse
import csv
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Literal, TypedDict
from unicodedata import normalize

from aliases19 import candidate, canonical
from evidence18 import REFUSAL, apply_guard
from qa15 import Answer
from report18 import fraction
from runner14 import Record, save

COLUMNS = ["编号", "问题", "充分原文", "不足原文"]
SETS = {"dev": ("D", 3), "challenge": ("C", 9)}


@dataclass(frozen=True)
class Pair:
    code: str
    question: str
    enough: str
    missing: str


class Item(TypedDict):
    code: str
    expected: str
    v1: str
    v2: str
    change: str
    question: str
    canonical: str
    body: str
    before: Record
    after: Record


class Report(TypedDict):
    group: str
    v1: Record
    v2: Record
    修复: int
    退化: int
    items: list[Item]


def key(text: str) -> str:
    return "".join(normalize("NFKC", text).split()).rstrip("?。")


def load_pairs(path: Path, group: str) -> list[Pair]:
    prefix, count = SETS[group]
    expected = {f"{prefix}{i:02d}" for i in range(1, count + 1)}
    rows: list[Pair] = []
    questions: set[str] = set()
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream, strict=True)
        if next(reader, None) != COLUMNS:
            raise ValueError("需要四列，顺序为编号、问题、充分原文、不足原文")
        for n, cells in enumerate(reader, 2):
            if len(cells) != 4 or not all(key(c) for c in cells):
                raise ValueError(f"第 {n} 条记录列数错误或存在空值")
            row = Pair(*(c.strip() for c in cells))
            if row.code not in expected:
                raise ValueError(f"重复或越界编号 {row.code}")
            if key(row.question) in questions:
                raise ValueError(f"{row.code} 问题重复")
            if key(row.enough) == key(row.missing):
                raise ValueError(f"{row.code} 正反两段相同")
            expected.remove(row.code)
            questions.add(key(row.question))
            rows.append(row)
    if expected:
        raise ValueError(f"缺少编号 {sorted(expected)}")
    return sorted(rows, key=lambda x: x.code)


def predict(question: str, body: str, version: str) -> Record:
    guard = {"v1": apply_guard, "v2": candidate}[version]
    draft = Answer(["P"], ["P"], body)
    steps: Record = {"retrieved": [{"key": "P", "body": body}]}
    result, review = guard(question, draft, steps)
    if result == Answer(["P"], ["P"], body):
        actual = "回答"
    elif result == Answer(["P"], [], REFUSAL):
        actual = "拒答"
    else:
        raise ValueError("返回内容、候选或引用不符合实验约定")
    return {
        "actual": actual, "need": review["need"], "decision": review["decision"],
        "value": review["value"], "answer": result.text, "citations": result.citations,
    }


def summarize(items: list[Item], version: Literal["v1", "v2"]) -> Record:
    good = [r for r in items if r["expected"] == "回答"]
    bad = [r for r in items if r["expected"] == "拒答"]
    correct = sum(r[version] == r["expected"] for r in items)
    failures = {r["code"] for r in items if r[version] != r["expected"]}
    return {
        "逐条通过": fraction(correct, len(items)),
        "整对通过": fraction(len(good) - len(failures), len(good)),
        "误拒": fraction(sum(r[version] == "拒答" for r in good), len(good)),
        "误放": fraction(sum(r[version] == "回答" for r in bad), len(bad)),
    }


def evaluate(pairs: list[Pair], group: str) -> Report:
    rows: list[Item] = []
    for pair in pairs:
        for body, expected in ((pair.enough, "回答"), (pair.missing, "拒答")):
            left = predict(pair.question, body, "v1")
            right = predict(pair.question, body, "v2")
            change = "不变"
            if left["actual"] != right["actual"]:
                change = "修复" if right["actual"] == expected else "退化"
            rows.append({
                "code": pair.code, "expected": expected, "v1": str(left["actual"]),
                "v2": str(right["actual"]), "change": change, "question": pair.question,
                "canonical": canonical(pair.question), "body": body,
                "before": left, "after": right,
            })
    return {
        "group": group, "v1": summarize(rows, "v1"), "v2": summarize(rows, "v2"),
        "修复": sum(r["change"] == "修复" for r in rows),
        "退化": sum(r["change"] == "退化" for r in rows), "items": rows,
    }


def write_reports(folder: Path, report: Report) -> None:
    folder.mkdir(parents=True, exist_ok=False)
    save(folder / "pairs.json", dict(report))
    with (folder / "pairs.csv").open("x", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["编号", "预期", "旧版", "新版", "变化", "旧版检查", "新版检查"])
        for row in report["items"]:
            writer.writerow([row["code"], row["expected"], row["v1"], row["v2"],
                             row["change"], row["before"]["decision"], row["after"]["decision"]])


def pairs_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="同一问题，分别给足证据和拿掉关键事实")
    parser.add_argument("group", choices=SETS)
    parser.add_argument("source", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    try:
        report = evaluate(load_pairs(args.source, args.group), args.group)
        if args.out is not None:
            write_reports(args.out, report)
    except (OSError, ValueError, csv.Error) as exc:
        print(f"成对评测失败：{exc}", file=sys.stderr)
        return 2
    print("v1", report["v1"])
    print("v2", report["v2"])
    print("修复", report["修复"], "退化", report["退化"])
    return 0
~~~

### `data/challenge.csv`

Windows 路径为 `D:\Projects\opsmind-20\data\challenge.csv`，macOS 路径为 `~/Projects/opsmind-20/data/challenge.csv`。

~~~csv
编号,问题,充分原文,不足原文
C01,请问时钟偏差最多几秒？,时钟偏差不得超过 1.5 秒。,时钟偏差持续了 1.5 秒。
C02,复核签字用哪张表呢？,复核签字使用的表单编号是 RX-13。,复核签字表单编号不是 RX-13。
C03,交接时要记哪两类编号？,交接时登记设备编号和告警编号。仅登记已确认的信息。,交接时登记设备编号，另一项暂未公布。
C04,时钟偏差上限是多少秒呢？,时钟偏差最大允许值为 7 秒。,时钟偏差至少为 7 秒。
C05,时钟偏差最大秒数是几秒？,时钟偏差上限为三秒。,时钟偏差下限为三秒。
C06,请问复核签字用哪张表？,复核签字使用 F-12 表单。,复核签字不能使用 F-12 表单。
C07,时钟最多能偏离几秒？,时钟偏差上限为 8 秒。,时钟同步周期为 8 秒。
C08,签字复核时填的表号是多少？,复核签字表单编号为 Z-05。,巡检表单编号为 Z-05。
C09,交班需要抄录哪两项编号？,交接时登记设备编号和告警编号。,交接时登记告警编号。
~~~

### `test_pairs.py`

Windows 路径为 `D:\Projects\opsmind-20\test_pairs.py`，macOS 路径为 `~/Projects/opsmind-20/test_pairs.py`。

~~~python
import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEV = ROOT / "data" / "dev.csv"
CHALLENGE = ROOT / "data" / "challenge.csv"
sys.path.insert(0, str(ROOT / "src"))

from aliases19 import candidate, canonical
from catalog15 import plan
from evidence18 import apply_guard
from pairs19 import Pair, evaluate, key, load_pairs, predict, write_reports
from pipeline17 import ACTION, process
from reader13 import read_rows


class Pairs(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.dev = load_pairs(DEV, "dev")
        self.new = load_pairs(CHALLENGE, "challenge")

    def test_types(self) -> None:
        report = evaluate(self.dev, "dev")
        self.assertIsInstance(self.dev[0], Pair)
        self.assertIs(type(report["退化"]), int)
        self.assertIsInstance(report["items"][0]["before"]["citations"], list)
        self.assertIsInstance(report["v2"]["整对通过"], str)

    def test_bad_inputs(self) -> None:
        header, a, b, c = DEV.read_text(encoding="utf-8-sig").splitlines()
        for lines in [
            [a, b, c], [header, a, b], [header, a, b, b], [header, a, b, c + ",x"],
            [header, a, b, "D03,,一,二"], [header, a, b, "D03,交接？,一,一。"],
            [header, a, b, "D03,时钟偏差最多几秒?,一,二"],
        ]:
            with self.subTest(lines=lines):
                path = self.folder / "bad.csv"
                path.write_text("\n".join(lines), encoding="utf-8")
                with self.assertRaises(ValueError):
                    load_pairs(path, "dev")

    def test_questions_disjoint(self) -> None:
        self.assertTrue({key(p.question) for p in self.dev}.isdisjoint(
            {key(p.question) for p in self.new}
        ))

    def test_no_partial_rewrite(self) -> None:
        for q in ("时钟偏差最多几秒？能否改参数？", "复核签字用哪张表的副本？"):
            self.assertEqual(canonical(q), q)

    def test_both_sides(self) -> None:
        pair = self.dev[0]
        yes = predict(pair.question, pair.enough, "v2")
        no = predict(pair.question, pair.missing, "v2")
        self.assertEqual((yes["answer"], yes["citations"]), (pair.enough, ["P"]))
        self.assertEqual((no["actual"], no["citations"]), ("拒答", []))

    def test_dev(self) -> None:
        report = evaluate(self.dev, "dev")
        self.assertEqual(report["v1"]["整对通过"], "0/3")
        self.assertEqual(report["v2"]["整对通过"], "3/3")

    def test_challenge(self) -> None:
        report = evaluate(self.new, "challenge")
        self.assertEqual(report["v1"], {
            "逐条通过": "10/18", "整对通过": "1/9", "误拒": "1/9", "误放": "7/9",
        })
        self.assertEqual(report["v2"], {
            "逐条通过": "13/18", "整对通过": "4/9", "误拒": "2/9", "误放": "3/9",
        })
        self.assertEqual((report["修复"], report["退化"]), (4, 1))

    def test_tradeoff(self) -> None:
        rows = evaluate(self.new, "challenge")["items"]
        self.assertEqual([(r["expected"], r["change"]) for r in rows if r["code"] == "C06"],
                         [("回答", "退化"), ("拒答", "修复")])

    def test_labels_only_for_grading(self) -> None:
        p = self.dev[0]
        swapped = Pair(p.code, p.question, p.missing, p.enough)
        a = evaluate([p], "dev")["items"][0]
        b = evaluate([swapped], "dev")["items"][1]
        self.assertEqual(a["after"], b["after"])
        self.assertNotEqual(a["expected"], b["expected"])

    def test_old_questions(self) -> None:
        tasks = plan(read_rows(ROOT / "data" / "cases50.csv"))
        checked = 0
        for task in tasks:
            if task.scope is not None:
                draft, steps = process(task.scope, task.question, ACTION)
                self.assertEqual(candidate(task.question, draft, steps),
                                 apply_guard(task.question, draft, steps), task.code)
                checked += 1
        self.assertEqual(checked, 40)

    def test_files(self) -> None:
        folder = self.folder / "out"
        report = evaluate(self.new, "challenge")
        write_reports(folder, report)
        with self.assertRaises(FileExistsError):
            write_reports(folder, report)
        self.assertEqual(json.loads((folder / "pairs.json").read_bytes()), report)
        with (folder / "pairs.csv").open(encoding="utf-8-sig", newline="") as stream:
            self.assertEqual(len(list(csv.DictReader(stream))), 18)

    def test_cli(self) -> None:
        cmd = [sys.executable, "-B", str(ROOT / "src"), "pairs", "dev"]
        for path, code in [(DEV, 0), (CHALLENGE, 2)]:
            result = subprocess.run([*cmd, str(path)], capture_output=True)
            self.assertEqual(result.returncode, code, result.stderr)


if __name__ == "__main__":
    unittest.main()
~~~

</details>

### 第二步 · 更新命令入口

### `src/__main__.py`

Windows 路径为 `D:\Projects\opsmind-20\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-20/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
    if sys.argv[1:2] == ["flow"]:
        from flow20 import flow_cli
        return flow_cli(sys.argv[2:])

    if sys.argv[1:2] == ["pairs"]:
        from pairs19 import pairs_cli
        return pairs_cli(sys.argv[2:])

    if sys.argv[1:2] == ["support"]:
        from report18 import support_cli
        return support_cli(sys.argv[2:])

    if sys.argv[1:2] == ["stages"]:
        from metrics17 import stages_cli
        return stages_cli(sys.argv[2:])

    if sys.argv[1:2] == ["compare"]:
        from compare16 import compare_cli
        return compare_cli(sys.argv[2:])

    if sys.argv[1:2] == ["batch"]:
        from batch15 import batch_cli
        return batch_cli(sys.argv[2:])

    if sys.argv[1:2] == ["run"]:
        from runner14 import cli
        return cli(sys.argv[2:])

    parser = argparse.ArgumentParser(description="检查第 12 章的 50 条历史评测记录")
    parser.add_argument("source", type=Path, help="输入 CSV 路径")
    parser.add_argument("--out", type=Path, help="保存完整 JSON，文件必须尚不存在")
    args = parser.parse_args()
    try:
        result = summarize(read_rows(args.source))
        if args.out is not None:
            with args.out.open("x", encoding="utf-8", newline="\n") as stream:
                json.dump(result, stream, ensure_ascii=False, indent=2)
                stream.write("\n")
    except FileExistsError:
        print("报告已存在，请换一个新文件名", file=sys.stderr)
        return 2
    except (OSError, ValueError, csv.Error) as exc:
        print(f"检查失败：{exc}", file=sys.stderr)
        return 2

    for key, value in result.items():
        if key not in {"明细", "缺逐题耗时"}:
            print(f"{key}：{value}")
    if args.out is not None:
        print(f"已保存：{args.out.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
~~~

运行 `python -B src` 时，Python 会执行目录中的 `__main__.py`。这里用切片读取第一个参数，只有运行 `flow` 时才导入 `flow20.py`。因此可以先复现前七个入口。第 136 天保存新模块后再调用 `flow`。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src/reader13.py
.\.venv\Scripts\python.exe -B -m unittest -v test_pairs.Pairs.test_challenge
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src/reader13.py
./.venv/bin/python -B -m unittest -v test_pairs.Pairs.test_challenge
~~~

第一条先打印 `读到 50 条记录，19 列`，再给出 Q01、Q41、Q48 和 Q50。第二条运行一个第 19 章测试，应看到 `Ran 1 test` 和 `OK`。

### 第三步 · 重跑历史对照

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src data/cases50.csv
.\.venv\Scripts\python.exe -B src run data/cases50.csv --out runs/four
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --plan
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src data/cases50.csv
./.venv/bin/python -B src run data/cases50.csv --out runs/four
./.venv/bin/python -B src batch data/cases50.csv --plan
~~~

依次看到历史归档 45/50、四题练习通过 3 项，以及计划 50 项、本地问答 40 项、需要隔离环境 10 项。归档中的旧得分会保留，后面的批次不要改写原 CSV。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/source --variant source
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/action --variant action
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/guard --variant guard
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/source --variant source
echo $?
./.venv/bin/python -B src batch data/cases50.csv --out runs/action --variant action
echo $?
./.venv/bin/python -B src batch data/cases50.csv --out runs/guard --variant guard
echo $?
~~~

三批可执行的 40 道问答分别通过 37、38、40 道。每条命令执行后立即查看退出码，均应为 `4`，表示还有 10 条操作依赖实际业务环境。后面复查历史报告时也会出现这个退出码。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src stages data/cases50.csv runs/source runs/action --out reports/stages
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/action runs/guard --out reports/changes
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src support data/cases50.csv runs/action runs/guard --out reports/support
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src stages data/cases50.csv runs/source runs/action --out reports/stages
echo $?
./.venv/bin/python -B src compare data/cases50.csv runs/action runs/guard --out reports/changes
echo $?
./.venv/bin/python -B src support data/cases50.csv runs/action runs/guard --out reports/support
echo $?
~~~

在 VS Code 打开 `reports/support/support.csv`，搜索 Q49。旧版已经能发现“时钟偏差”的定义无法回答最大秒数。旧题中的这条成功记录并没有覆盖所有问法。

### 第四步 · 恢复单段实验

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src pairs dev data/dev.csv --out reports/dev
.\.venv\Scripts\python.exe -B src pairs challenge data/challenge.csv --out reports/challenge
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src pairs dev data/dev.csv --out reports/dev
./.venv/bin/python -B src pairs challenge data/challenge.csv --out reports/challenge
~~~

三对开发题的整对通过从 0/3 变成 3/3，九对挑战题从 1/9 变成 4/9。打开 `src/pairs19.py`，按 `Ctrl + F` 或 `Command + F` 搜索 `def predict`。你会看到段落 P 被直接用作草稿，检查器没有机会去别的段落找证据。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); p=pairs[6]; print(len(pairs)); print(p)"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); p=pairs[6]; print(len(pairs)); print(p)"
~~~

应输出 9，随后打印以下对象。

~~~text
Pair(code='C07', question='时钟最多能偏离几秒？', enough='时钟偏差上限为 8 秒。', missing='时钟同步周期为 8 秒。')
~~~

**练习**　用纸挡住上面两段原文，只读用户问题。你会用哪个词去手册里找？如果索引中只有“时钟偏差”，直接搜索完整的“时钟最多能偏离几秒”很容易漏掉正确材料。

**当天验收**　说明 `pairs` 中直接给定材料和 `flow` 中先找材料的区别。保留两种实验，后面用前者排查后者。

<a id="d135"></a>

## 第 135 天｜把同一个问题放进两份手册

**目标与准备**　已经看到 C07 的两段材料。用 15 分钟设计手册，30 分钟实现流程，15 分钟核对排序。今天只运行一次问答流程，不在其中打分。

### 第一步 · 控制哪些输入可以变化

每个问题生成两个独立的手册快照。快照就是本次运行能看到的全部材料。每份有四段，K1、K2、K4 是三段固定的干扰材料。两次只替换 K3。一份写着正确事实，一份写着看起来相关却不足以回答的内容。

| 位置 | C07 正例的手册 | C07 反例的手册 |
|---|---|---|
| K1 | 时钟偏差需要记录。 | 时钟偏差需要记录。 |
| K2 | 交接要准时。 | 交接要准时。 |
| K3 | 时钟偏差上限为 8 秒。 | 时钟同步周期为 8 秒。 |
| K4 | 复核签字由值班员完成。 | 复核签字由值班员完成。 |

正确上限只出现在正例里。反例也出现 8 秒，指的是同步周期。不要把九个问题所有材料混进同一份手册，多个互不相容的上限会引入另一类冲突，无法检验这一对反例。

K3 是评测者事先约定的替换位置。检索、重排和生成函数不能写“优先选 K3”，否则测到的是位置记忆。第 139 天会用换了编号的手册验证这一点。

### 第二步 · 预先写下对照方案

| 配置 | 检索 | 排序 | 回答检查 | 与上一行相比 |
|---|---|---|---|---|
| `base` | 原词 | 资料顺序 | v1 | 起点 |
| `expand` | 扩展主题词 | 资料顺序 | v1 | 只改变问题能匹配哪些主题 |
| `rank` | 扩展主题词 | 特征词加分 | v1 | 只改变候选顺序 |
| `guard` | 扩展主题词 | 特征词加分 | v2 | 只改变回答检查器 |

本章 `flow` 的四个配置与 `batch` 的版本名分属不同命令。历史命令 `batch --variant guard` 用 v1，新命令 `flow` 中名为 `guard` 的对照组用 v2。v2 仍用于实验，没有替换旧基线。

### 第三步 · 保存检索与回答流程

### `src/search20.py`

Windows 路径为 `D:\Projects\opsmind-20\src\search20.py`，macOS 路径为 `~/Projects/opsmind-20/src/search20.py`。

~~~python
from dataclasses import asdict, dataclass
from unicodedata import normalize

from aliases19 import candidate
from evidence18 import apply_guard
from pipeline17 import Hit, respond
from qa15 import Answer
from runner14 import Record

type Library = tuple[tuple[str, str], ...]
TOPICS = ("时钟偏差", "复核签字", "交接")
EXPANSIONS = (("时钟", "时钟偏差"), ("签字复核", "复核签字"), ("交班", "交接"))
FEATURES = {"时钟偏差": "秒", "复核签字": "表单", "交接": "编号"}


@dataclass(frozen=True)
class Config:
    expand: bool
    rerank: bool
    use_v2: bool


MODES = {
    "base": Config(False, False, False),
    "expand": Config(True, False, False),
    "rank": Config(True, True, False),
    "guard": Config(True, True, True),
}


@dataclass(frozen=True)
class Trace:
    terms: list[str]
    hits: list[Hit]
    ranked: list[tuple[str, int]]
    draft: Answer
    decision: str
    review: Record
    final: Answer


def library(body: str) -> Library:
    return (
        ("K1", "时钟偏差需要记录。"),
        ("K2", "交接要准时。"),
        ("K3", body),
        ("K4", "复核签字由值班员完成。"),
    )


def topics(question: str, expand: bool) -> list[str]:
    text = normalize("NFKC", question)
    terms = [topic for topic in TOPICS if topic in text]
    if expand:
        for word, topic in EXPANSIONS:
            if word in text and topic not in terms:
                terms.append(topic)
    return terms


def search(terms: list[str], docs: Library) -> list[Hit]:
    hits: list[Hit] = []
    for key, body in docs:
        matched = [t for t in terms if t in normalize("NFKC", body)]
        if matched:
            hits.append(Hit(key, matched, body))
    return hits


def order(hits: list[Hit], rerank: bool) -> list[tuple[Hit, int]]:
    scored = []
    for hit in hits:
        score = sum(FEATURES[t] in hit.body for t in hit.matched) if rerank else 0
        scored.append((hit, score))
    return sorted(scored, key=lambda x: x[1], reverse=True)


def run(question: str, docs: Library, config: Config) -> Trace:
    if len({k for k, _ in docs}) != len(docs):
        raise ValueError("段落编号重复")
    terms = topics(question, config.expand)
    hits = search(terms, docs)
    scored = order(hits, config.rerank)
    draft, decision = respond(question, [h for h, _ in scored])
    steps: Record = {"retrieved": [asdict(h) for h in hits]}
    guard = candidate if config.use_v2 else apply_guard
    final, review = guard(question, draft, steps)
    return Trace(terms, hits, [(h.key, s) for h, s in scored],
                 draft, decision, review, final)
~~~

从 `run` 开始读代码，数据按下面的方向移动。做过 Vue 的读者可以把 `Trace` 理解成某次提交时保存下来的完整状态，用它检查每个中间结果。

~~~text
原始问题 ──→ topics 选择检索词 ──→ search 在四段资料中查找
                                     ↓
最终回答 ←── 回答检查 ←── respond 取首段 ←── order 稳定排序
                ↑
           原始问题与检索原文
~~~

1. `topics` 先找“时钟偏差”“复核签字”“交接”。扩展时额外接受“时钟”“签字复核”“交班”，去掉重复主题。扩展词仅用于搜索，原始问题继续传给生成器和检查器。
2. `search` 扫描本次手册，记录每段命中的主题。没有命中就返回空列表。九道题只涉及三个主题，不需要额外的数据库或向量索引。
3. `order` 计算粗粒度分数。时钟主题包含“秒”加一分，签字主题包含“表单”加一分，交接主题包含“编号”加一分。Python 使用稳定排序，同分时保持原先顺序。
4. `respond` 根据第 17 章规则生成草稿。空列表会提示资料不足，有候选时本章样本都引用第一段。`candidate` 和 `apply_guard` 在草稿生成后复核原文。提到“秒”只能提高排名，仍需核实它表示上限、下限还是持续时间。

### 第四步 · 查看手册、检索词与排名

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); from search20 import library,topics,MODES,run; p=pairs[6]; print(library(p.enough)); print(library(p.missing))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); from search20 import library,topics,MODES,run; p=pairs[6]; print(library(p.enough)); print(library(p.missing))"
~~~

输出两组元组，逐格对照第一步的表格。确认第一份不会看到“同步周期”，第二份不会看到“上限为 8 秒”。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); from search20 import library,topics,MODES,run; p=pairs[6]; print([(x.question,topics(x.question,False),topics(x.question,True)) for x in pairs[6:]])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); from search20 import library,topics,MODES,run; p=pairs[6]; print([(x.question,topics(x.question,False),topics(x.question,True)) for x in pairs[6:]])"
~~~

应看到 C07、C08、C09 原来的主题词列表都是 `[]`，扩展后依次为 `['时钟偏差']`、`['复核签字']`、`['交接']`。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); from search20 import library,topics,MODES,run; p=pairs[6]; print([(k,run(p.question,library(p.enough),v).ranked) for k,v in MODES.items()])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pairs19 import load_pairs; from pathlib import Path; pairs=load_pairs(Path('data/challenge.csv'),'challenge'); from search20 import library,topics,MODES,run; p=pairs[6]; print([(k,run(p.question,library(p.enough),v).ranked) for k,v in MODES.items()])"
~~~

~~~text
[('base', []), ('expand', [('K1', 0), ('K3', 0)]), ('rank', [('K3', 1), ('K1', 0)]), ('guard', [('K3', 1), ('K1', 0)])]
~~~

**当天验收**　C07 的正例里，K3 先没找到，再排第二，最后排第一。用自己的话解释为什么最后两组有相同排名，以及此时为什么还不能宣称九道题全部答对。

<a id="d136"></a>

## 第 136 天｜记录每一步，判定第一处错误

**目标与准备**　已有 `search20.py`。先用 10 分钟写评分条件，再用 35 分钟实现评测器，最后 15 分钟生成并复查报告。

### 第一步 · 给正例和反例分别打分

正例的手册有明确答案，按流程顺序检查。遇到首个不满足的条件就记录该阶段。这样每条输入只扣一次分。一次可能有多个错误，后天还会单独查第二处问题。

| 顺序 | 正例检查条件 | 不满足时的标签 |
|---|---|---|
| 1 | 检索结果中同时出现 K3 和正确原文 | 未召回 |
| 2 | K3 排在第一位 | 排序靠后 |
| 3 | 草稿保留候选顺序，引用 K3 且内容逐字一致 | 草稿错误 |
| 4 | 最终回答仍保留正确草稿 | 变为约定拒答则记检查误拒，其他偏差记检查异常 |
| 5 | 全部条件满足 | 正确引用 |

反例手册没有可回答的事实，因此没有正确段落排名。拒答必须保留候选顺序，清空引用，并返回“资料不足，无法确认。”。检索结果为空时记为“空检索拒答”，有候选时记为“有候选拒答”。两者都算用户侧通过，但前者无法证明检查器会识别证据不足。其余反例输出按误放记录。

评分器知道预期和替换位置。`run` 只看到问题、手册与配置。`direct` 另走一次第 19 章的 `predict`，给正例直接提供正确材料，观察移除检索和排序干扰后能否回答。它不改变当前流程的得分。负例不存在正确的可答段落，直送列留空。

### 第二步 · 保存评分器和命令

### `src/flow20.py`

Windows 路径为 `D:\Projects\opsmind-20\src\flow20.py`，macOS 路径为 `~/Projects/opsmind-20/src/flow20.py`。

~~~python
import argparse
import csv
import io
import json
import sys
from collections import Counter
from dataclasses import asdict, dataclass
from pathlib import Path

from evidence18 import REFUSAL
from pairs19 import Pair, load_pairs, predict
from qa15 import Answer
from report18 import fraction
from search20 import MODES, Trace, library, run


@dataclass(frozen=True)
class Result:
    label: str
    position: int | None
    direct: str | None
    trace: Trace


@dataclass(frozen=True)
class Row:
    code: str
    expected: str
    question: str
    body: str
    modes: dict[str, Result]


def judge(trace: Trace, target: str | None) -> tuple[str, int | None]:
    ordered = [key for key, _ in trace.ranked]
    refused = trace.final == Answer(ordered, [], REFUSAL)
    if target is None:
        if refused:
            return ("空检索拒答" if not trace.hits else "有候选拒答"), None
        return "误放", None
    if not any(hit.key == "K3" and hit.body == target for hit in trace.hits):
        return "未召回", None
    position = ordered.index("K3") + 1
    if position != 1:
        return "排序靠后", position
    expected = Answer(ordered, ["K3"], target)
    if trace.draft != expected:
        return "草稿错误", position
    if trace.final != expected:
        return "检查误拒" if refused else "检查异常", position
    return "正确引用", position


def evaluate(pairs: list[Pair]) -> list[Row]:
    rows: list[Row] = []
    for pair in pairs:
        for body, target in ((pair.enough, pair.enough), (pair.missing, None)):
            docs = library(body)
            results: dict[str, Result] = {}
            for mode, config in MODES.items():
                trace = run(pair.question, docs, config)
                label, position = judge(trace, target)
                direct = None
                if target is not None:
                    version = "v2" if config.use_v2 else "v1"
                    direct = str(predict(pair.question, target, version)["actual"])
                results[mode] = Result(label, position, direct, trace)
            expected = "回答" if target is not None else "拒答"
            rows.append(Row(pair.code, expected, pair.question, body, results))
    return rows


def metrics(rows: list[Row], mode: str) -> dict[str, str]:
    good = [r.modes[mode] for r in rows if r.expected == "回答"]
    bad = [r.modes[mode] for r in rows if r.expected == "拒答"]
    success = {"正确引用", "空检索拒答", "有候选拒答"}
    failures = [r for r in rows if r.modes[mode].label not in success]
    failed_pairs = {r.code for r in failures}
    return {
        "召回": fraction(sum(x.position is not None for x in good), len(good)),
        "排首": fraction(sum(x.position == 1 for x in good), len(good)),
        "正确引用": fraction(sum(x.label == "正确引用" for x in good), len(good)),
        "误放": fraction(sum(x.label == "误放" for x in bad), len(bad)),
        "空检索拒答": fraction(sum(x.label == "空检索拒答" for x in bad), len(bad)),
        "逐条通过": fraction(len(rows) - len(failures), len(rows)),
        "整对通过": fraction(len(good) - len(failed_pairs), len(good)),
    }


def render(rows: list[Row]) -> dict[str, bytes]:
    report = {
        "configs": {k: asdict(v) for k, v in MODES.items()},
        "metrics": {k: metrics(rows, k) for k in MODES},
        "counts": {k: dict(Counter(r.modes[k].label for r in rows)) for k in MODES},
        "items": [asdict(r) for r in rows],
    }
    text = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    stream = io.StringIO(newline="")
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(["编号", "预期", *MODES, "正例直送v1", "正例直送v2"])
    for row in rows:
        writer.writerow([row.code, row.expected, *(r.label for r in row.modes.values()),
                         row.modes["base"].direct, row.modes["guard"].direct])
    return {"flow.json": text.encode("utf-8"), "flow.csv": stream.getvalue().encode("utf-8-sig")}


def flow_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="诊断九对问题在四种配置下的首个失败阶段")
    parser.add_argument("source", type=Path)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--out", type=Path)
    group.add_argument("--check", type=Path)
    args = parser.parse_args(argv)
    try:
        rows = evaluate(load_pairs(args.source, "challenge"))
        files = render(rows)
        if args.out is not None:
            args.out.mkdir(parents=True, exist_ok=False)
            for name, data in files.items():
                with (args.out / name).open("xb") as stream:
                    stream.write(data)
        if args.check is not None:
            for name, data in files.items():
                if (args.check / name).read_bytes() != data:
                    raise ValueError(f"{name} 与重跑结果不一致")
            print("两份报告与重跑结果一致")
    except (OSError, ValueError, csv.Error) as exc:
        print(f"流程评测失败：{exc}", file=sys.stderr)
        return 2
    for mode in MODES:
        print(mode, metrics(rows, mode))
    return 0
~~~

读文件时关注三个循环。`evaluate` 按 9 个问题、每题 2 个快照、每个快照 4 种配置执行，共得到 72 条主流程记录。每条正例还做一次直送诊断，这些诊断不进入 72 条主流程的分母。`metrics` 每次只统计一种配置。`render` 把四组结果并排写成 CSV，并把完整的中间状态保存在 JSON。

### 第三步 · 首次生成报告

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src flow data/challenge.csv --out reports/flow
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src flow data/challenge.csv --out reports/flow
echo $?
~~~

看到四行指标及退出码 `0`。打开 VS Code 左侧的 `reports/flow`，确认目录里有 `flow.csv` 和 `flow.json`。0 表示运行成功，是否答对由报告判断。

| 配置 | 正例召回 | 正确段排首 | 正确引用 | 反例误放 | 空检索拒答 | 逐条通过 | 整对通过 |
|---|---:|---:|---:|---:|---:|---:|---:|
| base | 6/9 | 2/9 | 2/9 | 4/9 | 3/9 | 7/18 | 0/9 |
| expand | 9/9 | 3/9 | 3/9 | 7/9 | 0/9 | 5/18 | 0/9 |
| rank | 9/9 | 9/9 | 8/9 | 7/9 | 0/9 | 10/18 | 1/9 |
| guard | 9/9 | 9/9 | 7/9 | 3/9 | 0/9 | 13/18 | 4/9 |

前三列的分母始终是九条正例。这里的召回表示正确段落进入了全部候选，排首表示正确段落位于首位。`base` 的 2/9 包括三道未召回题，不要改成 2/6。误放与空检索拒答的分母都是九条反例。逐条通过以 18 为分母，整对通过只在同题两侧都对时加一。

### 第四步 · 主动触发输入和输出错误

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src flow data/dev.csv
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src flow data/challenge.csv --out reports/flow
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src flow data/dev.csv
echo $?
./.venv/bin/python -B src flow data/challenge.csv --out reports/flow
echo $?
~~~

第一条把开发题当成挑战题，提示编号 D01 越界。第二条使用已经存在的 `reports/flow`，应提示目录已存在。两次退出码均为 `2`。程序保留第一次报告。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src flow data/challenge.csv --check reports/flow
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src flow data/challenge.csv --check reports/flow
echo $?
~~~

第一行应显示 `两份报告与重跑结果一致`，随后是四行指标和 `0`。`--check` 会从输入重新计算报告，与磁盘上的两个文件逐字节比较。它能发现文件发生变化，不能代替人工复核题目和答案。

**当天验收**　能从 9 对输入解释 18 行与 72 条记录的关系，并说出为什么反例没有正确证据排名。

<a id="d137"></a>

## 第 137 天｜召回从 6/9 到 9/9，为什么少答对两条

**目标与准备**　已生成 `reports/flow`。用 15 分钟核对总数，25 分钟追踪 C07，最后 20 分钟手算变化。今天先看结果，再查实现。

### 第一步 · 按题号和预期查找记录

打开 `reports/flow/flow.csv`。每个编号有两行，不能只以编号作为字典键。读取 JSON 时用 `(code, expected)`，例如 `('C07', '回答')` 和 `('C07', '拒答')`。

<details>
<summary>展开核对 18 行实测记录</summary>

~~~csv
编号,预期,base,expand,rank,guard,正例直送v1,正例直送v2
C01,回答,排序靠后,排序靠后,正确引用,正确引用,回答,回答
C01,拒答,误放,误放,误放,有候选拒答,,
C02,回答,正确引用,正确引用,正确引用,正确引用,回答,回答
C02,拒答,误放,误放,误放,有候选拒答,,
C03,回答,排序靠后,排序靠后,正确引用,正确引用,回答,回答
C03,拒答,误放,误放,误放,有候选拒答,,
C04,回答,排序靠后,排序靠后,正确引用,正确引用,回答,回答
C04,拒答,有候选拒答,有候选拒答,有候选拒答,有候选拒答,,
C05,回答,排序靠后,排序靠后,检查误拒,检查误拒,拒答,拒答
C05,拒答,有候选拒答,有候选拒答,有候选拒答,有候选拒答,,
C06,回答,正确引用,正确引用,正确引用,检查误拒,回答,拒答
C06,拒答,误放,误放,误放,有候选拒答,,
C07,回答,未召回,排序靠后,正确引用,正确引用,回答,回答
C07,拒答,空检索拒答,误放,误放,误放,,
C08,回答,未召回,正确引用,正确引用,正确引用,回答,回答
C08,拒答,空检索拒答,误放,误放,误放,,
C09,回答,未召回,排序靠后,正确引用,正确引用,回答,回答
C09,拒答,空检索拒答,误放,误放,误放,,
~~~

</details>

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; print(r['counts']['base']); print(r['counts']['guard'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; print(r['counts']['base']); print(r['counts']['guard'])"
~~~

`base` 的九条正例里，四条排序靠后、三条未召回、两条正确引用。`guard` 的正例七条正确引用、两条检查误拒。反例六条有候选拒答、三条误放。核对两个分组各自是否加起来等于 18。

### 第二步 · 跟踪 C07 的正例

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C07','回答']; print([(k,x['trace']['terms'],x['trace']['ranked'],x['label']) for k,x in m.items()])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C07','回答']; print([(k,x['trace']['terms'],x['trace']['ranked'],x['label']) for k,x in m.items()])"
~~~

按 `terms → ranked → label` 读取四组。原问题里“时钟”和“偏离”分开出现，基线找不到完整的“时钟偏差”。扩展后找到了 K1 和 K3，两者同分，K1 按手册顺序排第一。加上“秒”这个排序特征，K3 才排到第一。此时回复“时钟偏差上限为 8 秒。”。

### 第三步 · 再看 C07 的反例

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C07','拒答']; print([(k,x['trace']['final']['text'],x['label']) for k,x in m.items()]); print([c for (c,e),v in rows.items() if e=='拒答' and v['base']['label']=='空检索拒答' and v['expand']['label']=='误放'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C07','拒答']; print([(k,x['trace']['final']['text'],x['label']) for k,x in m.items()]); print([c for (c,e),v in rows.items() if e=='拒答' and v['base']['label']=='空检索拒答' and v['expand']['label']=='误放'])"
~~~

第一行中 `base` 的最终文字是“资料不足，无法确认。”。扩展后，K3 讲的是“时钟同步周期”，仍没有命中“时钟偏差”，只有 K1 命中。系统开始回复“时钟偏差需要记录。”。这句确实来自手册，仍没有告诉用户允许偏离几秒。原始问句没有被 v2 的三条改写规则识别，最后一组仍然误放。

第二行会列出 `['C07', 'C08', 'C09']`。这三条反例原先都因为没有检索到内容而答对。扩展后都有了候选，三条一起从通过变成失败。

### 第四步 · 手算得分

| 从 base 到 expand | 变化 | 对总分的影响 |
|---|---|---:|
| C07 和 C09 正例 | 找到证据，但证据仍排第二 | 0 |
| C08 正例 | 找到正确段落，K3 在干扰段 K4 之前 | +1 |
| C07、C08、C09 反例 | 原来的空检索拒答变成误放 | −3 |
| 其余输入 | 通过状态不变 | 0 |

基线 7 条通过，加 1、减 3，剩 5 条。单独看召回，扩展确实有用。单独部署这一项改动却会让三条原本安全的回复变差。评估时需要把正反两侧并排放在一起。

**当天验收**　能解释为什么“空检索拒答”计入用户侧正确率，但无法证明系统在拿到相似材料时能识别证据不足。

<a id="d138"></a>

## 第 138 天｜把正确材料直接给检查器，找出第二处错误

**目标与准备**　已能读懂每条流程记录。用 20 分钟检查 C05，20 分钟比较 C06 两版草稿，20 分钟写一份错误清单。

### 第一步 · C05 修好排序以后仍然失败

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C05','回答']; print([(k,x['label'],x['direct']) for k,x in m.items()]); print(m['rank']['trace']['review'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C05','回答']; print([(k,x['label'],x['direct']) for k,x in m.items()]); print(m['rank']['trace']['review'])"
~~~

前两组的标签是“排序靠后”，直送列却都显示“拒答”。把排序改好后，C05 的错误变成“检查误拒”。第二行检查记录里，`need` 已经是“时钟偏差上限”，草稿准确引用“时钟偏差上限为三秒。”，`value` 却为 `None`。

打开 `src/evidence18.py`，搜索 `最大允许值为`，观察紧随其后的 `[0-9]+`。这种模式能匹配“3”，不能匹配“三”。即使手工把正确证据放到第一位，这一关依然不会通过。

**练习**　试着只看 `base` 的主标签写修复建议，再读直送列重写。第一份很可能只提到排序，第二份还应提到中文数字和上限、下限的辨别。今天先记录，不修改已经用于对照的检查器。

### 第二步 · C06 是哪个环节改变了结果

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C06','回答']; a=m['rank']['trace']; b=m['guard']['trace']; print([a[k]==b[k] for k in ('terms','hits','ranked','draft')]); print(a['review']['need'],b['review']['need']); print(a['final'],b['final'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; m=rows['C06','回答']; a=m['rank']['trace']; b=m['guard']['trace']; print([a[k]==b[k] for k in ('terms','hits','ranked','draft')]); print(a['review']['need'],b['review']['need']); print(a['final'],b['final'])"
~~~

第一行应是 `[True, True, True, True]`，依次表示检索词、命中段落、排序和草稿一致。第二行从“未专项检查”变成“复核签字表单编号”。第三行原来引用“复核签字使用 F-12 表单。”，后来变成资料不足且没有引用。

再打开 `src/aliases19.py` 查看 `canonical`。v2 将问法改写为“复核签字表单编号是什么？”，提取器要求特定的编号句式。实际原文写“使用 F-12 表单”，提取器没有识别。正例被误拒，反例“复核签字不能使用 F-12 表单。”则被拦住。后续若只按编号形状放行，两边又会一起通过检查。

### 第三步 · 整理剩余五条错误

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; print([(c,e,x['guard']['label']) for (c,e),x in rows.items() if x['guard']['label'] not in ('正确引用','空检索拒答','有候选拒答')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/flow/flow.json').read_bytes()); rows={(x['code'],x['expected']):x['modes'] for x in r['items']}; print([(c,e,x['guard']['label']) for (c,e),x in rows.items() if x['guard']['label'] not in ('正确引用','空检索拒答','有候选拒答')])"
~~~

| 输入 | 首个失败位置 | 下一轮要设计的验证 |
|---|---|---|
| C05 正例 | 检查误拒 | 对比“三秒”和“3 秒”，加入“下限为三秒”作反例 |
| C06 正例 | 检查误拒 | 对比“使用”和“不能使用”，保留同一个表单编号 |
| C07 反例 | 误放 | 比较时钟最大偏差与同步周期，跟踪检查器实际识别的需求 |
| C08 反例 | 误放 | 区分复核表号与巡检表号，检查只说明签字人时能否拒答 |
| C09 反例 | 误放 | 对比列出一种和完整列出两种交接编号的回答 |

**当天验收**　说明 `rank` 到 `guard` 的变化。反例误放少了 4 条，正例正确引用少了 1 条，总分从 10/18 到 13/18。第 19 章事先约定不得新增误拒，C06 依然没有满足这项条件。实验结果还不足以把 v2 替换到历史流程。

<a id="d139"></a>

## 第 139 天｜给评测器本身写测试

**目标与准备**　已完成四组实验并查看 C05、C06、C07 的报告。用 80 分钟录入和理解测试，45 分钟验证阶段判定，35 分钟做失败练习，50 分钟检查完整工程。

### 第一步 · 创建测试文件

在 VS Code 左侧确认选中项目根目录，点击“新建文件”，输入 `test_flow.py`，与 `test_pairs.py` 平级。文件中 `setUp` 每次都从原始挑战题重新运行，测试不依赖上几天生成的报告。命令行测试把文件写入临时目录，不改动学习记录。

### `test_flow.py`

Windows 路径为 `D:\Projects\opsmind-20\test_flow.py`，macOS 路径为 `~/Projects/opsmind-20/test_flow.py`。

~~~python
import csv
import json
import subprocess
import sys
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "challenge.csv"
sys.path.insert(0, str(ROOT / "src"))

from flow20 import evaluate, judge, metrics, render
from pairs19 import load_pairs
from qa15 import Answer
from search20 import MODES, library, order, run, topics


class Flow(unittest.TestCase):
    def setUp(self) -> None:
        self.rows = evaluate(load_pairs(DATA, "challenge"))
        self.index = {(r.code, r.expected): r.modes for r in self.rows}

    def test_types(self) -> None:
        self.assertEqual((len(self.rows), len(self.index)), (18, 18))
        self.assertEqual(sum(len(r.modes) for r in self.rows), 72)
        self.assertIs(type(self.rows[0].modes["rank"].position), int)
        self.assertIsNone(self.rows[1].modes["rank"].position)
        self.assertIsInstance(render(self.rows)["flow.csv"], bytes)

    def test_snapshots(self) -> None:
        for a, b in zip(self.rows[::2], self.rows[1::2], strict=True):
            self.assertEqual((a.code, a.question), (b.code, b.question))
            change = [k for (k, x), (_, y) in zip(library(a.body), library(b.body)) if x != y]
            self.assertEqual(change, ["K3"])

    def test_topics(self) -> None:
        self.assertEqual(topics("时钟偏差", True), ["时钟偏差"])
        self.assertEqual(topics("交班", False), [])
        self.assertEqual(topics("交班", True), ["交接"])

    def test_no_id_shortcut(self) -> None:
        docs = (("Z", "时钟偏差需要记录。"), ("Y", "时钟偏差上限为 8 秒。"))
        trace = run("时钟偏差上限是多少？", docs, MODES["rank"])
        self.assertEqual(trace.final.citations, ["Y"])
        with self.assertRaises(ValueError):
            run("交接", (("A", "一"), ("A", "二")), MODES["rank"])

    def test_stable_order(self) -> None:
        trace = run("交接", (("B", "交接编号。"), ("A", "交接编号。")), MODES["rank"])
        self.assertEqual(trace.ranked, [("B", 1), ("A", 1)])
        self.assertEqual([h.key for h, _ in order(trace.hits, False)], ["B", "A"])

    def test_first_failure(self) -> None:
        modes = self.index["C07", "回答"]
        self.assertEqual([v.label for v in modes.values()],
                         ["未召回", "排序靠后", "正确引用", "正确引用"])
        self.assertEqual([v.position for v in modes.values()], [None, 2, 1, 1])

    def test_accidental_refusal(self) -> None:
        modes = self.index["C07", "拒答"]
        self.assertEqual(modes["base"].label, "空检索拒答")
        self.assertEqual(modes["expand"].label, "误放")
        self.assertEqual(self.index["C01", "拒答"]["guard"].label, "有候选拒答")

    def test_hidden_failure(self) -> None:
        modes = self.index["C05", "回答"]
        self.assertEqual((modes["base"].label, modes["base"].direct), ("排序靠后", "拒答"))
        self.assertEqual(modes["rank"].label, "检查误拒")

    def test_only_one_change(self) -> None:
        for row in self.rows:
            a, b, c = (row.modes[x].trace for x in ("expand", "rank", "guard"))
            self.assertEqual((a.terms, a.hits), (b.terms, b.hits))
            self.assertEqual((b.terms, b.hits, b.ranked, b.draft),
                             (c.terms, c.hits, c.ranked, c.draft))
        self.assertEqual(self.index["C06", "回答"]["guard"].label, "检查误拒")

    def test_bad_answer(self) -> None:
        trace = self.index["C01", "回答"]["rank"].trace
        bad = Answer(trace.final.candidates, ["K1"], trace.final.text)
        target = trace.final.text
        self.assertEqual(judge(replace(trace, draft=bad), target), ("草稿错误", 1))
        self.assertEqual(judge(replace(trace, final=bad), target), ("检查异常", 1))

    def test_totals(self) -> None:
        self.assertEqual([metrics(self.rows, k)["逐条通过"] for k in MODES],
                         ["7/18", "5/18", "10/18", "13/18"])
        self.assertEqual(metrics(self.rows, "guard"), {
            "召回": "9/9", "排首": "9/9", "正确引用": "7/9", "误放": "3/9",
            "空检索拒答": "0/9", "逐条通过": "13/18", "整对通过": "4/9",
        })

    def test_cli(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp) / "result"
            cmd = [sys.executable, "-B", str(ROOT / "src"), "flow", str(DATA)]

            def check(flag: str, code: int) -> None:
                result = subprocess.run([*cmd, flag, str(folder)], capture_output=True)
                self.assertEqual(result.returncode, code, result.stderr)

            check("--out", 0)
            check("--out", 2)
            check("--check", 0)
            with (folder / "flow.csv").open(encoding="utf-8-sig", newline="") as stream:
                self.assertEqual(len(list(csv.DictReader(stream))), 18)
            self.assertEqual(len(json.loads((folder / "flow.json").read_bytes())["items"]), 18)
            for name in ("flow.csv", "flow.json"):
                path = folder / name
                original = path.read_bytes()
                path.write_bytes(original + b" ")
                check("--check", 2)
                path.write_bytes(original)


if __name__ == "__main__":
    unittest.main()
~~~

### 第二步 · 先验证关键假设

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_flow.Flow.test_first_failure test_flow.Flow.test_hidden_failure test_flow.Flow.test_only_one_change
.\.venv\Scripts\python.exe -B -m unittest -v test_flow
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_flow.Flow.test_first_failure test_flow.Flow.test_hidden_failure test_flow.Flow.test_only_one_change
./.venv/bin/python -B -m unittest -v test_flow
~~~

第一组末尾应显示 `Ran 3 tests` 和 `OK`，第二组应显示 `Ran 12 tests` 和 `OK`。对照代码逐一确认以下风险都有实验覆盖。

| 想排除的错误 | 对应测试 | 实际怎么练 |
|---|---|---|
| 只改了问题就声称只换了证据 | `test_snapshots` | 检查正反两侧问题一致，且只有 K3 的正文变化 |
| 检索或排序直接优先 K3 | `test_no_id_shortcut` | 更换资料编号，检查系统仍引用含上限的 Y |
| 同分时按字母重排 | `test_stable_order` | 先给 B 再给 A，确认稳定排序保留 B 在前 |
| 首个错误和后续错误混在一起 | `test_first_failure`、`test_hidden_failure` | 核对 C07 的排名变化及 C05 的直送结果 |
| 前后两次连草稿都不同 | `test_only_one_change` | 对 18 条输入检查候选与草稿的一致性 |
| 正文正确就算引用有效 | `test_bad_answer` | 保留正文，故意把草稿或最终回答的引用换成 K1 |
| 历史报告被更改却未被发现 | `test_cli` | 在临时副本中分别给 CSV、JSON 加一个空格，要求复查返回 2 |

`test_bad_answer` 使用 `dataclasses.replace` 创建新对象，所以错误注入不会影响原记录。`test_cli` 还会检测已有目录的保护行为。它比较完整文件的字节，换行符或签名变化也会触发不一致。

### 第三步 · 故意让测试失败一次

先原样执行以下命令。确认显示 `OK` 后，打开 `test_flow.py`，搜索 `"正确引用": "7/9"`。只把这一处改成 `"正确引用": "8/9"`，保存，再执行同一条命令。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_flow.Flow.test_totals
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_flow.Flow.test_totals
~~~

这次预期看到 `AssertionError` 和 `FAILED (failures=1)`。在编辑器中按 `Ctrl + Z` 或 `Command + Z`，确认恢复到 `7/9`，保存并再次执行，应该重新显示 `OK`。若始终通过，请检查编辑器与终端是否指向同一练习目录。

这里固定的是当前实验的已知观测值。准备验证下一种算法时，先保留旧报告，另开一组输入做对照。不要只修改断言来掩盖意料之外的变化。

### 第四步 · 运行缩进检查、类型测试和全量测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py test_stages.py test_evidence.py test_pairs.py test_flow.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types test_stages.Stages.test_metric_types test_evidence.Evidence.test_types test_pairs.Pairs.test_types test_flow.Flow.test_types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py test_stages.py test_evidence.py test_pairs.py test_flow.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types test_stages.Stages.test_metric_types test_evidence.Evidence.test_types test_pairs.Pairs.test_types test_flow.Flow.test_types
./.venv/bin/python -B -W error -m unittest -v
~~~

第一条检查缩进，正常时没有输出。第二条应有 10 项运行时类型测试通过。第三条应有 `Ran 92 tests` 和 `OK`。类型测试已计入 92 项，`-W error` 将警告当作错误。这里使用标准库的 `tabnanny` 和 `unittest`，没有安装第三方静态类型检查器。

**当天验收**　能独立解释“92 项测试通过”和“最后一组仍有五条错误”为什么可以同时成立。部分测试验证的是评测器能否准确暴露已知问题。

<a id="d140"></a>

## 第 140 天｜打包、复现、决定下一轮验证什么

**目标与准备**　已恢复测试预期，源码版输出在 `reports/flow`。40 分钟构建，45 分钟验证入口，35 分钟比对报告，30 分钟整理结论。

### 第一步 · 打包命令行工具

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','compare16.py','pipeline17.py','metrics17.py','evidence18.py','batch15.py','report18.py','aliases19.py','pairs19.py','__main__.py','search20.py','flow20.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','compare16.py','pipeline17.py','metrics17.py','evidence18.py','batch15.py','report18.py','aliases19.py','pairs19.py','__main__.py','search20.py','flow20.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
~~~

第二条会打印归档清单。应包含 18 个 Python 文件，根层能看到 `__main__.py`、`search20.py` 和 `flow20.py`。输入文件、报告、测试和虚拟环境不在包里。`.pyz` 需要本机 Python 解释器，发布给另一台电脑时还要准备对应的 CSV。

### 第二步 · 用打包版复查历史记录

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv
.\.venv\Scripts\python.exe -B opsmind-eval.pyz run data/cases50.csv --check runs/four
.\.venv\Scripts\python.exe -B opsmind-eval.pyz batch data/cases50.csv --check runs/guard
$LASTEXITCODE
.\.venv\Scripts\python.exe -B opsmind-eval.pyz compare data/cases50.csv runs/action runs/guard
$LASTEXITCODE
.\.venv\Scripts\python.exe -B opsmind-eval.pyz stages data/cases50.csv runs/source runs/action
$LASTEXITCODE
.\.venv\Scripts\python.exe -B opsmind-eval.pyz support data/cases50.csv runs/action runs/guard
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv
./.venv/bin/python -B opsmind-eval.pyz run data/cases50.csv --check runs/four
./.venv/bin/python -B opsmind-eval.pyz batch data/cases50.csv --check runs/guard
echo $?
./.venv/bin/python -B opsmind-eval.pyz compare data/cases50.csv runs/action runs/guard
echo $?
./.venv/bin/python -B opsmind-eval.pyz stages data/cases50.csv runs/source runs/action
echo $?
./.venv/bin/python -B opsmind-eval.pyz support data/cases50.csv runs/action runs/guard
echo $?
~~~

这组命令覆盖六个入口。历史校验通过 45/50，四题记录通过 3/4。后面的批次复查、逐题比较、分阶段对照和证据分析都保留十项未测，因此四次退出码都应为 4。不要把历史批次的 `guard` 和下面流程实验的同名配置混在一起。

### 第三步 · 验证成对评测和完整流程

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz pairs challenge data/challenge.csv
.\.venv\Scripts\python.exe -B opsmind-eval.pyz flow data/challenge.csv --check reports/flow
$LASTEXITCODE
.\.venv\Scripts\python.exe -B opsmind-eval.pyz flow data/challenge.csv --out reports/packed
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz pairs challenge data/challenge.csv
./.venv/bin/python -B opsmind-eval.pyz flow data/challenge.csv --check reports/flow
echo $?
./.venv/bin/python -B opsmind-eval.pyz flow data/challenge.csv --out reports/packed
echo $?
~~~

第一条重新得到第 19 章的 1/9 和 4/9。第二条读取源码版报告并重新计算，打印“两份报告与重跑结果一致”，退出码 0。第三条在新目录 `reports/packed` 生成独立副本，退出码 0。两条 `flow` 命令都应看到逐条成绩 7/18、5/18、10/18、13/18。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "from pathlib import Path; print([(f,Path('reports/flow',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('flow.json','flow.csv')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "from pathlib import Path; print([(f,Path('reports/flow',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('flow.json','flow.csv')])"
~~~

~~~text
[('flow.json', True), ('flow.csv', True)]
~~~

两份流程报告没有时间戳或随机编号，在相同环境下能够按字节比较。历史批次包含运行时间和运行编号，跨批次复查时要关注输入、版本与逐题结果。

### 第四步 · 写下一轮实验计划

先用自己的话写下本章最反直觉的一个结果，再写出能证实它的案例和要做的下一项实验。参考记录如下。

> 只扩展检索词时，正例召回从 6/9 增至 9/9，C07、C08、C09 的反例却都从空检索拒答变成误放。加上重排后九条正例都排首，仍有 C05 无法识别中文数字。换用 v2 又增加了 C06 的误拒。接下来先固定原始输入和各阶段记录，让不同版本能按题号、预期和配置查询，再单独验证新的检查条件。已经看过的九对题留作回归，新的效果判断另准备未参与调试的题。

**当天验收**　能向同事解释为什么不应只报 9/9 或 13/18，并指出每个结论可以从哪个字段重新计算。

## 常见报错与排查

| 现象 | 怎么定位和处理 |
|---|---|
| 找不到 `py` 或 `python3.14` | 按第 134 天安装对应解释器，关闭并重新打开终端，先核对版本 |
| `SyntaxError` 指向 `type Library` | 当前解释器可能过旧。查看虚拟环境打印的版本与路径，切回本章的 3.14.3 |
| `flow` 被当成历史文件名 | 确认替换了 `src/__main__.py`，打包版要在替换后重新构建 |
| 找不到 `search20` 或 `flow20` | 检查两个文件与 `__main__.py` 是否平级，Windows 在资源管理器中显示扩展名并检查有无多余的 `.txt` |
| 提示编号越界、缺失或重复 | `flow` 只读取 `data/challenge.csv` 的 C01 至 C09，不接受开发题或历史 50 题 |
| 第一次运行就提示目录已存在 | 不用手工建 `reports/flow`。先检查原目录，用 `--check` 复查，重新生成时选一个未用过的输出路径，后续读取也要指向该路径 |
| `flow.csv` 只有九条记录 | 先用 `--check` 核对原文件，再检查自己的读取代码是否只用了 `code` 作为字典键，导致正反两侧互相覆盖 |
| 召回 9/9，正确引用不到 9 条 | 在 JSON 中逐条对比 `trace.ranked`、`trace.draft`、`trace.review` 和 `trace.final` |
| `--check` 提示文件不一致 | 先保留两份报告，确认题库和代码版本是否改变。表格软件重新保存 CSV 或改变换行符也会导致差异 |
| 退出码 2 和 4 混淆 | 本章 `flow` 参数、输入、写盘或复查错误返回 2。历史批次带有未测项时返回 4 |
| CSV 在表格软件中显示乱码 | 在 VS Code 点击右下角编码 → “通过编码重新打开” → UTF-8。原始 CSV 保留在项目中，用副本做筛选 |

## 本章小结与检查清单

评价一次回答，先确认用户问什么、手册里是否确实有答案，再沿检索、排序、草稿和检查逐步定位。对于反例，额外看拒答时有没有候选。这样才能区分“根本没找到内容”和“看过近似材料后正确拒答”。

- [ ] 只看本文能创建 29 份工程文件，独立构建八个入口的工具。
- [ ] 能解释 9 对题、18 行 CSV、72 条流程记录各自代表什么。
- [ ] 能分清召回、排首和正确引用，并手算扩展问法后得分变化。
- [ ] 能用 C05 的直送结果指出隐藏问题，用 C06 的相同草稿定位新误拒。
- [ ] 能说明为什么固定位置的合成手册与线上知识库的评测结论不能直接互换。
- [ ] 92 项测试通过，源码与打包版两份报告分别一致，保留了已知失败和未测项。

[完整工程 ZIP](./opsmind-chapter-20.zip) · [18 行流程诊断 CSV](./opsmind-chapter-20-flow.csv) · [实测记录与报告](./opsmind-chapter-20-runs.zip) · [第 19 章](../第19章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成清单后回复 **继续第 21 章**。下一章把多轮评测记录存入数据库，用 SQL 查询失败阶段、对比配置和复查同一道题的变化。
