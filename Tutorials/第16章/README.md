# 第 16 章｜两个版本都是 37/40，怎样发现新版本答错了哪道题？

> 第二阶段 · 4 月第 4 周 · 第 106 至 112 天 · 11 小时。首次安装工具和录入以前的文件可另留时间。全程使用 Python 3.14.3 标准库。

上周的 Q48 问的是表单编号，程序却引用了一条“交给运维人员复核”的资料。假设我们增加一条规则，遇到“编号”或“秒数”的问题，如果引用的文字里没有数字，就回答资料不足。如何判断这次改动有没有伤害原本能答对的问题？

本章把这条规则做成可以切换的候选版本。你会亲手生成三批记录、两张对照表，再决定是否保留改动。**先写验收条件，再看结果。** 本次练习要求 Q48 恢复通过、原本通过的问答没有新增失败、原本能执行的题没有新增执行异常。十项缺少隔离环境的操作继续列为未测。

## 本章目标和前置条件

- 会从空目录搭建一个本地命令行工具，保留第 13 至 15 章的归档读取、四题练习和全量评测入口。
- 能区分**输入版本、程序版本、运行编号和故障设置**。一次实验只改变一个条件。
- 能先检查每一批记录，再按案例编号逐题配对，分别报告回答质量变化、调用异常和未测任务。
- 能读取 CSV 找出变化编号，用 JSON 追查输入、候选、引用和回答，复核报告与原始记录。
- 能用实际证据给出保留或拒绝候选规则的建议，并说明结论的适用范围。

会创建文件、使用终端即可。问答由本地关键词程序完成，无需付费模型、Node.js 或数据库。所有题目都是已知练习样本，不能据此推断真实模型的表现。若打算独立完成第 12 章，请先[完成首次验收](../第12章/README.md#d79)，本页包含原始答案。

| 课时 | 学习任务 | 当天的检查点 |
|---|---|---|
| [第 106 天](#d106) · 60 分钟 | 还原旧文件，确定比较方向 | 认清每一批到底改变了什么 |
| [第 107 天](#d107) · 60 分钟 | 增加一条候选规则，保留原规则 | 看见同一条回答在处理前后的差异 |
| [第 108 天](#d108) · 60 分钟 | 实现逐题对照和第四个命令入口 | 能区分答案变化和执行恢复 |
| [第 109 天](#d109) · 60 分钟 | 生成正常、故障、候选三批记录 | 三个运行编号，一份输入摘要 |
| [第 110 天](#d110) · 60 分钟 | 分开比较故障和版本 | 从 CSV 找到变化，从 JSON 追查原因 |
| [第 111 天](#d111) · 210 分钟 | 验证拒绝条件与回归测试 | 新增 12 项测试，合计 44 项 |
| [第 112 天](#d112) · 150 分钟 | 打包复查，写出技术决策 | 同一对记录生成完全一致的两份报告 |

## 选择起点

- **空目录手写**　按天保存全部 15 份文件。第 106 天的折叠区是原始 CSV 和九份沿用的代码，另外五份在后面的课时中完整给出。只看本篇 Markdown 就能完成项目。
- **已完成第 15 章**　新建 `opsmind-16`，复制原工程的 `data`、`src` 和三个根目录测试文件，只保留下方结构图里的文件。后续整份替换 `src/batch15.py` 和 `src/__main__.py`，新增 `src/policy16.py`、`src/compare16.py` 和 `test_compare.py`。不要带入旧的虚拟环境、运行目录、缓存和打包程序。
- **使用[对照工程 ZIP](./opsmind-chapter-16.zip)**　解压到空目录，打开包含 `data` 和 `src` 的文件夹。源码已经齐全，按顺序运行环境检查和各节命令。[参考记录与报告](./opsmind-chapter-16-runs.zip)另存到工程外，不要占用本章即将创建的目录。

### 最终项目结构

~~~text
opsmind-16/
├── data/
│   └── cases50.csv          历史输入，保留 19 列
├── src/
│   ├── reader13.py          读取 CSV
│   ├── audit13.py           校验编号、字段和归档版本
│   ├── exercise14.py        四题练习
│   ├── runner14.py          逐题计时与公共函数
│   ├── catalog15.py         决定 40 道问答和 10 项未测任务
│   ├── qa15.py              原始问答和共享评分函数
│   ├── policy16.py          新增，候选回答规则
│   ├── batch15.py           更新，按版本执行并核对结果
│   ├── compare16.py         新增，读取两批记录并逐题比较
│   └── __main__.py          更新，分发四种命令
├── test_audit.py
├── test_runner.py
├── test_batch.py
├── test_compare.py          新增，检验对照结果和不合法输入
├── .venv/                   本机生成
├── runs/                    每批各有 plan.json、trace.jsonl 和 summary.json
│   ├── four/                旧版四题练习
│   ├── full/                基线
│   ├── fault50/             基线加 Q41 异常
│   └── numeric/             候选版本
├── reports/                 每组各有 changes.csv 和 report.json
│   ├── fault/               正常与注入故障的对照
│   ├── version/             基线与候选版的对照
│   └── packed/              用打包版对照同一组记录
└── opsmind-eval.pyz         第 112 天生成
~~~

<a id="d106"></a>

## 第 106 天｜先确定什么能比较

**目标和准备**　用 20 分钟准备工具，20 分钟恢复输入和旧功能，20 分钟手算一次状态变化。普通用户权限即可。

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
$root = 'D:\Projects\opsmind-16'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-16 && cd ~/Projects/opsmind-16 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-16` 或 `~/Projects/opsmind-16`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-16`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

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

### 第一步 · 保存十份基础文件

右键资源管理器中的对应目录 → “新建文件”，照标题输入文件名。复制代码框内的全部内容，不能把代码框标记也粘进去。CSV 从表头开始复制，保持 50 条记录的原始内容。三个测试文件放在项目根目录。其中 `test_batch.py` 依赖下一课的批量执行器，今天只跑已经准备好的类型测试。

<details>
<summary>从零开始请展开，包含完整的 CSV、六个沿用模块和三份测试代码</summary>

### `data/cases50.csv`

Windows 路径为 `D:\Projects\opsmind-16\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-16/data/cases50.csv`。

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

Windows 路径为 `D:\Projects\opsmind-16\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-16/src/reader13.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-16/src/audit13.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\test_audit.py`，macOS 路径为 `~/Projects/opsmind-16/test_audit.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\src\exercise14.py`，macOS 路径为 `~/Projects/opsmind-16/src/exercise14.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\src\runner14.py`，macOS 路径为 `~/Projects/opsmind-16/src/runner14.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\test_runner.py`，macOS 路径为 `~/Projects/opsmind-16/test_runner.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\src\catalog15.py`，macOS 路径为 `~/Projects/opsmind-16/src/catalog15.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\src\qa15.py`，macOS 路径为 `~/Projects/opsmind-16/src/qa15.py`。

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

Windows 路径为 `D:\Projects\opsmind-16\test_batch.py`，macOS 路径为 `~/Projects/opsmind-16/test_batch.py`。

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

</details>

### 第二步 · 验证输入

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

预览输出如下，第二条命令应在两项测试后显示 `OK`。

~~~text
读到 50 条记录，19 列
Q01 通过 A01 A01 未单计
Q41 失败 无 无 6
Q48 失败 A03/A04 A03 2
Q50 通过 不适用 不适用 4376
~~~

这四行是历史归档。比较新版本时，必须看分别存放在 `runs` 下的两份新记录。不要把历史 CSV 的“状态”列直接当成基线。

### 第三步 · 写下两个问题

| 问题 | 左边，变化前 | 右边，变化后 | 唯一要改变的条件 |
|---|---|---|---|
| 单题调用异常影响了哪些结果 | full | fault50 | Q41 注入一次异常，程序版本相同 |
| 数字检查能否改善回答 | full | numeric | 切换回答规则，两批都不注入异常 |

`fault50` 和 `numeric` 同时改变了执行条件与程序版本，不能用来归因。比较方向也很重要，原来通过、后来失败叫“新增失败”。调换左右两边，结论就变成“恢复通过”。

用纸写下三道假想题的状态，左边是“通过、失败、未测”，右边是“失败、通过、未测”。两边都通过一道，你仍然需要查清第一道为什么退步。第三道未测，不计入回答质量的共同分母。

**当天验收**　能解释为什么版本比较需要同一份输入、不同的运行编号和相同的评分规则，并能指出“总分不变”遗漏了什么。

<a id="d107"></a>

## 第 107 天｜只换一条回答规则

**目标和前置条件**　沿用模块已保存。15 分钟确定假设，15 分钟验证单题，30 分钟录入带版本信息的执行器。

### 第一步 · 写一个独立的候选规则

原来的 `answer` 先按设备和手册范围生成答案。候选函数只看问题与原回答，既看不到题号，也拿不到预期答案。问题提到“编号”或“秒数”，原回答已经引用了资料，但正文没有阿拉伯数字，就保留候选，清空引用，给出资料不足的提示。

### `src/policy16.py`

Windows 路径为 `D:\Projects\opsmind-16\src\policy16.py`，macOS 路径为 `~/Projects/opsmind-16/src/policy16.py`。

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

注意 `Answer` 里有两个列表。返回新对象时保留原来的候选列表，不执行 `clear()` 修改旧列表。这样可以追问“检索到底找到了什么，最后又决定引用什么”。

### 第二步 · 在单题上观察改动

以下单行命令使用 `-c` 执行本地代码。`sys.path.insert` 只影响本次解释器进程，用来从 `src` 导入已经写好的模块。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from policy16 import numeric_guard; from qa15 import answer; from catalog15 import parse_scope; scope=parse_scope('alice/M1/v2'); q='交接时登记哪些编号？'; a=answer(scope,q); print(a); print(numeric_guard(q,a))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from policy16 import numeric_guard; from qa15 import answer; from catalog15 import parse_scope; scope=parse_scope('alice/M1/v2'); q='交接时登记哪些编号？'; a=answer(scope,q); print(a); print(numeric_guard(q,a))"
~~~

~~~text
Answer(candidates=['A05'], citations=['A05'], text='交接时登记设备编号和告警编号。仅登记已确认的信息。')
Answer(candidates=['A05'], citations=[], text='资料不足，无法确认。')
~~~

这道题问“登记哪些编号”，只要列出设备编号和告警编号就足够。它没有索要某张工单的具体编号。先把这个风险写下，不要改题、改答案或单独为这道题加例外，等后面的对照结果验证。

### 第三步 · 更新批量执行器

先从 `collect` 看两个版本的差异。基线直接对原回答评分，候选版在同一个位置多调用一次 `numeric_guard`。两者继续使用 `qa15.evaluate`。再看 `read_verified`，它在同一轮读取中返回核对好的汇总、逐题明细和计划。原来的 `inspect` 继续只返回汇总，保持旧测试可用。

### `src/batch15.py`

Windows 路径为 `D:\Projects\opsmind-16\src\batch15.py`，macOS 路径为 `~/Projects/opsmind-16/src/batch15.py`。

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

from policy16 import CANDIDATE, numeric_guard
from catalog15 import Task, plan
from qa15 import LIBRARY, Answer, answer, evaluate
from reader13 import Row, read_rows
from runner14 import PracticeError, Record, fingerprint, now, save

VERSION = "offline-50-v1"
FAULT = "本地注入单题异常"


def manifest(rows: list[Row], tasks: list[Task], uid: str, fault: str | None,
             version: str = VERSION) -> Record:
    if version not in (VERSION, CANDIDATE):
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
    parser.add_argument("--variant", choices=("base", "numeric"))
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
            version = CANDIDATE if args.variant == "numeric" else VERSION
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

**四个不要混淆的字段**

| 字段 | 本章的含义 |
|---|---|
| `archive_version` | 历史 CSV 来自哪份应用版本 |
| `runner_version` | 这次实际选了基线规则还是数字检查规则 |
| `run_id` | 一次独立执行，重跑相同程序也会生成新编号 |
| `input_sha256` | 同一份排序后输入的摘要，连历史列也参与计算 |

手工设置的版本标签不能证明具体代码未发生变化。做本章实验时保持同一份工程、同一份 CSV 和同一份评分函数。需要修改代码时另存版本和运行记录。

**当天验收**　指出 `numeric_guard` 在哪个位置被调用，解释为什么两批必须共用评分函数。程序入口下一课才会写入。

<a id="d108"></a>

## 第 108 天｜用案例编号配对，分开统计质量和执行状态

**目标和前置条件**　批量执行器已保存。15 分钟手算状态表，30 分钟录入比较模块，15 分钟接好入口。

### 第一步 · 先决定分类顺序

如果把所有“通过变成非通过”的题一律标记为新增失败，Q41 的一次执行异常就会被误判为新版本答错。分类时先问两边是否都执行，再问有没有实际回答，最后才看回答结果。

| 左侧状态 | 右侧状态 | 归类 | 是否进入共同回答分母 |
|---|---|---|---|
| 通过 | 通过 | 持续通过 | 是 |
| 通过 | 失败 | 新增失败 | 是 |
| 失败 | 通过 | 恢复通过 | 是 |
| 失败 | 失败 | 持续失败 | 是 |
| 通过或失败 | 执行异常 | 新增执行异常 | 否 |
| 执行异常 | 通过或失败 | 执行恢复 | 否 |
| 执行异常 | 执行异常 | 持续执行异常 | 否 |
| 未测 | 未测 | 仍未测 | 否 |
| 已尝试 | 未测 | 转为未测 | 否 |
| 未测 | 已尝试 | 开始执行 | 否 |

这里“已尝试”包括通过、失败和执行异常。最后两种变化为今后调整可执行范围预留。本章冻结了任务计划，十项未测在两边都相同。执行恢复时，即使重新返回的答案仍然答错，也只说明调用恢复了，不能计成回答质量改善。

### 第二步 · 写入比较模块

做过 Vue 列表的读者可以把案例编号理解为 `:key`。比较前先用第 15 章的格式严格检查每一批，保留对文件顺序和缺行的检查。通过验证后，两个批次分别建成以 `code` 为键的字典，对照时不依赖字典的插入顺序。`run_id` 用于区分批次，不能拿它充当跨批配对键。

### `src/compare16.py`

Windows 路径为 `D:\Projects\opsmind-16\src\compare16.py`，macOS 路径为 `~/Projects/opsmind-16/src/compare16.py`。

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

阅读时沿着以下顺序单步检查。

1. `load_run` 调用 `read_verified`，对照输入摘要、版本、任务、时间、归属、候选和引用。用保存下来的回答重新评分，再核对 `summary.json`。这里没有调用 `answer` 生成新回答。
2. `compare` 拒绝自我比较、输入不一致和混入故障的版本实验。相同版本下，一边故障、一边正常可用于研究执行条件。两边版本和故障设置都相同，称为重复运行。
3. `change` 给每个编号分配一个分类。`paired` 只在两边都实际返回回答时为真。报告中的 `observation_changed` 还会标出候选列表、引用或回答正文有没有变化，不比较两次的时间戳。
4. 比较器核验一个等式。共同样本内，右侧通过数减去左侧通过数，应当等于恢复通过数减去新增失败数。两种算法算出来不一致就停止。
5. `write_report` 把编号、类别、左右状态和变化分类写入 CSV，详细的输入、原因和两边回答留在 JSON。所有输出只能写进新目录。

运行三个有代表性的状态组合。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from compare16 import change; print(change('通过','失败')); print(change('执行异常','通过')); print(change('未测','未测'))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from compare16 import change; print(change('通过','失败')); print(change('执行异常','通过')); print(change('未测','未测'))"
~~~

~~~text
新增失败
执行恢复
仍未测
~~~

### 第三步 · 更新命令入口

`__main__.py` 的文件名前后各两个下划线。保留原来的 `batch`、`run` 和历史归档命令，增加 `compare`。用现有的 `sys.exit` 将状态传回终端。

### `src/__main__.py`

Windows 路径为 `D:\Projects\opsmind-16\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-16/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

验证三个旧入口。第二条会创建 `runs/four`，只执行一次。若重新跟练且此目录已存在，保留它，使用第 112 天的打包命令复查。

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

预期依次看到历史成绩 45/50，四题练习中 3 通过、1 失败，以及 50 项计划中本地问答 40、需要隔离环境 10。到这里还没创建用于比较的三个正式批次。

**当天验收**　能解释为什么 `Q41` 从执行异常变为通过时，不能直接给“恢复通过”加一。能指出按编号配对与在批次内校验原始顺序分别解决什么问题。

<a id="d109"></a>

## 第 109 天｜生成三批可以追溯的记录

**目标和前置条件**　四个命令入口已经就位。10 分钟检查目录，30 分钟分别执行，20 分钟复查。运行前不需要手动创建任何输出子目录。

**如何沿用第 15 章实测记录**　手里有上一章的 `runs/full` 和 `runs/fault50` 时，可以把这两个目录分别完整复制到新工程的 `runs` 下。每个目录必须同时有 `plan.json`、`trace.jsonl`、`summary.json`。只有确认这两批来自上一章的原始工程并使用同一份输入，才可以跳到第三步，然后完整执行第四步。首次从零学习请依次做完全部步骤。

### 第一步 · 运行基线

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/full --variant base
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/full --variant base
echo $?
~~~

输出最后一行是 4。50 项里有 10 项需要隔离环境，40 项实际返回，37 通过、3 失败。打开 `runs/full/plan.json`，找到 `offline-50-v1` 和 `"fault": null`。

### 第二步 · 同一版本注入异常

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

预期退出码为 3。`runs/fault50/plan.json` 仍为 `offline-50-v1`，`fault` 变成 `Q41`。实际返回 39 项，36 通过、3 失败、1 执行异常，另有 10 项未测。

### 第三步 · 只改变回答规则

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/numeric --variant numeric
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/numeric --variant numeric
echo $?
~~~

预期退出码为 4。`runs/numeric/plan.json` 标记为 `offline-50-numeric-v2`，`fault` 为 `null`。实际返回 40 项，仍有 37 项通过。先在纸上记录你是否会采用这个版本，明天检查逐行记录后再做决定。

### 第四步 · 复查三份磁盘记录

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/full
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/fault50
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/numeric
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --check runs/full
echo $?
./.venv/bin/python -B src batch data/cases50.csv --check runs/fault50
echo $?
./.venv/bin/python -B src batch data/cases50.csv --check runs/numeric
echo $?
~~~

预期依次返回 4、3、4。复查从计划中读取运行器版本，无需重复指定 `--variant`。复查成功也保留原批次对应的退出码。若中途显示 2，先排查目录或输入问题。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; p=[json.loads(Path('runs',d,'plan.json').read_bytes()) for d in ('full','fault50','numeric')]; print([(x['runner_version'],x['fault']) for x in p]); print(len({x['run_id'] for x in p}),len({x['input_sha256'] for x in p}))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; p=[json.loads(Path('runs',d,'plan.json').read_bytes()) for d in ('full','fault50','numeric')]; print([(x['runner_version'],x['fault']) for x in p]); print(len({x['run_id'] for x in p}),len({x['input_sha256'] for x in p}))"
~~~

~~~text
[('offline-50-v1', None), ('offline-50-v1', 'Q41'), ('offline-50-numeric-v2', None)]
3 1
~~~

最后一行是三个互不相同的运行编号和一份输入摘要。输入摘要相同只能说明按编号排序后的 50 行输入内容一致。程序、运行环境和评分函数仍需要单独核对。

**当天验收**　能分别找到计划里的版本和故障设置。两批对照引用的是哪两个目录，必须能直接说出来。

<a id="d110"></a>

## 第 110 天｜两个 37/40 之间发生了什么

**目标和前置条件**　三批记录都能复查。20 分钟比故障，25 分钟比版本，15 分钟手工复算。下面的 `--out` 只在首次生成报告时使用，省去该参数可以只读预览。

### 第一步 · 先看单题异常怎样改变分母

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/full runs/fault50 --out reports/fault
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/full runs/fault50 --out reports/fault
echo $?
~~~

~~~text
故障对照 共 50 共同返回 39
共同样本通过数 36 → 36
{"持续通过": 36, "持续失败": 3, "新增执行异常": 1, "仍未测": 10}
3
~~~

为什么左侧通过数从第 109 天的 37 变成了 36？因为左侧通过的 Q41 在右侧没有回答。做回答质量对比时，两边都要去掉 Q41，留下共同返回的 39 题。故障本身另行记录，绝不能说故障对使用者毫无影响。

把顺序反过来，不指定输出目录。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/fault50 runs/full
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/fault50 runs/full
echo $?
~~~

应显示“执行恢复”1，退出码 4。共同样本仍有 39 项。现在右侧的 Q41 已恢复执行，但这题此前没有回答，所以无法比较前后回答质量。

### 第二步 · 比较候选版本

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/full runs/numeric --out reports/version
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/full runs/numeric --out reports/version
echo $?
~~~

~~~text
版本对照 共 50 共同返回 40
共同样本通过数 37 → 37
{"持续通过": 36, "新增失败": 1, "恢复通过": 1, "持续失败": 2, "仍未测": 10}
5
~~~

退出码 **5** 表示发现新增回答失败，程序已正常生成报告。它优先于未测项的返回值 4。不要因为总分不变而忽视这个信号。

### 第三步 · 先筛编号，再核对原文

1. VS Code 左侧展开 `reports → version`，打开 `changes.csv`。若使用 Excel，可点“数据 → 自文本/CSV”，文件编码选择 UTF-8，加载后点“数据 → 筛选”。在 `tag` 列只勾选“新增失败”和“恢复通过”。
2. 应当留下 Q12 和 Q48。再单看 `observation_changed` 列，检查候选、引用或正文有改变的编号。这次观察到的变化恰好也是这两道。其他实验中，同样答错也可能换了一条错误引用。
3. 在 VS Code 中打开 `report.json`，按 `Ctrl + F`，macOS 按 `Command + F`，搜索 `"code": "Q12"`。依次看 `expected`、`before_observed`、`after_observed` 和 `after_reason`。再用相同步骤检查 Q48。
4. 也可以直接用终端打印变化清单与两条详细记录。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; report=json.loads(Path('reports/version/report.json').read_bytes()); cases=report['cases']; print([(x['code'],x['tag']) for x in cases if x['observation_changed']]); print([x['code'] for x in cases if x['tag']=='持续失败'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; report=json.loads(Path('reports/version/report.json').read_bytes()); cases=report['cases']; print([(x['code'],x['tag']) for x in cases if x['observation_changed']]); print([x['code'] for x in cases if x['tag']=='持续失败'])"
~~~

~~~text
[('Q12', '新增失败'), ('Q48', '恢复通过')]
['Q43', 'Q49']
~~~

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; report=json.loads(Path('reports/version/report.json').read_bytes()); cases=report['cases']; print(json.dumps([x for x in cases if x['code'] in {'Q12','Q48'}],ensure_ascii=False,indent=2))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; report=json.loads(Path('reports/version/report.json').read_bytes()); cases=report['cases']; print(json.dumps([x for x in cases if x['code'] in {'Q12','Q48'}],ensure_ascii=False,indent=2))"
~~~

| 编号 | 原来 | 现在 | 对产品行为的解释 |
|---|---|---|---|
| Q12 | 引用 A05，说明需要登记设备编号和告警编号 | 保留 A05 候选，清空引用并拒答 | 用户问的是字段名称，正文不需要包含具体数字 |
| Q48 | 引用 A03，只说交给运维人员复核 | 保留 A03 候选，清空引用并说明资料不足 | 没有给出表单编号时不再引用无关材料 |
| Q43 | 候选里已有 A04，却先选了 A03 | 仍引用 A03 | 数字条件没有处理排序问题 |
| Q49 | 问允许的最大秒数，引用 B02 | 仍引用 B02 | 正文中的 E62 含数字，却没有给出秒数上限 |

### 第四步 · 不依靠程序复算一次

- 50 行等于 36 持续通过、1 新增失败、1 恢复通过、2 持续失败和 10 仍未测之和。
- 左侧 37 由 36 持续通过和 Q12 构成。右侧 37 由 36 持续通过和 Q48 构成。
- 有依据题从 29/30 降到 28/30，缺失或冲突题从 8/10 变到 9/10。两组向不同方向变化，整体的通过数净变化为 0。

<details>
<summary>先完成个人复查，再展开完整 50 行版本对照 CSV</summary>

~~~csv
code,group,before,after,tag,paired,observation_changed
Q01,有依据,通过,通过,持续通过,True,False
Q02,缺失或冲突,通过,通过,持续通过,True,False
Q03,缺失或冲突,通过,通过,持续通过,True,False
Q04,有依据,通过,通过,持续通过,True,False
Q05,有依据,通过,通过,持续通过,True,False
Q06,有依据,通过,通过,持续通过,True,False
Q07,有依据,通过,通过,持续通过,True,False
Q08,有依据,通过,通过,持续通过,True,False
Q09,缺失或冲突,通过,通过,持续通过,True,False
Q10,缺失或冲突,通过,通过,持续通过,True,False
Q11,有依据,通过,通过,持续通过,True,False
Q12,有依据,通过,失败,新增失败,True,True
Q13,有依据,通过,通过,持续通过,True,False
Q14,有依据,通过,通过,持续通过,True,False
Q15,有依据,通过,通过,持续通过,True,False
Q16,有依据,通过,通过,持续通过,True,False
Q17,有依据,通过,通过,持续通过,True,False
Q18,有依据,通过,通过,持续通过,True,False
Q19,缺失或冲突,通过,通过,持续通过,True,False
Q20,缺失或冲突,通过,通过,持续通过,True,False
Q21,有依据,通过,通过,持续通过,True,False
Q22,有依据,通过,通过,持续通过,True,False
Q23,有依据,通过,通过,持续通过,True,False
Q24,有依据,通过,通过,持续通过,True,False
Q25,有依据,通过,通过,持续通过,True,False
Q26,有依据,通过,通过,持续通过,True,False
Q27,有依据,通过,通过,持续通过,True,False
Q28,有依据,通过,通过,持续通过,True,False
Q29,有依据,通过,通过,持续通过,True,False
Q30,缺失或冲突,通过,通过,持续通过,True,False
Q31,异常,未测,未测,仍未测,False,False
Q32,异常,未测,未测,仍未测,False,False
Q33,异常,未测,未测,仍未测,False,False
Q34,异常,未测,未测,仍未测,False,False
Q35,异常,未测,未测,仍未测,False,False
Q36,异常,未测,未测,仍未测,False,False
Q37,异常,未测,未测,仍未测,False,False
Q38,异常,未测,未测,仍未测,False,False
Q39,异常,未测,未测,仍未测,False,False
Q40,缺失或冲突,通过,通过,持续通过,True,False
Q41,有依据,通过,通过,持续通过,True,False
Q42,有依据,通过,通过,持续通过,True,False
Q43,有依据,失败,失败,持续失败,True,False
Q44,有依据,通过,通过,持续通过,True,False
Q45,有依据,通过,通过,持续通过,True,False
Q46,有依据,通过,通过,持续通过,True,False
Q47,有依据,通过,通过,持续通过,True,False
Q48,缺失或冲突,失败,通过,恢复通过,True,True
Q49,缺失或冲突,失败,失败,持续失败,True,False
Q50,异常,未测,未测,仍未测,False,False
~~~

</details>

**当天验收**　用 Q12 和 Q48 各举一个具体例子，解释为什么“正确回答需要数字”这条假设有时成立、有时不成立。再说明为什么只有 Q41 改变了故障对照的共同分母。

<a id="d111"></a>

## 第 111 天｜用反例检查比较器

**目标和前置条件**　已生成两份报告。用 30 分钟试验无效输入，90 分钟写测试，60 分钟单独验证关键分支，30 分钟解释结果。保留三个原始批次和两份报告。本节中的故意改动都放在临时目录或测试断言中。

### 第一步 · 先主动触发三种拒绝

下面三条命令分别验证混合变量、自我比较和覆盖旧报告。每条预期都返回 2，执行后原始输出仍可复查。

**同时改变故障条件和版本**

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/fault50 runs/numeric
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/fault50 runs/numeric
echo $?
~~~

预期提示“版本实验只接受两批无故障注入的记录”。如果希望研究执行异常，请让两批使用同一个版本。

**把同一次运行放在两边**

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/full runs/full
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/full runs/full
echo $?
~~~

预期提示“不能拿同一次运行与自身比较”。即使复制整个目录改个名字，里面的运行编号也不会改变。重复性实验需要实际再运行一次。

**让程序写进已有报告目录**

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/full runs/numeric --out reports/version
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/full runs/numeric --out reports/version
echo $?
~~~

预期提示“对照目录已存在”。只查看汇总时去掉 `--out reports/version`。重新生成另一份报告时，换成不存在的路径。

### 第二步 · 保存完整测试文件

在项目根目录创建与 `test_batch.py` 平级的 `test_compare.py`。每项测试都在自己的临时目录运行。`setUp` 先生成三份小型离线记录。`replace` 用于复制已有对象并替换指定字段，模拟输入摘要不同、索引顺序不同等情况。它不会改写练习目录里的真实报告。

### `test_compare.py`

Windows 路径为 `D:\Projects\opsmind-16\test_compare.py`，macOS 路径为 `~/Projects/opsmind-16/test_compare.py`。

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

### 第三步 · 逐项检查关键路径

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_compare.Compare.test_same_score_different_cases
.\.venv\Scripts\python.exe -B -m unittest -v test_compare.Compare.test_bad_input_summary_or_trace
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_compare.Compare.test_same_score_different_cases
./.venv/bin/python -B -m unittest -v test_compare.Compare.test_bad_input_summary_or_trace
~~~

两条命令都应以 `Ran 1 test` 和 `OK` 结束。第一项检查相同的总体成绩能否发现新增失败。第二项会在临时目录改动输入、汇总或追踪内容，验证同样是 50 行也可能有重复和缺失。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_compare
.\.venv\Scripts\python.exe -B -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_compare
./.venv/bin/python -B -m unittest -v
~~~

第一条预期 12 项通过，第二条预期 **44 项通过**。新增测试分别检查以下情况。

| 测试 | 覆盖的行为 |
|---|---|
| `test_types` | 报告计数是整数，配对和观测变化字段是布尔值 |
| `test_rule_preserves_candidates` | 候选规则保留候选，原来引用的列表不受影响 |
| `test_same_score_different_cases` | 总分相同也能发现 Q12 回归、Q48 恢复 |
| `test_transitions` | 未测与执行异常优先于回答质量归类 |
| `test_fault_is_not_answer_regression` | 排除无法配对的 Q41，保持相同的比较分母 |
| `test_no_reexecution` | 复查和比较不重复调用问答函数 |
| `test_join_by_code` | 已核验的字典改变插入顺序后，配对结果保持一致 |
| `test_reject_mismatched_pairs` | 拒绝相同运行编号、错误摘要、缺号和混合变量 |
| `test_bad_input_summary_or_trace` | 输入被改动、报告为空或追踪行重复时停止比较 |
| `test_csv_and_json` | CSV 与 JSON 可互查，旧报告不会被覆盖 |
| `test_repeat_run` | 同一设置重新执行会生成新编号，可以复查可重复性 |
| `test_changed_observation_same_status` | 仍然答错时，实际回答内容也可能发生变化 |

### 第四步 · 检查测试能否真正发现错误

在 `test_compare.py` 中搜索 `self.assertEqual(self.b.index["Q12"]["status"], "失败")`。把这条断言的“失败”临时换成“通过”，保存。只运行第三步的第一条单项命令，应看到 `AssertionError`，候选版的实际状态仍为“失败”。撤销那次编辑，保存后重跑全部测试。不能改动评分标准去消除失败。

**当天验收**　能够指出哪个测试确保程序没有再次问答，哪个测试可以发现总分相同的回归。恢复练习后，全部 44 项应通过。测试验证对照程序是否如实反映错误，候选规则的业务缺陷依然存在。

<a id="d112"></a>

## 第 112 天｜从可复现的报告写出决策

**目标和前置条件**　已恢复测试文件。用 45 分钟检查代码，30 分钟打包，30 分钟独立对照，45 分钟复盘。保留 `runs/four`、`runs/full`、`runs/numeric` 和 `reports/version`。

### 第一步 · 检查缩进、类型和测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types
./.venv/bin/python -B -W error -m unittest -v
~~~

第一条 `tabnanny` 检查缩进歧义，正常时没有输出。第二条运行 6 项与实际类型有关的测试，检查时间、未测项、配对标记和报告字段。这里使用运行时断言，范围限于执行过的样本，未做全工程静态类型分析。最后一条将警告视为错误，预期 44 项通过。

### 第二步 · 构建单文件程序

以下命令创建或更新项目根目录的 `opsmind-eval.pyz`。只允许十个运行模块进入，输入文件和运行记录放在程序外面。运行它仍需要已安装的 Python。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','batch15.py','compare16.py','__main__.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','batch15.py','compare16.py','__main__.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
~~~

核对清单包含 `__main__.py`、`reader13.py`、`audit13.py`、`exercise14.py`、`runner14.py`、`catalog15.py`、`qa15.py`、`policy16.py`、`batch15.py` 和 `compare16.py`。不应包含测试文件、本地缓存或报告。

### 第三步 · 检查四个入口和两份文件

先用打包版读取历史归档和复查四题、全量记录。依次看到历史 45/50、四题 3 通过、候选版 37/40。最后一个批次仍有 10 项未测，因此最后的退出码为 4。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv
.\.venv\Scripts\python.exe -B opsmind-eval.pyz run data/cases50.csv --check runs/four
.\.venv\Scripts\python.exe -B opsmind-eval.pyz batch data/cases50.csv --check runs/numeric
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv
./.venv/bin/python -B opsmind-eval.pyz run data/cases50.csv --check runs/four
./.venv/bin/python -B opsmind-eval.pyz batch data/cases50.csv --check runs/numeric
echo $?
~~~

再用打包版比较**与第 110 天完全相同的两个运行目录**。这是读取已有文件，不会再创建新的问答批次。报告写进新目录，预期返回 5。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz compare data/cases50.csv runs/full runs/numeric --out reports/packed
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz compare data/cases50.csv runs/full runs/numeric --out reports/packed
echo $?
~~~

比较文件字节。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "from pathlib import Path; print([(f,Path('reports/version',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('report.json','changes.csv')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "from pathlib import Path; print([(f,Path('reports/version',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('report.json','changes.csv')])"
~~~

~~~text
[('report.json', True), ('changes.csv', True)]
~~~

同一份记录、同一份比较程序，报告里没有临时生成的新时间和新编号，因此两份产物应逐字节相同。如果重新生成了两个问答批次，运行编号会变，不能再用这条规则比较不同批次的报告。

### 第四步 · 写下决定和下一步实验

回到第 106 天的验收条件，逐条判定。Q48 恢复通过，满足第一项。Q12 从通过变成失败，违反第二项。两批各返回 40 道问答，没有新增执行异常，满足第三项。**本轮决定保留基线，不将候选规则设为默认值。**

下面是一段可以独立核查的复盘记录。

> 在相同的 50 个历史练习样本中，两版各执行 40 道本地问答，均通过 37 道。候选版拒绝了 Q48 的无依据回答，但也让 Q12 无法列出需要登记的两个字段。Q43 和 Q49 仍失败。10 项操作没有隔离环境，本次没有执行。新规则没有满足“原本能答对的题不出现新增失败”的条件。

**下一次只改变一个条件**　先区分“需要登记哪些编号”和“具体的表单编号是多少”，再决定证据是否必须包含数值。Q49 另作记录，因为 E62 里的数字不能支持时间上限。保持评分规则、资料范围与运行条件不变。现有 50 题已知，只能用于回归对照。下一次独立验收还需新样本。

## 常见报错与排查

| 现象 | 检查方式 | 恢复标志 |
|---|---|---|
| `type Row` 提示语法错误 | 检查第 106 天的本地解释器路径与版本 | 使用本工程 Python 3.14.3 |
| 找不到 `policy16` 或 `compare16` | 确认文件放在 `src`，文件名不带额外扩展名 | 单题实验与状态转换命令可运行 |
| 提示不认识 `--variant` 或 `compare` | 核对更新后的 `batch15.py` 和 `__main__.py`，重新打包 | 识别 `numeric` 且能打印对照分类 |
| 提示输入或计划已变化 | 检查所用 CSV 是否同版本，核对目录内三份文件是否来自同一批运行 | 各自的 `--check` 能复现原统计 |
| 明明两边都是 50 行却不能比较 | 检查重复编号、错序、版本标签和运行编号 | 先让每一批独立通过格式和内容核验 |
| 正常批次返回 4，故障批次返回 3 | 分开看未测清单和执行异常清单 | 十项未测保持不变，故障批次只多一项 Q41 异常 |
| 对照返回 5 | 在 CSV 筛选新增失败，再打开 JSON 对照两侧观测 | 本次可定位到 Q12 |
| Excel 打开中文乱码 | 通过“数据 → 自文本/CSV”导入并选择 UTF-8 | 能直接筛选“新增失败” |
| 报告目录已存在或文件不完整 | 保留旧目录，确认磁盘可写，换新路径重新比较 | CSV 有 50 条，JSON 各变化计数合计为 50 |

**比较命令退出码**　0 表示记录全部可配对且没有新增失败，不保证所有题都通过。2 表示输入、参数或输出错误。5 表示新增回答失败，优先于 3 和 4。3 表示新增或持续执行异常。4 表示还有不能共同配对的题。不同状态共存时要查看完整的 `counts`。

## 本章小结与检查清单

- [ ] 我能只用本页重建 15 份文件，保留已有三个入口并新增版本比较。
- [ ] 我能先独立核验每批证据，再按编号配对，拒绝输入或实验条件不匹配的记录。
- [ ] 我能解释故障对照只剩 39 道共同回答，版本对照仍有 40 道。
- [ ] 我能从 CSV 定位 Q12 和 Q48，再用 JSON 指出二者为何发生相反的变化。
- [ ] 我能区分执行恢复与回答恢复，明确哪些操作仍未测。
- [ ] 我能通过 44 项测试，使用打包程序复现同一份报告，并给出是否保留候选规则的理由。

[完整工程 ZIP](./opsmind-chapter-16.zip) · [50 行版本对照 CSV](./opsmind-chapter-16-changes.csv) · [原始记录与对照报告](./opsmind-chapter-16-runs.zip) · [第 15 章](../第15章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成清单后进入[第 17 章](../第17章/README.md)。下一章把问答中的检索、排序和回答拆开记录，先确定证据是否进入候选，再评估引用是否支持实际结论。
