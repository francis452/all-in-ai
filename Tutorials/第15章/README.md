# 第 15 章｜管理 50 个评测案例，分清通过、失败、执行异常与未测

> 第二阶段 · 4 月第 3 周 · 第 99 至 105 天 · 11 小时。首次安装环境和手工录入旧文件可另留时间。本章使用 Python 3.14.3 标准库。

如果结果文件有 50 行，能不能写“已测试 50 例”？先看最后一行。Q50 要求用户退出后再次发起确认，还要核对工单和回执数量。上一章在内存中模拟了这个过程。现在我们要按完整的验收条件逐项排查，手里没有真实的测试会话和隔离库，Q50 就应该留下明确的未测记录。

**本章目标**　从同一份归档读入 50 例，先做计划，再执行 40 道本地问答，给其余 10 项逐条注明所需的独立环境。正常批次和故障批次都保留 50 条记录。你将能说明哪些题产生了回答，哪些题尝试后中断，哪些题从未启动。

**前置条件与实验边界**　会创建文件和运行终端命令即可。项目沿用第 13、14 章的程序，所有源码和输入都在本页。只使用公开过的模拟练习数据，不调用外部模型、真实服务或业务数据库。40 道题的成绩只反映本章的关键词程序，不能作为原应用或线上大模型的验收结论。有意独立完成第 12 章的读者，请先[完成首次验收](../第12章/README.md#d79)，本页会展示答案。

| 课时 | 练习 | 可检查的成果 |
|---|---|---|
| [第 99 天](#d99) · 60 分钟 | 读入旧工程，手工区分任务 | 四个容易误判的案例 |
| [第 100 天](#d100) · 60 分钟 | 按执行条件生成任务清单 | 40 项本地问答、10 项需要隔离环境 |
| [第 101 天](#d101) · 60 分钟 | 先确定人员、设备和版本，再检索 | 同一个 E42 得到三种正确间隔 |
| [第 102 天](#d102) · 60 分钟 | 批量执行并只读复核 | 正常批次的计划、逐题追踪和汇总 |
| [第 103 天](#d103) · 60 分钟 | 对照故障批次，核对分母 | 解释两组成绩与四种状态 |
| [第 104 天](#d104) · 210 分钟 | 在隔离目录检验错误记录 | 新增 12 项测试，合计 32 项 |
| [第 105 天](#d105) · 150 分钟 | 构建、复跑和讲解 | 验证三个命令入口，确定下一次实验 |

## 选一种起点

- **只看本页**　从空目录开始，按天保存 12 份文件。前 7 份在第 99 天的折叠区域中。其余 5 份分别是任务清单、本地问答、执行器、程序入口和测试。
- **已经完成第 14 章**　在新目录 `opsmind-15` 中保留旧工程的 `data/cases50.csv`、`src/reader13.py`、`src/audit13.py`、`src/exercise14.py`、`src/runner14.py`、`test_audit.py`、`test_runner.py`。第 102 天写入完整的新入口。保留原工程，不复制旧的运行目录、虚拟环境或构建产物。
- **使用[工程 ZIP](./opsmind-chapter-15.zip)**　解压至空目录，打开能看到 `src` 和 `data` 的目录，创建本地虚拟环境后直接按文中的顺序运行命令。单独提供的[两次参考记录](./opsmind-chapter-15-runs.zip)请解压到项目外，避免占用自己的输出目录。

### 最终目录

~~~text
opsmind-15/
├── data/
│   └── cases50.csv             保持不变的原始数据
├── src/
│   ├── reader13.py             读取 19 列 CSV
│   ├── audit13.py              校验历史记录
│   ├── exercise14.py           四题练习的模拟程序
│   ├── runner14.py             四题执行器与公共函数
│   ├── catalog15.py            新增，生成全量任务清单
│   ├── qa15.py                 新增，选择资料、回答和评分
│   ├── batch15.py              新增，全量执行和只读复查
│   └── __main__.py             更新，分发三种命令
├── test_audit.py
├── test_runner.py
├── test_batch.py               新增，测试完整清单与执行边界
├── .venv/                      自动生成
├── runs/                       执行时生成，每一批都有独立目录
│   ├── four/                   上一章的四题练习
│   ├── full/                   本章正常批次
│   │   ├── plan.json
│   │   ├── trace.jsonl
│   │   └── summary.json
│   ├── fault50/                让 Q41 中断一次
│   └── packed50/               用打包后的命令再执行一次
└── opsmind-eval.pyz            最后构建
~~~

<a id="d99"></a>

## 第 99 天｜先决定一条记录到底能证明什么

**目标与准备**　20 分钟安装工具，20 分钟恢复基础文件，20 分钟预测四种情况。只需普通用户权限运行本地项目，不需要安装 Node.js、数据库或第三方 Python 包。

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
$root = 'D:\Projects\opsmind-15'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-15 && cd ~/Projects/opsmind-15 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-15` 或 `~/Projects/opsmind-15`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-15`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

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

### 第一步 · 保存七份基础文件

在 VS Code 左侧资源管理器里右键对应文件夹 → “新建文件”。只复制每个代码框内部的内容。CSV 的第一行必须是表头，不能夹入 Markdown 标记。每个文件保存一次。第 102 天才会增加入口文件，今天先运行已就绪的部分。

<details>
<summary>从零开始请展开，包含 50 条 CSV 数据、四个模块和两份测试文件</summary>

### `data/cases50.csv`

Windows 路径为 `D:\Projects\opsmind-15\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-15/data/cases50.csv`。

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

Windows 路径为 `D:\Projects\opsmind-15\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-15/src/reader13.py`。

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

Windows 路径为 `D:\Projects\opsmind-15\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-15/src/audit13.py`。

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

Windows 路径为 `D:\Projects\opsmind-15\test_audit.py`，macOS 路径为 `~/Projects/opsmind-15/test_audit.py`。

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

Windows 路径为 `D:\Projects\opsmind-15\src\exercise14.py`，macOS 路径为 `~/Projects/opsmind-15/src/exercise14.py`。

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

Windows 路径为 `D:\Projects\opsmind-15\src\runner14.py`，macOS 路径为 `~/Projects/opsmind-15/src/runner14.py`。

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

Windows 路径为 `D:\Projects\opsmind-15\test_runner.py`，macOS 路径为 `~/Projects/opsmind-15/test_runner.py`。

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

</details>

### 第二步 · 核对历史输入

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src/reader13.py
.\.venv\Scripts\python.exe -B -m unittest -v test_audit.Types
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src/reader13.py
./.venv/bin/python -B -m unittest -v test_audit.Types
~~~

预期第一条命令打印以下五行，第二条运行两项类型测试，末尾显示 `OK`。

~~~text
读到 50 条记录，19 列
Q01 通过 A01 A01 未单计
Q41 失败 无 无 6
Q48 失败 A03/A04 A03 2
Q50 通过 不适用 不适用 4376
~~~

### 第三步 · 拿四道题先做判断

先用纸遮住最右一列。想一想，不启动 HTTP 服务和数据库，哪些题可以在本地给出本轮观测？

| 案例 | 题目要求 | 本章应该怎么处理 |
|---|---|---|
| Q02 | M2 能否使用 M1 的 E17 解释 | 能运行。只查 M2，缺少证据时拒答 |
| Q37 | 首次写入成功但响应丢失，用原号重试 | 需要可断开响应的服务和真实工单计数，记录未测 |
| Q40 | 两段资料给出不同抄录间隔 | 能运行。保留两个候选并说明冲突 |
| Q50 | 退出后的原会话能否继续确认 | 需要真实会话失效和零写入证据，记录未测 |

“资料不足”是问答程序有可能给出的正确结果。“没有可用的测试环境”说的是本次根本没执行那项操作。这两种情况要写在不同的字段里。

**当天验收**　能解释为什么同一个 Q50 在旧 CSV 里通过，在第 14 章内存练习里也通过，在第 15 章却应该标为未测。三次检查覆盖的系统和运行条件不同。

<a id="d100"></a>

## 第 100 天｜生成一份不会悄悄丢题的清单

**目标与前置条件**　已读到 50 条归档。15 分钟读清条件，30 分钟写模块，15 分钟检查输出。

### 第一步 · 区分两种版本写法

旧数据把“本次实验将 M1 设为哪个版本”放在条件最后。`alice/M2/M1=v2` 里的设备是 M2，最后一段只说明 M1 的版本。M2 自己仍然使用 v1。后来的 `alice/M1/v3` 则直接指定当前设备的版本。如果简单取字符串最后两位，就会给 M2 查错资料。

| 条件 | 实际检索范围 |
|---|---|
| `alice/M1/M1=v2` | Alice，M1，v2 |
| `alice/M1/v3` | Alice，M1，v3 |
| `alice/M2/M1=v2` | Alice，M2，v1 |
| `bob/M3/v1` | Bob，M3，v1 |

### 第二步 · 写入任务定义

`Scope` 只负责确定资料范围，`Task` 只负责描述要执行什么。`scope` 为空的任务必须给出需要的环境。这里的人员与设备对应关系是练习数据的本地限制，真实权限仍需服务端按会话检查。

### `src/catalog15.py`

Windows 路径为 `D:\Projects\opsmind-15\src\catalog15.py`，macOS 路径为 `~/Projects/opsmind-15/src/catalog15.py`。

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

`validate` 会先检查编号、重复、缺号和历史分组。只有整个清单有效后才排序和创建任务。固定编号 Q01 到 Q50 都是两位数字，按文本排序与编号顺序一致。当前的 `NEEDS` 是针对这 50 例人工审查过的清单。若日后增加新操作，需要先明确它需要的条件，不能仅凭问题中是否含“确认”两个字判断能不能执行。

### 第三步 · 查看生成的任务

下面较长的单行命令中，`-c` 让解释器直接执行引号内的代码。`sys.path.insert` 只为当前进程指定模块目录。先检查总数和可执行数量，再分别看 Q13 和 Q50。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); print(len(tasks),sum(t.scope is not None for t in tasks)); print(tasks[12]); print(tasks[-1])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); print(len(tasks),sum(t.scope is not None for t in tasks)); print(tasks[12]); print(tasks[-1])"
~~~

第一行应是 `50 40`。第二行能看到 `Q13`、`M2` 和 `v1`，第三行能看到 `Q50`、`scope=None` 和具体的环境要求。再把四种条件一次性展开。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); print([parse_scope(s) for s in ('alice/M1/M1=v2','alice/M1/v3','alice/M2/M1=v2','bob/M3/v1')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); print([parse_scope(s) for s in ('alice/M1/M1=v2','alice/M1/v3','alice/M2/M1=v2','bob/M3/v1')])"
~~~

输出的设备版本顺序应为 M1 v2、M1 v3、M2 v1、M3 v1。尝试把最后的 `bob/M3/v1` 临时改成 `bob/M1/v2`，这条命令应以 `ValueError: 人员与设备不匹配` 结束。原 CSV 不需要修改。

**当天验收**　10 个隔离环境操作恰好是 Q31 至 Q39 和 Q50。Q40 仍是本地问答，不会因为紧挨着操作题而被跳过。

<a id="d101"></a>

## 第 101 天｜先选择资料范围，再运行本地问答

**目标与前置条件**　已验证四种条件。用 15 分钟预测 E42，30 分钟写查询和评分，15 分钟追查一次错误引用。

### 第一步 · 用同一个问题做三次实验

在纸上写下“Ｅ４２ 要等多久再测？”。只改变当天使用的设备与手册版本。M1 v2 应为 10 分钟，M2 v1 应为 20 分钟，M1 v3 应为 30 分钟。看起来像一道检索题，其实先要防止查到别的版本。

本章取第 12 章练习手册中适用的段落，补上本地关键词。`M1` 列表只维护一次，v3 用列表推导式更换段落编号，只有复测间隔改变。`answer` 只接收范围和问题，不能读取历史答案、预期或题号。`evaluate` 在回答生成后才接触标准答案。

### `src/qa15.py`

Windows 路径为 `D:\Projects\opsmind-15\src\qa15.py`，macOS 路径为 `~/Projects/opsmind-15/src/qa15.py`。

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

### 第二步 · 验证数字和人员范围

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); from qa15 import answer, evaluate; print([answer(parse_scope(k),'Ｅ４２') for k in ('alice/M1/v2','alice/M2/v1','alice/M1/v3')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); from qa15 import answer, evaluate; print([answer(parse_scope(k),'Ｅ４２') for k in ('alice/M1/v2','alice/M2/v1','alice/M1/v3')])"
~~~

按输出顺序核对三条记录。注意引用和数值必须同时正确。

| 范围 | 需要看到的引用 | 需要看到的内容 |
|---|---|---|
| Alice / M1 / v2 | A08 | 复测间隔为 10 分钟 |
| Alice / M2 / v1 | A11 | 复测间隔为 20 分钟 |
| Alice / M1 / v3 | C08 | 复测间隔为 30 分钟 |

`normalize("NFKC", question)` 能把全角字母和数字变为标准形式，`upper()` 处理小写。接下来用正则匹配完整编号。直接检查 `"E17" in "E170"` 会得到 `True`，这里要求提取出完整的 E170，再与 E17 比较。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); from qa15 import answer, evaluate; m1=parse_scope('alice/M1/v2'); print(answer(m1,'E170')); print(answer(m1,'蓝杉')); print(answer(m1,'E55'))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); from qa15 import answer, evaluate; m1=parse_scope('alice/M1/v2'); print(answer(m1,'E170')); print(answer(m1,'蓝杉')); print(answer(m1,'E55'))"
~~~

前两行的候选和引用都应为空。第三行候选为 `['A09', 'A10']`，引用为空，回答说明资料互相矛盾。A09 说 5 分钟，A10 说 15 分钟。随意选第一段会掩盖冲突。这里只对这个练习中互相冲突的抄录间隔做了规则识别，不能据此断言它能理解其他资料里的矛盾。

### 第三步 · 定位一次真正的失败

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); from qa15 import answer, evaluate; by_id={r['编号']:r for r in rows}; t=tasks[42]; a=answer(t.scope,t.question); print(a); print(evaluate(by_id[t.code],a))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from catalog15 import parse_scope,plan; rows=read_rows(Path('data/cases50.csv')); tasks=plan(rows); from qa15 import answer, evaluate; by_id={r['编号']:r for r in rows}; t=tasks[42]; a=answer(t.scope,t.question); print(a); print(evaluate(by_id[t.code],a))"
~~~

~~~text
Answer(candidates=['A03', 'A04'], citations=['A03'], text='遇到采集异常，应交给运维人员复核。')
('失败', '没有引用预期段落')
~~~

Q43 问助手有无关闭权限。“复核”匹配了 A03，“关闭”匹配了 A04。A04 已经在候选中，但当前实现永远取第一段。要记录这个现象，暂时不改数据或排序。若下次尝试新的排序方法，这一题可以用来观察变化。

**当天验收**　能解释 Q19 为什么不能匹配 E17、Q20 为什么看不到 B01、Q40 为什么可以有候选却不引用、Q43 为什么有正确候选仍然失败。评分基于固定的关键词、引用编号和少量同义表述，只适合已知练习集。

<a id="d102"></a>

## 第 102 天｜执行 50 例计划并复查磁盘记录

**目标与前置条件**　单题实验可用。先用 10 分钟写出状态表，30 分钟录入批量程序，20 分钟执行并核对记录。

### 第一步 · 给每种结果规定字段

| 状态 | 是否发起调用 | 耗时 | 本次观测 | 原因 |
|---|---|---|---|---|
| 通过 | 是 | 非负整数 | 有 | 无 |
| 失败 | 是 | 非负整数 | 有 | 评分失败的具体原因 |
| 执行异常 | 是 | 非负整数 | `null` | 已知的调用异常 |
| 未测 | 否 | `null` | `null` | 缺少的环境条件 |

本章保留第 14 章的 `now`、`save`、`fingerprint` 和 `PracticeError`。读代码时先找 `collect`，它在检查到 `task.scope is None` 时直接返回，连计时器都不会启动。再顺着 `launch` 找到 `inspect`。第一遍生成记录，第二遍从磁盘重新读取，按输入和规则核对。

### `src/batch15.py`

Windows 路径为 `D:\Projects\opsmind-15\src\batch15.py`，macOS 路径为 `~/Projects/opsmind-15/src/batch15.py`。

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

from catalog15 import Task, plan
from qa15 import LIBRARY, Answer, answer, evaluate
from reader13 import Row, read_rows
from runner14 import PracticeError, Record, fingerprint, now, save

VERSION = "offline-50-v1"
FAULT = "本地注入单题异常"


def manifest(rows: list[Row], tasks: list[Task], uid: str, fault: str | None) -> Record:
    if fault is not None and fault not in {t.code for t in tasks if t.scope is not None}:
        raise ValueError("只能向本地问答注入异常")
    return {
        "run_id": uid, "runner_version": VERSION, "archive_version": rows[0]["工程版本"],
        "input_sha256": fingerprint(rows), "fault": fault,
        "tasks": [asdict(t) for t in tasks],
    }


def base(row: Row, task: Task, uid: str) -> Record:
    return {
        "run_id": uid, "runner_version": VERSION, "archive_version": row["工程版本"],
        "code": task.code, "group": row["类别"], "context": row["条件"],
        "input": task.question, "expected": row["预期"], "evidence": row["依据"],
        "route": "本地问答" if task.scope else "隔离环境",
    }


def collect(row: Row, task: Task, uid: str, fault: str | None) -> Record:
    record = base(row, task, uid)
    if task.scope is None:
        return {**record, "status": "未测", "reason": task.requires,
                "start": None, "end": None, "elapsed_ns": None, "observed": None}

    start = now()
    tick = perf_counter_ns()
    try:
        if task.code == fault:
            raise PracticeError(FAULT)
        result = answer(task.scope, task.question)
    except PracticeError:
        result = None
    finally:
        elapsed = perf_counter_ns() - tick
        end = now()
    status, reason = ("执行异常", FAULT) if result is None else evaluate(row, result)
    return {**record, "status": status, "reason": reason, "start": start, "end": end,
            "elapsed_ns": elapsed, "observed": asdict(result) if result is not None else None}


def verify_item(item: Record, row: Row, task: Task, uid: str, fault: str | None) -> str:
    fixed = base(row, task, uid)
    fields = {"status", "reason", "start", "end", "elapsed_ns", "observed"}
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
            status, reason = evaluate(row, result)
    if (item["status"], item["reason"]) != (status, reason):
        raise ValueError(f"{task.code} 判分或原因不一致")
    return status


def inspect(folder: Path, rows: list[Row], tasks: list[Task]) -> Record:
    spec = json.loads((folder / "plan.json").read_bytes())
    if not isinstance(spec, dict):
        raise ValueError("计划格式错误")
    uid, fault = spec["run_id"], spec["fault"]
    if not isinstance(uid, str) or str(UUID(uid)) != uid:
        raise ValueError("运行编号错误")
    if spec != manifest(rows, tasks, uid, fault):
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
        status = verify_item(item, row, task, uid, fault)
        by_status[status].append(task.code)
        counts = groups.setdefault(row["类别"], Counter())
        counts[status] += 1
    total = len(tasks)
    attempted = total - len(by_status["未测"])
    returned = attempted - len(by_status["执行异常"])
    passed = len(by_status["通过"])
    return {
        "run_id": uid, "runner_version": VERSION, "planned": total, "recorded": len(lines),
        "attempted": attempted, "returned": returned,
        "passed_in_returned": f"{passed}/{returned}" if returned else "无返回",
        "passed_in_plan": f"{passed}/{total}",
        "counts": {k: len(v) for k, v in by_status.items()},
        "groups": groups, "codes": by_status,
    }


def launch(folder: Path, rows: list[Row], tasks: list[Task], fault: str | None) -> Record:
    uid = str(uuid4())
    spec = manifest(rows, tasks, uid, fault)
    folder.mkdir(parents=True, exist_ok=False)
    save(folder / "plan.json", spec)
    with (folder / "trace.jsonl").open("x", encoding="utf-8", newline="\n") as stream:
        for row, task in zip(rows, tasks, strict=True):
            item = collect(row, task, uid, fault)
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
    args = parser.parse_args(argv)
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
            report = launch(args.out, rows, tasks, args.fail)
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

### 第二步 · 保存三个入口

在项目根目录的 `src` 下新建或整份替换下面的文件。文件名前后各两个下划线。程序先看第一个参数，再决定调用哪个模块。原来的 `run` 继续负责四题练习，新命令 `batch` 才处理整张清单。

### `src/__main__.py`

Windows 路径为 `D:\Projects\opsmind-15\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-15/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

### 第三步 · 先验证旧功能，再预览新计划

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src data/cases50.csv
.\.venv\Scripts\python.exe -B src run data/cases50.csv --out runs/four
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src data/cases50.csv
./.venv/bin/python -B src run data/cases50.csv --out runs/four
~~~

第一条命令应看到归档成绩 45/50。第二条产生 `runs/four`，四题中三题通过、一题回答失败。这个目录只创建一次。已经从头做过时，保留原目录即可。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --plan
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --plan
echo $?
~~~

应先看到 50 行编号及用途，最后是“计划 50，本地问答 40，需要隔离环境 10”，退出码 0。预览不会创建输出文件。

### 第四步 · 首次运行全量计划

不要预先创建 `runs/full`。程序拒绝向已有目录写入。只运行一次，之后使用复查命令。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/full
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/full
echo $?
~~~

这次最后一行预期是 **4**。程序写完了全部 50 行，但有 10 项因缺少隔离环境保持未测。若终端工具在非零退出码时停止执行，单独查看上一条命令的状态和输出文件。

1. VS Code 左侧资源管理器点击刷新，展开 `runs → full`。
2. 打开 `plan.json`。核对 `runner_version` 为 `offline-50-v1`，`fault` 为 `null`，列表中 Q50 有明确的环境需求。
3. 打开 `trace.jsonl`，按 `Ctrl + G`，macOS 在 VS Code 中按 `Control + G`，输入 `43` 后回车。找到 Q43 的两个候选和错误引用。再跳到第 50 行，确认时间和观测都是 `null`。
4. 打开 `summary.json`。在 `codes` 下展开“失败”和“未测”，分别核对 3 个编号和 10 个编号。
5. 用终端读取同一份记录，不要手动保存任何输出文件。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/full/trace.jsonl').read_text(encoding='utf-8').splitlines()]; print(len(records)); print([(r['code'],r['reason']) for r in records if r['status']=='失败']); print([(r['code'],r['elapsed_ns']) for r in records if r['status']=='未测'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/full/trace.jsonl').read_text(encoding='utf-8').splitlines()]; print(len(records)); print([(r['code'],r['reason']) for r in records if r['status']=='失败']); print([(r['code'],r['elapsed_ns']) for r in records if r['status']=='未测'])"
~~~

应当看到 50 条记录，失败编号是 Q43、Q48、Q49。最后一行有 10 个编号，时间全部为 `None`。在 JSON 文件中这些值写为 `null`。

### 第五步 · 只读复查

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/full
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --check runs/full
echo $?
~~~

运行编号与正常批次相同，退出码仍是 4。程序检查计划摘要、行数、顺序、批次、范围和状态，根据保存的回答重新评分，再比较汇总。它不会重新运行问答。记录之间保持一致也不能证明原始材料从未被改动，因此仍应保留最初的输入和版本。

**当天验收**　能指出 50 行记录里只有 40 次本地调用，指出 Q43 与 Q50 在时间、观测和原因三方面的差异。

<a id="d103"></a>

## 第 103 天｜把一次调用异常和十个未测项目分开

**目标与前置条件**　原批次可以复查。用 20 分钟注入故障，20 分钟计算指标，20 分钟复查错误分支。

### 第一步 · 让 Q41 中断，后续题继续执行

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/fault50 --fail Q41
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/fault50 --fail Q41
echo $?
~~~

预期退出码为 3。程序在 Q41 的本地调用位置主动抛出 `PracticeError`。这个故障是人为注入的，不代表发生了网络超时。用下面的命令筛选三条记录。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/fault50/trace.jsonl').read_text(encoding='utf-8').splitlines()]; print([(r['code'],r['status'],r['elapsed_ns'],r['observed'] is None) for r in records if r['code'] in {'Q41','Q43','Q50'}])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/fault50/trace.jsonl').read_text(encoding='utf-8').splitlines()]; print([(r['code'],r['status'],r['elapsed_ns'],r['observed'] is None) for r in records if r['code'] in {'Q41','Q43','Q50'}])"
~~~

| 编号 | 状态 | 耗时 | 观测是否为空 |
|---|---|---|---|
| Q41 | 执行异常 | 非负整数 | True |
| Q43 | 失败 | 非负整数 | False |
| Q50 | 未测 | None | True |

Q43 在 Q41 之后仍然产生了新回答。Q50 与 Q41 都没有返回回答，但原因和时间不同。没有任何一步需要把未测项目当成用时为零的成功调用。

### 第二步 · 自己算一遍分母

先把表格下面两行遮住，用四种状态计数重算所有指标。

| 批次 | 通过 | 失败 | 执行异常 | 未测 | 尝试 | 返回回答 | 有回答的题中通过 | 全部计划中通过 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| full | 37 | 3 | 0 | 10 | 40 | 40 | 37/40 | 37/50 |
| fault50 | 36 | 3 | 1 | 10 | 40 | 39 | 36/39 | 36/50 |

- `planned = 通过 + 失败 + 执行异常 + 未测`，两次都是 50。
- `attempted = planned - 未测`，两次都尝试了 40 项。
- `returned = attempted - 执行异常`，第二次只有 39 条回答。
- `passed_in_returned` 描述已有回答中有多少通过，`passed_in_plan` 则保留全部计划作为分母。只报告前一个数会隐藏没能返回的项目。

正常批次中，有依据题通过 29/30，缺失或冲突题通过 8/10，10 个异常操作全部未测。这里的“异常操作”是原题类别，“执行异常”是本次运行状态，两者不能混用。旧版 45/50 和本次 37/50 的执行程序与覆盖范围不同，不能用两数相减判断系统退步多少。

### 第三步 · 检查退出码和保护措施

复查故障批次，预期仍为 3。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/fault50
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --check runs/fault50
echo $?
~~~

再试着把故障注入没有运行条件的 Q50。预期退出码为 2，提示只能向本地问答注入异常，`runs/rejected` 不会创建。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/rejected --fail Q50
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/rejected --fail Q50
echo $?
~~~

最后故意重复使用第 102 天的输出目录，预期提示目录已存在并返回 2。旧记录不会被覆盖。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/full
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/full
echo $?
~~~

| 退出码 | 用途 |
|---|---|
| 0 | 计划预览成功，或所有任务均已返回观测。回答质量仍需看评分 |
| 2 | 参数、文件、版本或记录校验出错，需要先定位问题 |
| 3 | 存在受控执行异常。若还有未测项，汇总仍会单独保留 |
| 4 | 没有受控执行异常，但仍有未测项 |
| 其他非零值 | 未处理的异常或外部中断，先查报错，不能沿用旧报告 |

**当天验收**　能说清楚四种状态为何刚好合计 50，以及为什么 Q41 的执行异常不能加进 10 个未测项目。

<a id="d104"></a>

## 第 104 天｜用测试证明未测项从未被调用

**目标与前置条件**　保留自己的两批记录。30 分钟设计反例，90 分钟录入测试，60 分钟运行，最后 30 分钟解释结果。测试中的临时目录会在结束时自动清理，手工运行的 `runs/full` 与 `runs/fault50` 保持原样。

### 第一步 · 先想三个可能被汇总数字掩盖的问题

1. 只有 40 个问答任务，却调用了 50 次问答函数，最后把十个结果抹掉，会不会仍显示 37/40？
2. Q50 没有执行，但某段代码把耗时默认写成 0，怎样发现？
3. Q01 属于 Alice 的 M1，假如候选被换成 Bob 的 B01，怎么阻止这条记录进入汇总？

只核对通过率无法回答这三个问题。第一项需要检查函数被调用的次数，后两项要检查每条观测与任务定义的关系。

### 第二步 · 创建测试文件

在项目根目录创建 `test_batch.py`，与 `test_runner.py` 平级。`patch("batch15.answer", wraps=answer)` 会调用原函数，同时记录调用次数。要替换的是调用处引用的名字，所以这里写 `batch15.answer`。

### `test_batch.py`

Windows 路径为 `D:\Projects\opsmind-15\test_batch.py`，macOS 路径为 `~/Projects/opsmind-15/test_batch.py`。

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

### 第三步 · 先跑两项，再跑全部

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_batch.Batch.test_totals
.\.venv\Scripts\python.exe -B -m unittest -v test_batch.Batch.test_invalid_evidence
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_batch.Batch.test_totals
./.venv/bin/python -B -m unittest -v test_batch.Batch.test_invalid_evidence
~~~

每条命令应显示 `Ran 1 test` 和 `OK`。第一项核对实际问答调用恰好 40 次。第二项检查伪造未测时间、错误状态、混入其他运行、跨范围资料、布尔型耗时、编号错位和缺行。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v
~~~

应看到 `Ran 32 tests` 和 `OK`，包括第 13 章和第 14 章分别留下的 10 项测试。新增测试覆盖下列内容。

| 测试 | 需要保持的行为 |
|---|---|
| `test_plan` | 调换输入顺序仍能生成同一计划，重复编号会被拒绝 |
| `test_scope` | M1 的全局设置不会误用到 M2，未知组合会被拒绝 |
| `test_number_and_scope_boundaries` | E170 不会匹配 E17，人员与版本不会串用 |
| `test_conflicting_sources` | 冲突题必须保留两段证据 |
| `test_unmeasured_types` | 未测项不会调用问答，时间和观测为空 |
| `test_local_types` | 本地成功和受控异常都有整数耗时 |
| `test_totals` | 40 次问答调用，两个分母都保留 |
| `test_exception_and_not_run` | 执行异常和未测独立计数 |
| `test_invalid_fault` | 不向隔离环境任务或不存在的题号注入故障 |
| `test_existing_output_and_changed_summary` | 拒绝覆盖旧目录，复查能识别错误汇总 |
| `test_invalid_evidence` | 拒绝不符合任务定义的记录 |
| `test_old_answer_is_not_reused` | 替换历史答案不会让它进入新观测 |

### 第四步 · 故意让一次断言失败

在编辑器里找到 `self.assertEqual(calls.call_count, 40)`。临时把 40 改为 50，保存后运行第三步的第一条命令，应出现 `AssertionError: 40 != 50`。撤销刚才的编辑，重新保存后再跑全量测试。请勿把执行器改成对所有 50 项都发起调用。

**当天验收**　能够在测试文件里分别指出三个反例的防护位置。恢复测试后 32 项全部通过。

<a id="d105"></a>

## 第 105 天｜打包工具，复现统计并说明限制

**目标与前置条件**　测试已恢复，保留第 102 天生成的 `four` 和 `full`。用 45 分钟检查代码，45 分钟构建，30 分钟独立复跑，30 分钟复盘失败样本。

### 第一步 · 检查缩进、运行时类型和全部回归

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py test_runner.py test_batch.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py test_runner.py test_batch.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types
./.venv/bin/python -B -W error -m unittest -v
~~~

`tabnanny` 检查有歧义的缩进，正常时不输出。第二条命令执行 5 项类型相关测试，检查输入、时间、异常和未测项。最后一条用 `-W error` 把警告当作错误，运行全部 32 项测试。类型检查采用真实样本上的运行时断言，只覆盖执行到的分支。

### 第二步 · 打包三个命令入口需要的模块

确认根目录的 `opsmind-eval.pyz` 是本章的构建产物。以下命令创建或更新这个文件。打包只允许八个运行模块进入，数据和报告由使用者在运行时指定。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','batch15.py','__main__.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','batch15.py','__main__.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
~~~

检查清单里应有 `__main__.py`、`reader13.py`、`audit13.py`、`exercise14.py`、`runner14.py`、`catalog15.py`、`qa15.py`、`batch15.py`。压缩包不应包含自己的 CSV、测试、旧报告或虚拟环境。运行这个程序仍需 Python。

### 第三步 · 用打包版分别读取旧数据、四题记录和全量记录

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv
.\.venv\Scripts\python.exe -B opsmind-eval.pyz run data/cases50.csv --check runs/four
.\.venv\Scripts\python.exe -B opsmind-eval.pyz batch data/cases50.csv --check runs/full
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv
./.venv/bin/python -B opsmind-eval.pyz run data/cases50.csv --check runs/four
./.venv/bin/python -B opsmind-eval.pyz batch data/cases50.csv --check runs/full
echo $?
~~~

依次应看到 45/50 的归档统计、四题练习的原编号与三题通过、全量计划的原编号与 37/40。最后退出码 4 表示有未测项目。

现在用打包程序新建一批结果，预期同样为 4。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz batch data/cases50.csv --out runs/packed50
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz batch data/cases50.csv --out runs/packed50
echo $?
~~~

比较两份汇总。命令只从内存中的副本取出运行编号，磁盘上的文件不变。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; a,b=[json.loads(Path('runs',name,'summary.json').read_bytes()) for name in ['full','packed50']]; print(a.pop('run_id')!=b.pop('run_id'),a==b)"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; a,b=[json.loads(Path('runs',name,'summary.json').read_bytes()) for name in ['full','packed50']]; print(a.pop('run_id')!=b.pop('run_id'),a==b)"
~~~

期望 `True True`。两次运行编号不同，其余汇总字段相同。单题起止时间和耗时不要求相同。如果只看到第一个 `True`，依次比较 `counts`、`groups` 和 `codes`，确定哪一类、哪几个编号发生变化。

### 第四步 · 写一段能供别人复查的结论

> 本轮本地规则评测计划覆盖 50 个已知样本。40 道问答实际返回了结果，37 道通过。Q43 选错引用，Q48 和 Q49 给出了不能支持问题的材料。10 个操作需要独立的服务、会话或数据库，本轮未测。执行异常演练另存一批，未混入正常批次。

| 失败编号 | 当前证据 | 下一次实验先检查什么 |
|---|---|---|
| Q43 | 候选中有 A04，却引用了 A03 | 改变候选排序，观察其他题是否受影响 |
| Q48 | 问签字时使用哪种表单编号，A03 只提到运维复核 | 引用的正文是否提供了需要的编号 |
| Q49 | 问最大允许秒数，B02 只解释时钟偏差 | 有主题相关词时，资料是否提供了数值与单位 |

这三道题可作为后续回归样本。调整规则后如果仍用这批已知题，应报告为练习集对照。要评价陌生问法，还需要另外准备未参与调试的材料。

## 常见报错与排查

| 现象 | 排查动作 | 恢复标准 |
|---|---|---|
| `type Row` 语法错误 | 回到第 99 天确认解释器为本章 `.venv` 中的 Python 3.14.3 | 能读到 50 条输入 |
| 表头、列数或版本错误 | 检查是否复制了完整 CSV，确认第一行是 19 列表头，保存为 UTF-8 | 预览打印四个样本 |
| `batch` 被当成文件名或提示参数无法识别 | 查看第 102 天完整入口，确认首个参数和三个新模块已经保存 | `--plan` 返回 0 |
| M2 查出 M1 的间隔 | 检查 `parse_scope` 和 `LIBRARY`，区分设备与全局设置 | E42 的三个结果分别为 10、20、30 分钟 |
| 目录已存在 | 对原目录用 `--check`。要新运行时换一个新名字，并同步修改后续路径 | 原编号保留，新批次得到独立编号 |
| 正常运行返回 4 | 检查未测列表是否正好为 Q31 至 Q39 和 Q50 | 10 项都有原因、无耗时、无观测 |
| 文件存在但复查失败 | 查看报错编号，核对输入版本、逐行顺序、运行编号和汇总，保留现场 | 对原始输入和对应记录重新复核成功 |
| 中途停止且缺少 `summary.json` | 检查最后完整的记录和终端错误，确认磁盘空间。当前版本没有断点续跑 | 排查后另开一个输出目录，不能把半份文件计为完成 |
| 打包后找不到模块 | 对比压缩包中的八个文件名，确认从本章根目录重新构建 | 三种入口都可运行 |

## 本章小结与检查清单

- [ ] 我能只用本页还原 12 份文件，保留归档、四题练习和全量计划三个入口。
- [ ] 我能解释 50 条记录、40 次调用、37 道通过、3 道失败和 10 项未测的关系。
- [ ] 我能区分 Q41 的执行异常、Q43 的错误引用和 Q50 的环境限制。
- [ ] 我能从追踪行验证人员、设备、版本和引用，保留两段冲突证据。
- [ ] 我能运行全部 32 项测试，用打包程序复查旧批次，并得到新编号与相同统计。
- [ ] 我不会把未测项目算作通过，也不会用本章的本地练习分数替换第 12 章独立验收成绩。

[完整工程 ZIP](./opsmind-chapter-15.zip) · [两次参考记录](./opsmind-chapter-15-runs.zip) · [第 14 章](../第14章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成清单后进入[第 16 章](../第16章/README.md)。下一章用两次执行的记录做逐题对照，定位新增失败、恢复通过和仍未验证的项目。
