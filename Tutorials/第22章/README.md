# 第 22 章｜一道题请求了三次，评测分母该加几？

> 第二阶段 · 6 月第 2 周 · 第 148 至 154 天 · 11 小时。首次安装和录入沿用文件可另留时间。Python 3.14.3 标准库，离线运行，仅在本机收发 HTTP 请求。

你把 18 道样本交给评测程序，回来一看，日志有 24 行。值班同事说有四次请求超时，汇总表却只列出三条未测。更奇怪的是，有一条明明返回了 HTTP 200，却没有计入通过。

先看一小段按时间排列的记录。假如只允许回答“通过”或“失败”，你会怎样评价这三道样本？

~~~text
C01-A   第 1 次超时  → 等 50 毫秒 → 第 2 次收到“正确引用”
C04-A   第 1 次超时  → 等 50 毫秒 → 第 2 次超时 → 等 100 毫秒 → 第 3 次超时
C06-A   第 1 次收到“检查误拒”
~~~

到第 154 天，你要用自己的运行记录说明哪些结果可以评分、哪些需要补测，以及多给一次尝试机会值不值得。

[上一章](../第21章/README.md) · [完整工程 ZIP](./opsmind-chapter-22.zip) · [四组实验对照表](./opsmind-chapter-22-comparison.csv) · [源码版与打包版实测日志](./opsmind-chapter-22-runs.zip) · [教程目录](../README.md)

## 本章目标与范围

| 课时 | 怎么练 | 验收结果 |
|---|---|---|
| [第 148 天](#d148) · 60 分钟 | 重算 guard 基线，区分样本与请求 | 写出 18、13、5 各自的含义 |
| [第 149 天](#d149) · 60 分钟 | 启动本地 HTTP 服务，亲自触发超时 | 区分连接等待、状态码和内容错误 |
| [第 150 天](#d150) · 60 分钟 | 写有限重试，记录每次决定 | 画出最后一次超时后如何停止 |
| [第 151 天](#d151) · 60 分钟 | 执行无故障、一次、两次和三次上限实验 | 解释哪几个样本恢复了 |
| [第 152 天](#d152) · 60 分钟 | 用原始日志重算覆盖率和已测通过率 | 核对 24 行如何归并为 18 行 |
| [第 153 天](#d153) · 210 分钟 | 模拟日志截断、结果错配和等待中断 | 新增 17 项测试，全量 125 项通过 |
| [第 154 天](#d154) · 150 分钟 | 打包、离线复查、提出重试预算 | 解释为何两份 CSV 可以相同，耗时却不同 |

**练习边界**。沿用上一章的 9 对合成题。先在本地计算 `guard` 配置的 18 个判定，再通过临时 HTTP 服务逐个读取判定结果。故障发生在读取结果时。我们能精确控制哪次请求变慢，也知道返回值应该是什么。没有向真实模型发请求，没有密钥或费用。本章只对这种只读操作自动重试。真实写入若响应丢失，服务端可能已经完成操作，需另行核实状态和防重复机制。

### 三条起步路线

1. **独立学习**。本页提供全部 37 个文件。第 148 天先保存折叠区的 32 个文件和完整入口，然后按天写 4 个新文件。文本使用 UTF-8。只复制代码块内部内容。
2. **沿用第 21 章**。新建 `opsmind-22`。复制 `data` 三份 CSV、`src` 顶层 Python 文件及根目录九份测试。替换 `src/__main__.py`，新增 `src/service22.py`、`src/policy22.py`、`src/retry22.py` 和 `test_retry.py`。不必复制旧库、旧归档、虚拟环境或报告。保留旧工程，跳过折叠区。
3. **直接运行**。解压完整工程，进入能看到 `src` 和 `data` 的目录。建好虚拟环境后，可以直接跳到[四组实验](#d151)。实测包解到项目以外，避免重用输出目录。

~~~text
opsmind-22/
├── data/                   cases50.csv、dev.csv、challenge.csv
├── src/                    24 个 Python 文件，含入口
├── test_*.py               10 份测试
├── .venv/                  以下为运行时产生
├── runs/
│   ├── clean/              无注入故障
│   ├── one/                混合故障，每题至多一次
│   ├── two/                混合故障，每题至多两次
│   └── three/              混合故障，每题至多三次
│       ├── plan.json       这次按什么条件运行
│       ├── attempts.jsonl  一次请求一行
│       ├── results.csv     一道样本一行
│       └── summary.json    一轮运行一份
└── opsmind-eval.pyz        打包后生成
~~~

<a id="d148"></a>
## 第 148 天｜先确定分母，再加故障

### 15 分钟 · 确认解释器和沿用模块

用编辑器和终端即可。安装 [CPython 3.14.3](https://www.python.org/downloads/release/python-3143/)，Windows 选择与本机匹配的安装程序并安装启动器，macOS 可用对应安装包。沿用模块含 `type Row = ...` 等语法，Python 3.11 会在入口处报语法错误。数据库随 Python 的 sqlite3 模块使用，无需安装数据库服务、驱动或第三方包。

**Windows PowerShell**。新建工程时执行第一组。解压或已建好目录的读者在工程根目录打开终端，从第二组开始。

~~~powershell
New-Item -ItemType Directory -Path "$HOME\Projects\opsmind-22" -Force
Set-Location "$HOME\Projects\opsmind-22"
New-Item -ItemType Directory -Path data,src
~~~

~~~powershell
py -3.14 --version
py -3.14 -m venv .venv
$env:PYTHONUTF8 = '1'
function Invoke-OpsPython { & .\.venv\Scripts\python.exe -B @args }
Invoke-OpsPython -c "import sqlite3,sys; print(sys.executable, sys.version, sqlite3.sqlite_version)"
~~~

**macOS，zsh**。已有工程时同样跳过第一组。

~~~bash
mkdir -p ~/Projects/opsmind-22/{data,src}
cd ~/Projects/opsmind-22
~~~

~~~bash
python3.14 --version
python3.14 -m venv .venv
export PYTHONUTF8=1
function Invoke-OpsPython() { ./.venv/bin/python -B "$@"; }
Invoke-OpsPython -c "import sqlite3,sys; print(sys.executable, sys.version, sqlite3.sqlite_version)"
~~~

后文使用相同的 `Invoke-OpsPython` 命令。这是当前终端里的临时函数，负责调用项目解释器并传递参数。重开终端时回到项目根目录，重新执行环境变量和函数定义两行即可。看到解释器位于 `.venv`、版本为 3.14.3 并打印 SQLite 版本后继续。实测 SQLite 为 3.50.4。



### 15 分钟 · 保存入口并核对目录

<details>
<summary>独立跟做请展开。包含 3 份 CSV、20 份模块和 9 份测试，路径相对于 opsmind-22</summary>

### `data/cases50.csv`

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

### `data/challenge.csv`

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

### `data/dev.csv`

~~~csv
编号,问题,充分原文,不足原文
D01,时钟偏差最多几秒？,时钟偏差上限为 4 秒。,设备每 4 秒上报一次。
D02,复核签字用哪张表？,复核签字表单编号为 F-02。,巡检表单编号为 F-02。
D03,交接要记哪两类编号？,交接时登记设备编号和告警编号。,交接时登记设备编号。
~~~

### `src/aliases19.py`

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

### `src/audit13.py`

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

### `src/batch15.py`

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

### `src/catalog15.py`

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

### `src/compare16.py`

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

### `src/evidence18.py`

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

### `src/exercise14.py`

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

### `src/flow20.py`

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

### `src/ledger21.py`

~~~python
import argparse
import csv
import sqlite3
import sys
from pathlib import Path

from query21 import read
from search20 import MODES
from store21 import ingest


def ledger_cli(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="导入或复查一轮流程评测")
    parser.add_argument("db", type=Path, help="SQLite 文件")
    actions = parser.add_subparsers(dest="action", required=True)
    add = actions.add_parser("add")
    add.add_argument("name")
    add.add_argument("mode", choices=list(MODES))
    add.add_argument("source", type=Path)
    add.add_argument("report", type=Path)
    for action, names in {
        "totals": (), "failures": ("name",), "diff": ("before", "after"),
        "history": ("code",), "detail": ("name", "code", "expected"),
    }.items():
        command = actions.add_parser(action)
        for name in names:
            command.add_argument(name)
        command.add_argument("--out", type=Path)
        command.set_defaults(fields=names)
    args = parser.parse_args(argv)
    try:
        if args.action == "add":
            n = ingest(args.db, args.name, args.mode, args.source, args.report)
            print(f"{args.name} {args.mode}：已写入 {n} 条")
        else:
            fields = [getattr(args, field) for field in args.fields]
            headers, rows = read(args.db, args.action, fields)
            if args.out:
                with args.out.open("x", encoding="utf-8-sig", newline="") as stream:
                    writer = csv.writer(stream, lineterminator="\n")
                    writer.writerow(headers)
                    writer.writerows(rows)
            print(*headers, sep=" | ")
            for row in rows:
                print(*("—" if x is None else x for x in row), sep=" | ")
    except (OSError, sqlite3.Error, ValueError, csv.Error) as exc:
        print(f"评测台账失败：{exc}", file=sys.stderr)
        return 2
    return 0
~~~

### `src/metrics17.py`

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

### `src/pairs19.py`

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

### `src/pipeline17.py`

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

### `src/policy16.py`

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

### `src/qa15.py`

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

### `src/query21.py`

~~~python
import json
import sqlite3
from contextlib import closing
from pathlib import Path

TOTALS = """
SELECT r.name AS 轮次, r.mode AS 配置, count(*) AS 条数,
       sum(s.ok) AS 通过, sum(1-s.ok) AS 失败,
       count(DISTINCT s.code) -
       count(DISTINCT CASE WHEN s.ok=0 THEN s.code END) AS 整对通过
FROM runs r JOIN scored s USING(seq)
GROUP BY r.seq, r.name, r.mode ORDER BY r.seq
"""

FAILURES = """
SELECT s.label AS 首处失败, count(*) AS 条数
FROM runs r JOIN scored s USING(seq)
WHERE r.name=? AND s.ok=0
GROUP BY s.label ORDER BY count(*) DESC, s.label
"""

DIFF = """
SELECT a.code AS 编号, a.expected AS 预期, a.label AS 之前, b.label AS 之后,
       CASE WHEN a.ok < b.ok THEN '修复'
            WHEN a.ok > b.ok THEN '退化'
            WHEN a.ok=1 THEN '持续通过'
            WHEN a.label=b.label THEN '同类失败'
            ELSE '失败转移' END AS 变化
FROM scored a JOIN scored b ON a.code=b.code AND a.expected=b.expected
WHERE a.seq=? AND b.seq=?
ORDER BY a.code, a.expected
"""

HISTORY = """
SELECT r.name AS 轮次, r.mode AS 配置, s.code AS 编号, s.expected AS 预期,
       s.position AS 排名, s.label AS 结果, s.ok AS 通过, r.dataset AS 题库指纹
FROM runs r JOIN scored s USING(seq)
WHERE s.code=? ORDER BY r.seq, s.expected
"""


def find(db: sqlite3.Connection, name: str) -> tuple:
    row = db.execute("SELECT seq,dataset FROM runs WHERE name=?", (name,)).fetchone()
    if row is None:
        raise ValueError(f"轮次不存在：{name}")
    return row


def compare(db: sqlite3.Connection, before: str, after: str) -> sqlite3.Cursor:
    first, left = find(db, before)
    second, right = find(db, after)
    if left != right:
        raise ValueError("题库不一致，不能直接比较")
    for seq in (first, second):
        if db.execute("SELECT count(*) FROM results WHERE seq=?", (seq,)).fetchone()[0] != 18:
            raise ValueError("轮次不完整")
    return db.execute(DIFF, (first, second))


def read(path: Path, action: str, args: list[str]) -> tuple[list[str], list[tuple]]:
    uri = path.resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as db:
        if action == "totals":
            cursor = db.execute(TOTALS)
        elif action == "failures":
            find(db, args[0])
            cursor = db.execute(FAILURES, args)
        elif action == "diff":
            cursor = compare(db, *args)
        elif action == "history":
            cursor = db.execute(HISTORY, args)
        elif action == "detail":
            seq, _ = find(db, args[0])
            row = db.execute(
                "SELECT question,body,detail FROM results WHERE seq=? AND code=? AND expected=?",
                (seq, *args[1:]),
            ).fetchone()
            if row is None:
                raise ValueError("找不到指定样本")
            return ["问题", "原文", "过程"], [(row[0], row[1], json.dumps(
                json.loads(row[2]), ensure_ascii=False, indent=2))]
        else:
            raise ValueError("未知查询")
        headers = [col[0] for col in cursor.description]
        rows = cursor.fetchall()
        if action == "history" and not rows:
            raise ValueError("题号不存在")
        return headers, rows
~~~

### `src/reader13.py`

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

### `src/report18.py`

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

### `src/runner14.py`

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

### `src/search20.py`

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

### `src/store21.py`

~~~python
"""只接收能由本地第 20 章流程逐字节复现的报告。"""
import hashlib
import json
import sqlite3
from contextlib import closing
from pathlib import Path

from flow20 import evaluate, render
from pairs19 import load_pairs

SCHEMA = """
CREATE TABLE IF NOT EXISTS runs (
    seq INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE CHECK(length(trim(name)) > 0),
    mode TEXT NOT NULL CHECK(mode IN ('base','expand','rank','guard')),
    config TEXT NOT NULL,
    dataset TEXT NOT NULL,
    report TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS results (
    seq INTEGER NOT NULL REFERENCES runs(seq),
    code TEXT NOT NULL CHECK(code GLOB 'C0[1-9]'),
    expected TEXT NOT NULL CHECK(expected IN ('回答','拒答')),
    question TEXT NOT NULL,
    body TEXT NOT NULL,
    label TEXT NOT NULL,
    position INTEGER CHECK(position BETWEEN 1 AND 4),
    detail TEXT NOT NULL,
    PRIMARY KEY(seq, code, expected)
);
CREATE VIEW IF NOT EXISTS scored AS
SELECT *, CASE WHEN (expected='回答' AND label='正确引用')
                 OR (expected='拒答' AND label IN ('空检索拒答','有候选拒答'))
               THEN 1 ELSE 0 END AS ok
FROM results;
"""


def compact(value: object) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def prepare(source: Path, report: Path, mode: str) -> tuple[tuple, list[tuple]]:
    rows = evaluate(load_pairs(source, "challenge"))
    raw = report.read_bytes()
    if raw != render(rows)["flow.json"]:
        raise ValueError("报告与本地重跑结果不同，请核对题库、程序和文件格式")
    data = json.loads(raw)
    config = data["configs"][mode]
    inputs = []
    values = []
    for item in data["items"]:
        sample = (item["code"], item["expected"], item["question"], item["body"])
        inputs.append(sample)
        result = item["modes"][mode]
        values.append((*sample, result["label"], result["position"], compact(result)))
    header = (mode, compact(config), digest(compact(inputs).encode()), digest(raw))
    return header, values


def write(db: sqlite3.Connection, name: str, header: tuple, values: list[tuple]) -> int:
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript(SCHEMA)
    with db:
        cursor = db.execute(
            "INSERT INTO runs(name,mode,config,dataset,report) VALUES(?,?,?,?,?)",
            (name, *header),
        )
        seq = cursor.lastrowid
        db.executemany(
            """INSERT INTO results(seq,code,expected,question,body,label,position,detail)
               VALUES(?,?,?,?,?,?,?,?)""",
            ((seq, *row) for row in values),
        )
        count = db.execute("SELECT count(*) FROM results WHERE seq=?", (seq,)).fetchone()[0]
        if count != 18:
            raise ValueError(f"需要 18 条记录，实际 {count} 条")
    return count


def ingest(path: Path, name: str, mode: str, source: Path, report: Path) -> int:
    header, values = prepare(source, report, mode)
    with closing(sqlite3.connect(path, autocommit=sqlite3.LEGACY_TRANSACTION_CONTROL)) as db:
        return write(db, name, header, values)
~~~

### `test_audit.py`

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

### `test_batch.py`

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

### `test_compare.py`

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

### `test_evidence.py`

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

### `test_flow.py`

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

### `test_ledger.py`

~~~python
import csv
import io
import json
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing, redirect_stderr, redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "challenge.csv"
sys.path.insert(0, str(ROOT / "src"))

from flow20 import evaluate, render
from ledger21 import ledger_cli
from pairs19 import load_pairs
from query21 import read
from store21 import ingest, prepare, write


class Ledger(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name)
        self.path = self.home / "台账 21.db"
        self.report = self.home / "flow.json"
        self.report.write_bytes(render(evaluate(load_pairs(DATA, "challenge")))["flow.json"])

    def add(self, name="R03", mode="rank"):
        return ingest(self.path, name, mode, DATA, self.report)

    def rows(self, action, *args):
        return read(self.path, action, list(args))[1]

    def test_four_modes(self):
        for n, mode in enumerate(("base", "expand", "rank", "guard"), 1):
            self.assertEqual(self.add(f"R0{n}", mode), 18)
        self.assertEqual([r[2:] for r in self.rows("totals")],
                         [(18, 7, 11, 0), (18, 5, 13, 0), (18, 10, 8, 1), (18, 13, 5, 4)])

    def test_failures(self):
        self.add("R04", "guard")
        self.assertEqual(self.rows("failures", "R04"), [("误放", 3), ("检查误拒", 2)])

    def test_both_sides(self):
        self.add()
        self.add("R04", "guard")
        rows = self.rows("diff", "R03", "R04")
        self.assertEqual(len(rows), 18)
        self.assertEqual([r[:2] for r in rows if r[-1] == "退化"], [("C06", "回答")])
        self.assertEqual([r[0] for r in rows if r[-1] == "修复"], ["C01", "C02", "C03", "C06"])

    def test_failed_twice(self):
        self.add("R01", "base")
        self.add("R02", "expand")
        rows = self.rows("diff", "R01", "R02")
        self.assertIn(("C07", "回答", "未召回", "排序靠后", "失败转移"), rows)

    def test_order_and_null(self):
        self.add("Z", "base")
        self.add("A", "rank")
        rows = self.rows("history", "C07")
        self.assertEqual([r[0] for r in rows], ["Z", "Z", "A", "A"])
        self.assertEqual([r[4] for r in rows], [None, None, 1, None])

    def test_detail(self):
        self.add("R04", "guard")
        question, body, detail = self.rows("detail", "R04", "C06", "回答")[0]
        self.assertIn("签字", question)
        trace = json.loads(detail)["trace"]
        self.assertEqual(trace["draft"]["text"], body)
        self.assertEqual(trace["review"]["decision"], "缺少所需事实")

    def test_repeat(self):
        self.add()
        self.add("again")
        self.assertEqual([r[2:] for r in self.rows("totals")], [(18, 10, 8, 1)] * 2)

    def test_duplicate_name(self):
        self.add()
        with self.assertRaises(sqlite3.IntegrityError):
            self.add("R03", "guard")
        self.assertEqual(self.rows("totals"), [("R03", "rank", 18, 10, 8, 1)])

    def test_transaction(self):
        header, rows = prepare(DATA, self.report, "rank")
        with closing(sqlite3.connect(self.path)) as db:
            for broken, error in [(rows[:-1], ValueError), (rows + rows[:1], sqlite3.IntegrityError)]:
                with self.assertRaises(error):
                    write(db, "bad", header, broken)
                for table in ("runs", "results"):
                    self.assertEqual(db.execute("SELECT count(*) FROM " + table).fetchone()[0], 0)
            self.assertEqual(write(db, "good", header, rows), 18)

    def test_foreign_key(self):
        header, rows = prepare(DATA, self.report, "rank")
        with closing(sqlite3.connect(self.path)) as db:
            write(db, "ok", header, rows)
            with self.assertRaises(sqlite3.IntegrityError), db:
                db.execute("INSERT INTO results VALUES(?,?,?,?,?,?,?,?)", (999, *rows[0]))

    def test_changed_report(self):
        self.report.write_bytes(self.report.read_bytes() + b" ")
        with self.assertRaisesRegex(ValueError, "重跑"):
            self.add()
        self.assertFalse(self.path.exists())

    def test_changed_dataset(self):
        self.add()
        other = self.home / "other.csv"
        text = DATA.read_text(encoding="utf-8-sig").replace("F-12", "F-13")
        other.write_text(text, encoding="utf-8")
        self.report.write_bytes(render(evaluate(load_pairs(other, "challenge")))["flow.json"])
        ingest(self.path, "new", "rank", other, self.report)
        with self.assertRaisesRegex(ValueError, "题库不一致"):
            self.rows("diff", "R03", "new")

    def test_missing_database(self):
        with self.assertRaises(sqlite3.OperationalError):
            self.rows("totals")
        self.assertFalse(self.path.exists())

    def test_missing_keys(self):
        self.add()
        for args in [("history", "C99"), ("diff", "R03", "absent"),
                     ("failures", "unknown"), ("detail", "R03", "C06", "错误")]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                self.rows(*args)

    def test_incomplete(self):
        self.add()
        self.add("R04", "guard")
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("DELETE FROM results WHERE seq=1 AND code='C01'")
        with self.assertRaisesRegex(ValueError, "不完整"):
            self.rows("diff", "R03", "R04")

    def test_export(self):
        self.add()
        out = self.home / "export.csv"
        args = [str(self.path), "totals", "--out", str(out)]
        with redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            self.assertEqual(ledger_cli(args), 0)
            self.assertEqual(ledger_cli(args), 2)
        with out.open(encoding="utf-8-sig", newline="") as stream:
            self.assertEqual(list(csv.reader(stream))[1], ["R03", "rank", "18", "10", "8", "1"])
~~~

### `test_pairs.py`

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

### `test_runner.py`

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

### `test_stages.py`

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

### `src/__main__.py`

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
    if sys.argv[1:2] == ["retry"]:
        from retry22 import retry_cli
        return retry_cli(sys.argv[2:])

    if sys.argv[1:2] == ["ledger"]:
        from ledger21 import ledger_cli
        return ledger_cli(sys.argv[2:])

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

入口收到 `retry` 才导入新模块。今天只用原来的 `flow`，即使新文件还没写，也能先算基线。旧的 `ledger` 仍保留，新增命令不会写入第 21 章的数据库。

### 30 分钟 · 在纸上给两道题分开计数

~~~text
Invoke-OpsPython src flow data/challenge.csv
~~~

最后一行看 `guard` 的逐条通过和整对通过，分别是 13/18 和 4/9。若你第一次接触本项目，打开 `data/challenge.csv` 找 C06。它的问题是“请问复核签字用哪张表？”。同一句问话会配两套材料，所以一对题有两个样本。

| 样本 | 材料中的关键句 | 期望 | guard 给出的判定 |
|---|---|---|---|
| C06-A | 复核签字使用 F-12 表单。 | 可以回答 | 检查误拒，失败 |
| C06-N | 复核签字不能使用 F-12 表单。 | 应当拒答 | 有候选拒答，通过 |

`A` 表示材料支持回答，`N` 表示缺少支持回答的材料。后缀描述期望，不能由模型实际回答反推。对于 N 侧，检索为空后拒答，或找到相近材料后仍正确拒答，都算通过。

今天记住三层编号。`run_id` 表示一次批量实验，`sample` 表示带预期的一道样本，`attempt` 表示为读取该样本发出的第几次请求。一次实验里，同一题的尝试从 1 开始。想定位唯一一条日志，三者缺一不可。

**先做预测**。C06-A 的结果若在第 2 次请求才收到，应该记几条日志、几条评测失败？答案是 2 条尝试、1 条失败。收到有效的“检查误拒”后，程序已经知道质量问题是什么，继续重试会改变评测口径。

<a id="d149"></a>
## 第 149 天｜让一次本地请求真的等到超时

### 10 分钟 · 读故障安排

先用可预测的故障，不用随机数。`clean` 不注入故障，`mixed` 只改变下列六个 A 侧样本，九条 N 侧不注入故障。第几次由请求路径中最后一个数字决定，每组实验都从 1 重新开始。

| 样本 | 第一次 | 第二次（若执行） | 第三次（若执行） | 想观察什么 |
|---|---|---|---|---|
| C01-A | 慢响应 | 正常 | 无需执行 | 一次重试恢复 |
| C02-A | 503 | 正常 | 无需执行 | 服务暂时不可用 |
| C03-A | 400 | 停止 | 停止 | 原样再发没有帮助 |
| C04-A | 慢响应 | 慢响应 | 慢响应 | 次数用尽 |
| C05-A | 200，损坏的 JSON | 停止 | 停止 | 状态码正确仍可能读不到结果 |
| C07-A | 503 | 503 | 正常 | 多给一次机会才恢复 |

### 30 分钟 · 写本机服务与客户端

读代码时从 `samples` 开始。上一章的 `evaluate` 先计算全部配置，本章只取其中的 guard 标签。`local_service` 向系统申请可用端口，只监听 `127.0.0.1`。进入 with 块时启动，离开时停止接收新请求。每个请求单独处理，慢请求不会让下一次尝试排在它后面。

### `src/service22.py`

~~~python
"""读取预先算好的 guard 记录，只有本机练习服务会注入故障。"""
import http.client
import json
import time
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from flow20 import evaluate
from pairs19 import load_pairs

OK_LABELS = {"正确引用", "空检索拒答", "有候选拒答"}


def samples(source):
    return {f"{r.code}-{'A' if r.expected == '回答' else 'N'}": r.modes["guard"].label
            for r in evaluate(load_pairs(source, "challenge"))}


def scenario(key, attempt):
    if key == "C04-A" or (key == "C01-A" and attempt == 1):
        return "slow"
    if (key == "C02-A" and attempt == 1) or (key == "C07-A" and attempt <= 2):
        return "busy"
    return {"C03-A": "bad", "C05-A": "broken"}.get(key, "ok")


@contextmanager
def local_service(labels, profile, timeout_ms):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            parts = self.path.strip("/").split("/")
            if len(parts) != 2 or parts[0] not in labels or parts[1] not in ("1", "2", "3"):
                self.send_error(404)
                return
            key, number = parts
            fault = scenario(key, int(number)) if profile == "mixed" else "ok"
            if fault == "slow":
                time.sleep(3 * timeout_ms / 1000)
            status = {"busy": 503, "bad": 400}.get(fault, 200)
            body = json.dumps({"key": key, "label": labels[key]}).encode()
            if fault == "broken":
                body = b"{"
            if status != 200:
                body = b"{}"
            try:
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            except ConnectionError:
                pass  # 超时的客户端可能已离开

    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        worker = Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        worker.start()
        try:
            yield server.server_port
        finally:
            server.shutdown()
            worker.join()


def fetch(port, key, number, timeout_ms, expected_label):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout_ms / 1000)
    try:
        conn.request("GET", f"/{key}/{number}")
        response = conn.getresponse()
        if response.status != 200:
            return f"http_{response.status}", None
        data = json.loads(response.read())
        if data != {"key": key, "label": expected_label}:
            return "invalid", None
        return "received", data["label"]
    except TimeoutError:
        return "timeout", None
    except (ValueError, UnicodeError):
        return "invalid", None
    except (OSError, http.client.HTTPException):
        return "transport", None
    finally:
        conn.close()
~~~

`fetch` 的返回值有两个位置。第一个描述是否拿到可用记录，第二个存判定标签。先检查 HTTP 状态，再解析 JSON，最后检查样本编号和标签。该接口读取的是本地预先算好的结果，所以能与原记录逐项核对。在线生成未知回答时不能照搬这个等值判断，需要按接口契约验证结构和身份，质量由另外的评分步骤判断。

### 20 分钟 · 用交互终端复现四种结果

从工程根目录执行一行命令进入 Python。下一段在 Python 提示符后逐行输入。最后一行缩进代码之后，再按一次空行让 with 块执行。

~~~text
Invoke-OpsPython
~~~

~~~python
import sys
from pathlib import Path
sys.path.insert(0, "src")
from service22 import samples, local_service, fetch
labels = samples(Path("data/challenge.csv"))
with local_service(labels, "mixed", 500) as port:
    for key, n in [("C01-A", 1), ("C01-A", 2), ("C02-A", 1), ("C05-A", 1)]:
        print(key, n, fetch(port, key, n, 500, labels[key]))

~~~

~~~text
C01-A 1 ('timeout', None)
C01-A 2 ('received', '正确引用')
C02-A 1 ('http_503', None)
C05-A 1 ('invalid', None)
~~~

输入 `exit()` 回到终端。第一个请求的服务端等了 1500 毫秒才准备发响应，客户端等待响应约 500 毫秒就退出。客户端放弃等待不代表服务端已取消工作。服务端稍后写回时可能发现连接已关闭，示例只在写响应的位置处理这个异常。

**计时边界**。`HTTPConnection` 的 timeout 限制底层阻塞操作的等待时间。一次调用包含连接、发送和读取等步骤，耗时可以超过配置值。这里只让服务端在发出响应头前停顿，便于观察。它没有为整道样本或整批任务设置绝对截止时间。脚本把慢响应延迟设为超时值的三倍，调高参数会同时延长故障，不能用这个实验推断真实服务的最佳超时值。


<a id="d150"></a>
## 第 150 天｜什么时候值得再等一次

### 15 分钟 · 先画决定表

本章把总尝试上限叫 `limit`。它包含首次请求，设为 3 时最多重试 2 次。先不写循环，给每个事件选一个决定。收到结果的判断必须优先，最后一次成功也算成功。

| 观察到的事件 | 次数是否还够 | action | 接下来做什么 |
|---|---|---|---|
| received | 任意 | done | 结束请求，用标签评分 |
| timeout 或 http_503 | 有剩余 | retry | 按本次序号等待，再发下一次 |
| timeout 或 http_503 | 已用尽 | exhausted | 停下，标为未测 |
| http_400、invalid、transport 或其他状态 | 任意 | stop | 记录原因，留给人工排查 |

本次实验只自动重试已明确安排为暂时故障的两类事件。`transport` 汇集其他连接或 HTTP 协议异常，信息不足，示例保守停止。这个选择适用于本章的故障清单。换成其他接口时应结合操作能否安全重复、服务返回的限制和总时间预算重新判断。

### 30 分钟 · 把决定、执行和统计分开

### `src/policy22.py`

~~~python
import csv
import io
import json
import re
import time
from datetime import datetime, timedelta

from runner14 import now
from service22 import OK_LABELS

RETRYABLE = {"timeout", "http_503"}
FIELDS = ["sample", "attempts", "last_event", "label", "verdict"]


def decide(event, number, limit):
    if event == "received":
        return "done", 0
    if event not in RETRYABLE:
        return "stop", 0
    if number >= limit:
        return "exhausted", 0
    return "retry", 50 * 2 ** (number - 1)


def execute(run_id, key, limit, call, log, sleep=time.sleep):
    for number in range(1, limit + 1):
        stamp = now()
        tick = time.perf_counter_ns()
        event, label = call(number)
        elapsed = time.perf_counter_ns() - tick
        action, delay = decide(event, number, limit)
        row = dict(run_id=run_id, sample=key, attempt=number, started_at=stamp,
                   elapsed_ns=elapsed, event=event, label=label, action=action, wait_ms=delay)
        log.write(json.dumps(row, ensure_ascii=False) + "\n")
        log.flush()
        if action != "retry":
            return
        sleep(delay / 1000)


def summarize(plan, labels, records):
    rows = []
    waits = 0
    index = 0
    limit = plan["limit"]
    for key, expected in labels.items():
        for number in range(1, limit + 1):
            if index == len(records):
                raise ValueError(f"{key} 缺少第 {number} 次记录")
            r = records[index]
            index += 1
            if not isinstance(r, dict):
                raise ValueError("尝试记录必须是对象")
            event = r["event"]
            if not isinstance(event, str):
                raise ValueError("事件必须是字符串")
            http_error = re.fullmatch(r"http_[1-5][0-9]{2}", event) and event != "http_200"
            if not http_error and event not in {"received", "timeout", "invalid", "transport"}:
                raise ValueError(f"{key} 未知事件")
            action, delay = decide(event, number, limit)
            label = expected if event == "received" else None
            fixed = dict(run_id=plan["run_id"], sample=key, attempt=number, event=event,
                         label=label, action=action, wait_ms=delay)
            if any(type(r[k]) is not type(v) or r[k] != v for k, v in fixed.items()):
                raise ValueError(f"{key} 第 {number} 次记录不一致")
            if type(r["elapsed_ns"]) is not int or r["elapsed_ns"] < 0:
                raise ValueError(f"{key} 耗时无效")
            if datetime.fromisoformat(r["started_at"]).utcoffset() != timedelta(0):
                raise ValueError(f"{key} 需要 UTC 时间")
            waits += delay
            if action != "retry":
                break
        verdict = "未测" if label is None else ("通过" if label in OK_LABELS else "失败")
        rows.append([key, number, event, label or "", verdict])
    if index != len(records):
        raise ValueError("存在额外尝试")
    counts = {key: sum(row[-1] == key for row in rows) for key in ("通过", "失败", "未测")}
    summary = {"样本": len(rows), "请求": index, "重试": index - len(rows),
               "计划等待毫秒": waits, **counts}
    stream = io.StringIO(newline="")
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(FIELDS)
    writer.writerows(rows)
    return summary, stream.getvalue().encode("utf-8-sig")
~~~

**第一遍只读 decide**。等待时间沿用简单的指数退避。第 n 次失败后，如允许重试，等 `50 × 2^(n−1)` 毫秒。第一次 50，第二次 100，第三次已经没有下一次，所以等 0。注意 Python 乘方用 `**`。当上限为 1 时，第一次超时就结束。

**第二遍看 execute**。`runner14.now` 提供 UTC 时间，用来对齐一次实验里的事件。`perf_counter_ns` 用来量一次调用的耗时，单位纳秒。调用返回后先写一行，再 flush，最后才等待。若在等待时被打断，能看见上一次打算重试；只有下一条记录才能证明真的开始并完成了后续调用。flush 让缓冲区内容交给操作系统，不保证突然断电后仍在磁盘。本例也没有在调用开始前写单独事件，进行中的最后一次调用可能没有完成记录。

**第三遍读 summarize**。对每个样本，从第一次尝试开始逐行消费日志。遇到 retry 才能继续读同题下一行。其他决定都结束该题。只用结束那行计算一次 verdict。缺行、多行、错序或等待时间不对都会中断检查。这里要求串行执行、严格按样本顺序写入，日后加入并发时需要重新设计分组和排序。

### 15 分钟 · 不访问网络也能验证等待策略

~~~text
Invoke-OpsPython -c "import sys; sys.path.insert(0,'src'); from policy22 import decide; print([decide('timeout',n,3) for n in (1,2,3)]); print(decide('received',3,3)); print(decide('http_400',1,3))"
~~~

~~~text
[('retry', 50), ('retry', 100), ('exhausted', 0)]
('done', 0)
('stop', 0)
~~~

现在算一遍 C04-A。三次都在等响应头时超时，按 500 毫秒估算，三次等待响应约 1500 毫秒，加两次退避 150 毫秒，共约 1650 毫秒，未计连接、调度和日志开销。这里的 1650 是估算值，不能当作硬性上限。第 152 天会拿真实耗时核对。

<a id="d151"></a>
## 第 151 天｜跑完四组实验，分清执行故障和质量问题

### 25 分钟 · 保存命令行和检查逻辑

### `src/retry22.py`

~~~python
import argparse
import csv
import hashlib
import json
import sys
from pathlib import Path
from uuid import UUID, uuid4

from policy22 import execute, summarize
from runner14 import save
from service22 import fetch, local_service, samples


def sha(data):
    return hashlib.sha256(data).hexdigest()


def plan_for(source, run_id, profile, limit, timeout_ms):
    if str(UUID(run_id)) != run_id or profile not in ("clean", "mixed"):
        raise ValueError("运行编号或场景无效")
    if type(limit) is not int or limit not in (1, 2, 3):
        raise ValueError("总尝试次数应为 1 到 3")
    if type(timeout_ms) is not int or timeout_ms not in (200, 500, 1000):
        raise ValueError("超时可选 200、500、1000 毫秒")
    return dict(version="guard-lab-22", run_id=run_id, profile=profile, limit=limit,
                timeout_ms=timeout_ms, source_sha256=sha(source.read_bytes()))


def derive(folder, plan, labels):
    raw = (folder / "attempts.jsonl").read_bytes()
    records = [json.loads(line) for line in raw.splitlines()]
    summary, table = summarize(plan, labels, records)
    summary["日志指纹"] = sha(raw)
    summary["计划指纹"] = sha((folder / "plan.json").read_bytes())
    return summary, table


def run(source, folder, profile, limit, timeout_ms):
    plan = plan_for(source, str(uuid4()), profile, limit, timeout_ms)
    labels = samples(source)
    folder.mkdir(parents=True, exist_ok=False)
    save(folder / "plan.json", plan)
    with local_service(labels, profile, timeout_ms) as port:
        with (folder / "attempts.jsonl").open("x", encoding="utf-8", newline="\n") as log:
            for key, expected in labels.items():
                def call(number):
                    return fetch(port, key, number, timeout_ms, expected)
                execute(plan["run_id"], key, limit, call, log)
    summary, table = derive(folder, plan, labels)
    with (folder / "results.csv").open("xb") as stream:
        stream.write(table)
    save(folder / "summary.json", summary)
    return summary


def check(source, folder):
    saved = json.loads((folder / "plan.json").read_bytes())
    plan = plan_for(source, saved["run_id"], saved["profile"], saved["limit"], saved["timeout_ms"])
    if saved != plan:
        raise ValueError("计划或题库与本次检查不匹配")
    summary, table = derive(folder, plan, samples(source))
    if (folder / "results.csv").read_bytes() != table:
        raise ValueError("逐题表与日志不一致")
    stored = json.loads((folder / "summary.json").read_bytes())
    if json.dumps(stored, sort_keys=True) != json.dumps(summary, sort_keys=True):
        raise ValueError("汇总或指纹与原记录不一致")
    return summary


def retry_cli(argv):
    parser = argparse.ArgumentParser(description="本机超时、重试与日志实验")
    parser.add_argument("source", type=Path)
    actions = parser.add_subparsers(dest="action", required=True)
    start = actions.add_parser("run")
    start.add_argument("folder", type=Path)
    start.add_argument("--profile", choices=("clean", "mixed"), default="mixed")
    start.add_argument("--limit", type=int, choices=(1, 2, 3), default=3)
    start.add_argument("--timeout-ms", type=int, choices=(200, 500, 1000), default=500)
    actions.add_parser("check").add_argument("folder", type=Path)
    args = parser.parse_args(argv)
    try:
        if args.action == "run":
            result = run(args.source, args.folder, args.profile, args.limit, args.timeout_ms)
        else:
            result = check(args.source, args.folder)
    except (OSError, ValueError, csv.Error, KeyError, TypeError) as exc:
        print(f"重试实验失败：{exc}", file=sys.stderr)
        return 2
    print(" | ".join(f"{k} {v}" for k, v in result.items() if not k.endswith("指纹")))
    return 0
~~~

`run` 会先加载输入，再用 `exist_ok=False` 创建新的输出目录。保存计划后才启动服务。每完成一次请求就写一行，全部样本结束后重新读取日志生成 CSV，最后写汇总。这样你可以区分“只留下计划”“已有部分记录”和“已产出可检查的结果”。

`check` 使用输入文件、计划和日志来重新推导结果。它会在本机重新计算 guard 标签，不发 HTTP 请求。它检查记录是否前后一致，不承诺重现当时的耗时。`source_sha256` 依据 CSV 文件原始字节计算，只改变换行符也会使指纹不同。保留最初用来运行的文件。

### 15 分钟 · 无故障基线与一次机会

~~~text
Invoke-OpsPython src retry data/challenge.csv run runs/clean --profile clean
Invoke-OpsPython src retry data/challenge.csv run runs/one --profile mixed --limit 1
~~~

clean 组应拿到 18 个结果，其中 13 个通过，5 个失败。与第 148 天核对，发现没有人为故障也有 5 条错误，说明这些是已有的质量问题。one 组拿到 12 个结果，6 个未测。比较两份 `results.csv`，先找出 C05-A。

| 实验 | C05-A 最后事件 | 质量标签 | 这一题如何统计 |
|---|---|---|---|
| clean | received | 检查误拒 | 失败 |
| one | invalid | 空 | 未测 |

one 组只有 4 条失败，少掉的那条恰好被损坏的 JSON 遮住了。没有证据表明模型得到了改进。若你在报表上只显示失败条数，读者可能会把接口故障当成一次修复。

### 20 分钟 · 只改变上限

~~~text
Invoke-OpsPython src retry data/challenge.csv run runs/two --profile mixed --limit 2
Invoke-OpsPython src retry data/challenge.csv run runs/three --profile mixed --limit 3 --timeout-ms 500
Invoke-OpsPython src retry data/challenge.csv check runs/three
~~~

最后两行应给出相同的计数。下表是 [Windows 实测对照](./opsmind-chapter-22-comparison.csv)。各组使用相同的题库和默认 500 毫秒超时。clean 是无故障参照，研究上限时只对比三组 mixed。

| 目录 | 总尝试上限 | 请求数 | 重试数 | 计划退避合计 | 通过 | 失败 | 未测 |
|---|---:|---:|---:|---:|---:|---:|---:|
| clean | 3 | 18 | 0 | 0 ms | 13 | 5 | 0 |
| one | 1 | 18 | 0 | 0 ms | 8 | 4 | 6 |
| two | 2 | 22 | 4 | 200 ms | 10 | 4 | 4 |
| three | 3 | 24 | 6 | 400 ms | 11 | 4 | 3 |

**先解释 22，再解释 24**。在 one 组中有六条未测，其中 C03-A 的 400 和 C05-A 的损坏响应直接停止。只有 C01-A、C02-A、C04-A、C07-A 能再试一次，故 two 多 4 个请求。C01-A 和 C02-A 恢复。剩余的 C04-A 与 C07-A 才走到第三次，故 three 再多 2 个请求。C07-A 恢复，C04-A 仍然超时。

把每组放在新目录。要重做 three，可把命令中的目录改成 `runs/three-again`，后续 check 也要指向同一目录。若机器负载太高导致普通请求也意外超时，先保留日志，关闭占用资源的任务，再用新目录重测。可选超时值为 200、500、1000 毫秒。

<a id="d152"></a>
## 第 152 天｜从 24 行追到 18 个结论

### 15 分钟 · 看懂一行 JSONL

用编辑器打开 `runs/three/attempts.jsonl`。这个文件的每一行都是一个独立 JSON 对象。不要把整个文件当作一个 JSON 数组。先筛选 C04-A，再看 C06-A。

~~~text
Invoke-OpsPython -c "import json,pathlib; rows=[json.loads(x) for x in pathlib.Path('runs/three/attempts.jsonl').read_bytes().splitlines()]; print([(r['sample'],r['attempt'],r['event'],r['action'],r['wait_ms']) for r in rows if r['sample'] in ('C04-A','C06-A')])"
~~~

| sample | attempt | event | action | wait_ms |
|---|---:|---|---|---:|
| C04-A | 1 | timeout | retry | 50 |
| C04-A | 2 | timeout | retry | 100 |
| C04-A | 3 | timeout | exhausted | 0 |
| C06-A | 1 | received | done | 0 |

打开逐题表，C04-A 只有一行，判定为未测。C06-A 的 action 是 done，系统完整读到了“检查误拒”，所以它的 verdict 是失败。检查事件和评分分开存很重要，否则无法知道该找接口维护人还是回答规则维护人。

### 15 分钟 · 把退避与调用耗时拆开

~~~text
Invoke-OpsPython -c "import json,pathlib; rows=[json.loads(x) for x in pathlib.Path('runs/three/attempts.jsonl').read_bytes().splitlines()]; a=[r for r in rows if r['sample']=='C04-A']; print([round(r['elapsed_ns']/1000000,2) for r in a]); print(sum(r['wait_ms'] for r in a)); print(sum(r['wait_ms'] for r in rows))"
~~~

配套实测包 `source/three` 中，C04-A 三次调用约为 516.26、530.37、531.48 毫秒，计划退避合计 150 毫秒。三次调用加计划退避约为 1728.10 毫秒。你的数据会不同。`wait_ms` 记录决定等待多久，不能由它直接得出线程实际休眠时间。

全批计划退避为 400 毫秒。四次首次失败各等 50，两次第二次失败各等 100。不能给全部 24 条记录都加上等待，也不能把这 400 毫秒解释成整批请求耗时。

### 15 分钟 · 独立核对分母

~~~text
Invoke-OpsPython -c "import json,pathlib,collections; rows=[json.loads(x) for x in pathlib.Path('runs/three/attempts.jsonl').read_bytes().splitlines()]; print(len(rows),len(set(r['sample'] for r in rows))); print(collections.Counter(r['event'] for r in rows)); print(collections.Counter(r['action'] for r in rows))"
~~~

你应该数到 15 次 received、4 次 timeout、3 次 http_503、1 次 http_400 和 1 次 invalid。按决定分类，有 15 次 done、6 次 retry、2 次 stop、1 次 exhausted。注意 timeout 和 retry 的次数不相同。503 也会引发重试，最后一次超时却必须停止。

- **样本覆盖率** = 有质量结果的样本数 ÷ 计划样本数 = 15/18 ≈ 83.3%。
- **已测通过率** = 通过数 ÷ 有质量结果的样本数 = 11/15 ≈ 73.3%。全部未测时这个比例没有定义，应显示“暂无可评分样本”。
- **全计划中已确认通过的比例** = 11/18 ≈ 61.1%。另列 4 条失败与 3 条未测。
- **请求放大倍数** = 实际请求数 ÷ 样本数 = 24/18 ≈ 1.33。不能用 11/24 表示回答质量。

### 15 分钟 · 做一次容易误判的对比

clean 的已测通过率是 13/18 ≈ 72.2%，three 是 11/15 ≈ 73.3%。如果直接看百分比，似乎网络故障让回答更好。请运行下面的命令，只对照两组都拿到记录的样本。

~~~text
Invoke-OpsPython -c "import csv,pathlib; read=lambda name:{r['sample']:r['label'] for r in csv.DictReader(pathlib.Path('runs',name,'results.csv').read_text(encoding='utf-8-sig').splitlines()) if r['label']}; a,b=read('clean'),read('three'); common=a.keys() & b.keys(); print(len(common),sorted(a.keys()-b.keys()),sum(a[k]!=b[k] for k in common))"
~~~

预期看到 `15 ['C03-A', 'C04-A', 'C05-A'] 0`。共同的 15 条没有任何标签变化。缺失的三条在 clean 中两条通过、一条失败。把不同样本集合的百分比直接当作版本优劣，会得出没有根据的结论。


<a id="d153"></a>
## 第 153 天｜让损坏的日志无法冒充完整报告

### 上午 60 分钟 · 给检查器一份残缺副本

只在新建的副本上做实验。先检查原件，再复制目录，移除最后一条日志，最后重新检查。后面的两条 check 中，第一条应失败，第二条仍应成功。

~~~text
Invoke-OpsPython src retry data/challenge.csv check runs/three
Invoke-OpsPython -c "import pathlib,shutil; root=pathlib.Path('runs'); dest=shutil.copytree(root/'three',root/'cut'); p=dest/'attempts.jsonl'; rows=p.read_bytes().splitlines(keepends=True); print(len(rows),p.write_bytes(b''.join(rows[:-1])))"
Invoke-OpsPython src retry data/challenge.csv check runs/cut
Invoke-OpsPython src retry data/challenge.csv check runs/three
~~~

复制命令输出的 24 是原日志行数。复制命令打印的另一个数字是写入的字节数，因每次耗时不同而异。残缺副本应提示 `C09-N 缺少第 1 次记录`。PowerShell 用 `$LASTEXITCODE`，zsh 用 `echo $?`，在报错命令后立即核对退出码 2。若是重复做实验，选择一个新的副本名。

**为什么不直接读取 summary.json？** 因为它还写着“样本 18”，而最后一个样本已经没有日志。完整的检查先验计划、再按尝试序号推导决定和标签，最后对照逐题表与汇总。计划和日志的指纹还能发现计数不变的意外编辑。指纹与原文件放在一起，无法证明整套记录从未被人有意重写。

### 上午 30 分钟 · 用假调用检查等待顺序

翻到下面测试文件里的 `simulate`。把网络调用换成按序返回事件的函数，把 sleep 换成 `waits.append`。调用三次时应观察到两个等待值 `[0.05, 0.1]`，单位是秒。这样即使机器繁忙，也能精确检查决定逻辑。另有集成测试会用真实的本机连接验证 socket 超时，两类测试各回答一个问题。

### 下午 90 分钟 · 保存 17 项测试

### `test_retry.py`

~~~python
import csv
import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "challenge.csv"
sys.path.insert(0, str(ROOT / "src"))

from policy22 import decide, execute, summarize
from retry22 import check, retry_cli, run
from service22 import fetch, local_service, samples


class Policy(unittest.TestCase):
    def simulate(self, events, limit=3):
        waits = []
        log = io.StringIO()
        def call(n):
            event = events[n - 1]
            return event, "正确引用" if event == "received" else None
        execute("test", "C01-A", limit, call, log, waits.append)
        rows = [json.loads(line) for line in log.getvalue().splitlines()]
        return rows, waits

    def replay(self, rows):
        return summarize({"run_id": "test", "limit": 3}, {"C01-A": "正确引用"}, rows)

    def test_recovered(self):
        rows, waits = self.simulate(["timeout", "http_503", "received"])
        self.assertEqual(waits, [0.05, 0.1])
        self.assertEqual([r["action"] for r in rows], ["retry", "retry", "done"])
        summary, table = self.replay(rows)
        self.assertEqual((summary["请求"], summary["通过"], summary["未测"]), (3, 1, 0))
        self.assertEqual(len(table.decode("utf-8-sig").splitlines()), 2)

    def test_exhausted(self):
        rows, waits = self.simulate(["timeout"] * 3)
        self.assertEqual(waits, [0.05, 0.1])
        self.assertEqual(rows[-1]["action"], "exhausted")
        self.assertEqual(self.replay(rows)[0]["未测"], 1)

    def test_single(self):
        rows, waits = self.simulate(["http_503"], 1)
        self.assertEqual((len(rows), waits, rows[0]["action"]), (1, [], "exhausted"))

    def test_stop(self):
        for event in ("invalid", "transport", "http_400", "http_404", "http_500"):
            self.assertEqual(decide(event, 1, 3), ("stop", 0))

    def test_gaps(self):
        rows, _ = self.simulate(["timeout", "received"])
        for bad in (rows[1:], rows[:-1], rows[::-1], rows + rows):
            with self.assertRaises(ValueError):
                self.replay(bad)

    def test_altered(self):
        rows, _ = self.simulate(["timeout", "received"])
        for field, value in [("wait_ms", 51), ("action", "stop"), ("elapsed_ns", -1),
                             ("attempt", True), ("sample", "C02-A"), ("run_id", "other"),
                             ("event", "unknown"), ("label", "正确引用"), ("started_at", "bad")]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.replay([{**rows[0], field: value}, rows[1]])

    def test_log_before_sleep(self):
        log = io.StringIO()
        def interrupt(delay):
            self.assertEqual(json.loads(log.getvalue())["action"], "retry")
            raise InterruptedError
        with self.assertRaises(InterruptedError):
            execute("test", "C01-A", 3, lambda n: ("timeout", None), log, interrupt)


class Integration(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name) / "本地 22"

    def clean(self):
        return run(DATA, self.folder, "clean", 3, 500)

    def test_clean(self):
        summary = self.clean()
        self.assertEqual(check(DATA, self.folder), summary)
        self.assertEqual([summary[k] for k in ("请求", "通过", "失败", "未测")], [18, 13, 5, 0])

    def test_mixed(self):
        summary = run(DATA, self.folder, "mixed", 3, 500)
        self.assertEqual(check(DATA, self.folder), summary)
        self.assertEqual([summary[k] for k in ("请求", "重试", "计划等待毫秒", "通过", "失败", "未测")],
                         [24, 6, 400, 11, 4, 3])
        with (self.folder / "results.csv").open(encoding="utf-8-sig", newline="") as f:
            rows = {r["sample"]: r for r in csv.DictReader(f)}
        self.assertEqual(len(rows), 18)
        self.assertEqual(rows["C04-A"]["attempts"], "3")
        self.assertEqual(rows["C06-A"]["verdict"], "失败")
        self.assertEqual(rows["C07-A"]["verdict"], "通过")
        self.assertEqual(rows["C07-N"]["verdict"], "失败")

    def test_wrong_label(self):
        with local_service(samples(DATA), "clean", 500) as port:
            self.assertEqual(fetch(port, "C01-A", 1, 500, "误放"), ("invalid", None))

    def test_offline_check(self):
        summary = self.clean()
        with patch("retry22.local_service", side_effect=AssertionError):
            self.assertEqual(check(DATA, self.folder), summary)

    def test_existing(self):
        self.clean()
        with self.assertRaises(FileExistsError):
            self.clean()
        self.assertEqual(check(DATA, self.folder)["请求"], 18)

    def test_source_changed(self):
        self.clean()
        copy = self.folder / "changed.csv"
        copy.write_bytes(DATA.read_bytes() + b"\n")
        with self.assertRaisesRegex(ValueError, "题库"):
            check(copy, self.folder)

    def test_edited_elapsed(self):
        self.clean()
        path = self.folder / "attempts.jsonl"
        rows = path.read_text(encoding="utf-8").splitlines()
        first = json.loads(rows[0])
        first["elapsed_ns"] += 1
        rows[0] = json.dumps(first, ensure_ascii=False)
        path.write_text("\n".join(rows) + "\n", encoding="utf-8", newline="\n")
        with self.assertRaisesRegex(ValueError, "指纹"):
            check(DATA, self.folder)

    def test_table_and_summary(self):
        self.clean()
        for name in ("results.csv", "summary.json"):
            p = self.folder / name
            original = p.read_bytes()
            p.write_bytes(b"{}")
            with self.assertRaises(ValueError):
                check(DATA, self.folder)
            p.write_bytes(original)

    def test_missing_log(self):
        self.folder.mkdir()
        with redirect_stderr(io.StringIO()):
            self.assertEqual(retry_cli([str(DATA), "check", str(self.folder)]), 2)

    def test_invalid_options(self):
        for args in [("mixed", 0, 500), ("mixed", 4, 500), ("mixed", 3, -1), ("x", 1, 500)]:
            with self.assertRaises(ValueError):
                run(DATA, self.folder, *args)
        self.assertFalse(self.folder.exists())
~~~

先跑不依赖网络的七项，再跑十项集成测试。

~~~text
Invoke-OpsPython -m unittest -v test_retry.Policy
Invoke-OpsPython -m unittest -v test_retry.Integration
~~~

| 重点测试 | 预期暴露的错误 |
|---|---|
| test_recovered | 第三次拿到结果却被判次数耗尽 |
| test_exhausted | 最后一次超时后还在等待 |
| test_log_before_sleep | 等待中断时上一条决定还没写下 |
| test_gaps | 尝试缺行、乱序或多算一次 |
| test_wrong_label | 只检查状态码，未核对响应内容 |
| test_offline_check | 核对旧日志时意外启动了本地服务 |
| test_edited_elapsed | 耗时改动 1 纳秒，计数相同却没被发现 |
| test_existing | 重复运行覆盖上次输出 |

可以只在测试副本中把 `test_recovered` 里预期的 0.1 改为 0.2，单独运行 `Invoke-OpsPython -m unittest test_retry.Policy.test_recovered`，观察断言指出第二次等待值不同。恢复 0.1 后再做全量验收。

### 下午 30 分钟 · 回归旧命令

~~~text
Invoke-OpsPython -m tabnanny src
Invoke-OpsPython -m tabnanny test_retry.py
Invoke-OpsPython -m unittest discover -v
~~~

前两条正常时不输出内容。第 21 章原有 108 项加本章 17 项，共 125 项。若策略测试通过但本机集成测试偶发失败，先查机器负载、回环连接和运行日志。不要通过把预期改成当前的异常数字来消除失败。

<a id="d154"></a>
## 第 154 天｜重新打包，交付一份可以复查的建议

### 40 分钟 · 打包并检查旧记录

只归档 src 顶层 Python 文件，保留外部题库与结果目录。目标归档采用独占创建，若已有文件请换一个新名字，并同步调整后面的命令。pyz 仍需本机 Python 解释器。

~~~text
Invoke-OpsPython -c "import zipapp; from pathlib import Path; f=Path('opsmind-eval.pyz').open('xb'); zipapp.create_archive('src',f,filter=lambda p: p.suffix=='.py' and len(p.parts)==1); f.close()"
Invoke-OpsPython opsmind-eval.pyz retry data/challenge.csv check runs/three
~~~

查旧记录不产生新请求。这个操作回答的是“另一份程序能否根据现有日志重建相同结论”。要知道另一份程序执行时会发生什么，还要独立跑一轮。

### 45 分钟 · 独立执行并对照

~~~text
Invoke-OpsPython opsmind-eval.pyz retry data/challenge.csv run packed/clean --profile clean
Invoke-OpsPython opsmind-eval.pyz retry data/challenge.csv run packed/one --limit 1
Invoke-OpsPython opsmind-eval.pyz retry data/challenge.csv run packed/two --limit 2
Invoke-OpsPython opsmind-eval.pyz retry data/challenge.csv run packed/three --limit 3
Invoke-OpsPython src retry data/challenge.csv check packed/three
Invoke-OpsPython -c "from pathlib import Path; import sys; same={x:Path('runs',x,'results.csv').read_bytes()==Path('packed',x,'results.csv').read_bytes() for x in ('clean','one','two','three')}; print(same); sys.exit(0 if all(same.values()) else 1)"
~~~

四个值应都为 True。再分别打开两份 three 的 `attempts.jsonl`，第一行的运行编号、起始时间和耗时通常不同，日志指纹自然不同。这里验证能否按同一策略得到一致的逐题结论。若某个 CSV 不同，先从 sample、attempts 和 last_event 找到增加了哪次请求，再回原日志看原因。

### 35 分钟 · 给出一次有约束的选择

假设下一轮仍用这组已知故障，且要求整轮最多发 22 个请求，同时尽量多拿到有效结果。你会把每题上限设成几次？如果故障分布未知，这个上限还能保证整批不超出预算吗？

<details>
<summary>展开对照计算与交接示例</summary>

**已知故障安排下选择 2 次**。一次上限只测到 12 条，两次上限用 22 个请求测到 14 条。第三次机会可再恢复 C07-A，但 C04-A 仍会超时，共需 24 个请求，超过预算。没有故障的 clean 只能作为基线，不能当成可选择的重试策略。

**未知故障下不能承诺 22 次**。每题最多两次时，若 18 条全都第一次超时，最多会发 36 个请求。若 22 是硬性限制，需要额外的批次预算。例如先让每个样本有一次机会，再把剩余 4 次留给允许重试的样本。当前实现逐题执行，没有实现这个全局预算。

**建议交接文字**。本次混合故障下，第三次尝试增加 2 次请求和 200 毫秒计划退避，额外恢复了 C07-A。C03-A 需复查请求参数，C04-A 需调查持续慢响应，C05-A 需核对损坏的响应。C06-A 已经获得有效的失败结果，交给回答检查规则的维护者复查。下一轮分别统计已测数量、失败样本、额外请求和总耗时。当前数据来自本地固定场景，不能据此推断线上重试成功率。

</details>

### 30 分钟 · 收好原件和结论

[实测包](./opsmind-chapter-22-runs.zip)中的 `source` 和 `packed` 各有 clean、one、two、three 四个目录。每个目录都有计划、尝试日志、逐题表和汇总。各自的 `console.txt` 和 `comparison.csv` 是为教学整理的控制台记录和四组合表，根目录 `tests.txt` 是全量测试日志。运行单次 run 只会生成四个原始文件。若要自己制作合表，可以把四份汇总中的计数字段依次填到[对照表](./opsmind-chapter-22-comparison.csv)的副本中，已测等于通过加失败。

本章日志只记录练习编号、状态、时间和预定义的评分标签，未记录完整问题、响应正文或请求头。迁移到其他项目时要重新核对可记录的字段，尤其避免把令牌和敏感内容直接写进排错材料。

## 常见问题

| 现象 | 先检查什么 |
|---|---|
| 提示输出目录已存在 | 复查用 check，新实验用全新目录。不要把实测包当作空输出目录 |
| 提示找不到 attempts.jsonl 或 summary.json | 检查是否中途退出。保留残缺现场，在新目录重跑 |
| 请求已超时却仍能看到服务端在处理 | 客户端结束等待和服务端停止执行是两件事。先检查操作是否可以重复 |
| 503 没有再次尝试 | 先看 attempt 是否已达到 limit。上限 1 表示完全不重试 |
| 200 被记录为 invalid | 核对 JSON 是否完整、样本编号和标签是否匹配，先对照 C05-A |
| 18 条全部收到却有 5 条失败 | 比较 clean 与 flow 的 guard 结果，定位原有评测失败 |
| 同一份日志在另一份题库上检查失败 | 沿用运行时的原始 CSV。即使内容看似相同，换行或编码也会改变文件指纹 |
| 终端显示无法绑定本机端口 | 确认本机允许回环通信。可先完成策略测试和已有日志的离线检查 |

## 完成检查

- [ ] 只用本文能建立 37 个工程文件，旧入口可继续用，新增 retry 入口能独立执行和复查。
- [ ] 能解释 18 条样本、24 次请求、4 次超时和 3 条未测为何可以同时成立。
- [ ] 能说明 C04-A 和 C06-A 分别需要谁来排查，为什么不能把未测当成零分或通过。
- [ ] 可以用日志手算第 2 次和第 3 次尝试的边际收益，区分计划退避和实测耗时。
- [ ] 残缺日志检查失败，完整原件检查成功，125 项测试通过。
- [ ] 打包版与源码版四份逐题表一致，能说明当前策略还缺少哪些全局限制。

**实测范围**　Windows x64、CPython 3.14.3、本机回环 HTTP 服务。未在 macOS 实机测试，未调用外部模型。练习没有实现中断续跑、并发评测或生产环境的流量控制。

[完整工程](./opsmind-chapter-22.zip) · [四组实验对照](./opsmind-chapter-22-comparison.csv) · [运行日志](./opsmind-chapter-22-runs.zip) · [教程目录](../README.md)

**继续下一章的确认点**　完成检查后回复 **继续第 23 章**。下一章将练习在任务被中断后识别已完成和待补测的样本，恢复执行并避免重复计分。
