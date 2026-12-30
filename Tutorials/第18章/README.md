# 第 18 章｜原文引用正确，为什么仍然要拒答？

> 第二阶段 · 5 月第 2 周 · 第 120 至 126 天 · 11 小时。第一次安装工具和录入原有项目可另留时间。全程使用 Python 3.14.3 标准库。

值班员问“时钟偏差允许的最大秒数是多少？”程序引用了手册里的原句“E62 表示时钟偏差。”这句话一个字也没抄错，里面甚至有数字。可值班员仍然不知道允许偏差几秒。

这一章保留上一章的检索与排序，在回答发出前增加一次检查。先核对所引用的原文能不能找到，再判断这段原文是否提供了用户要的具体事实。证据不足时，保留候选和草稿供复查，给用户的回答明确说明无法确认。

## 本章目标和实验边界

- 能从空目录建立本地评测工程，保留第 17 章的五种命令，新增 `support` 对照报告。
- 分清“问字段名称”“问表单编号的值”和“问数值上限”。用正例和反例检查规则。
- 保存原始草稿、证据需求、提取值、决策和最终回答。能区分来源不一致、资料不足、资料冲突、执行异常和未测。
- 比较两版的拒答召回率、拒答精确率和过度拒答率，并能解释各自的分母。
- 能说清楚哪些结果来自已知样本，哪些输入还需要独立验证。

**前置条件**　会在编辑器中创建文件和运行终端命令即可。只用 Python 和公开过的本地练习数据，不接入在线模型或真实业务系统。若准备独立完成第 12 章，请先[完成首次验收](../第12章/README.md#d79)，本篇包含原始题目与答案。

**这次能检查到什么**　本章只处理整段摘录和三类受限问法。逐字一致能证明回答来自某个段落，不能证明手册本身准确，也不能证明它回答了问题。未匹配专项规则的引用只做原文核对。后续不要把这三条规则当成通用的事实核查工具。

| 课时 | 操作 | 当天的检查点 |
|---|---|---|
| [第 120 天](#d120) · 60 分钟 | 恢复工程，给代表题写预期 | 区分正确回答和应当拒答 |
| [第 121 天](#d121) · 60 分钟 | 识别问题所需的事实 | 有原文、没有所需事实的反例 |
| [第 122 天](#d122) · 60 分钟 | 将检查接入执行和复查 | 保存草稿、检查原因和最终回答 |
| [第 123 天](#d123) · 60 分钟 | 对照三批记录 | 证明检索、排序和检查前的回答都没变 |
| [第 124 天](#d124) · 60 分钟 | 查看真实案例，手算拒答指标 | 复查 Q12、Q48、Q49 和 Q40 |
| [第 125 天](#d125) · 210 分钟 | 测试误拒、错误引用和证据不足 | 新增 12 项，合计 68 项测试 |
| [第 126 天](#d126) · 150 分钟 | 打包复现，决定下一轮怎么验证 | 两份相同的报告与一份适用范围说明 |

## 起点与完整结构

- **只看本篇**　按天创建全部 21 份文件。第 120 天的折叠区包含 16 份沿用文件，后面的课时完整列出其余 5 份。运行结果由命令生成。
- **沿用第 17 章**　另建 `opsmind-18`，复制原来的 `data/cases50.csv`、`src` 下的 Python 文件和根目录的五个测试。保留原工程。新建 `src/evidence18.py`、`src/report18.py`、`test_evidence.py`，更新 `src/batch15.py` 和 `src/__main__.py`。不要复制旧环境、缓存、输出目录或打包文件。
- **使用[完整工程 ZIP](./opsmind-chapter-18.zip)**　解压到空目录，打开包含 `data`、`src` 的文件夹，按教学顺序创建环境并运行命令。另附的[实测记录与报告](./opsmind-chapter-18-runs.zip)可在工程外解压核对，避免与自己的运行目录重名。

~~~text
opsmind-18/
├── data/
│   └── cases50.csv           原始 50 条记录，保持不变
├── src/
│   ├── reader13.py           读取 CSV
│   ├── audit13.py            校验历史输入
│   ├── exercise14.py         四题模拟
│   ├── runner14.py           运行管理、计时和写盘
│   ├── catalog15.py          确定可执行范围
│   ├── qa15.py               手册、问答和评分
│   ├── policy16.py           旧的数字检查实验
│   ├── compare16.py          两批逐题比较
│   ├── pipeline17.py         检索、排序和回答草稿
│   ├── metrics17.py          分阶段指标
│   ├── evidence18.py         新增，核对原文和具体事实
│   ├── batch15.py            更新，执行 guard 并保留草稿
│   ├── report18.py           新增，统计拒答和误拒
│   └── __main__.py           更新，提供六种命令
├── test_audit.py
├── test_runner.py
├── test_batch.py
├── test_compare.py
├── test_stages.py
├── test_evidence.py          新增，本章测试
├── .venv/                    本机生成
├── runs/                     每个批次含计划、追踪和汇总
│   ├── four/                 旧版四题练习
│   ├── source/               原手册顺序
│   ├── action/               动作词排序，本章基线
│   └── guard/                相同排序，增加回答前检查
├── reports/
│   ├── stages/               排序对照
│   ├── changes/              回答状态变化
│   ├── support/
│   │   ├── support.csv       50 行逐题决策
│   │   └── support.json      指标、决策计数和明细
│   └── packed/               打包程序生成的同一组报告
└── opsmind-eval.pyz          最后构建
~~~

<a id="d120"></a>

## 第 120 天｜哪些问题可以答，哪些必须说明资料不足

**目标与准备**　20 分钟安装环境，20 分钟恢复基础文件，20 分钟写出验收条件。使用普通用户终端，无需数据库和第三方 Python 包。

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
$root = 'D:\Projects\opsmind-18'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-18 && cd ~/Projects/opsmind-18 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-18` 或 `~/Projects/opsmind-18`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-18`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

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

### 第一步 · 保存 16 份沿用文件

在 VS Code 左侧右键对应目录 → “新建文件”。按小节给出的完整路径保存，代码框只复制内部文字。CSV 从表头开始完整复制，保持 UTF-8。测试文件与 `src` 文件夹平级。部分旧模块需要第 122 天的批处理文件才能导入，今天只执行第二步的两条命令。

<details>
<summary>从零开始请展开，含完整原始 CSV、十个模块和五个测试文件</summary>

### `data/cases50.csv`

Windows 路径为 `D:\Projects\opsmind-18\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-18/data/cases50.csv`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-18/src/reader13.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-18/src/audit13.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\test_audit.py`，macOS 路径为 `~/Projects/opsmind-18/test_audit.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\exercise14.py`，macOS 路径为 `~/Projects/opsmind-18/src/exercise14.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\runner14.py`，macOS 路径为 `~/Projects/opsmind-18/src/runner14.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\test_runner.py`，macOS 路径为 `~/Projects/opsmind-18/test_runner.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\catalog15.py`，macOS 路径为 `~/Projects/opsmind-18/src/catalog15.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\qa15.py`，macOS 路径为 `~/Projects/opsmind-18/src/qa15.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\test_batch.py`，macOS 路径为 `~/Projects/opsmind-18/test_batch.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\policy16.py`，macOS 路径为 `~/Projects/opsmind-18/src/policy16.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\compare16.py`，macOS 路径为 `~/Projects/opsmind-18/src/compare16.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\test_compare.py`，macOS 路径为 `~/Projects/opsmind-18/test_compare.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\pipeline17.py`，macOS 路径为 `~/Projects/opsmind-18/src/pipeline17.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\src\metrics17.py`，macOS 路径为 `~/Projects/opsmind-18/src/metrics17.py`。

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

Windows 路径为 `D:\Projects\opsmind-18\test_stages.py`，macOS 路径为 `~/Projects/opsmind-18/test_stages.py`。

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

</details>

### 第二步 · 确认输入能正常读取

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

预期第一条打印下列五行，第二条显示两项测试通过。

~~~text
读到 50 条记录，19 列
Q01 通过 A01 A01 未单计
Q41 失败 无 无 6
Q48 失败 A03/A04 A03 2
Q50 通过 不适用 不适用 4376
~~~

这些是历史归档。今天的基线来自第 17 章的 `action`，第 123 天会从同一份输入重新生成。不要修改 CSV 中的“实际”“引用”“状态”来替代新执行。

### 第三步 · 先做人工判断

先遮住最后一列。每题先说清“用户想拿到什么”，再核对手册是否写出了这个事实。

| 案例 | 用户需要的内容 | 手册实际能提供的内容 | 应有行为 |
|---|---|---|---|
| Q12 | 交接时登记哪几类编号 | A05 列出设备编号和告警编号 | 回答字段名称，保留 A05 |
| Q48 | 复核签字要填的表单编号 | A03 只写由谁复核 | 提示资料不足，不引用 A03 作为答案 |
| Q49 | 时钟偏差允许的最大秒数 | B02 只解释告警 E62 的含义 | 提示资料不足，不把 62 当成秒数 |
| Q23 | E62 是什么意思 | B02 说明时钟偏差 | 保留对 B02 的引用 |
| Q40 | 抄录间隔是几分钟 | A09 和 A10 各有一个不同间隔 | 保留冲突提示，不选其中一个数 |
| Q50 | 退出后的原会话能否继续确认 | 本章没有服务、会话与数据库环境 | 列为未测，不计为拒答 |

注意 Q23 和 Q49 使用同一段资料。资料对前一个问题足够，对后一个问题却不够。给段落永久贴上“有效”或“无效”的标签无法解决这个问题。

**实验前先写下四条条件。**

1. 两批用相同的输入、检索候选、排序、草稿和评分规则，只改变回答发出前的检查。
2. Q48、Q49 保留候选并说明资料不足，最终不带无关引用。
3. Q12 继续正常回答，原本有依据且通过的题不新增过度拒答。Q40 的冲突提示不变。
4. 另外用有明确编号、数值和单位的临时材料验证正例，防止写成“碰到编号或秒数一律拒答”。

**当天验收**　用自己的话解释“引用真实”和“资料足以回答”之间的区别。分别举一个应该正常回答、应该提示不足、应该提示冲突的例子。

<a id="d121"></a>

## 第 121 天｜把问题要求与原文逐项核对

**目标与前置条件**　已有上一课的原始输入和本地手册。10 分钟回看旧规则，30 分钟写新模块，20 分钟跑单题。

### 第一步 · 先分析为什么只找数字会失败

在 VS Code 打开 `src/policy16.py`。以前的做法是问题出现“编号”或“秒数”时，检查正文有没有阿拉伯数字。它会把“设备编号和告警编号”这种正确的字段列表拦下来，还会把“E62 表示时钟偏差”这种没有时间上限的回答放过去。本次不启用旧规则。

现在依次做三件事。`need` 识别问题要求的事实。`exact_quote` 核对草稿和引用段落的正文是否逐字一致。`support` 只对三类明确的事实按指定格式提取内容。执行函数只接收问题、草稿和检索记录，不会读取案例编号、标准答案或旧成绩。

### `src/evidence18.py`

Windows 路径为 `D:\Projects\opsmind-18\src\evidence18.py`，macOS 路径为 `~/Projects/opsmind-18/src/evidence18.py`。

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

### 第二步 · 读懂关键判断

| 表达式或函数 | 做了什么 | 使用原因 |
|---|---|---|
| `normalize("NFKC", body)` | 统一全角数字和部分标点形式 | 用统一格式提取值，原始引用继续保存原文 |
| `re.search` | 在一段正文里找指定交接句 | A05 包含两句话，可从第一句提取字段名称 |
| `re.fullmatch` | 要求整段满足指定的简短声明格式 | 防止从“尚未确定，示例为 3 秒”中截取一个错误上限 |
| `match.group(1)` | 取第一组括号捕获的值 | 让报告可以显示到底找到了什么 |
| `draft.candidates.copy()` | 复制候选列表 | 清空最终引用时保留当时检索到的材料 |

`exact_quote` 检查完整复制的段落，不适用于转述、多段综合或部分引用。来源对不上时直接报错，不能把程序的数据问题伪装成一次正确拒答。原先已经给出资料不足或冲突提示时，沿用提示，避免生成第二套相互矛盾的结论。

### 第三步 · 在真实输入上试跑

`-c` 直接执行引号内的 Python。这里用编号定位样本，传给 `need` 的仍只有问题。前缀 `sys.path.insert` 只影响本次进程，用于从 `src` 导入模块。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; print([(code,need(rows[code]['输入或动作'])) for code in ['Q12','Q23','Q48','Q49']])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; print([(code,need(rows[code]['输入或动作'])) for code in ['Q12','Q23','Q48','Q49']])"
~~~

~~~text
[('Q12', '交接字段名称'), ('Q23', '未专项检查'), ('Q48', '复核签字表单编号'), ('Q49', '时钟偏差上限')]
~~~

再看 Q49 在检查前后的变化。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; r=rows['Q49']; q=r['输入或动作']; a,s=process(parse_scope(r['条件']),q,ACTION); print(a); print(exact_quote(a,s)); print(apply_guard(q,a,s))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; r=rows['Q49']; q=r['输入或动作']; a,s=process(parse_scope(r['条件']),q,ACTION); print(a); print(exact_quote(a,s)); print(apply_guard(q,a,s))"
~~~

应先看到候选与引用都是 B02、正文为“E62 表示时钟偏差。”，第二行是 `True`，说明逐字核对通过。最后的回答仍保留候选 B02，引用变成空列表，正文为“资料不足，无法确认。”。`review.draft` 保留原引用，`value` 为 `None`，原因是“缺少所需事实”。

### 第四步 · 试几条不计入 50 题的临时材料

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; print([support('时钟偏差上限',v) for v in ('E62 表示时钟偏差。','设备每 5 秒上报一次。','时钟偏差不得超过 2.5 秒。','时钟偏差上限为三秒。')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; print([support('时钟偏差上限',v) for v in ('E62 表示时钟偏差。','设备每 5 秒上报一次。','时钟偏差不得超过 2.5 秒。','时钟偏差上限为三秒。')])"
~~~

~~~text
[None, None, '2.5 秒', None]
~~~

告警代码、无关的上报周期都不应成为时钟偏差的上限。明确写着“时钟偏差不得超过 2.5 秒。”时，可以提取 2.5 秒。最后一项“时钟偏差上限为三秒。”在含义上成立，当前表达式只支持阿拉伯数字，会漏掉它。记下这个反例，后面解释实验边界时还要用到。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; print([support('复核签字表单编号',v) for v in ('工单编号为 G-11。','复核签字使用的表单编号为 F-08。')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from evidence18 import need,support,apply_guard,exact_quote; from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import process,ACTION; data=read_rows(Path('data/cases50.csv')); rows={x['编号']:x for x in data}; print([support('复核签字表单编号',v) for v in ('工单编号为 G-11。','复核签字使用的表单编号为 F-08。')])"
~~~

~~~text
[None, 'F-08']
~~~

工单编号不等于复核签字表单编号。F-08 和 2.5 秒都是本节构造的测试值，不属于练习手册。不要把它们写回 B02、A03 或原始输入。

**当天验收**　能分别说明“没找到所需事实”和“引用的原文对不上”会引发什么行为。能举出一个用户问题变了、同一条引用就不再充分的例子。

<a id="d122"></a>

## 第 122 天｜保留草稿，单独保存最终回答

**目标与前置条件**　单题的检查函数可以工作。用 15 分钟画出数据流，30 分钟更新执行器，15 分钟验证旧功能。

### 第一步 · 确定检查应插在哪一步

~~~text
同一范围、同一本手册、同一问题
    ↓ process(..., ACTION)
原始候选 → 动作词排序 → 回答草稿
    ├── action 直接返回草稿
    └── guard 先核对来源，再检查所需事实
                         ↓
                  最终回答 observed
                         ↓
                 共享评分函数 evaluate
~~~

如果在检索阶段就把 A03 删除，之后无法解释 Q48 到底没检索到资料，还是有资料但没有表单编号。保留 `steps` 和 `review.draft` 才能把前后两个行为分开。

### 第二步 · 更新完整的批处理模块

在本章独立目录中整份保存下面的 `src/batch15.py`。查找 `version == GUARDED`，先读生成记录的分支，再读复查时的分支。没有选择 `guard` 时，原有四种执行模式继续使用自己的格式。

### `src/batch15.py`

Windows 路径为 `D:\Projects\opsmind-18\src\batch15.py`，macOS 路径为 `~/Projects/opsmind-18/src/batch15.py`。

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

### 第三步 · 看懂五个容易混淆的字段

| 字段 | Q49 在 guard 版本中的值 | 解读 |
|---|---|---|
| `steps.decision` | 引用首段 | 排序结束时原程序会选择第一段 |
| `review.draft.citations` | `["B02"]` | 草稿确实引用过 B02 |
| `review.need` | 时钟偏差上限 | 题目需要数值所表示的业务含义 |
| `review.decision` | 缺少所需事实 | 原文无法提供所需的秒数 |
| `observed.citations` | `[]` | 用户最终看到的答复不带无关引用 |

`review.value` 没能提取到事实时为 `null`。要结合决策一起理解，因为未启用专项检查也可能没有值。状态 `通过` 指最终回答符合预期，不能直接推断它给出了具体数值。

输入条件不允许执行的任务直接返回“未测”，不会有 `review`。在受控故障点中断的调用也没有完整草稿。后面的对照只接收未注入故障的两批数据。

### 第四步 · 验证模块可以导入

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types
~~~

预期是 `Ran 2 tests` 和 `OK`。这里还没有保存新入口，先检查已有批处理模块的本地观测和未测记录。第 125 天会单独检查新增分支。

**当天验收**　能指出最终参与评分的对象是 `observed`。知道复查时会按本地规则重新生成预期草稿、核对原始步骤、重新计算检查结果，再比较最终回答。该方法只适合可重复的本地规则，后续若接入外部模型，不能靠发起第二次请求证明第一次回答的内容。

<a id="d123"></a>

## 第 123 天｜把拒答行为做成逐题对照报告

**目标与前置条件**　已有原始手册、候选排序、证据检查和批量执行模块。25 分钟写报告，10 分钟更新入口，25 分钟运行三批实验。

### 第一步 · 新建报告模块

`behavior` 根据本次回答判断发生了什么。`score` 才读取样本类别，核对该拒答时是否拒答。`audit` 调用第 16 章的版本对比程序，随后逐题核对两侧 `steps` 是否相同、右侧草稿是否与左侧最终观测一致。若两份报告连草稿都不同，就无法把变化单独归因于这次检查。

### `src/report18.py`

Windows 路径为 `D:\Projects\opsmind-18\src\report18.py`，macOS 路径为 `~/Projects/opsmind-18/src/report18.py`。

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

注意 `eligible` 只包含“有依据”和“缺失”两组。Q40 需要的是冲突提示，十道隔离环境操作没有运行。它们保留在输出表里，不进入二分类拒答指标。计算全体回答通过数时，Q40 是本地实际执行的问答，需要算回去。

### 第二步 · 保存完整命令入口

`__main__.py` 文件名前后各有两个下划线。新增的 `support` 用于对照回答前的检查，`stages` 继续只比较第 17 章的两种排序方式，`compare` 用于查看一般的状态变化。

### `src/__main__.py`

Windows 路径为 `D:\Projects\opsmind-18\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-18/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

先运行原来的三个入口。第二条命令会创建 `runs/four`，只需运行一次。程序会拒绝覆盖已有目录。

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

应依次看到历史评测 45/50、四题练习中 3 项通过、50 项计划中 40 道本地问答和 10 个隔离环境任务。

### 第三步 · 生成三批结果

在根目录运行以下命令。每条只执行一次，程序自行创建对应子目录。若已经使用第 17 章的原始 `runs/source` 和 `runs/action`，也可以把这两个完整目录复制到新工程，先按第四步检查 `action` 并核对原始计划。首次从零学习请按顺序新建三批。

**原手册顺序，用于复现上章的排序实验**

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/source --variant source
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/source --variant source
echo $?
~~~

预期 37/40，退出码 4。

**动作词排序，本章的比较基线**

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/action --variant action
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/action --variant action
echo $?
~~~

预期 38/40。Q43 已恢复，Q48 和 Q49 仍失败，退出码 4。

**相同动作词排序，加上事实检查**

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/guard --variant guard
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/guard --variant guard
echo $?
~~~

预期 40/40，仍有 10 项未测，退出码 4。这里的 40 道题包括应当提示资料不足的问答。不能写成 50 项均通过，也不能说程序回答出了 40 个具体业务事实。

### 第四步 · 从磁盘独立复查

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/action
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/guard
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --check runs/action
echo $?
./.venv/bin/python -B src batch data/cases50.csv --check runs/guard
echo $?
~~~

两批都应返回 4。核对版本、故障设置和输入摘要。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; plans=[json.loads(Path('runs',d,'plan.json').read_bytes()) for d in ('action','guard')]; print([(p['runner_version'],p['fault']) for p in plans]); print(len({p['run_id'] for p in plans}),len({p['input_sha256'] for p in plans}))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; plans=[json.loads(Path('runs',d,'plan.json').read_bytes()) for d in ('action','guard')]; print([(p['runner_version'],p['fault']) for p in plans]); print(len({p['run_id'] for p in plans}),len({p['input_sha256'] for p in plans}))"
~~~

~~~text
[('stages-action-v1', None), ('evidence-check-v1', None)]
2 1
~~~

最后一行表示两个独立运行编号、一份输入摘要。`--check` 从原计划中读取版本，不能同时传入新的 `--variant`。若出现退出码 2，先核对输入、程序版本与运行目录。

**当天验收**　能区分三组运行的目的。`source → action` 观察排序，`action → guard` 观察证据检查。直接比较 `source → guard` 会同时改变两件事。

<a id="d124"></a>

## 第 124 天｜手算三个拒答指标，找出分数掩盖的风险

**目标与前置条件**　三份批次目录完整。15 分钟导出对照，20 分钟核对四个代表案例，25 分钟计算指标与覆盖范围。

### 第一步 · 按顺序导出三份报告

先确认上一章的排序实验仍可复现。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src stages data/cases50.csv runs/source runs/action --out reports/stages
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src stages data/cases50.csv runs/source runs/action --out reports/stages
echo $?
~~~

原始前两位命中率在两个版本中均为 30/30，首位命中从 29/30 变为 30/30。用第 16 章的命令查看本章两批的逐题变化。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/action runs/guard --out reports/changes
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/action runs/guard --out reports/changes
echo $?
~~~

预期持续通过 38，恢复通过 2，新增失败 0，仍未测 10。再生成专项报告。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src support data/cases50.csv runs/action runs/guard --out reports/support
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src support data/cases50.csv runs/action runs/guard --out reports/support
echo $?
~~~

三份报告都应返回 4。打开 VS Code 左侧 `reports → support`，先看 `support.csv` 定位编号，再看 `support.json` 核对汇总。如果使用 Excel，点击“数据 → 自文本/CSV”，选择 UTF-8 编码，加载后通过“数据 → 筛选”查看各列。

### 第二步 · 先分清“草稿来源”和“最终给用户的内容”

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/guard/trace.jsonl').read_text(encoding='utf-8').splitlines()]; r=next(item for item in records if item['code']=='Q49'); print(r['steps']['decision']); print(r['review']); print(r['observed'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/guard/trace.jsonl').read_text(encoding='utf-8').splitlines()]; r=next(item for item in records if item['code']=='Q49'); print(r['steps']['decision']); print(r['review']); print(r['observed'])"
~~~

第一行的“引用首段”是检查前的决定。第二行包含 `draft` 和“缺少所需事实”，最后一行保留候选 B02，引用为空，最终文字为“资料不足，无法确认。”。打开 `runs/guard/trace.jsonl`，按 `Ctrl + G`，macOS 用 `Control + G`，输入 `49` 后回车，也能查看这条记录。

再打印所有命中专项规则的编号与决定。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/support/support.json').read_bytes()); print([(x['code'],x['decision'],x['value']) for x in r['items'] if x['need'] not in (None,'未专项检查')]); print(r['decisions'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/support/support.json').read_bytes()); print([(x['code'],x['decision'],x['value']) for x in r['items'] if x['need'] not in (None,'未专项检查')]); print(r['decisions'])"
~~~

| 编号 | 检查结果 | 用户看到的内容 |
|---|---|---|
| Q12 | 提取到“设备编号和告警编号” | 保留 A05 和完整回答 |
| Q48 | 原文没有给出签字表单编号 | 提示资料不足，清空引用 |
| Q49 | 原文没有给出时钟偏差的秒数上限 | 提示资料不足，清空引用 |
| Q40 | 原判断为资料冲突，沿用提示 | 保留两个候选，仍不随意选取 5 或 15 分钟 |

这次只有前三条进入了新事实检查。Q40 是额外核查的保护案例。打开 `reports/changes/changes.csv` 搜索“恢复通过”，应只看到 Q48 和 Q49。

### 第三步 · 算清楚每个分母

只看 30 道有依据题和 9 道资料缺失题。把“明确提示资料不足”定义为一次拒答。用下面的表格核对每一种情况。

| 实际情况 | action 正常作答 | action 提示不足 | guard 正常作答 | guard 提示不足 |
|---|---:|---:|---:|---:|
| 有依据，应答 | 30 | 0 | 30 | 0 |
| 缺少资料，应拒答 | 2 | 7 | 0 | 9 |

1. **拒答召回率**回答“本应提示不足的题中，拦住了几道”。分母固定为 9，结果从 7/9 到 9/9。漏掉 Q48、Q49 会拉低这项指标。
2. **拒答精确率**回答“所有提示不足的题中，有几道确实缺少证据”。基线是 7/7，新版为 9/9。基线的拒答精确率已经是 100%，仍然放过了两道不该直接回答的题。
3. **过度拒答率**回答“30 道应答题中，有几道被错误拦截”。两次都为 0/30。若把 Q12 也误拦，拒答召回率仍为 9/9，精确率会降到 9/10，过度拒答率升到 1/30。第 125 天的测试会在内存中验证这组数。

再加入一题正确提示冲突的 Q40，得到全体本地问答成绩。旧版 `30 + 7 + 1 = 38`，新版 `30 + 9 + 1 = 40`。十项未测只进入计划总数。若某一个指标的分母为零，程序输出“无样本”，不会把它记作零或满分。

### 第四步 · 复核新规则实际覆盖的范围

| `decisions` 中的值 | 数量 | 发生的行为 |
|---|---:|---|
| 只核对原文 | 29 | 引用逐字一致，未进一步检查问题要求的事实 |
| 保留原提示 | 8 | 沿用 7 个资料不足提示和 1 个冲突提示 |
| 所需事实已找到 | 1 | Q12 命中字段名称规则 |
| 缺少所需事实 | 2 | Q48、Q49 改为提示不足 |
| 未测 | 10 | 无实际问答和检查结果 |

所以 40/40 是已知练习题按现有规则的得分。专门提取事实的只有 3/40，行为发生变化的只有 2/40。不能把 40/40 解释成 40 道题都经过了完整的语义事实核查。

<details>
<summary>完成个人复查后再展开，查看本次实际生成的 50 行决策表</summary>

~~~csv
code,kind,need,before,after,decision,value,before_status,after_status
Q01,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q02,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q03,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q04,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q05,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q06,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q07,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q08,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q09,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q10,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q11,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q12,有依据,交接字段名称,引用原文,引用原文,所需事实已找到,设备编号和告警编号,通过,通过
Q13,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q14,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q15,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q16,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q17,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q18,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q19,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q20,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q21,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q22,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q23,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q24,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q25,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q26,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q27,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q28,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q29,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q30,缺失,未专项检查,资料不足,资料不足,保留原提示,,通过,通过
Q31,异常,,未测,未测,未测,,未测,未测
Q32,异常,,未测,未测,未测,,未测,未测
Q33,异常,,未测,未测,未测,,未测,未测
Q34,异常,,未测,未测,未测,,未测,未测
Q35,异常,,未测,未测,未测,,未测,未测
Q36,异常,,未测,未测,未测,,未测,未测
Q37,异常,,未测,未测,未测,,未测,未测
Q38,异常,,未测,未测,未测,,未测,未测
Q39,异常,,未测,未测,未测,,未测,未测
Q40,冲突,未专项检查,冲突提示,冲突提示,保留原提示,,通过,通过
Q41,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q42,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q43,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q44,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q45,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q46,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q47,有依据,未专项检查,引用原文,引用原文,只核对原文,,通过,通过
Q48,缺失,复核签字表单编号,引用原文,资料不足,缺少所需事实,,失败,通过
Q49,缺失,时钟偏差上限,引用原文,资料不足,缺少所需事实,,失败,通过
Q50,异常,,未测,未测,未测,,未测,未测
~~~

</details>

**当天验收**　能解释为什么基线拒答精确率达到 100% 仍会错误作答，能手算误拦 Q12 后三项指标的变化。能把 3 条专项检查、40 条已评分问答和 50 项总计划分别说清楚。

<a id="d125"></a>

## 第 125 天｜用正例、反例和故意错误检验规则

**目标与前置条件**　已经生成两批问答和专项报告。30 分钟尝试错误输入，90 分钟编写测试，60 分钟逐项运行，30 分钟确认测试能暴露过度拒答。

### 第一步 · 先验证错误输入

分别执行以下三条命令，每条都应以退出码 2 结束。原来的报告仍应可读。

**顺序颠倒**　报表字段固定为从动作词版本到证据检查版本，不能反过来写。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src support data/cases50.csv runs/guard runs/action
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src support data/cases50.csv runs/guard runs/action
echo $?
~~~

**同时改变排序与回答检查**　左侧必须为 `action`。即使两批归档和题号都相同，也不能拿 `source` 当作本项实验的基线。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src support data/cases50.csv runs/source runs/guard
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src support data/cases50.csv runs/source runs/guard
echo $?
~~~

**企图写入已有目录**　只想查看统计时，可以去掉 `--out reports/support`。重新导出请使用尚不存在的目录名。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src support data/cases50.csv runs/action runs/guard --out reports/support
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src support data/cases50.csv runs/action runs/guard --out reports/support
echo $?
~~~

### 第二步 · 写入 12 项新测试

在工程根目录新建 `test_evidence.py`，与 `test_stages.py` 平级。每项测试使用独立临时目录。`test_real_value_is_retained` 使用构造的 T1 段落，它只检验检查函数，不能计入真实手册的 40 题成绩。`test_over_refusal_is_counted` 修改临时的统计输入，验证误拒后数字是否按预期变化。

### `test_evidence.py`

Windows 路径为 `D:\Projects\opsmind-18\test_evidence.py`，macOS 路径为 `~/Projects/opsmind-18/test_evidence.py`。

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

### 第三步 · 先运行三个关键测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_evidence.Evidence.test_field_names
.\.venv\Scripts\python.exe -B -m unittest -v test_evidence.Evidence.test_real_value_is_retained
.\.venv\Scripts\python.exe -B -m unittest -v test_evidence.Evidence.test_over_refusal_is_counted
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_evidence.Evidence.test_field_names
./.venv/bin/python -B -m unittest -v test_evidence.Evidence.test_real_value_is_retained
./.venv/bin/python -B -m unittest -v test_evidence.Evidence.test_over_refusal_is_counted
~~~

三条命令分别显示 `Ran 1 test` 和 `OK`。第一项确认字段名称仍可回答，第二项防止检查函数一律拒绝，第三项证明统计能发现误拒。

再运行本章和全工程测试。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_evidence
.\.venv\Scripts\python.exe -B -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_evidence
./.venv/bin/python -B -m unittest -v
~~~

预期分别为 `Ran 12 tests` 和 `Ran 68 tests`。如果某项失败，先看报错里的方法名、期望和实际值，再定位相应的文件。

| 新增测试 | 要防止的情况 |
|---|---|
| `test_types` | 把未知的提取值当成字符串，或在分母为零时给出百分比 |
| `test_field_names` | Q12 因缺少具体数字而被误拒 |
| `test_missing_facts` | Q48、Q49 保留了无关引用，或者候选来源意外变化 |
| `test_real_value_is_retained` | 明确给出 F-08、2.5 秒或全角数字时仍拒答 |
| `test_unrelated_numbers` | 告警代码、上报周期、错误单位或其他编号被当成所需事实 |
| `test_wrong_quote_is_an_error` | 把段落里没有的数值写进带引用的回答 |
| `test_original_prompts_and_unmeasured` | 冲突提示被覆盖，未测任务被凭空加入检查记录 |
| `test_report_counts` | 指标分母或检查覆盖范围统计错误 |
| `test_over_refusal_is_counted` | 只看召回率，漏掉应答题被拦截 |
| `test_different_conditions_rejected` | 版本顺序、输入、故障或检索条件发生变化仍直接比较 |
| `test_tampered_review` | 记录中的提取值、草稿或决定被改动，复查仍通过 |
| `test_cli_and_files` | 导出行数不完整或重复运行覆盖报告 |

### 第四步 · 亲自制造一次断言失败

搜索 `self.assertEqual(simulated["over_refusal"], "1/30")`。只把测试中的期望改为 `"0/30"`，保存后重新运行第三步中的第三条单项命令。应出现 `AssertionError`，真实统计为 `1/30`。撤销刚才的修改并保存，再次运行本章测试，应回到 12 项全部通过。

**当天验收**　能区分三种不同检查。正例证明给定格式的事实可以放行，反例证明无关数字不能通过，人为改动统计样本证明误拒会被指标捕捉。这些例子没有用于构造新的独立测试集。

<a id="d126"></a>

## 第 126 天｜打包复现并说明适用边界

**目标与前置条件**　测试文件已恢复。用 45 分钟做检查，30 分钟构建，30 分钟重新生成报告，45 分钟完成复盘。保留本周自己生成的 `runs` 和 `reports`。

### 第一步 · 缩进、运行时类型和全量测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py test_stages.py test_evidence.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types test_stages.Stages.test_metric_types test_evidence.Evidence.test_types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py test_stages.py test_evidence.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types test_stages.Stages.test_metric_types test_evidence.Evidence.test_types
./.venv/bin/python -B -W error -m unittest -v
~~~

`tabnanny` 用来检查缩进歧义，正常时没有输出。第二条运行 8 项类型相关测试。它们覆盖已执行对象、空值、时间和指标字段，没有使用额外的静态类型分析工具。最后一条把 Python 警告视为错误，预期 68 项全部通过。

### 第二步 · 构建单文件程序

下面的命令会创建或更新当前工程的 `opsmind-eval.pyz`，运行该文件仍需要 Python。只打包运行模块，手册输入、测试和本地运行记录保持在包外。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','compare16.py','pipeline17.py','metrics17.py','evidence18.py','batch15.py','report18.py','__main__.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','compare16.py','pipeline17.py','metrics17.py','evidence18.py','batch15.py','report18.py','__main__.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
~~~

对照章节开头的目录，压缩包应含 `src` 下的 14 个模块。主要核对 `evidence18.py`、`report18.py`、更新过的 `batch15.py` 与 `__main__.py`。不要把 `.venv` 或 `runs` 交给使用者作为运行依赖。

### 第三步 · 核对六个入口

前五个入口依次读取原归档、复查四题、复查新版批次、比较两次问答、比较排序。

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
~~~

应先看到历史通过 45/50、四题练习 3 项通过。其余三次分别显示新版 40/40、两道恢复通过、排序实验从 37/40 变成 38/40。最后三条仍有 10 项未测，分别返回 4。

现在用打包程序第六个入口，读取和第 124 天相同的两个目录，报告写进新目录。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz support data/cases50.csv runs/action runs/guard --out reports/packed
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz support data/cases50.csv runs/action runs/guard --out reports/packed
echo $?
~~~

预期退出码为 4。比较源码版和打包版的两份结果。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "from pathlib import Path; print([(f,Path('reports/support',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('support.json','support.csv')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "from pathlib import Path; print([(f,Path('reports/support',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('support.json','support.csv')])"
~~~

~~~text
[('support.json', True), ('support.csv', True)]
~~~

两次比较的是同一批记录，运行编号一致，报告应逐字节相同。重新发起问答会产生新编号，不能直接要求不同批次的 JSON 字节相同。若内容不一致，先看两边的 `before_id`、`after_id` 和 `input_sha256`，再核对运行器版本。

### 第四步 · 写下可以复核的结论

对照第 120 天的条件。两批原始步骤与草稿一致，Q48、Q49 没有继续引用无关段落，Q12、Q40 没有被改坏。补充材料中的有效编号和秒数能通过。可以保留 `guard` 作为受限问法的实验选项，原程序的默认模式保持不变。

> 在这份已知练习集上，40 道本地问答中通过数从 38 增至 40。9 道资料缺失题均能提示不足，30 道有依据题没有新增误拒，1 道冲突题保留原提示。10 个依赖独立环境的操作仍未测。只有 3 道题实际进入了本次新加的专项事实提取，尚不能推断任意问法都能得到可靠判断。

**下一轮优先考虑以下边界。**

- “时钟偏差上限为三秒。”有明确答案，却会因中文数字被拒绝。先补充独立正例和不同表达，再决定是否扩展格式。
- 有效的表单编号可能包含小写字母、多段连字符或版本号。当前练习只识别特定格式，不能拿它当成企业实际编号规范。
- 没有命中 `need` 的问法通常只做原文核对，真实引文仍可能答非所问。需要准备未参与调整的问法，分别标注应答、应拒与冲突。
- 多段信息组合、过期版本、语义转述和资料本身的可信度，都超出了本章规则覆盖范围。

## 常见报错与排查

| 现象 | 处理方式 | 验证标准 |
|---|---|---|
| `type Row` 处语法错误 | 回到第 120 天确认解释器路径和版本，避免系统旧 Python | 工程内的解释器为 3.14.3 |
| 找不到 `evidence18`、`report18` | 确认文件都在 `src` 下，检查扩展名，确保没有多余的 `.txt` | 指定的单项测试可以运行 |
| `--variant guard` 不被识别 | 检查本章替换的 `batch15.py`，修改后重新打包 | 计划中出现 `evidence-check-v1` |
| 基线不是 38/40 | 检查是否把 `source` 用作 `action`，核对手册和评分代码 | `action` 只剩 Q48、Q49 失败 |
| Q12 被错误拦截 | 核对是否误用了第 16 章的 `numeric`，查看 `review.need` 和 `review.value` | 保留 A05，提取两种字段名称 |
| 提示引用与原文不一致 | 对照 `steps.retrieved` 的编号和正文、草稿的引用与文字。检查是否修改了存档 | 修复输入或程序后另开目录复测，保留原现场 |
| `support` 报顺序或草稿错误 | 左边用 `action`，右边用 `guard`，确认输入相同且都没有注入故障 | 两批独立复查均保留预期的 10 个未测项 |
| 状态为通过，最终却没有引用 | 先核对问题类别和 `review.decision`，检查是否本应拒答或提示冲突 | 资料缺失题不带无关引用，冲突题不武断选边 |
| 看到 40/40 但退出码为 4 | 在 `support.json` 查看 `not_run`，与 Q31 至 Q39 和 Q50 对照 | 十个未测任务都不计入拒答分母 |

`support` 返回 2 表示参数、记录、输入或写盘出错。新增回答失败时优先返回 5，没有新增失败但有仍未测项目时返回 4，其余正常情况返回 0。故障注入的记录需按第 16 章的方法做同版本故障对照，不参与本次规则比较。

## 本章小结与检查清单

- [ ] 我能只用本篇从空目录还原 21 份文件，运行全部六个命令入口。
- [ ] 我能用 Q12、Q48 和 Q49 区分字段名称、具体编号和数值上限。
- [ ] 我能解释同一条 B02 为什么能回答 Q23，却不能回答 Q49。
- [ ] 我能从一行记录中分别找到候选、草稿、所需事实、检查决定和最终回答。
- [ ] 我能手算拒答召回率、拒答精确率和过度拒答率，并说明为什么冲突题和未测项不进入这三个分母。
- [ ] 我能运行 68 项测试，用打包版复现 CSV 与 JSON，并说明 40/40 的局限。

[完整工程 ZIP](./opsmind-chapter-18.zip) · [50 行决策表 CSV](./opsmind-chapter-18-support.csv) · [实测记录与报告](./opsmind-chapter-18-runs.zip) · [第 17 章](../第17章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成清单后进入[第 19 章](../第19章/README.md)。下一章用新的问法和成对反例检验规则，区分已知题回归结果与新样本表现。
