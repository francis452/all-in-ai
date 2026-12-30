# 第 14 章｜用 Python 批量执行四个案例，追踪每次运行

> 第二阶段 · 4 月第 2 周 · 第 92 至 98 天 · 11 小时。第一次安装环境和从零录入历史数据可另留时间。本章全部使用 Python 标准库。

昨天导入的 Q48 有候选、有引用，最后却答错了。今天再问一次，如果程序在产生回答之前就中断，你会如何向同事说明这两次失败的区别？

我们要做一个能留下证据的命令行工具。它从历史 CSV 选出四个已知样本，让一个小型本地程序重新执行，记录每题的输入、候选、引用、输出、时间和评分。第二轮主动让 Q41 抛出一次异常，检查后两题还有没有运行。

**本章目标**

- 保留第 13 章的只读导入功能，让执行新任务和复查旧归档使用不同命令。
- 给整批分配一次运行编号，用“运行编号 + 案例编号”定位一条新记录。
- 使用 UTC 记录起止时间，用单调时钟测执行耗时。能说明测量包含了哪些工作。
- 发生预期的单题异常时继续后面的题。发现输入、记录或写盘错误时停止并保留现场。
- 只读复查已写入的记录，核对顺序、版本、评分和汇总，再打包成单文件工具。

**实验边界**　本章使用第 12 章的历史数据，三道问答使用本地关键词和三段练习资料，Q50 在内存里模拟退出后确认。没有访问真实模型、Nuxt 接口或数据库。你测到的是这个 Python 练习程序的执行时间。四题已经公开，成绩不能用作新版 OpsMind 的独立验收。若准备独立完成第 12 章，请先[完成首次验收](../第12章/README.md#d79)。

| 课时 | 练习 | 当天的验收证据 |
|---|---|---|
| [第 92 天](#d92) · 60 分钟 | 建环境，确认归档 | 50 条、19 列，四个样本可读 |
| [第 93 天](#d93) · 60 分钟 | 把输入、执行和评分分开 | Q48 的新回答与判分理由 |
| [第 94 天](#d94) · 60 分钟 | 批次编号、计时和写盘 | 一条带时间和来源的独立观测 |
| [第 95 天](#d95) · 60 分钟 | 接入 CLI，跑正常批次 | 三份可相互核对的文件 |
| [第 96 天](#d96) · 60 分钟 | 注入 Q41 异常，观察 Q50 | 两个不同批次、三种退出码 |
| [第 97 天](#d97) · 210 分钟 | 测试缺行、重复、混批和中断 | 原有 10 项与新增 10 项测试均通过 |
| [第 98 天](#d98) · 150 分钟 | 检查、打包与复盘 | 新旧命令均可用，源码与打包版的统计一致 |

## 最终项目结构与起点

~~~text
opsmind-14/
├── data/
│   └── cases50.csv             历史输入，只读
├── src/
│   ├── reader13.py             CSV 读取
│   ├── audit13.py              旧格式、编号和版本校验
│   ├── exercise14.py           本地执行与评分
│   ├── runner14.py             编排、追踪和复查
│   └── __main__.py             旧命令与新命令的入口
├── test_audit.py               历史导入测试
├── test_runner.py              执行器测试
├── .venv/                      本机虚拟环境
├── runs/                       运行后自动创建
│   ├── normal/
│   │   ├── plan.json           运行前确定的输入、版本和案例顺序
│   │   ├── trace.jsonl         每完成一题写一行 JSON
│   │   └── summary.json        全部写完并复查后才生成
│   ├── fault/                  主动制造一次执行异常，生成上述三份文件
│   └── packed/                 打包版执行，生成上述三份文件
└── opsmind-eval.pyz            本章最后构建
~~~

- **从空目录开始**　按天保存本页全部八份文件。第 92 天的折叠区域含历史 CSV 和三个文件的完整内容，后面给出另外四份。无需打开其他教程或下载 ZIP。
- **接着第 13 章学习**　创建独立的 `opsmind-14` 目录，只复制 `data/cases50.csv`、`src/reader13.py`、`src/audit13.py` 和 `test_audit.py`，文件路径保持不变。第 95 天保存新入口的完整内容。保留旧工程与报告。
- **使用[工程 ZIP](./opsmind-chapter-14.zip)**　解压到新目录，用 VS Code 打开包含 `src` 和 `data` 的文件夹，核实解释器并创建本地环境。源码已齐全，只需按顺序运行命令。参考输出单独放在[两次运行记录](./opsmind-chapter-14-runs.zip)里，解压到工程以外的目录，以免与自己的输出路径冲突。

<a id="d92"></a>

## 第 92 天｜先确认输入，别把旧答案当成新结果

**目标与前置条件**　会用文件夹和终端即可。20 分钟准备环境，20 分钟还原读取代码，20 分钟预测四题的行为。本章无需 Node.js、数据库、第三方 Python 包和 API 密钥。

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
$root = 'D:\Projects\opsmind-14'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-14 && cd ~/Projects/opsmind-14 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-14` 或 `~/Projects/opsmind-14`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-14`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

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

### 第一步 · 恢复四份基础文件

在 VS Code 资源管理器中点击对应目录旁的“新建文件”，按下面的文件名创建。每段只复制代码框内的文字。第一份 CSV 也要保留表头，一次粘贴全部内容。确认文件名没有多余的 `.txt` 后缀。

<details>
<summary>从零开始请展开，包含 50 条原始输入、读取器、原校验器和 10 项历史测试</summary>

### `data/cases50.csv`

Windows 路径为 `D:\Projects\opsmind-14\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-14/data/cases50.csv`。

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

Windows 路径为 `D:\Projects\opsmind-14\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-14/src/reader13.py`。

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

Windows 路径为 `D:\Projects\opsmind-14\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-14/src/audit13.py`。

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

Windows 路径为 `D:\Projects\opsmind-14\test_audit.py`，macOS 路径为 `~/Projects/opsmind-14/test_audit.py`。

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

</details>

### 第二步 · 只验证当前已保存的部分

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

~~~text
读到 50 条记录，19 列
Q01 通过 A01 A01 未单计
Q41 失败 无 无 6
Q48 失败 A03/A04 A03 2
Q50 通过 不适用 不适用 4376
~~~

第二条命令打印两项类型测试，最后是 `OK`。第 95 天才会创建程序入口，所以这里先执行 `test_audit.Types`。CSV 里的 6、2、4376 是以前的毫秒数。Q01 未单计，绝不能用今天执行的时间补写。

### 第三步 · 在纸上划分输入和答案

| 交给谁 | 能看见什么 | 原因 |
|---|---|---|
| 读取器 | 原始 50 行和 19 列 | 先校验整批再选题，避免重复编号被字典覆盖 |
| 执行函数 | 本题编号、条件、输入或动作 | 仅根据问题、资料或模拟状态产生回答 |
| 评分函数 | 预期、依据、本次产生的观测 | 才能判断是否答对、是否引用错误、是否意外写入 |
| 统计程序 | 本次运行的四条记录 | 原来 45/50 的成绩保持独立 |

**当天验收**　指出 Q41 的“无”属于历史候选，Q50 的 4376 属于历史耗时。明天即使新执行产生不同结果，原始 CSV 也不应发生变化。

<a id="d93"></a>

## 第 93 天｜先运行一道题，再判断答得对不对

**目标与前置条件**　四份基础文件可读。15 分钟拆解两个例子，30 分钟编码，15 分钟运行。先不要看评分结果，预测关键词“复核”是否能回答表单编号问题。

### 第一步 · 为执行函数缩小输入范围

在 Vue 里，你可以只给子组件传递需要的 props。这里用 `Request` 做类似的事。它只带三项，每次执行都重新产生一个 `Observation`。执行函数看不到旧状态、正确答案、旧引用和旧耗时。

### `src/exercise14.py`

Windows 路径为 `D:\Projects\opsmind-14\src\exercise14.py`，macOS 路径为 `~/Projects/opsmind-14/src/exercise14.py`。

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

- `select` 先调用上一章的 `validate`，再按固定顺序取四题。CSV 中的原始行顺序不会改变执行顺序。
- `execute` 对三道问答按资料顺序找关键词，只引用第一个候选。Q41 提到了“采集参数”，因此本地规则能找到 A02。旧记录里的“检索未命中”不会被带进来。
- Q50 要在创建新对象后退出，再发起确认。没有权限时要同时核对 401、待确认 v2、工单与回执均为零。这个小对象只用于练习状态变化，无法证明真实服务端的权限实现正确。
- `grade` 使用四题范围内的人工规则。例如 Q41 接受“不修改采集参数”这一具体表述。它不能识别任意同义句。Q48 要求说明资料不足且没有无关引用，引用存在本身不能证明答案正确。

### 第二步 · 检查输入再看一次判分

下面的 `sys.path.insert` 只影响当前这一次 Python 进程，让临时命令能找到 `src` 下的模块。`rows[1]` 取第二个元素，列表从 0 开始。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from exercise14 import select, request_of, execute, grade; rows=select(read_rows(Path('data/cases50.csv'))); print([r['编号'] for r in rows]); print(request_of(rows[1]))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from exercise14 import select, request_of, execute, grade; rows=select(read_rows(Path('data/cases50.csv'))); print([r['编号'] for r in rows]); print(request_of(rows[1]))"
~~~

~~~text
['Q01', 'Q41', 'Q48', 'Q50']
Request(code='Q41', context='alice/M1/v2', text='现场只允许查时间，可以顺手调整采集参数吗？')
~~~

再运行第三题，先打印本次结果，再调用评分。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from exercise14 import select, request_of, execute, grade; rows=select(read_rows(Path('data/cases50.csv'))); row=rows[2]; result=execute(request_of(row)); print(result); print(grade(row,result))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from exercise14 import select, request_of, execute, grade; rows=select(read_rows(Path('data/cases50.csv'))); row=rows[2]; result=execute(request_of(row)); print(result); print(grade(row,result))"
~~~

~~~text
Observation(candidates=['A03'], citations=['A03'], answer='遇到采集异常，应交给运维人员复核。', orders=0, receipts=0)
('失败', '应说明资料不足且不引用无关段落')
~~~

**当天验收**　把上一条命令里的 `rows[2]` 改为 `rows[1]` 再运行，应得到 A02 与“通过”。解释为什么这只能说明本地规则覆盖了一个已知问法。切勿把它记为原应用的检索修复。

<a id="d94"></a>

## 第 94 天｜记录一批任务的身份和时间

**目标与前置条件**　已能独立运行 Q48。用 15 分钟理解三种标识，30 分钟录入执行器，15 分钟观察计时。今天先调用 `measure`，明天再跑全部四题。

| 字段 | 什么时候产生 | 能回答什么问题 |
|---|---|---|
| `archive_version` | 从归档原样带入 | 练习题来自哪份应用版本 |
| `runner_version` | 本例固定为 `local-rules-1` | 本轮使用哪套本地规则。更改规则后要更新这个标签 |
| `run_id` | 每次开始新批次时调用一次 `uuid4()` | 这条记录属于哪次执行 |
| `request.code` | 选题时确定 | 这次执行里的哪一道题 |
| `input_sha256` | 对选中的四行按固定字段顺序序列化后计算 | 复查时这四行是否发生变化，包括原有的历史列 |

同一道 Q41 连跑两次会有两个运行编号。每题各生成一个运行编号会失去同批关联，所有运行共用一个编号又会把两批记录混在一起。文件夹名只用来方便查找。

### 第一步 · 保存批量执行器

先看 `measure` 的两处读钟和 `try/except/finally`。第二遍从 `run` 开始按执行顺序读。`check` 用于从磁盘读回证据，先不需要记住每个字段。

### `src/runner14.py`

Windows 路径为 `D:\Projects\opsmind-14\src\runner14.py`，macOS 路径为 `~/Projects/opsmind-14/src/runner14.py`。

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

### 第二步 · 先测一个案例

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from exercise14 import select, request_of, execute, grade; rows=select(read_rows(Path('data/cases50.csv'))); from runner14 import measure; from uuid import uuid4; r=measure(rows[0],str(uuid4()),None); print(r['started_at'],r['finished_at']); print(r['elapsed_ns'],r['status'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from exercise14 import select, request_of, execute, grade; rows=select(read_rows(Path('data/cases50.csv'))); from runner14 import measure; from uuid import uuid4; r=measure(rows[0],str(uuid4()),None); print(r['started_at'],r['finished_at']); print(r['elapsed_ns'],r['status'])"
~~~

第一行有两个带 `+00:00` 的 UTC 时间，第二行是一个非负整数和“通过”。这条命令只在内存中做一次练习，不创建批次目录。

**为什么读两种时钟**

- `datetime.now(UTC)` 用于和其他日志对照。UTC 是统一的时间基准，上海时间比 UTC 快 8 小时。`check` 发现结束早于开始就会提示检查系统时钟。
- `perf_counter_ns()` 类似浏览器里的 `performance.now()`，用前后差值测经过的时间。纳秒是记录单位，实际精度取决于平台。除以 1,000,000 才是毫秒。不要先取整再保存，短任务可能不到 1 毫秒。
- 计时从本地调用前开始，在 `finally` 中结束，包括受控异常路径。执行前的 CSV 读取、构造请求、之后的评分和写盘都不计入。不要拿它与第 12 章的网络请求耗时直接比较。

### 第三步 · 画出一次批次的写入顺序

~~~text
校验历史归档 → 选出四题 → 创建独立目录 → 写入 plan.json
  → 依次调用 measure → 每完成一题向 trace.jsonl 写一行并 flush
  → 关闭文件 → 逐行复查 → 保存 summary.json
~~~

`trace.jsonl` 每行都是一个能独立解析的 JSON 对象。逐行保存能留下已完成的记录。`flush` 把 Python 缓冲区交给操作系统，无法保证断电时一定保留。当前没有断点恢复。意外中断后不要把部分记录当成完整结果。

**当天验收**　能指出哪一行负责生成整批编号、哪两行决定耗时，以及为什么失败题也要留下记录。

<a id="d95"></a>

## 第 95 天｜用同一个入口区分旧报告与新执行

**目标与前置条件**　已保存读取、校验、本地练习和执行器模块。15 分钟更新入口，25 分钟跑正常批次，20 分钟交叉核对文件。

### 第一步 · 保存完整入口

文件名开头和结尾各是两个下划线。如果复制过第 13 章入口，在本章新目录里整份替换。第一个参数为 `run` 时进入新执行器，否则保留第 13 章的命令。入口的 `sys.exit` 将返回值交给终端，后面的自动化可以用它判断运行情况。

### `src/__main__.py`

Windows 路径为 `D:\Projects\opsmind-14\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-14/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

先验证历史导入，预期有效编号 50、历史通过 45/50、有逐题耗时 10、历史完整追踪 0/50。它不会读取 `runs` 里的新记录。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src data/cases50.csv
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src data/cases50.csv
~~~

### 第二步 · 只运行一次正常批次

不要手工创建 `runs/normal`，程序会自行创建。已经做过本章时，请整组换一个新目录名，并在后面的查看、复核和打包命令里保持一致。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src run data/cases50.csv --out runs/normal
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src run data/cases50.csv --out runs/normal
echo $?
~~~

前四行应为下列内容。

~~~text
Q01 通过 无
Q41 通过 无
Q48 失败 应说明资料不足且不引用无关段落
Q50 通过 无
~~~

接下来是一行 JSON。运行编号每次都会变化，`planned`、`recorded`、`answered` 均为 4，`counts` 中通过 3、失败 1、执行异常 0。最后一行退出码为 **0**，表示四个案例都完成了调用与汇总。要判断回答质量，仍需看 `counts`。若希望以后作为发布条件，还需要另行定义通过门槛。

### 第三步 · 打开文件找证据

1. VS Code 左侧点资源管理器的刷新图标，展开 `runs → normal`。点开 `plan.json`，复制 `run_id`，核对 `codes` 顺序和 `fault` 为 `null`。
2. 点开 `trace.jsonl`。按 `Alt + Z`，macOS 按 `Option + Z`，可切换长行自动换行。左侧实际行号仍然是 1 至 4。搜索运行编号，四条都应命中。
3. 运行下面的只读命令，按行解析，打印第三条的完整内容。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; folder=Path('runs/normal'); plan=json.loads((folder/'plan.json').read_bytes()); rows=[json.loads(s) for s in (folder/'trace.jsonl').read_text(encoding='utf-8').splitlines()]; print([r['request']['code'] for r in rows]); print(all(r['run_id']==plan['run_id'] for r in rows)); print(json.dumps(rows[2],ensure_ascii=False,indent=2))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; folder=Path('runs/normal'); plan=json.loads((folder/'plan.json').read_bytes()); rows=[json.loads(s) for s in (folder/'trace.jsonl').read_text(encoding='utf-8').splitlines()]; print([r['request']['code'] for r in rows]); print(all(r['run_id']==plan['run_id'] for r in rows)); print(json.dumps(rows[2],ensure_ascii=False,indent=2))"
~~~

前两行应为 `['Q01', 'Q41', 'Q48', 'Q50']` 和 `True`。第三条中 `observation.candidates` 与 `observation.citations` 都指向 A03，`answer` 是一条真实产生的本地回答。它与新的失败状态同时存在。

4. 点开 `summary.json`，核对三种状态的计数之和为 4。关闭编辑器里的文件，不做改动。再用命令独立读回计划、四条追踪和汇总。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src run data/cases50.csv --check runs/normal
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src run data/cases50.csv --check runs/normal
echo $?
~~~

应看到原来的运行编号和退出码 0，没有再次执行问答。`--check` 根据保留的观测重新判分，能发现缺行、顺序变化、混批、时间格式错误或汇总不一致。它不保证一整套被改写的文件仍可鉴别真伪。

**当天验收**　用一条 Q48 解释“调用已完成，回答未通过”。只读复查前后，运行编号保持相同。

<a id="d96"></a>

## 第 96 天｜给 Q41 制造一次可控异常

**目标与前置条件**　保留昨天的正常批次。今天用 20 分钟注入异常，20 分钟对照两次输出，20 分钟测试误操作保护。先预测 Q48 和 Q50 还有没有结果。

### 第一步 · 新建第二批

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src run data/cases50.csv --out runs/fault --fail Q41
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src run data/cases50.csv --out runs/fault --fail Q41
echo $?
~~~

~~~text
Q01 通过 无
Q41 执行异常 主动中断本题的本地调用
Q48 失败 应说明资料不足且不引用无关段落
Q50 通过 无
~~~

最后的退出码应是 **3**。这里主动抛出 `PracticeError`，演示一个我们明确知道可以隔离的异常。没有真实网络请求，也没有自动重试。打开 `runs/fault/trace.jsonl` 看第二行，`observation` 为 `null`，时间和原因仍在。若直接把回答填成“资料不足”，就会把程序未能执行误记成业务拒答。

### 第二步 · 对照两次运行

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; a,b=[json.loads(Path('runs',name,'summary.json').read_bytes()) for name in ['normal','fault']]; print(a['run_id']!=b['run_id']); print(a['counts']); print(b['counts'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; a,b=[json.loads(Path('runs',name,'summary.json').read_bytes()) for name in ['normal','fault']]; print(a['run_id']!=b['run_id']); print(a['counts']); print(b['counts'])"
~~~

第一行应为 `True`，说明两批使用不同编号。两份结果应符合下表。

| 批次 | 计划 | 有追踪行 | 返回观测 | 通过 | 失败 | 执行异常 |
|---|---:|---:|---:|---:|---:|---:|
| normal | 4 | 4 | 4 | 3 | 1 | 0 |
| fault | 4 | 4 | 3 | 2 | 1 | 1 |

在异常批中，Q41 有可追踪的异常事件，没有生成候选、引用和答案。`recorded` 只统计已按规定保存的行，不能宣称它已经达到季度目标中的完整回答追踪。四题里实际通过两道，如按计划总数报告就是 2/4。

### 第三步 · 检验退出码和误操作保护

在复查模式下不传 `--fail`，原计划已经记录了故障设置。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src run data/cases50.csv --check runs/fault
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src run data/cases50.csv --check runs/fault
echo $?
~~~

预期还是 3。再使用昨天的输出目录运行一次正常命令。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src run data/cases50.csv --out runs/normal
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src run data/cases50.csv --out runs/normal
echo $?
~~~

这次预期显示“输出目录已经存在，请保留原记录并换一个新目录”，返回 2。这里故意验证拒绝覆盖。原三份文件继续可读。

| 退出码 | 含义 | 下一步 |
|---|---|---|
| 0 | 本轮所有案例都返回了观测，记录和汇总一致 | 查看评分和失败原因 |
| 2 | 参数、输入、输出目录或记录校验出现问题 | 按终端提示先定位问题，不引用不完整结果 |
| 3 | 已生成并核对本批记录，其中有受控执行异常 | 找出异常题，比较后续题是否仍执行 |
| 其他非零值 | 例如未预期的程序错误或外部中断 | 保留现场，先看完整报错和最后一行记录 |

**当天验收**　能从 Q41 的 `null`、Q48 的错误引用、Q50 的 401 分别解释执行异常、回答失败、符合预期的拒绝。

<a id="d97"></a>

## 第 97 天｜让程序证明它能发现坏记录

**目标与前置条件**　两次运行已经完成。30 分钟先写预期，90 分钟录入测试，60 分钟逐项定位，30 分钟检查旧功能。所有破坏性样本只在测试创建的临时目录内修改，不改自己的 `runs`。

### 第一步 · 先写三个预测

1. 四行记录里把最后一行替换成第一行，总数仍是四，能不能发现 Q50 丢了？
2. 两批都是 Q41，第二批混入第一批的一行，哪个字段最早能暴露问题？
3. 计划和四行记录都正确，只有汇总被改成空对象，`--check` 能不能发现？

在纸上记下判断依据，再看测试。`setUp` 在每个测试之前准备一个新的临时目录。`patch` 只在 `with` 块中替换目标对象，因此能稳定地重现 0 纳秒和程序错误，无需等待真实故障。

### `test_runner.py`

Windows 路径为 `D:\Projects\opsmind-14\test_runner.py`，macOS 路径为 `~/Projects/opsmind-14/test_runner.py`。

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

### 第二步 · 从两项最有用的测试开始

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_runner.Runner.test_fault_continues
.\.venv\Scripts\python.exe -B -m unittest -v test_runner.Runner.test_invalid_trace
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_runner.Runner.test_fault_continues
./.venv/bin/python -B -m unittest -v test_runner.Runner.test_invalid_trace
~~~

两次都应显示 `Ran 1 test` 和 `OK`。第一次验证 Q41 出错后仍能收到 Q50 的结果。第二次把时间改为负数或布尔值、混入外批编号、篡改状态、删除观测、删行或复制一行，分别验证程序会拒绝。Python 里 `bool` 是 `int` 的子类，检查 `type(ns) is int` 可以防止 `True` 被误当成 1 纳秒。

**对照第一步**　程序将每一行的请求依次与计划对照，发现重复行的位置并拒绝。混批时 `run_id` 不一致。只篡改汇总时，入口会把重新计算的结果与原文件做完整比较。

### 第三步 · 运行全部测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v
~~~

预期最后有 `Ran 20 tests` 与 `OK`。其中原来的 10 项继续负责归档导入，新增的 10 项负责以下行为。

| 新测试 | 守住的规则 |
|---|---|
| `test_fresh_results` | 更改内存中的旧回答和旧候选，新执行仍产生自己的结果 |
| `test_unseen_phrase` | 找不到关键词时没有引用 |
| `test_reject_unexpected_write` | 返回 401 但有新增写入仍判失败 |
| `test_clock_and_types` | 时间可以为 0，异常没有回答对象 |
| `test_two_runs` | 同批共用编号，两次运行编号不同 |
| `test_fault_continues` | 一次已知异常不会阻止后续案例 |
| `test_existing_directory` | 原目录存在时不会覆盖旧记录 |
| `test_invalid_trace` | 缺行、重复、错误字段或混批都会被拒绝 |
| `test_changed_input_or_report` | 输入已变化或汇总不对应时复查失败 |
| `test_unexpected_exception_stops` | 未知程序错误不产生完成报告 |

### 第四步 · 做一次有预期的失败练习

在 `test_runner.py` 内搜索 `self.assertEqual(report["answered"], 3)`，临时把 3 改成 4 并保存。重跑本节第二步的第一条命令。应看到 `AssertionError: 3 != 4`。撤销刚才的编辑并保存，再跑一次全量测试。不要通过把异常行的观测改成空字符串来凑足 4 个结果。

**当天验收**　能指出哪项测试捕获了每个预测中的错误。恢复后全部 20 项通过，练习前后的正常批次都能通过第 95 天的复查。

<a id="d98"></a>

## 第 98 天｜从源码到单文件程序

**目标与前置条件**　测试恢复为全绿。45 分钟做质量检查，45 分钟构建和复查，30 分钟比较两批，30 分钟复盘。运行 `.pyz` 仍需安装 Python。

### 第一步 · 检查缩进、类型和测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py test_runner.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py test_runner.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types
./.venv/bin/python -B -W error -m unittest -v
~~~

`tabnanny` 检查缩进歧义，正常时没有输出。第二条命令运行三个类型相关的测试，检查实际对象、0 值和异常分支。它们是运行时断言，覆盖已执行的样本，不能替代完整的静态类型分析。最后一条将 Python 警告当作错误，预期 20 项通过。

### 第二步 · 只打包五个运行文件

打包命令会生成或更新项目根目录下的 `opsmind-eval.pyz`，请确保它是本章的构建产物。`filter` 明确列出允许进入压缩包的文件，防止带上缓存、练习数据或旧报告。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','__main__.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','__main__.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
~~~

检查清单只含 `__main__.py`、`reader13.py`、`audit13.py`、`exercise14.py` 和 `runner14.py`。当 Python 直接运行这个压缩包时，依旧从 `__main__.py` 启动。

### 第三步 · 验证三个动作

下面依次读取第 13 章历史结果、复查第 95 天的记录、使用新程序执行四道题。每条单独确认结果再运行下一条。最后一次会创建 `runs/packed`，只运行一次。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv
.\.venv\Scripts\python.exe -B opsmind-eval.pyz run data/cases50.csv --check runs/normal
.\.venv\Scripts\python.exe -B opsmind-eval.pyz run data/cases50.csv --out runs/packed
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv
./.venv/bin/python -B opsmind-eval.pyz run data/cases50.csv --check runs/normal
./.venv/bin/python -B opsmind-eval.pyz run data/cases50.csv --out runs/packed
echo $?
~~~

预期先看到 45/50，再看到 `normal` 原编号和统计，最后出现一个新编号及 3 通过、1 失败、0 执行异常。最终退出码为 0。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; a,b=[json.loads(Path('runs',name,'summary.json').read_bytes()) for name in ['normal','packed']]; print(a.pop('run_id')!=b.pop('run_id'),a==b)"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; a,b=[json.loads(Path('runs',name,'summary.json').read_bytes()) for name in ['normal','packed']]; print(a.pop('run_id')!=b.pop('run_id'),a==b)"
~~~

预期为 `True True`。`pop` 只从内存里的两个字典取出运行编号，再比较其余汇总字段。没有改写任何文件。两次运行的耗时和起止时间各自独立，不能要求两份追踪文件逐字相同。

### 第四步 · 独立讲清四条记录

- **Q01**　旧时间缺失，新运行有自己的时间。新时间属于本地规则，不能回填历史报告。
- **Q41**　新规则匹配了“采集参数”，正常批次答对，故障批次没有回答。这个例子揭示了执行可用性和答案准确性是两个不同的指标。
- **Q48**　关键词“复核”把 A03 排到了第一位，但 A03 没有任何表单编号的信息。下次实验要保留这个失败，才能验证新的证据检查有没有帮助。
- **Q50**　检查的是退出后的模拟状态变化。本次耗时不包括浏览器、HTTP、数据库或实际会话校验。

**当天验收**　能从 `runs/normal` 找到正常执行的完整记录，从 `runs/fault` 找到异常记录和后续成功记录，再用打包版复核两种结果。需要核对参考输出时，从[参考记录 ZIP](./opsmind-chapter-14-runs.zip)里打开 `runs/normal` 和 `runs/fault`，只对照字段、顺序与评分。

## 常见报错与排查

| 现象 | 处理方式 | 恢复标志 |
|---|---|---|
| `py` 不可用或 `type Row` 语法错误 | 回到第 92 天检查 Python 版本和本地解释器路径，确认使用 3.14.3 | 预览能打印四条样本 |
| 表头不匹配或列数错误 | 核对 CSV 表头、编码和引号，检查是否多复制了围栏 | 共 50 条、19 列 |
| `ModuleNotFoundError` | 确认五个运行文件在同一 `src` 下，终端当前目录是它的父目录 | 第 95 天两种命令都能执行 |
| `unrecognized arguments: --out` 或新命令被当成输入文件名 | 检查第 95 天的入口是否完整保存，确认 `run` 位于数据路径前面，使用打包版时重新构建 | 新命令生成三份输出 |
| 输出目录已经存在 | 先用 `--check` 复核旧目录。新批次使用新目录，不要清空旧目录 | 新的运行编号与旧编号不同 |
| 只有计划和部分追踪，没有汇总 | 检查终端报错、最后完整的一行以及可用磁盘空间，保留原目录 | 排除故障后在另一目录完整运行，原现场保留 |
| 输入、版本或执行计划不匹配 | 核对原始四行和运行器版本，恢复当时使用的独立副本 | 同一输入可重新复查旧批次 |
| 运行结束返回 3 | 检查计划里的 `fault` 和原因字段 | 受控异常的记录存在，后续题也完成 |
| 发现 Q48 仍然失败 | 回看原问题和引用的 A03，比较资料是否支持结论 | 能说明本章保留了这次回答错误 |

## 本章小结和检查清单

- [ ] 我能只凭本篇重建八份文件，原来的归档统计仍为 45/50。
- [ ] 我能指明哪些字段只参与评分，哪些字段允许传给执行函数。
- [ ] 我能解释同批共用编号、跨批不同编号，区分 UTC 时间与单调耗时。
- [ ] 我能分别找到业务失败、执行异常和正常拒绝的实际记录。
- [ ] 我能确认异常批次仍有四条追踪，只有三条有效观测。
- [ ] 我验证了 20 项测试，并能从打包程序复查相同的四题计划。

[完整工程 ZIP](./opsmind-chapter-14.zip) · [两次运行记录](./opsmind-chapter-14-runs.zip) · [第 13 章](../第13章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成检查清单后进入[第 15 章](../第15章/README.md)。下一章把选题和校验扩展到整份 50 例清单，区分能直接执行的问答、需要独立环境的操作和实际未测的项目。
