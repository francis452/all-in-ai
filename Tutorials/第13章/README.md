# 第 13 章｜用 Python 复查 50 条 OpsMind 评测记录

> 第二阶段 · 4 月第 1 周 · 第 85 至 91 天 · 11 小时。适合有 Vue 经验、第一次写 Python 的读者。只用本页就能从空目录做完。手工录入历史数据可另留时间。

打开上周的报告，你会看到“45/50”。同事问，“这 50 条记录中，失败请求的平均耗时比成功请求长多少？”本周要做一个能告诉你**哪些问题现在还答不了**的工具。它读取第 12 章的实际模拟评测归档，检查编号、版本和时间，最后生成供人复查的 JSON。

**本章目标**

- 能用 Python 读带中文、逗号、引号和换行的 CSV，知道什么时候会读错第一列。
- 能把文本转换成有类型的案例，区分数值 0、没有计时、回答失败和没有执行。
- 能找出缺行、重复、分组错误、混用版本，并用自动化测试证明校验生效。
- 能从空目录构建一个单文件命令行程序，说明导入成功、回答通过率与追踪完整度的区别。

**范围和前置条件**　会新建文件和打开终端即可。无需启动第 12 章应用、安装 Node.js、PostgreSQL 或注册模型服务。这里复查历史记录，不会再次执行留出题。看过答案的题今后只能用作已知练习。若你准备首次独立做第 12 章，请先[完成那次验收](../第12章/README.md#d79)，本页含答案。

| 课时 | 学习内容 | 当天能交付什么 |
|---|---|---|
| [第 85 天](#d85) · 60 分钟 | 解释器、路径、环境 | 从新目录启动指定 Python |
| [第 86 天](#d86) · 60 分钟 | CSV、字典与编码 | 从 50 条记录中抽查 4 条 |
| [第 87 天](#d87) · 60 分钟 | 类型、转换、异常 | 区分 0、未测和非法耗时 |
| [第 88 天](#d88) · 60 分钟 | 集合、计数、分组 | 找到重复和缺失的编号 |
| [第 89 天](#d89) · 60 分钟 | 命令行、退出码、JSON | 生成一份不会覆盖旧文件的报告 |
| [第 90 天](#d90) · 210 分钟 | 破坏数据、定位错误、回归 | 10 项测试，独立解释一次失败 |
| [第 91 天](#d91) · 150 分钟 | 检查、构建、复盘 | 可分发的 `.pyz` 文件和报告 |

## 先看最终目录

~~~text
opsmind-13/
├── data/
│   └── cases50.csv         历史输入，本章给出 19 列、50 条完整数据
├── src/
│   ├── reader13.py         从文本到字典
│   ├── audit13.py          从字典到校验通过的案例，再到统计结果
│   └── __main__.py         处理参数和文件
├── test_audit.py           自动化测试
├── .venv/                  本机生成，不分发
├── report.json             第 89 天生成
├── broken.csv              第 90 天生成的错误样本
├── packaged.json           第 91 天生成，供对比
└── opsmind-eval.pyz        第 91 天生成，运行仍需 Python
~~~

如果手里已有[对照工程](./opsmind-chapter-13.zip)，解压后打开包含 `src` 和 `data` 的目录，不要重复新建工程或覆盖输入文件。所有路径以实际解压位置为准。其余读者从空目录开始。

<a id="d85"></a>

## 第 85 天｜让终端和编辑器使用同一个 Python

**目标和准备**　用 20 分钟安装工具，20 分钟建目录和隔离环境，20 分钟认识解释器。用个人电脑的普通用户终端。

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
$root = 'D:\Projects\opsmind-13'
if (Test-Path -LiteralPath $root) { throw '请先检查原目录' }
New-Item -ItemType Directory -Path $root -ErrorAction Stop
Set-Location -LiteralPath $root
Get-Location
~~~

macOS zsh，任意目录

~~~zsh
python3.14 --version
mkdir -p ~/Projects
mkdir ~/Projects/opsmind-13 && cd ~/Projects/opsmind-13 && pwd
~~~

若提示目录已存在，先查看其中内容。已有本章工程就打开它，新练习另取一个空目录。不要接着在意外的工作目录执行命令。

4. 打开 VS Code → “文件” → “打开文件夹”，选 `D:\Projects\opsmind-13` 或 `~/Projects/opsmind-13`。点“终端” → “新建终端”，确认当前目录末尾是 `opsmind-13`。下面的命令为这个项目创建独立解释器。`--without-pip` 适用于本章，因为所有模块随 Python 安装。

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
6. 先跑一个十秒实验。`type` 能告诉你读入的值在内存里是什么类型。来自 CSV 的 6 与数值 6 做加法时行为不同。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "print('6'+'6'); print(int('6')+int('6'))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "print('6'+'6'); print(int('6')+int('6'))"
~~~

预期先看到 `66`，再看到 `12`。前者拼接两段文字，后者把它们转换成整数再相加。下一课会对时间列使用相同的转换。

**当天验收**　关闭终端重新打开，仍能用本地解释器运行上面的实验，并说明 `-c` 让 Python 直接执行一段字符串。

<a id="d86"></a>

## 第 86 天｜读取第一份真实归档

**目标和准备**　昨天的解释器可用。先花 10 分钟猜结果，再用 30 分钟写文件和预览，最后 20 分钟看原始记录。先把下面四行当作测试题，遮住最后一列自己预测。

| 编号 | 关注点 | 预期 |
|---|---|---|
| Q01 | 回答通过，时间是“未单计” | 能读入，耗时未知 |
| Q41 | 没有候选，也没有引用 | 回答失败，耗时 6 ms |
| Q48 | 两个候选且带引用 | 回答失败，耗时 2 ms |
| Q50 | 已退出的会话再次尝试确认 | 操作被拒符合预期，耗时 4376 ms |

### 第一步 · 保存输入文件

把下面折叠区域的代码框内容完整复制一次，第一行是表头。不要复制围栏或 Markdown 标题。不要先用 Excel 打开再另存，避免它自动转换字段。已有原始文件时，也可以直接将第 12 章的 `opsmind-chapter-12-eval.csv` 复制为 `data/cases50.csv`。

<details>
<summary>展开完整 CSV，包含表头和 Q01 至 Q50</summary>

Windows 路径为 `D:\Projects\opsmind-13\data\cases50.csv`，macOS 路径为 `~/Projects/opsmind-13/data/cases50.csv`。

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

</details>

### 第二步 · 写一个只负责读取的模块

在 `src` 中新建 `reader13.py`。第一次阅读时先找 `preview`，它接收一条路径，调用 `read_rows`，遍历列表，只输出指定的四个编号。

Windows 路径为 `D:\Projects\opsmind-13\src\reader13.py`，macOS 路径为 `~/Projects/opsmind-13/src/reader13.py`。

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

### 第三步 · 运行预览

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src/reader13.py
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src/reader13.py
~~~

~~~text
读到 50 条记录，19 列
Q01 通过 A01 A01 未单计
Q41 失败 无 无 6
Q48 失败 A03/A04 A03 2
Q50 通过 不适用 不适用 4376
~~~

**从 Vue 经验理解这段程序**

| Python 表达式 | 对应的经验 | 这里为什么要用 |
|---|---|---|
| `type Row = dict[str, str]` | TypeScript 的 `Record<string, string>` | 接收 CSV 原始文字，先不猜数值类型 |
| `list[Row]` | `Row[]` | 50 条都保留，重复数据也保留到校验阶段 |
| `with path.open(...) as stream` | 用 `try/finally` 管理资源 | 即使抛出异常，文件也会正常关闭 |
| `next(reader, [])` | 读取迭代器的第一项 | 空文件返回空列表，由表头检查统一报错 |
| `dict(zip(FIELDS, cells, strict=True))` | 用字段名和值逐项建立对象 | 不让长度错误被静默截断 |
| `if __name__ == "__main__"` | 直接运行和导入模块的区别 | 第 89 天导入读取函数时不会打印预览 |

**为什么不能用逗号切开一行**　如果输入里含有英文逗号、引号或者换行，一条记录可能占多个物理行。`csv.reader` 负责识别引号，`newline=""` 让 CSV 模块自行处理换行。`reader.line_num` 表示目前读到的物理行号，报错时用它定位文件，业务上则始终依靠 Q 编号。

**为什么要用 utf-8-sig**　原版文件开头有 UTF-8 字节顺序标记。直接用 utf-8 解码可能让第一列多出一个不可见字符。手工复制到 VS Code 后标记可能消失，这个编码对两种文件都能正确读取。运行下面的命令看看自己的文件属于哪一种。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "from pathlib import Path; from codecs import BOM_UTF8; print(Path('data/cases50.csv').read_bytes().startswith(BOM_UTF8))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "from pathlib import Path; from codecs import BOM_UTF8; print(Path('data/cases50.csv').read_bytes().startswith(BOM_UTF8))"
~~~

有标记时显示 `True`，没有时显示 `False`。两者都应能打印同样的四条记录。

**当天验收**　看到 50 条、19 列。能说明 Q48 的引用 A03 只讲了运维复核，没有回答“表单编号”。本次先保留历史状态，不在读取环节修改答案。

<a id="d87"></a>

## 第 87 天｜把字符串转换成有意义的类型

**目标和准备**　预览已经通过。先花 15 分钟区分 0 和未知，再用 30 分钟录入统计模块，最后 15 分钟验证转换函数。今天只要求理解 `Case` 和 `parse_ms`，后面的校验函数明天逐段练习。一次保存这个文件的最终版本。

Windows 路径为 `D:\Projects\opsmind-13\src\audit13.py`，macOS 路径为 `~/Projects/opsmind-13/src/audit13.py`。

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

`@dataclass(frozen=True)` 根据字段生成构造方法，并阻止常规字段重新赋值。它不会自动检查你传的值是否符合注解。`int | None` 明确表达“整数或未知”。`None` 转成 JSON 后会变成 `null`，后续画图时要保留缺口。

先跑转换函数。这里用 `sys.path.insert` 临时告诉解释器从哪个目录导入模块，它只影响这一次进程。运行整个 `src` 目录时无需手动设置。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from audit13 import parse_ms; print([parse_ms(x) for x in ['0','6','未单计','未测']])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from audit13 import parse_ms; print([parse_ms(x) for x in ['0','6','未单计','未测']])"
~~~

预期输出为 `[0, 6, None, None]`。不能用 `if elapsed_ms` 来判断有没有耗时，因为 0 和 None 都会被判为假。程序使用 `is None`。再故意输入负数，观察调用栈最下面一行。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from audit13 import parse_ms; print(parse_ms('-1'))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from audit13 import parse_ms; print(parse_ms('-1'))"
~~~

这一步**预期报错**。应看到 `ValueError: 毫秒应为非负整数、未单计或未测`。`raise` 类似 JavaScript 的 `throw`，表示当前值不能被当成合法数据。之后的批量校验会捕获它并补上编号，方便查到原始输入。

**当天验收**　自己把命令中的字符串改为 `'3ms'`、`'1.5'`、`'0'`，前两个报错，第三个得到整数 0。能够解释把没计时的 40 题填成零为何会拉低平均耗时。

<a id="d88"></a>

## 第 88 天｜为什么恰好 50 条仍可能少一道题

**目标和准备**　打开 `audit13.py`，今天不新增文件。用 20 分钟手算编号，20 分钟跑缺行实验，20 分钟核对分组。

### 第一步 · 手算一个三行例子

期望名单是 Q01、Q02、Q03，实际收到 Q01、Q01、Q03。直接构造以编号为键的字典，第二个 Q01 就会覆盖第一个。现在把两次出现都保留下来，用 `Counter` 记录次数，再计算期望集合和实际编号的差集。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "from collections import Counter; seen=Counter(['Q01','Q01','Q03']); print(sorted({'Q01','Q02','Q03'}-seen.keys())); print(seen['Q01'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "from collections import Counter; seen=Counter(['Q01','Q01','Q03']); print(sorted({'Q01','Q02','Q03'}-seen.keys())); print(seen['Q01'])"
~~~

结果应为 `['Q02']` 和 `2`。回到代码，`range(1, 51)` 不含右端点 51。格式 `02d` 向左补零到两位，得到 Q01 至 Q50。`counts.keys()` 用于比较出现过哪些编号，遍历 `counts.items()` 才能查看出现次数。

### 第二步 · 阅读 validate 的顺序

1. 先找缺失、未知和重复编号，记录到 `errors`。一份文件可能同时有多种错误。
2. 再检查全部版本号。只允许一个符合格式的版本。它能发现混用版本，无法证明一份文件未经改动。复核来源时另与第 12 章报告里的版本核对。
3. 根据原题清单检查集合及类别。Q01 至 Q40 是调试集，Q41 至 Q50 是原留出集。`MISSING_EVIDENCE` 列出资料缺失或冲突的题号，Q31 至 Q39 和 Q50 是异常题。分组来自题目设计，与答对答错无关。
4. 状态为“通过”时原因也应为“通过”。失败和未测保留各自的原因。只接受标明真实模型未测的这批归档。结构错误、空单元格在读取阶段立即停止，已经读成功的行才会进入批量检查。
5. 任何校验错误都会阻止生成结果。若数据本身合格，历史回答可以包含失败，`score` 让所有案例都留在分母里。

### 第三步 · 调用统计函数

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from audit13 import summarize; print(summarize(read_rows(Path('data/cases50.csv')))['分组通过'])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; from audit13 import summarize; print(summarize(read_rows(Path('data/cases50.csv')))['分组通过'])"
~~~

~~~text
{'调试': '40/40', '留出': '5/10', '有依据': '26/30', '缺失或冲突': '9/10', '异常': '10/10'}
~~~

把前两组相加是 45/50，后三组相加也是 45/50。两套分类从不同角度描述同一批记录。把五组全部相加会把每条记录算两遍。

**当天验收**　用纸笔解释为什么只查行数会漏掉重复编号。找出保留未测案例的那行代码，并说明为什么不能只汇总成功响应。

<a id="d89"></a>

## 第 89 天｜给校验器加一个命令行入口

**目标和准备**　前两份源码已经保存。用 25 分钟写入口，15 分钟跑报告，20 分钟对照历史记录。文件名前后各有两个下划线，Python 直接执行 `src` 目录时会寻找它。

Windows 路径为 `D:\Projects\opsmind-13\src\__main__.py`，macOS 路径为 `~/Projects/opsmind-13/src/__main__.py`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

`argparse` 负责把命令里的路径转换为 `Path`。`--out` 可选，不传时只输出摘要。`open("x")` 仅在目标不存在时创建文件。前面先完成读取和统计，因此校验失败时不会写出貌似成功的新报告。写入途中如果系统出错，仍可能留下不完整文件，需先检查再换名重跑。

### 第一步 · 只读预览，确认字段

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src data/cases50.csv
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src data/cases50.csv
~~~

~~~text
工程版本：acf72b1902ed36b7b87acf84873fc9c8c86b39ff70137380d52c9ba3b816d277
来源：第 12 章模拟评测归档
有效编号：50
历史通过：45/50
分组通过：{'调试': '40/40', '留出': '5/10', '有依据': '26/30', '缺失或冲突': '9/10', '异常': '10/10'}
失败：['Q41', 'Q42', 'Q43', 'Q44', 'Q48']
未测：[]
有逐题耗时：10
完整追踪：0/50
追踪说明：归档表头中没有运行编号，所有行均缺此字段
~~~

### 第二步 · 生成 JSON 并核对结果

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B src data/cases50.csv --out report.json
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B src data/cases50.csv --out report.json
echo $?
~~~

首次应在摘要最后显示 `已保存：report.json`，退出码为 0。在 VS Code 资源管理器点 `report.json`，按 `Ctrl + F` 或 `Command + F` 搜索 `"Q41"`。第一个匹配在失败清单中，接着查看 `明细` 中对应的对象。你也可以直接让 Python 帮你选出那四条。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; result=json.loads(Path('report.json').read_bytes()); print(*[(c['code'],c['status'],c['elapsed_ms']) for c in result['明细'] if c['code'] in {'Q01','Q41','Q48','Q50'}])"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import json; from pathlib import Path; result=json.loads(Path('report.json').read_bytes()); print(*[(c['code'],c['status'],c['elapsed_ms']) for c in result['明细'] if c['code'] in {'Q01','Q41','Q48','Q50'}])"
~~~

~~~text
('Q01', '通过', None) ('Q41', '失败', 6) ('Q48', '失败', 2) ('Q50', '通过', 4376)
~~~

| 指标 | 这次结果 | 能告诉我们什么 |
|---|---|---|
| 有效编号 | 50/50 | 19 列结构、编号、分组、版本格式与指定字段检查通过，不代表内容全部正确 |
| 历史通过 | 45/50 | 当时的模拟评测成绩，没有再次请求模型 |
| 有逐题耗时 | 10/50 | Q01 至 Q40 缺少逐题时间，保留为 `null` |
| 完整追踪 | 0/50 | 这份历史表没有运行编号，所有行都缺少至少一个必要字段 |

**回答开头的问题**　不能用这份表判断失败是否普遍更慢。40 个调试案例全部缺少时间。Q50 又是在验证退出后的确认请求，和问答检索步骤不同。工程版本描述运行的是哪份代码，一份代码能执行许多次。用它冒充本次运行的唯一编号会掩盖不同批次之间的差别。

本章的完整追踪计算只针对这套严格的 19 列旧格式。用 `row.get` 读不到运行编号，所以 50 条都不具备完整追踪的必要条件。不要为了让数字好看给旧表临时加一列，程序也会拒绝这个改动。下一章才会记录新运行的起止和编号。JSON 只保存摘要与定位用的明细，完整输入、引用和回答仍保存在原 CSV，按工程版本和编号回查。

**当天验收**　再次执行生成命令，预期显示“报告已存在，请换一个新文件名”，退出码为 2。原报告保持不变。没有指定 `--out` 时可以多次预览。退出码 0 表示归档导入成功，第 12 章未通过验收的结论维持不变。

<a id="d90"></a>

## 第 90 天｜主动制造数据问题，再用测试守住规则

**目标和准备**　保留原 CSV 和昨天的 JSON。用 45 分钟复现一次重复记录，90 分钟写测试，45 分钟逐项检查，30 分钟尝试修改测试样本。

### 第一步 · 生成一份恰好 50 行的错误样本

下面的命令只在内存中把最后一条换成第一条，再创建新文件 `broken.csv`。先运行一次即可。已有同名文件时检查它的来源，切勿用它覆盖 `data/cases50.csv`。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; import csv; from reader13 import FIELDS; rows=read_rows(Path('data/cases50.csv')); rows[-1]=rows[0].copy(); f=open('broken.csv','x',encoding='utf-8-sig',newline=''); w=csv.DictWriter(f,fieldnames=FIELDS); w.writeheader(); w.writerows(rows); f.close()"
.\.venv\Scripts\python.exe -B src broken.csv
$LASTEXITCODE
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from reader13 import read_rows; import csv; from reader13 import FIELDS; rows=read_rows(Path('data/cases50.csv')); rows[-1]=rows[0].copy(); f=open('broken.csv','x',encoding='utf-8-sig',newline=''); w=csv.DictWriter(f,fieldnames=FIELDS); w.writeheader(); w.writerows(rows); f.close()"
./.venv/bin/python -B src broken.csv
echo $?
~~~

应看到两条信息同时出现，顺序如下。最后一行是退出码。

~~~text
检查失败：缺少 Q50
重复 Q01 共 2 次
2
~~~

再运行第 89 天的只读预览，确认原文件仍显示有效编号 50。临时实验只改变了样本，读取器和评分标准都保持不变。

### 第二步 · 用标准库 unittest 把实验固定下来

在项目根目录创建 `test_audit.py`，与 `src` 平级。`setUp` 在每个测试开始前重新读取数据，每次修改只对当前测试生效。`TemporaryDirectory` 用于自动隔离临时文件。`subprocess.run` 让测试能像实际用户一样启动程序并读取退出码。

Windows 路径为 `D:\Projects\opsmind-13\test_audit.py`，macOS 路径为 `~/Projects/opsmind-13/test_audit.py`。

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

### 第三步 · 单项测试和全量测试

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_audit.Archive.test_duplicate_and_missing
.\.venv\Scripts\python.exe -B -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_audit.Archive.test_duplicate_and_missing
./.venv/bin/python -B -m unittest -v
~~~

第一条命令只执行重复与缺失实验，预期 `Ran 1 test` 和 `OK`。第二条执行全部 10 项测试，最后显示 `Ran 10 tests` 与 `OK`，运行耗时因机器而异。

| 测试 | 可以抓到的错误 |
|---|---|
| `test_time_type` | 把未测当成 0，或者接受负数和单位后缀 |
| `test_archive_types` | CSV 读入的值或转换后的对象类型和预期不符 |
| `test_results` | 改动代码后历史成绩、失败名单或缺失时间被改写 |
| `test_unordered` | 换一下文件排序就得到不同结果 |
| `test_duplicate_and_missing` | 只检查行数，遗漏重复和缺号 |
| `test_bad_fields` | 混用版本、分组错位、未识别的状态和非法时间 |
| `test_unmeasured_stays_in_total` | 将未测从分母删掉，导致通过率虚高 |
| `test_bom_quotes_and_newlines` | 读错带引号、逗号、换行或 BOM 的文件 |
| `test_invalid_csv` | 接受空值、错表头、长短行或不闭合的引号 |
| `test_cli_protects_files` | 重跑时覆盖旧报告，或者输入文件不存在也创建结果 |

### 第四步 · 验证测试真的能发现问题

在 `test_results` 中把第一条历史成绩断言的 `"45/50"` 暂时改为 `"46/50"`，只改测试并保存。运行下面的命令。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m unittest -v test_audit.Archive.test_results
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m unittest -v test_audit.Archive.test_results
~~~

应看到 `AssertionError`，实际值为 `45/50`，预期值为 `46/50`。在编辑器撤销刚才的一次修改，保存后重跑同一条命令，应回到 `OK`。如果一直通过，先确认终端目录、运行的测试名和文件是否保存。

**当天验收**　能解释为什么 Q41 回答失败时自动化测试仍能通过。它正在检查归档是否忠实反映原始记录。恢复测试后所有断言都应通过。

<a id="d91"></a>

## 第 91 天｜检查、打包与交付

**目标和准备**　测试已经恢复。用 45 分钟检查代码，45 分钟打包并对比输出，30 分钟重新演示四个案例，最后 30 分钟写复盘。只打包 `src` 下的三个源码文件，输入由使用者显式指定。

### 第一步 · 运行检查

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -m tabnanny src test_audit.py
.\.venv\Scripts\python.exe -B -W error -m unittest -v test_audit.Types
.\.venv\Scripts\python.exe -B -W error -m unittest -v
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -m tabnanny src test_audit.py
./.venv/bin/python -B -W error -m unittest -v test_audit.Types
./.venv/bin/python -B -W error -m unittest -v
~~~

- `tabnanny` 检查容易产生歧义的缩进，正常时无输出。`-W error` 把编译时发现的警告视为错误。
- `Types` 对 50 条记录和特殊输入做运行时类型检查，预期 2 项通过。Python 的注解在运行时不会自动替你校验数据。这里的检查覆盖实际输入和已写入测试的边界，无法发现所有未经执行的类型错误。
- 全部测试应再次为 10 项通过。若有失败，先修复再打包。

### 第二步 · 构建单文件程序

在左侧展开 `src`，确认三个 `.py` 文件齐全。以下命令在项目根目录生成 `opsmind-eval.pyz`，若重建会更新同名构建产物。打包时用 `filter` 只选三个指定路径，即便目录中已有 `__pycache__`，也不会把缓存或临时文件打进程序。

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'__main__.py','reader13.py','audit13.py'})"
.\.venv\Scripts\python.exe -B -m zipfile -l opsmind-eval.pyz
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B -c "import zipapp; zipapp.create_archive('src','opsmind-eval.pyz',filter=lambda p: p.as_posix() in {'__main__.py','reader13.py','audit13.py'})"
./.venv/bin/python -B -m zipfile -l opsmind-eval.pyz
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv
~~~

清单里应当只有 `__main__.py`、`audit13.py`、`reader13.py`。程序输出和第 89 天只读预览相同。将它和 `data/cases50.csv` 交给另一位已安装 Python 3.14.3 的读者即可运行。不要分发自己的 `.venv`。

### 第三步 · 让机器比较两次输出

Windows PowerShell，项目根目录

~~~powershell
.\.venv\Scripts\python.exe -B opsmind-eval.pyz data/cases50.csv --out packaged.json
.\.venv\Scripts\python.exe -B -c "import json; from pathlib import Path; print(json.loads(Path('report.json').read_bytes()) == json.loads(Path('packaged.json').read_bytes()))"
~~~

macOS zsh，项目根目录

~~~zsh
./.venv/bin/python -B opsmind-eval.pyz data/cases50.csv --out packaged.json
./.venv/bin/python -B -c "import json; from pathlib import Path; print(json.loads(Path('report.json').read_bytes()) == json.loads(Path('packaged.json').read_bytes()))"
~~~

预期输出 `True`。只要同一归档的明细、缺失耗时或失败名单发生变化，都要回到源码找原因。若报告文件名已经用过，指定一个新的名字并同时修改对比命令。

### 第四步 · 实际复盘

打开 `report.json`，在“失败”清单里找到 Q41、Q42、Q43、Q44、Q48，再回到 CSV 查看各自的候选、引用和实际回答。试着把现象和下一步需要的证据分开写。

| 现象 | 下一次评测需要保留什么 |
|---|---|
| Q41 和 Q42 没有候选 | 记录查询文字、检索设置和候选排序，以便判断为什么查不到 |
| Q43 有候选但选错段落 | 同时保留期望段落和模型实际看到的段落 |
| Q44 在已有相关资料时仍拒答 | 记录进入拒答分支的条件 |
| Q48 引用 A03 但没有回答表单编号 | 同时核对“有引用”和“引用能回答问题” |

用下面三句话向别人解释本周进展。

> 我用 Python 复查了上周的 50 条归档，五个历史失败都能按编号定位。40 条记录没有逐题计时，所有记录都缺少运行编号，当前无法完成全量耗时比较。下一步先对已知练习记录一次新运行的起止时间、结果和错误，保留原始归档。

## 常见报错与排查

| 看到的现象 | 排查动作 | 恢复标志 |
|---|---|---|
| `py` 或 `python3.14` 找不到 | 回到第 85 天检查安装版本、系统架构和 Launcher，安装后重开终端 | 版本命令打印 3.14.3 |
| `SyntaxError` 指向 `type Row` | 检查是否误用系统旧 Python。运行第 85 天的解释器检查 | 解释器路径在本项目的 `.venv` 下 |
| 找不到 `data/cases50.csv` | VS Code 打开包含 `data` 和 `src` 的工程根目录，新建终端，确认文件没有被保存成 `.csv.txt` | 预览为 50 条、19 列 |
| 表头不匹配或 `UnicodeDecodeError` | 检查复制时是否带入代码围栏，确认用 UTF-8 保存。表头要按原有顺序排列 | 第一列正确读作“编号” |
| `ModuleNotFoundError` 或提示找不到 `__main__` | 检查三个源码文件名，直接执行 `src`，导入实验保留 `sys.path.insert` | 只读预览成功 |
| 看到两次 Q01 和缺少 Q50 | 检查当前使用的是 `broken.csv` 还是原文件 | 错误样本返回 2，原数据返回 0 |
| JSON 无法打开或提示已存在 | 核实目录权限和磁盘空间，用新文件名重新生成并对比。保留原报告 | 新报告可解析，旧报告保持原状 |
| `Ran 0 tests` | 查看终端是否在项目根目录，检查 `test_audit.py` 的名字和扩展名 | 命令能找到 10 项测试 |

## 本章小结和检查清单

- [ ] 能只用本页重新创建四个 Python 文件和一份原始 CSV。
- [ ] 能解释“未单计”、0、失败和未测的区别。
- [ ] 能找到重复编号，同时报告缺号，验证错误样本未覆盖历史文件。
- [ ] 能从 50 条输入得到 45 条历史通过、10 条有耗时、0 条完整追踪。
- [ ] 能通过 10 项测试，构建 `.pyz`，并验证两个 JSON 结果一致。

[完整工程 ZIP](./opsmind-chapter-13.zip) · [参考 JSON](./opsmind-chapter-13-report.json) · [回到第 12 章](../第12章/README.md) · [教程目录](../README.md)

**继续下一章的确认点**　完成清单后进入[第 14 章](../第14章/README.md)。下一章用 Q01、Q41、Q48、Q50 做已知样本，给每次运行分配编号，分别记录开始、结束、耗时与执行异常。
