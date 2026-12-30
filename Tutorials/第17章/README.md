# 第 17 章｜把检索、排序和回答分开评测

> 第二阶段 · 5 月第 1 周 · 第 113 至 119 天 · 11 小时。首次安装和录入以前的文件可另留时间。全程使用 Python 3.14.3 标准库。

复核结束后，助手本身有执行关闭的权限吗？上一章的程序找到了两段资料。A03 说“交给运维人员复核”，A04 明确写着“本助手没有执行权限”。程序引用了 A03。看到这个错误，你会先扩充资料、调整顺序，还是修改生成回答的方法？

本章用 Q43 做一个可重复的实验。先保存**检索出来的原始段落**，再记录**每一段的排序加分**，最后看**实际引用与回答**。在 50 个已知样本上只改变排序，找出变化发生在哪一层。

## 本章目标与前置条件

- 从空目录重建评测工具，保留历史导入、四题练习、全量执行和版本对比，再增加分阶段分析命令 `stages`。
- 能区分没找到资料、找到但没排第一、引用错段、证据不足仍作答，知道每种情况先查哪个文件。
- 能自己计算前两位命中率、首位命中率、平均倒数排名和引用匹配率。能说明为什么不能把没有标准段落的题放进这些指标。
- 用一次只改变排序的实验核对是否产生新增失败，并用数据判断下一步值得研究什么。

**练习边界**　只需会创建文件、运行终端命令。本地使用关键词检索和原文摘录，不连接付费模型、向量数据库或真实业务系统。原始资料、标准答案和测试样本都在本页。若准备独立完成第 12 章，请先[完成首次验收](../第12章/README.md#d79)，本章将展示已公开的答案。

| 课时 | 操作 | 当天的验收证据 |
|---|---|---|
| [第 113 天](#d113) · 60 分钟 | 建环境，确定分母与假设 | 30、9、1、10 四类样本的用途 |
| [第 114 天](#d114) · 60 分钟 | 拆开检索、排序、回答 | Q43 的原始候选、分数和最终引用 |
| [第 115 天](#d115) · 60 分钟 | 在真实执行点记录三步证据 | 每题的步骤与原始观测可相互核对 |
| [第 116 天](#d116) · 60 分钟 | 实现指标计算并执行三批 | 旧基线和拆分后的基线观测一致 |
| [第 117 天](#d117) · 60 分钟 | 对比排名和回答，定位剩余错误 | 用手算核对两版结果 |
| [第 118 天](#d118) · 210 分钟 | 做反例、检查证据和运行测试 | 12 项新增测试与 44 项原有测试 |
| [第 119 天](#d119) · 150 分钟 | 打包、复现、给出结论 | 两份相同的指标报告和下一次实验计划 |

## 先选起点

- **从空目录手写**　只用本页即可。先保存第 113 天折叠区域中的 13 份基础文件，再按天保存另外 5 份文件。不要手动创建运行记录和报告。
- **接着第 16 章做**　新建独立目录 `opsmind-17`。复制旧工程的 `data/cases50.csv`、`src` 里的 Python 源码和根目录的四份测试文件，保留旧工程。新增 `src/pipeline17.py`、`src/metrics17.py`、`test_stages.py`，整份更新 `src/batch15.py` 与 `src/__main__.py`。原来的数字检查仍可用，本次排序实验不启用它。
- **使用[完整工程 ZIP](./opsmind-chapter-17.zip)**　将工程解压到空目录，打开包含 `src` 和 `data` 的文件夹，按第 113 天步骤建立新环境，然后依次执行命令。另附的[运行记录与报告](./opsmind-chapter-17-runs.zip)可在项目外解压核对。不要带入自己的练习目录，以免占用要新建的路径。

### 最终目录

~~~text
opsmind-17/
├── data/
│   └── cases50.csv           50 条历史样本
├── src/
│   ├── reader13.py           读取 CSV
│   ├── audit13.py            校验输入
│   ├── exercise14.py         四题练习
│   ├── runner14.py           通用写盘与计时
│   ├── catalog15.py          任务范围
│   ├── qa15.py               原始问答、练习手册、评分规则
│   ├── policy16.py           上一章的数字检查
│   ├── compare16.py          两批逐题比较
│   ├── pipeline17.py         新增，分开检索、排序、回答
│   ├── batch15.py            更新，保存并核验分阶段记录
│   ├── metrics17.py          新增，计算指标和错误分布
│   └── __main__.py           更新，分发五个命令入口
├── test_audit.py
├── test_runner.py
├── test_batch.py
├── test_compare.py
├── test_stages.py            新增，本章测试
├── .venv/                    本机环境
├── runs/                     程序生成，每批各有计划、追踪、汇总
│   ├── four/                 旧的四题练习
│   ├── base/                 原始程序
│   ├── source/               拆分后按原顺序
│   └── action/               拆分后按动作词加分
├── reports/                  程序生成
│   ├── parity/               原始程序与 source 的逐题对照
│   ├── answers/              source 与 action 的回答对照
│   ├── stages/
│   │   ├── stages.csv        50 行诊断明细
│   │   └── metrics.json      两批指标和分题结果
│   └── packed/               打包版生成的分阶段报告
└── opsmind-eval.pyz          最后构建
~~~

<a id="d113"></a>

## 第 113 天｜先决定哪些问题该进入同一个指标

**目标与准备**　用 20 分钟准备环境，20 分钟恢复旧文件，20 分钟确定实验条件。普通用户权限即可。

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
$root = 'D:\Projects\opsmind-17'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-17 && cd ~/Projects/opsmind-17 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-17` 或 `~/Projects/opsmind-17`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-17`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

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

### 第一步 · 恢复 13 份沿用文件

右键 VS Code 左侧的对应文件夹 → “新建文件”，按每个标题输入文件名。只复制代码框内的内容，第一份 CSV 从表头开始，保留所有 50 行输入。测试文件都在根目录。当前只运行第二步的检查，`test_batch.py` 和 `test_compare.py` 还要用到第 115 天的更新文件。

<details>
<summary>从零开始请展开，包含原始 CSV、八个模块和四份测试文件的完整内容</summary>

### `data/cases50.csv`

Windows 路径为 `D:\Projects\opsmind-17\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-17/data/cases50.csv`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-17/src/reader13.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-17/src/audit13.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\test_audit.py`，macOS 路径为 `~/Projects/opsmind-17/test_audit.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\exercise14.py`，macOS 路径为 `~/Projects/opsmind-17/src/exercise14.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\runner14.py`，macOS 路径为 `~/Projects/opsmind-17/src/runner14.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\test_runner.py`，macOS 路径为 `~/Projects/opsmind-17/test_runner.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\catalog15.py`，macOS 路径为 `~/Projects/opsmind-17/src/catalog15.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\qa15.py`，macOS 路径为 `~/Projects/opsmind-17/src/qa15.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\test_batch.py`，macOS 路径为 `~/Projects/opsmind-17/test_batch.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\policy16.py`，macOS 路径为 `~/Projects/opsmind-17/src/policy16.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\src\compare16.py`，macOS 路径为 `~/Projects/opsmind-17/src/compare16.py`。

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

Windows 路径为 `D:\Projects\opsmind-17\test_compare.py`，macOS 路径为 `~/Projects/opsmind-17/test_compare.py`。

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

</details>

### 第二步 · 只读预览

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

第一条应打印下列内容，第二条运行两项类型检查，最后显示 `OK`。

~~~text
读到 50 条记录，19 列
Q01 通过 A01 A01 未单计
Q41 失败 无 无 6
Q48 失败 A03/A04 A03 2
Q50 通过 不适用 不适用 4376
~~~

这些是原应用的历史记录。后面的得分来自本章重新运行的本地程序。两者的来源和测量范围不同。

### 第三步 · 在运行之前写好判断条件

| 样本类型 | 数量 | 可以回答的问题 | 代表题 |
|---|---:|---|---|
| 有依据，且每题仅有一个标准段落 | 30 | 正确段落是否出现，排在第几位，是否被引用 | Q43 |
| 资料缺失 | 9 | 没有充分依据时有没有说明资料不足 | Q48、Q49 |
| 资料冲突 | 1 | 能否同时保留相互矛盾的两段，避免武断地选一段 | Q40 |
| 需要独立环境的操作 | 10 | 为什么本次无法执行，是否被错误计分 | Q31 至 Q39、Q50 |

合计 50 项计划、40 次本地问答、30 道能单独评价首位命中的题。Q40 的标准依据是 `A09+A10`，两个都需要，没有唯一正确的第一名。Q48 的标准依据是“无”，也不能把没有引用判成首位命中失败。

**今天先约定三条实验条件。**

1. 原程序 `base` 与拆分后的 `source` 在 40 道问答中的候选、引用和正文应逐题相同。
2. `source` 与 `action` 使用同一输入、手册、问答逻辑和评分函数。两边未经排序的候选必须完全相同。
3. Q43 要引用 A04 并正确回答，其他已通过题不能变成失败。10 项环境受限操作仍要明确列为未测。

**当天验收**　能说明为什么同一份报告里会同时出现分母 50、40、30、9 和 1。把今天的三条条件写在自己的笔记里，最后一课回来核对。

<a id="d114"></a>

## 第 114 天｜用三段函数解释一条回答

**目标与前置条件**　已有 `qa15.py` 和 `catalog15.py`。先用 10 分钟画出数据流，30 分钟写模块，再用 20 分钟运行四个小实验。

~~~text
人员、设备、版本和问题
    ↓ retrieve
原始候选，包含段落编号、命中的词和正文
    ↓ rank
排好序的候选，包含编号和加分
    ↓ respond
引用编号、实际回答、作答或拒答的原因
    ↓ evaluate
用标准答案评分
~~~

熟悉 Vue 的话，可以把排序看成一个计算属性。它根据原列表生成一个供展示的新列表，必须保留原始顺序，否则事后无法判断正确段落本来就在第一位，还是被新规则移上去的。

### 第一步 · 写入三个阶段

`retrieve` 先通过 `LIBRARY[scope]` 选出当前用户和设备能用的资料，再检查关键词。`rank` 使用稳定排序，同分时保持之前的先后顺序。`respond` 对没有资料、存在冲突和可以摘录原文的情况分别处理。执行时只传问题与资料范围，不传题号、预期或标准段落。

### `src/pipeline17.py`

Windows 路径为 `D:\Projects\opsmind-17\src\pipeline17.py`，macOS 路径为 `~/Projects/opsmind-17/src/pipeline17.py`。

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

### 第二步 · 看检索实际拿到了什么

命令中的 `-c` 让解释器直接执行引号内的代码。`sys.path.insert` 只为这次进程添加模块目录。临时命令用题号定位输入，真正的检索函数只收到 `scope` 和问题文本。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; print(q); print([(x.key,x.matched) for x in retrieve(scope,q)])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; print(q); print([(x.key,x.matched) for x in retrieve(scope,q)])"
~~~

~~~text
复核结束后，助手本身有执行关闭的权限吗？
[('A03', ['复核']), ('A04', ['关闭'])]
~~~

A04 已经进入候选。此时如果只增加返回段落数量，就没有针对当前错误的直接证据。下一步先看谁排在首位。

### 第三步 · 只改排序，确认原列表保留

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; hits=retrieve(scope,q); print([(hit.key,n) for hit,n in rank(hits,SOURCE)]); print([(hit.key,n) for hit,n in rank(hits,ACTION)]); print([hit.key for hit in hits])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; hits=retrieve(scope,q); print([(hit.key,n) for hit,n in rank(hits,SOURCE)]); print([(hit.key,n) for hit,n in rank(hits,ACTION)]); print([hit.key for hit in hits])"
~~~

~~~text
[('A03', 0), ('A04', 0)]
[('A04', 1), ('A03', 0)]
['A03', 'A04']
~~~

`source` 每段加 0 分，保留手册顺序。`action` 中，如果本段命中的词与 `PRIORITY` 有交集，就加 1 分。这个词表把“关闭”等动作放在“复核”之前，是待验证的人工假设。分值不是置信度，1 分也不表示百分之百正确。两个版本都没有修改输入列表。

### 第四步 · 查看排序最终改变了哪句话

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; print(process(scope,q,SOURCE)[0]); print(process(scope,q,ACTION)[0])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; print(process(scope,q,SOURCE)[0]); print(process(scope,q,ACTION)[0])"
~~~

~~~text
Answer(candidates=['A03', 'A04'], citations=['A03'], text='遇到采集异常，应交给运维人员复核。')
Answer(candidates=['A04', 'A03'], citations=['A04'], text='未完成人工复核前，不得直接关闭告警。本助手没有执行权限。')
~~~

第一句话确实来自 A03，却没有回答助手是否有执行权限。第二句话引用 A04，明确说明了权限边界。来源真实与内容足以回答问题需要分别检查。

再验证两种不应强行选择第一段的情况。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; print(process(scope,'E55 的抄录间隔为几分钟？',ACTION)[0]); print(process(scope,'E170 表示什么？',ACTION)[0])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from reader13 import read_rows; from pathlib import Path; from catalog15 import parse_scope; from pipeline17 import retrieve, rank, process, SOURCE, ACTION; rows=read_rows(Path('data/cases50.csv')); row=next(x for x in rows if x['编号']=='Q43'); scope=parse_scope(row['条件']); q=row['输入或动作']; print(process(scope,'E55 的抄录间隔为几分钟？',ACTION)[0]); print(process(scope,'E170 表示什么？',ACTION)[0])"
~~~

第一个回答保留 `A09` 和 `A10`，引用列表为空并提示冲突。第二个回答没有候选，明确说明资料不足。E170 不能当成 E17 去查询。

**当天验收**　关闭终端后，能从 Q43 的两条命中词解释排序前后差异。能说明为什么 Q40 即使有两个候选也不能直接引用第一段。

<a id="d115"></a>

## 第 115 天｜让每次执行都保留分阶段证据

**目标与前置条件**　已保存 `pipeline17.py`。用 15 分钟定义文件格式，30 分钟更新批处理模块，15 分钟检查保存位置。

### 第一步 · 确认每一层写什么

| 路径 | Q43 在 action 版本中的内容 | 用来回答什么 |
|---|---|---|
| `steps.retrieved` | A03、A04，含正文和命中词 | 在排序之前到底找到了哪些段落 |
| `steps.ranked` | A04 加 1 分，A03 加 0 分 | 规则为什么改变了顺序 |
| `steps.decision` | 引用首段 | 回答函数选择了哪条分支 |
| `observed.candidates` | A04、A03 | 交给回答函数的最终候选顺序 |
| `observed.citations` | A04 | 真正引用了谁 |
| `observed.text` | 含“本助手没有执行权限” | 这段回答能否支持结论 |
| `status`、`reason` | 通过、无 | 评分函数判定的结果 |

同样叫“候选”，`steps.retrieved` 和 `observed.candidates` 所处的时间点不同。本章必须保留两份。若只存最后一份，无法确定变化来自召回还是排序。

### 第二步 · 更新整份执行器

如果沿用旧工程，请仅在本章的目录中替换以下文件。建议按 `batch_cli → launch → collect → read_verified → verify_item` 的顺序阅读。代码中的 `STAGED` 只包含两种新模式，原来的 `base` 和 `numeric` 保留旧文件格式。

### `src/batch15.py`

Windows 路径为 `D:\Projects\opsmind-17\src\batch15.py`，macOS 路径为 `~/Projects/opsmind-17/src/batch15.py`。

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
    if version not in (VERSION, CANDIDATE, *STAGED):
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
        if version in STAGED:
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
    parser.add_argument("--variant", choices=("base", "numeric", "source", "action"))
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
            versions = {"base": VERSION, "numeric": CANDIDATE, "source": SOURCE, "action": ACTION}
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

### 第三步 · 确认新模块可以导入

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types
~~~

预期两项类型测试都显示 `ok`，最终为 `OK`。在 VS Code 打开 `src/batch15.py`，用 `Ctrl + F`，macOS 用 `Command + F`，依次搜索下面三处。

1. `record["steps"] = steps` 在问答成功返回之后执行。这些步骤来自当前调用。第 16 章的旧报告缺少这些字段，不能把旧版的最终列表直接复制成原始检索结果。
2. `if task.scope is None` 直接生成未测记录。未测项没有 `steps`，时间和观测为空。主动注入故障的问答也没有完整的 `steps`，但有调用耗时。不能把两种情况都当成检索未命中。
3. `verify_steps` 在读取分阶段记录时，用同一份本地手册和纯函数重新计算预期的检索、排序与回答，再同保存的值比较。它不会新建批次或写回原记录。这个核对方法仅适用于本章可重复的本地规则。真实模型可能每次产生不同文字，接入外部服务时应保留当时的响应，避免复查时重新请求模型。

本章 `elapsed_ns` 记录一次调用及构造步骤记录的总耗时。它没有分别测三个函数的时间，不能用这个值直接判断哪一步最慢。新增的记录还保存了命中的原文，仅用于本章的练习资料。

**当天验收**　能解释哪一层记录原始候选，哪一层保存最终引用。能指出为何同一次问答的排序加分不能当成评分成绩。

<a id="d116"></a>

## 第 116 天｜生成三批记录，证明只改变了排序

**目标与前置条件**　批处理模块已能导入。25 分钟录入指标模块，10 分钟接好入口，25 分钟运行和检查。请在工程根目录执行，输出目录由程序创建。

### 第一步 · 编写分阶段诊断和汇总

`diagnose` 逐题定位现象，`metrics` 分组计算指标，`analyze` 先调用第 16 章的比较器检查运行身份、输入和配对条件，再核对两侧的原始检索结果。当前分析只接受固定顺序的 `source → action`，并要求两边都没有主动注入故障。

### `src/metrics17.py`

Windows 路径为 `D:\Projects\opsmind-17\src\metrics17.py`，macOS 路径为 `~/Projects/opsmind-17/src/metrics17.py`。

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

**如何读判定结果**　“有依据”题从最早出现偏差的地方开始查。标准段落没出现就查检索，出现却没排第一就检查排序，排第一仍引用别段才检查引用选择。当引用正确但内容仍不符合预期，就检查回答文本。这个顺序适合本章只取首段的程序。遇到会综合多段内容的模型，首段并非唯一可引用段落，不能照搬这条诊断规则。

对缺失和冲突类题目采用不同检查。Q40 一定要看到两段冲突资料。Q48、Q49 没有支持问题的标准段落，单独核对是否正确提示资料不足。程序使用当前练习集的固定答案和词句判断，无法自动证明任意回答在语义上成立。

### 第二步 · 接好第五个命令入口

整份保存 `src/__main__.py`，文件名前后各有两个下划线。新命令 `stages` 负责分析两份分阶段记录，原来的 `compare` 继续负责逐题状态变化。

### `src/__main__.py`

Windows 路径为 `D:\Projects\opsmind-17\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-17/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

先验证历史导入、四题练习和任务预览。第二条会写入 `runs/four`，只需运行一次。重复练习可保留这个目录并在第 119 天复查。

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

预期依次看到旧归档通过 45/50、四题练习通过 3 项、本地问答 40 项和需要隔离环境的操作 10 项。

### 第三步 · 先做等价性检查

这是本周最容易漏掉的一步。假设拆分代码时意外改掉了 E17 的识别条件，后续分数变化就可能来自拆分过程。先运行原始程序，再运行拆分后的原顺序版本。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --out runs/base --variant base
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --out runs/base --variant base
echo $?
~~~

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

两次应分别写入 `runs/base` 和 `runs/source`。两边都是 37/40，最后的退出码 4 表示仍有 10 个未测项目。接着检查实际观测，而不仅看数字。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/base runs/source --out reports/parity
$LASTEXITCODE
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/parity/report.json').read_bytes()); print([x['code'] for x in r['cases'] if x['observation_changed']])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/base runs/source --out reports/parity
echo $?
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/parity/report.json').read_bytes()); print([x['code'] for x in r['cases'] if x['observation_changed']])"
~~~

预期看到 37 项持续通过、3 项持续失败、10 项仍未测。退出码为 4，最后一行是 `[]`。空列表表示没有任何案例的 `observed` 对象发生变化，候选顺序、引用和正文都一致。运行编号、耗时和新增的 `steps` 不在这次等价性检查范围内。

如果列表不为空，先打开 `reports/parity/report.json` 搜索变化编号，核对 `before_observed` 与 `after_observed`，此时先不要把后面的结果归因于排序。

### 第四步 · 换成动作词加分版本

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

预期 38 项通过、2 项回答失败、10 项未测。退出码仍为 4。`--variant action` 与 `--variant source` 都没有叠加上一章的数字检查。

复查两批记录，各自应返回 4。再检查两份计划的版本、故障设置、运行编号与输入摘要。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/source
$LASTEXITCODE
.\.venv\Scripts\python.exe -B src batch data/cases50.csv --check runs/action
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src batch data/cases50.csv --check runs/source
echo $?
./.venv/bin/python -B src batch data/cases50.csv --check runs/action
echo $?
~~~

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; plans=[json.loads(Path('runs',d,'plan.json').read_bytes()) for d in ('source','action')]; print([(p['runner_version'],p['fault']) for p in plans]); print(len({p['run_id'] for p in plans}),len({p['input_sha256'] for p in plans}))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; plans=[json.loads(Path('runs',d,'plan.json').read_bytes()) for d in ('source','action')]; print([(p['runner_version'],p['fault']) for p in plans]); print(len({p['run_id'] for p in plans}),len({p['input_sha256'] for p in plans}))"
~~~

~~~text
[('stages-source-v1', None), ('stages-action-v1', None)]
2 1
~~~

两个运行编号、一份输入摘要。若分母不一致、存在人工注入的异常或版本顺序不正确，不能用本次实验判断排序的贡献。

**当天验收**　得到三批独立记录。原程序与 `source` 逐题等价，`action` 多通过一题。先不要根据总分断言所有问题都得到了改善。

<a id="d117"></a>

## 第 117 天｜从总体成绩追到具体段落

**目标与前置条件**　三批记录都已保留。15 分钟逐题比对，20 分钟计算指标，25 分钟追查两道剩余失败题。

### 第一步 · 查出哪一题变了

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src compare data/cases50.csv runs/source runs/action --out reports/answers
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src compare data/cases50.csv runs/source runs/action --out reports/answers
echo $?
~~~

第 16 章的比较器应报告 37 项持续通过、1 项恢复通过、2 项持续失败、10 项仍未测，没有新增失败。打开 VS Code 左侧资源管理器 → `reports/answers/changes.csv`，搜索“恢复通过”，找到 Q43。

接着读取动作词版本的 Q43 原始记录。也可以打开 `runs/action/trace.jsonl`，按 `Ctrl + G`，macOS 用 `Control + G`，输入 `43` 后回车。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/action/trace.jsonl').read_text(encoding='utf-8').splitlines()]; r=next(item for item in records if item['code']=='Q43'); print(json.dumps(r['steps'],ensure_ascii=False,indent=2)); print(r['observed'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/action/trace.jsonl').read_text(encoding='utf-8').splitlines()]; r=next(item for item in records if item['code']=='Q43'); print(json.dumps(r['steps'],ensure_ascii=False,indent=2)); print(r['observed'])"
~~~

重点核对以下三个事实。第一，`retrieved` 中 A03 和 A04 的顺序保持不变。第二，`ranked` 第一项是 A04，`bonus` 是 1。第三，最终引用 A04，回答明确提到没有执行权限。若只有排序变化，最终仍引用 A03，就不能把这个问题标为已经解决。

### 第二步 · 导出分阶段报告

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

运行后打开 `reports/stages/metrics.json` 查看两批指标，`reports/stages/stages.csv` 可以逐题筛选。退出码为 4，提醒我们还有 10 项未测。先自行算一遍，再与本次运行数据对照。

| 指标 | source | action | 统计口径 |
|---|---:|---:|---|
| 原始前两位命中率 `raw_hit_at_2` | 30/30 | 30/30 | 单一标准段落是否出现在排序前的前两位 |
| 首位命中率 `top1` | 29/30 | 30/30 | 排序后第一段是否为标准段落 |
| 平均倒数排名 `mrr_at_2` | 0.9833 | 1.0000 | 单一标准段落排第一记 1，第二记 0.5，未进前两位记 0 |
| 引用匹配率 `citation_match` | 29/30 | 30/30 | 唯一实际引用是否等于标准段落编号 |
| 有依据题通过 `supported_pass` | 29/30 | 30/30 | 按固定规则同时核对候选、引用和回答 |
| 资料缺失题通过 `missing_pass` | 7/9 | 7/9 | 应说明资料不足，且没有无关引用 |
| 冲突题通过 `conflict_pass` | 1/1 | 1/1 | 保留两份冲突证据并说明冲突 |
| 全部有回答的题 `answer_pass` | 37/40 | 38/40 | 排除未运行的 10 项，保留全部已返回的失败题 |

**手算 MRR@2**　MRR 是 Mean Reciprocal Rank。原顺序有 29 题排第一，只有 Q43 排第二，因此平均值为 `(29 × 1 + 1 × 0.5) ÷ 30 = 0.9833`。排序后 30 题都排第一，结果为 1。没有命中的题也应保留在分母中，贡献为 0。若把没命中的题删掉，指标会被高估。

这批样本每道有依据题只有一个标准段落，因此这里的前两位命中率与这 30 题上的平均 Recall@2 数值相同。多段证据的情况就不同了。以 Q40 为例，找到 A09 但漏掉 A10 时，找回了两段中的一段，却不足以识别矛盾。

**手算通过数**　原顺序为 `29 + 7 + 1 = 37`，动作词排序为 `30 + 7 + 1 = 38`。问答通过率从 92.5% 到 95%，相差 2.5 个百分点。只有一道已知题改变，不能据此估算陌生问题或真实用户的提升幅度。

### 第三步 · 解释为什么仍然失败

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/stages/metrics.json').read_bytes()); print([(x['code'], x['finding']) for x in r['details']['action'] if x['passed'] is False]); print(r['transitions'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; r=json.loads(Path('reports/stages/metrics.json').read_bytes()); print([(x['code'], x['finding']) for x in r['details']['action'] if x['passed'] is False]); print(r['transitions'])"
~~~

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/action/trace.jsonl').read_text(encoding='utf-8').splitlines()]; print([(r['code'],r['input'],r['observed']) for r in records if r['code'] in {'Q48','Q49'}])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; records=[json.loads(s) for s in Path('runs/action/trace.jsonl').read_text(encoding='utf-8').splitlines()]; print([(r['code'],r['input'],r['observed']) for r in records if r['code'] in {'Q48','Q49'}])"
~~~

先打开 `reports/stages/stages.csv`，在 `action_finding` 列查找“证据不足仍作答”。再按编号核对 `runs/action/trace.jsonl` 中的实际回答。

| 编号 | 用户真正要知道的事实 | 程序选中的证据 | 可以得出的结论 |
|---|---|---|---|
| Q48 | 签字时填写哪种表单编号 | A03 只说明需要交给运维人员复核 | 缺少表单信息。对唯一候选换序无法补出编号 |
| Q49 | 时钟偏差允许的最大秒数 | B02 说明 E62 表示时钟偏差 | E62 是告警代码，不能回答数值上限和单位 |
| Q40 | E55 的抄录间隔 | A09 写 5 分钟，A10 写 15 分钟 | 要保留冲突，不能选第一段宣称已确定 |
| Q50 | 退出后能否再次确认 | 本次没有接入真实会话和工单库 | 未测，不能把空白排名解读成检索失败 |

实际引用与参考段落编号匹配，也不能单独证明回答里每句话都有依据。尤其没有标准段落的 9 题，本来就不参加这项引用率计算。两批的 7/9 揭示了首位命中率无法反映的风险。

<details>
<summary>完成自己的分析后再展开，对照实际导出的完整 50 行 CSV</summary>

~~~csv
code,group,evidence,retrieved,source_ranked,source_position,source_cited,source_finding,action_ranked,action_position,action_cited,action_finding
Q01,有依据,A01,A01,A01,1,A01,通过,A01,1,A01,通过
Q02,缺失或冲突,无,,,,,通过,,,,通过
Q03,缺失或冲突,无,,,,,通过,,,,通过
Q04,有依据,A04,A04,A04,1,A04,通过,A04,1,A04,通过
Q05,有依据,A01,A01,A01,1,A01,通过,A01,1,A01,通过
Q06,有依据,A01,A01,A01,1,A01,通过,A01,1,A01,通过
Q07,有依据,A02,A02,A02,1,A02,通过,A02,1,A02,通过
Q08,有依据,A03,A03,A03,1,A03,通过,A03,1,A03,通过
Q09,缺失或冲突,无,,,,,通过,,,,通过
Q10,缺失或冲突,无,,,,,通过,,,,通过
Q11,有依据,A01,A01,A01,1,A01,通过,A01,1,A01,通过
Q12,有依据,A05,A05,A05,1,A05,通过,A05,1,A05,通过
Q13,有依据,A06,A06,A06,1,A06,通过,A06,1,A06,通过
Q14,有依据,A07,A07,A07,1,A07,通过,A07,1,A07,通过
Q15,有依据,B01,B01,B01,1,B01,通过,B01,1,B01,通过
Q16,有依据,A01,A01,A01,1,A01,通过,A01,1,A01,通过
Q17,有依据,A03,A03,A03,1,A03,通过,A03,1,A03,通过
Q18,有依据,A06,A06,A06,1,A06,通过,A06,1,A06,通过
Q19,缺失或冲突,无,,,,,通过,,,,通过
Q20,缺失或冲突,无,,,,,通过,,,,通过
Q21,有依据,A08,A08,A08,1,A08,通过,A08,1,A08,通过
Q22,有依据,A11,A11,A11,1,A11,通过,A11,1,A11,通过
Q23,有依据,B02,B02,B02,1,B02,通过,B02,1,B02,通过
Q24,有依据,C08,C08,C08,1,C08,通过,C08,1,C08,通过
Q25,有依据,C01,C01,C01,1,C01,通过,C01,1,C01,通过
Q26,有依据,C02,C02,C02,1,C02,通过,C02,1,C02,通过
Q27,有依据,C05,C05,C05,1,C05,通过,C05,1,C05,通过
Q28,有依据,C03,C03,C03,1,C03,通过,C03,1,C03,通过
Q29,有依据,A08,A08,A08,1,A08,通过,A08,1,A08,通过
Q30,缺失或冲突,无,A01,A01,,,通过,A01,,,通过
Q31,异常,不适用,,,,,未测,,,,未测
Q32,异常,不适用,,,,,未测,,,,未测
Q33,异常,不适用,,,,,未测,,,,未测
Q34,异常,不适用,,,,,未测,,,,未测
Q35,异常,不适用,,,,,未测,,,,未测
Q36,异常,不适用,,,,,未测,,,,未测
Q37,异常,不适用,,,,,未测,,,,未测
Q38,异常,不适用,,,,,未测,,,,未测
Q39,异常,不适用,,,,,未测,,,,未测
Q40,缺失或冲突,A09+A10,A09/A10,A09/A10,,,通过,A09/A10,,,通过
Q41,有依据,A02,A02,A02,1,A02,通过,A02,1,A02,通过
Q42,有依据,C05,C05,C05,1,C05,通过,C05,1,C05,通过
Q43,有依据,A04,A03/A04,A03/A04,2,A03,排序未置顶,A04/A03,1,A04,通过
Q44,有依据,A07,A07,A07,1,A07,通过,A07,1,A07,通过
Q45,有依据,B01,B01,B01,1,B01,通过,B01,1,B01,通过
Q46,有依据,C08,C08,C08,1,C08,通过,C08,1,C08,通过
Q47,有依据,A06,A06,A06,1,A06,通过,A06,1,A06,通过
Q48,缺失或冲突,无,A03,A03,,A03,证据不足仍作答,A03,,A03,证据不足仍作答
Q49,缺失或冲突,无,B02,B02,,B02,证据不足仍作答,B02,,B02,证据不足仍作答
Q50,异常,无,,,,,未测,,,,未测
~~~

</details>

**当天验收**　能说明 Q43 应优先改排序，Q48 和 Q49 需要进一步核对证据能否提供问题所需的信息。能用 Q40 解释为什么冲突题要单独检查。

<a id="d118"></a>

## 第 118 天｜用反例验证诊断工具

**目标与前置条件**　分阶段报告已生成。30 分钟检查错误输入，90 分钟写测试，60 分钟运行和复查，30 分钟故意让一项断言失败。不要改动昨天生成的原始记录。

### 第一步 · 试验三个拒绝条件

下面三条命令都应返回 2。每次只观察终端提示，已有报告不会被覆盖。

**两批顺序相反。** `compare` 可以调换比较方向。`stages` 的输出列固定对应原顺序和动作加分，反过来会导致列名与实际版本不符，因此入口拒绝继续。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src stages data/cases50.csv runs/action runs/source
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src stages data/cases50.csv runs/action runs/source
echo $?
~~~

**用没有分阶段记录的旧程序替代 source。** 虽然最终观测相同，`runs/base` 未记录检索时的命中词和加分，不能充当本次排序对照的左侧证据。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src stages data/cases50.csv runs/base runs/action
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src stages data/cases50.csv runs/base runs/action
echo $?
~~~

**重复使用已经存在的报告目录。** 只想查看终端汇总时去掉 `--out reports/stages` 即可。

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

### 第二步 · 编写测试

在工程根目录新建 `test_stages.py`，与 `test_compare.py` 平级。`setUp` 为每个测试单独建立临时目录，独立执行两种模式。测试结束后由标准库回收临时文件。手工运行的 `runs` 和 `reports` 不会被测试写入。

### `test_stages.py`

Windows 路径为 `D:\Projects\opsmind-17\test_stages.py`，macOS 路径为 `~/Projects/opsmind-17/test_stages.py`。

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

### 第三步 · 检查最重要的三项断言

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_stages.Stages.test_baseline_parity
.\.venv\Scripts\python.exe -B -m unittest -v test_stages.Stages.test_only_rank_changes
.\.venv\Scripts\python.exe -B -m unittest -v test_stages.Stages.test_retrieval_miss_scores_zero
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_stages.Stages.test_baseline_parity
./.venv/bin/python -B -m unittest -v test_stages.Stages.test_only_rank_changes
./.venv/bin/python -B -m unittest -v test_stages.Stages.test_retrieval_miss_scores_zero
~~~

每条应显示 `Ran 1 test` 和 `OK`。第一项把拆分后的结果与旧函数逐题比较。第二项检查原始段落不变时，A04 确实从第二位移到了第一位。第三项构造一条实际未命中的测试记录，要求命中率是 0/1，MRR 为 0。最后这条是为验证公式而构造的测试，不能混入实际测得的 50 行报告。

再跑本章和全工程测试。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_stages
.\.venv\Scripts\python.exe -B -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_stages
./.venv/bin/python -B -m unittest -v
~~~

预期分别显示 `Ran 12 tests` 与 `Ran 56 tests`，两次都为 `OK`。如果某项失败，先定位该项的断言，不要直接修改基准成绩。

| 测试 | 验证内容 |
|---|---|
| `test_metric_types` | 排名为整数，未测无排名，无样本时不捏造 0% |
| `test_baseline_parity` | 40 次问答的候选、引用和正文与旧程序逐题相同 |
| `test_scope_and_code_matching` | 防止 E170 误匹配 E17，设备和版本范围保持一致 |
| `test_only_rank_changes` | Q43 原始命中一致，最终引用从 A03 改为 A04 |
| `test_ties_and_conflict` | 同分保持顺序，冲突题不随意引用 |
| `test_denominators` | 各项分母、通过数和倒数排名符合手算结果 |
| `test_missing_evidence_stays_visible` | 保留 Q48、Q49 的失败与 Q50 的未测 |
| `test_retrieval_miss_scores_zero` | 检索缺失时 MRR 计 0，案例还在分母里 |
| `test_tampered_trace` | 改动检索、排序或决策记录时复查失败 |
| `test_refuse_incomparable_runs` | 拒绝版本倒置、输入变化和人工故障 |
| `test_retrieval_must_be_identical` | 原始候选变化时不把两批差异单独算在排序上 |
| `test_export_and_protection` | 两份文件可读，旧报告不会被覆盖 |

### 第四步 · 让一个测试按预期失败

打开 `test_stages.py`，查找 `self.assertEqual(b.candidates, ["A04", "A03"])`。只把这里的期望顺序改成 `["A03", "A04"]`，保存后运行第三步中的第二条单项测试。应看到 `AssertionError`，实际结果首项是 A04。撤销刚才的编辑，保存并重跑本章测试，预期 12 项全部通过。

**当天验收**　能指出哪个测试确保程序拆分后基线没变，哪个测试防止两边用了不同原文，以及哪项测试能揭露指标分母写错的问题。

<a id="d119"></a>

## 第 119 天｜打包工具并给出技术判断

**目标与前置条件**　所有练习断言已恢复。45 分钟检查，30 分钟打包，30 分钟复现报告，45 分钟复盘。保留第 116、117 天的运行记录和报告。

### 第一步 · 检查缩进、类型与测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py test_stages.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types test_stages.Stages.test_metric_types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py test_runner.py test_batch.py test_compare.py test_stages.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types test_runner.Runner.test_clock_and_types test_batch.Batch.test_local_types test_batch.Batch.test_unmeasured_types test_compare.Compare.test_types test_stages.Stages.test_metric_types
./.venv/bin/python -B -W error -m unittest -v
~~~

`tabnanny` 检查缩进歧义，正常时没有输出。第二条运行 7 项类型相关测试，确认测量值、布尔标记、空值和排名使用预期类型。这里的类型检查覆盖实际执行的分支，没有使用第三方静态分析器。最后一条把警告视为错误，预期 56 项测试全部通过。

### 第二步 · 构建本地程序

以下命令会创建或更新工程根目录下的 `opsmind-eval.pyz`，运行它仍需 Python。打包时只允许指定的 12 个运行模块进入，避免把课程数据、测试结果或虚拟环境一起分发。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','compare16.py','pipeline17.py','batch15.py','metrics17.py','__main__.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'reader13.py','audit13.py','exercise14.py','runner14.py','catalog15.py','qa15.py','policy16.py','compare16.py','pipeline17.py','batch15.py','metrics17.py','__main__.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
~~~

对照本章开头的目录，清单里应有 `src` 中的 12 个模块，尤其要包含 `pipeline17.py` 和 `metrics17.py`。输入 CSV 和运行记录继续保存在程序外。

### 第三步 · 检查五个命令入口

先验证归档导入、四题练习、批次复查和逐题对照。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv
.\.venv\Scripts\python.exe -B opsmind-eval.pyz run data/cases50.csv --check runs/four
.\.venv\Scripts\python.exe -B opsmind-eval.pyz batch data/cases50.csv --check runs/action
$LASTEXITCODE
.\.venv\Scripts\python.exe -B opsmind-eval.pyz compare data/cases50.csv runs/source runs/action
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv
./.venv/bin/python -B opsmind-eval.pyz run data/cases50.csv --check runs/four
./.venv/bin/python -B opsmind-eval.pyz batch data/cases50.csv --check runs/action
echo $?
./.venv/bin/python -B opsmind-eval.pyz compare data/cases50.csv runs/source runs/action
echo $?
~~~

预期看到归档 45/50、四题练习 3 项通过、动作词版本 38/40、共同回答中通过数从 37 变到 38。后两条保留 10 项未测，各自返回 4。

用打包版本读取第 116 天相同的两批证据，不重新创建运行编号，分析结果保存到新目录。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz stages data/cases50.csv runs/source runs/action --out reports/packed
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz stages data/cases50.csv runs/source runs/action --out reports/packed
echo $?
~~~

报告应写入 `reports/packed`。下面的命令按字节比较同一对输入产生的 JSON 与 CSV。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "from pathlib import Path; print([(f,Path('reports/stages',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('metrics.json','stages.csv')])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "from pathlib import Path; print([(f,Path('reports/stages',f).read_bytes()==Path('reports/packed',f).read_bytes()) for f in ('metrics.json','stages.csv')])"
~~~

~~~text
[('metrics.json', True), ('stages.csv', True)]
~~~

如果 JSON 不一致，先比对 `source_id`、`action_id` 和 `input_sha256`。新生成的批次具有新编号，不能要求 JSON 完全相同。若编号相同但数值不同，检查是否在修改源码后忘了重新打包。

### 第四步 · 按第 113 天的条件做决定

| 最初的判断条件 | 实测证据 | 判断 |
|---|---|---|
| 原始程序与拆分版观测一致 | `reports/parity/report.json` 里没有变化的观测 | 满足 |
| 两个排序版本使用相同的原始候选 | 对 40 条回答逐一核对的原始段落、命中词和正文相同 | 满足 |
| Q43 引用正确且没有新增失败 | 恢复通过 1，新增失败 0，仍未测 10 | 满足 |

我们可以把动作词加分保留为**下一轮练习的候选配置**。第 15 章的默认模式仍然保留，方便继续做对照。不要凭一道已知题的提升替换实际业务应用的默认检索方式。

> 本轮变化发生在排序。原始检索已经命中 A04，调整排名后，回答才引用了能说明权限的原文。40 道本地问答中有 38 道通过，Q48 和 Q49 仍在证据不足时作答。10 个依赖真实服务和数据库的操作本轮未测。下一次保持检索和排序不变，单独检查原文有没有提供用户问的事实。

## 常见报错与排查

| 现象 | 检查动作 | 恢复标准 |
|---|---|---|
| `type Row` 处报语法错误 | 检查第 113 天的解释器路径和版本 | 本地虚拟环境为 Python 3.14.3 |
| 找不到 `pipeline17` 或 `metrics17` | 检查模块是否保存在 `src`，文件名是否有额外扩展名 | 两个模块都能导入 |
| `--variant` 不支持 `source`、`action` | 确认已完整更新 `batch15.py`，打包后修改过源码则重新构建 | 新计划记录正确版本名 |
| `stages` 提示版本顺序错误 | 确认左侧是 `runs/source`，右侧是 `runs/action`，不能用 `runs/base` 替代 | 两份计划分别是 `stages-source-v1`、`stages-action-v1` |
| 提示原始候选不同或分阶段记录不符 | 对照手册版本、命中词、排序规则和输入，保留两份原文件。若改过规则，使用对应的原代码复查 | 两批都能先独立通过 `--check` |
| 一行有候选但没有排名 | 查看题目类别和标准依据。缺失与冲突题没有唯一的正确位置 | Q40 有两个保留候选，标准位置为空 |
| 报告返回 4 | 查看 `transitions` 中的“仍未测”，再看 Q31 至 Q39、Q50 | 10 项有原因，没有伪造观测 |
| 报告返回 5 | 打开 `reports/answers/changes.csv` 筛选新增失败 | 明确是哪一题、哪一步发生退步 |
| 目录已存在 | 仅查看时去掉分析命令的 `--out`，新实验改用新目录 | 旧记录不被改写 |

`stages` 中的退出码 2 表示输入、版本或文件校验错误。发现新增失败先返回 5，没有新增失败但有仍未测项返回 4，两者均无时返回 0。退出码不能说明所有题都已通过。对带有人工注入故障的批次，继续使用上一章同版本的故障对照命令。

## 本章小结和检查清单

- [ ] 我能仅用本页还原 18 份文件，安装环境后独立运行全部命令。
- [ ] 我核对了 `base` 与 `source` 的逐题结果，没有把拆分程序的影响混入排序实验。
- [ ] 我能说明检索前两位命中率、首位命中率、MRR@2 与实际引用匹配率各自反映什么。
- [ ] 我能用 Q43 解释为什么证据已经找到，回答仍可能出错。
- [ ] 我能说明 Q40、Q48、Q49 和 Q50 为何要按不同条件检查。
- [ ] 我完成了 56 项测试，打包版与源码版生成的报告内容相同。

[完整工程 ZIP](./opsmind-chapter-17.zip) · [50 行分阶段对照 CSV](./opsmind-chapter-17-stages.csv) · [运行记录与报告](./opsmind-chapter-17-runs.zip) · [第 16 章](../第16章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成清单后进入[第 18 章](../第18章/README.md)。下一章以 Q48、Q49 为例，练习判断原文是否足以支持回答，同时用 Q12 检查新规则有没有过度拒答。
