# 第 21 章｜总分涨了三分，哪道题反而答错了？

> 第二阶段 · 6 月第 1 周 · 第 141 至 147 天 · 11 小时。首次安装、录入沿用文件另计。Python 3.14.3 标准库，SQLite 本地文件，离线运行。

交接会上，两位同事给出不同结论。一位说：“新检查器从 10 条通过涨到了 13 条，应该换。”另一位翻出昨天的问答：“请问复核签字用哪张表？昨天还能答出 F-12，今天怎么说资料不足？”

两人看的都是实测结果。现在轮到你向他们解释。先把鼠标从总分移开，试着写下你最想查的三列。只有题号、旧结果和新结果够用吗？

## 这周要交付什么

- 一个可以关闭终端后继续查询的 `ledger.db`，保留四轮配置、每道题的两种证据、评分和原始过程。
- 一张 18 行的[逐条对照表](./opsmind-chapter-21-diff.csv)，指出新规则同时修复和损害了哪些样本。
- 一份依据具体原文、排名和检查决定写出的交接意见。你还会亲手写出一个返回 36 行的错误查询，解释它为什么会多算一倍。

[上一章](../第20章/README.md) · [完整工程 ZIP](./opsmind-chapter-21.zip) · [两份实测数据库、导出结果与测试日志](./opsmind-chapter-21-runs.zip) · [教程目录](../README.md)

| 课时 | 动手任务 | 自查 |
|---|---|---|
| [第 141 天](#d141) · 60 分钟 | 配环境，生成并拆读流程报告 | 9、18、72 各在数什么 |
| [第 142 天](#d142) · 60 分钟 | 从一条明细倒推主键，试写第一轮 | 为什么主键里还要有“预期” |
| [第 143 天](#d143) · 60 分钟 | 接通命令，导入四轮，统计失败 | 如何区分零失败和查错轮次 |
| [第 144 天](#d144) · 60 分钟 | 手写联表，找出 4 条修复与 1 条退化 | 为什么同题的两行不能随意配对 |
| [第 145 天](#d145) · 60 分钟 | 跟踪 C06 和 C07，复核证据 | 能否解释一次失败类型变化 |
| [第 146 天](#d146) · 210 分钟 | 注入坏记录，验证回滚和题库变化 | 至少让一个测试按预期失败再恢复 |
| [第 147 天](#d147) · 150 分钟 | 打包、独立建库、比对结果、写建议 | 另一份程序能否得出相同结论 |

### 选择起点

1. **从零跟做**。本页给出全部 33 个文件。第 141 天先录入 28 个沿用文件和完整入口。第 142、143、146 天再写 4 个新文件。所有文件按 UTF-8 保存，代码块外的文件名不要抄入正文。
2. **接着第 20 章做**。新建 `opsmind-21`，只复制上一章的 `data` 三份 CSV、`src` 中的 Python 文件和根目录八个测试。换掉 `src/__main__.py`，增加 `src/store21.py`、`src/query21.py`、`src/ledger21.py`、`test_ledger.py`。保留旧工程，跳过折叠区。
3. **先运行再拆解**。解压完整工程，进入包含 `data`、`src` 和测试文件的那一层。实测包请解压到别处，用于对照。直接从下方创建虚拟环境开始。已有四轮记录的示例库无需再次导入。

~~~text
opsmind-21/
├── data/                     cases50.csv、dev.csv、challenge.csv
├── src/                      21 个模块，包含 __main__.py
├── test_*.py                 9 份测试
├── .venv/                    从这里开始均由命令生成
├── reports/flow/             flow.json、flow.csv
├── ledger.db                 源码版
├── diff.csv                  R03 与 R04 的逐条对照
├── opsmind-eval.pyz          命令行归档
├── packed.db                 打包版
└── packed-diff.csv           打包版对照
~~~

<a id="d141"></a>
## 第 141 天｜先看一行究竟代表什么

### 15 分钟 · 确认能运行 Python 和 SQLite

用编辑器和终端即可。安装 [CPython 3.14.3](https://www.python.org/downloads/release/python-3143/)，Windows 选择与本机匹配的安装程序并安装启动器，macOS 可用对应安装包。沿用模块含 `type Row = ...` 等语法，Python 3.11 会在入口处报语法错误。数据库随 Python 的 sqlite3 模块使用，无需安装数据库服务、驱动或第三方包。

**Windows PowerShell**。新建工程时执行第一组。解压或已建好目录的读者在工程根目录打开终端，从第二组开始。

~~~powershell
New-Item -ItemType Directory -Path "$HOME\Projects\opsmind-21" -Force
Set-Location "$HOME\Projects\opsmind-21"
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
mkdir -p ~/Projects/opsmind-21/{data,src}
cd ~/Projects/opsmind-21
~~~

~~~bash
python3.14 --version
python3.14 -m venv .venv
export PYTHONUTF8=1
function Invoke-OpsPython() { ./.venv/bin/python -B "$@"; }
Invoke-OpsPython -c "import sqlite3,sys; print(sys.executable, sys.version, sqlite3.sqlite_version)"
~~~

后文使用相同的 `Invoke-OpsPython` 命令。这是当前终端里的临时函数，负责调用项目解释器并传递参数。重开终端时回到项目根目录，重新执行环境变量和函数定义两行即可。看到解释器位于 `.venv`、版本为 3.14.3 并打印 SQLite 版本后继续。实测 SQLite 为 3.50.4。

### 15 分钟 · 备齐沿用文件和入口

<details>
<summary>从零开始请展开，内含 3 份 CSV、17 个模块、8 份测试。路径均相对于 opsmind-21</summary>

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

入口仍能识别第 13 至 20 章的命令。只有选择 `ledger` 才会加载新模块，因此今天可以先运行 `flow`。

~~~python
import argparse
import csv
import json
import sys
from pathlib import Path

from audit13 import summarize
from reader13 import read_rows


def main() -> int:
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

### 30 分钟 · 从一个问题拆出两条样本

~~~text
Invoke-OpsPython src flow data/challenge.csv --out reports/flow
Invoke-OpsPython src flow data/challenge.csv --check reports/flow
Invoke-OpsPython -c "import json,pathlib; d=json.loads(pathlib.Path('reports/flow/flow.json').read_bytes()); print(len(d['items']),list(d['configs'])); print([(x['expected'],x['body']) for x in d['items'] if x['code']=='C06'])"
~~~

第一次用 `--out` 创建新目录，第二次用 `--check` 重算后逐字节核对两份文件。若目录已经存在，先用检查命令，保留原报告。最后两行应为

~~~text
18 ['base', 'expand', 'rank', 'guard']
[('回答', '复核签字使用 F-12 表单。'), ('拒答', '复核签字不能使用 F-12 表单。')]
~~~

在 `data/challenge.csv` 搜索 C06。问句相同，证据一条肯定、一条否定。这里的“预期”描述评测者希望系统做的事。“拒答”那行如果真的拒答，就算通过。表里的“误放”表示资料不足时仍给出回答。

每个问题分别放进两套四段材料，只有 K3 变化。程序检索相关段落、排序、生成摘录、决定能否回答，最后打分。若你独立学习本章，先掌握这四种配置即可。

| 本章轮次名 | 报告中的配置 | 相对上一行的唯一变化 | 举例 |
|---|---|---|---|
| R01 | base | 基线，按原关键词找资料 | “时钟”未必命中“时钟偏差” |
| R02 | expand | 扩展问法 | “时钟”可以命中“时钟偏差” |
| R03 | rank | 把含目标特征的候选往前排 | 查询时钟时偏向含“秒”的段落 |
| R04 | guard | 检查前把部分问法改写成标准问法 | “用哪张表”触发表单编号检查 |

我们把**一组配置在全部 18 个样本上的结果**称为一轮。四轮取自同一份受控报告，录入的先后顺序按实验设计指定，不能当作四个生产日期。9 对 × 2 侧 × 4 组配置 = 72 条。下一次独立重跑同一配置可以另起轮次名。把同一份报告换名录两遍不会增加独立证据。

**今天的自查**。请在 `flow.json` 搜索 `"code": "C06"`，分别找到两个对象下的 `modes.guard.trace.final`。如果只看 `flow.csv`，能否知道检查器当时拿到的草稿原文？这正是下一步保留完整过程的原因。

<a id="d142"></a>
## 第 142 天｜把一轮和一条分开存

### 15 分钟 · 画出两张表

假如每行只存 `C06, guard, 检查误拒`，你无法区分同题两侧，也无法保留下一次 guard 重跑。试着用铅笔写出下面三行，依次遮住其中一列，观察哪些记录还分得开。

~~~text
runs                               results
seq  name  mode                    seq  code  expected  label
  3  R03   rank  ────────────────→   3  C06   回答      正确引用
  4  R04   guard ────────────────→   4  C06   回答      检查误拒
                   └─────────────→   4  C06   拒答      有候选拒答
~~~

- `runs.seq` 是这份库内的整数主键。`name` 是人给的唯一名称。录入顺序用 `seq`，避免按文字排序时 R10 排在 R2 前面。
- `results.seq` 是外键。`(seq, code, expected)` 合起来才是明细主键。单轮允许 C06 两行，禁止同一侧重复。
- `dataset` 对排序后的编号、预期、问题和证据计算指纹，同题换了数字也能识别。`report` 标记整份输入 JSON。前者用于判断能否逐题对照，后者帮助找回当时的文件。还要保存原文件和程序版本，指纹本身不能还原它们。
- `position` 记录正例目标段落的名次。未召回以及反例都没有目标名次，存 SQL 的 `NULL`。把它填成 0 再算平均排名会让结果看起来更好。
- `detail` 保留原始评分对象的完整内容，按统一格式保存为 JSON。常用字段单独成列，排查一条异常时再打开详细过程。

### 30 分钟 · 保存导入模块

沿着 `ingest → prepare → write` 阅读。先重新运行第 20 章的确定性流程，确认指定的 JSON 与本地结果完全一致，再从中选取目标配置。这样会拒绝改过的评分和截断文件，也会拒绝仅重新排版的 JSON。仅适用于本课程的离线规则，真实模型的历史回答未必可以逐字复现。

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

`scored` 是一个视图。每次访问它时，数据库根据预期和标签计算 0 或 1。手算三行看看，正确引用得 1，检查误拒得 0，有候选拒答得 1。若在每个查询里各写一套成功条件，将来改变计分规则时容易漏改。

**事务边界**。本例每次导入新开连接，先启用外键，再建立表和视图。显式采用 Python 的传统事务模式。第一条 INSERT 启动事务，`with db` 正常退出时提交，抛出异常时回滚。轮次、明细和数量检查在同一事务中。建表在事务之前，首次导入失败可能留下空表。`closing` 负责关闭连接，`with db` 单独使用不会替你关库。

### 15 分钟 · 在草稿库试写

~~~text
Invoke-OpsPython -c "import sys; sys.path.insert(0,'src'); from store21 import ingest; from pathlib import Path; print(ingest(Path('scratch.db'),'trial','base',Path('data/challenge.csv'),Path('reports/flow/flow.json')))"
Invoke-OpsPython -m sqlite3 scratch.db "SELECT code,expected,label FROM results WHERE code='C06' ORDER BY expected;"
~~~

预计先得到 18，再看到 `('C06', '回答', '正确引用')` 和 `('C06', '拒答', '误放')`。重复第一条会触发唯一约束。再查行数，结果应为 18。草稿库不参与明天的正式录入。

~~~text
Invoke-OpsPython -m sqlite3 scratch.db "SELECT count(*) FROM results;"
~~~


<a id="d143"></a>
## 第 143 天｜四轮入库，再问哪一步出错最多

### 20 分钟 · 先读两条统计查询

假设一个轮次里只有 C06 的两条。`SUM(ok)` 能得到通过的条数。怎么判断这对题整体是否通过？只要一侧失败，整对就不能算通过。可以数出所有不同题号，再扣掉至少失败一次的不同题号。两个失败集中在同一对时，只扣一对。下面的 `COUNT(DISTINCT CASE ...)` 利用 COUNT 忽略 NULL 的规则实现这个想法。

先录入全部查询，今天重点看 `TOTALS` 和 `FAILURES`。明后天会逐步拆开另两条。`?` 标记绑定参数的位置。参数交给数据库驱动，命令行里的文本不直接拼进 SQL。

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

`read` 把路径转成文件 URI 并指定 `mode=ro`。这样路径拼错时查询会明确失败，不会留下一个空数据库。`find` 先确认轮次存在，避免把错误名称解释为“这轮没有失败”。查询明细的三个筛选条件对应今天早上画的主键，命令里使用人能读懂的轮次名，程序将它换成 seq。

### 15 分钟 · 把六个动作接到命令行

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

命令从左到右依次指定程序、入口、数据库文件、动作及该动作的参数。`add` 写入数据库。其余五个动作只读数据库，均可用 `--out 新文件名.csv` 另存。用 `Invoke-OpsPython src ledger ledger.db diff --help` 查看两轮的先后顺序。

### 15 分钟 · 四次导入，关闭再打开

以下命令在项目根目录逐行执行。每行完成后进程都会退出。最后一行用新进程读取刚才写入的文件，这就验证了持久化。

~~~text
Invoke-OpsPython src ledger ledger.db add R01 base data/challenge.csv reports/flow/flow.json
Invoke-OpsPython src ledger ledger.db add R02 expand data/challenge.csv reports/flow/flow.json
Invoke-OpsPython src ledger ledger.db add R03 rank data/challenge.csv reports/flow/flow.json
Invoke-OpsPython src ledger ledger.db add R04 guard data/challenge.csv reports/flow/flow.json
Invoke-OpsPython src ledger ledger.db totals
~~~

~~~text
轮次 | 配置 | 条数 | 通过 | 失败 | 整对通过
R01 | base | 18 | 7 | 11 | 0
R02 | expand | 18 | 5 | 13 | 0
R03 | rank | 18 | 10 | 8 | 1
R04 | guard | 18 | 13 | 5 | 4
~~~

随手核对两件事。每轮通过与失败之和应为 18。第二轮比第一轮少 2 条通过，但整对通过数没变。拿 `reports/flow/flow.json` 的 `metrics` 对照，整对通过的分母是 9。请保留这四个轮次，后面所有练习都用它们。

### 10 分钟 · 写出一条 GROUP BY

先让工具汇总，再手写一遍 SQL。`-m sqlite3` 直接打开文件，如果输错路径可能新建空库，请先确认文件名。

~~~text
Invoke-OpsPython src ledger ledger.db failures R04
Invoke-OpsPython -m sqlite3 ledger.db "SELECT s.label,count(*) FROM runs r JOIN scored s USING(seq) WHERE r.name='R04' AND s.ok=0 GROUP BY s.label ORDER BY count(*) DESC,s.label;"
~~~

应该看到误放 3 条、检查误拒 2 条。`WHERE` 先留下 5 条失败，`GROUP BY` 按标签合并，`COUNT(*)` 统计每组行数。尝试去掉 `AND s.ok=0`。多出的两组是正确引用 7 条、有候选拒答 6 条。

把命令中的 R04 换成 R99，再分别用工具和 SQL 查询。SQL 返回空集，工具提示轮次不存在。**空集本身没有交代原因**。以后做报表时，要先知道这批评测是否真的跑过。

<a id="d144"></a>
## 第 144 天｜用一条错误的 JOIN 找出重复计分

### 15 分钟 · 预言错误的结果

今天只比较 R03 和 R04。在纸上给两边各画两张 C06 卡片，写上“回答”“拒答”。现在只要求左右题号相同，把所有能连的线画出来。

| 左边 R03 | 右边 R04 | 应当保留吗 |
|---|---|---|
| C06 回答 | C06 回答 | 是，复查有答案时能否答出 |
| C06 回答 | C06 拒答 | 否，材料从肯定换成了否定 |
| C06 拒答 | C06 回答 | 否，材料从否定换成了肯定 |
| C06 拒答 | C06 拒答 | 是，复查缺少依据时能否拒答 |

一题产生 4 行，9 题就是 36 行。先运行下面两条只读实验。这里直接用名称筛轮次，以免依赖某个文件里的具体序号。

~~~text
Invoke-OpsPython -m sqlite3 ledger.db "SELECT count(*) FROM scored a JOIN scored b ON a.code=b.code WHERE a.seq=(SELECT seq FROM runs WHERE name='R03') AND b.seq=(SELECT seq FROM runs WHERE name='R04');"
Invoke-OpsPython -m sqlite3 ledger.db "SELECT count(*) FROM scored a JOIN scored b ON a.code=b.code AND a.expected=b.expected WHERE a.seq=(SELECT seq FROM runs WHERE name='R03') AND b.seq=(SELECT seq FROM runs WHERE name='R04');"
~~~

先看到 `(36,)`，再看到 `(18,)`。同一视图出现两次叫自连接。两个别名分别代表旧轮和新轮。在这里再加 `a.seq=b.seq` 会使结果变成 0，因为目标恰好是两个不同轮次。也别用 DISTINCT 掩盖错配，证据条件不同的行依然可能长得很像。

### 20 分钟 · 把每一条分到合适的变化类型

回到 `query21.py` 的 `DIFF`。先检查两边的 0 和 1，再比较标签。假如只有一列“发生变化”，未召回变成排序靠后也会被误当成修复。

~~~text
Invoke-OpsPython src ledger ledger.db diff R03 R04 --out diff.csv
~~~

| 之前 → 之后 | 变化 | 行数 | 对总分的贡献 |
|---|---|---:|---:|
| 0 → 1 | 修复 | 4 | +4 |
| 1 → 0 | 退化 | 1 | −1 |
| 1 → 1 | 持续通过 | 9 | 0 |
| 0 → 0，标签相同 | 同类失败 | 4 | 0 |
| 0 → 0，标签改变 | 失败转移 | 0 | 0 |

手算校验。旧版通过 9 + 1 = 10，新版通过 9 + 4 = 13。修复是 C01、C02、C03、C06 的拒答侧，退化是 C06 的回答侧。C06 仍然只有一侧通过。整对通过从 1 增至 4，新增的是 C01、C02、C03。

### 15 分钟 · 从数据库独立验算 CSV

试着不用 Python 循环，直接对两列 0/1 分组。实际输入可以用一条命令。

~~~text
Invoke-OpsPython -m sqlite3 ledger.db "SELECT a.ok,b.ok,count(*) FROM scored a JOIN scored b USING(code,expected) JOIN runs x ON x.seq=a.seq JOIN runs y ON y.seq=b.seq WHERE x.name='R03' AND y.name='R04' GROUP BY a.ok,b.ok ORDER BY a.ok,b.ok;"
~~~

预期输出如下。检查每组行数与上表是否对得上。两边都失败的记录在这里合并成一组。

~~~text
(0, 0, 4)
(0, 1, 4)
(1, 0, 1)
(1, 1, 9)
~~~

### 10 分钟 · 反向比较

~~~text
Invoke-OpsPython src ledger ledger.db diff R04 R03
~~~

交换先后后，C06 回答侧变成修复，拒答侧变成退化。写报告时必须指出比较方向。练习 SQL 的两条输入轮次来自同一份完整报告；工具的 `compare` 还会先检查题库指纹和每轮数量。第 146 天会故意破坏这两个前提。

<a id="d145"></a>
## 第 145 天｜同一道题，两种截然不同的结论

### 25 分钟 · C06 先查排名，再看草稿

~~~text
Invoke-OpsPython src ledger ledger.db history C06
Invoke-OpsPython src ledger ledger.db detail R03 C06 回答
Invoke-OpsPython src ledger ledger.db detail R04 C06 回答
Invoke-OpsPython src ledger ledger.db detail R04 C06 拒答
~~~

历史查询应有 8 行。先确认题库指纹相同，若不同，请先对照当轮原文。下表为了便于阅读，把两侧并排展示。

| 配置 | 正例 K3 名次 | 有充分材料 | 只有否定材料 |
|---|---:|---|---|
| base | 1 | 正确引用 | 误放 |
| expand | 1 | 正确引用 | 误放 |
| rank | 1 | 正确引用 | 误放 |
| guard | 1 | 检查误拒 | 有候选拒答 |

看 R03、R04 两份回答侧的过程，按这个顺序勾画差异。

1. `trace.ranked` 都把 K3 放在最前。`["K3", 1]` 里的数字是特征得分，名次取决于它出现在列表第几项。请用外层 `position` 核对。
2. `trace.draft.text` 都是“复核签字使用 F-12 表单。”，引用也都是 K3。检索、排序、草稿均已给出正确内容。
3. `trace.review.need` 从“未专项检查”变为“复核签字表单编号”。在 `src/aliases19.py` 查找“复核签字用哪张表”，它先将问题改写成了“复核签字表单编号是什么？”。
4. 在 `src/evidence18.py` 找到 `support`。表单规则能识别“复核签字使用的表单编号是 RX-13。”这样的句式，匹配不了“复核签字使用 F-12 表单。”。于是 `value` 为空，`review.decision` 为“缺少所需事实”，`final.text` 变成了拒答。
5. 反例“复核签字不能使用 F-12 表单。”也包含 F-12。如果把规则草率改成“看到编号就放行”，刚修复的反例又会错。请给下一次实验写一对尚未用过的肯定与否定句，先定预期，再让别人保管作独立验证。

### 20 分钟 · C07 解释一次失败转移

~~~text
Invoke-OpsPython src ledger ledger.db history C07
Invoke-OpsPython src ledger ledger.db diff R01 R02
Invoke-OpsPython src ledger ledger.db detail R02 C07 回答
~~~

C07 问“时钟最多能偏离几秒？”。正例的目标原文是“时钟偏差上限为 8 秒。”。第一轮没有召回，第二轮找到却排第 2，第三轮才排第 1 并正确引用。第一次变化属于失败转移，第二次变化才是修复。

再看反例。第一轮碰巧没搜到材料，于是拒答得分。扩展问法后有了相近材料，系统开始误放。试着按 R01 → R02 的全部变化验算。C08 回答侧修复一条，C07、C08、C09 的拒答侧退化三条，所以 7 + 1 − 3 = 5。C07 和 C09 回答侧的失败转移不加分。

### 15 分钟 · 留一条可以被复查的笔记

不用看上面的解答，查 C05。你应该能指出为什么第二轮排序靠后，第三轮排首却检查误拒。提示是观察中文数字“三”和 `support` 里匹配数字的表达式。

~~~text
Invoke-OpsPython src ledger ledger.db history C05
Invoke-OpsPython src ledger ledger.db detail R03 C05 回答
~~~

给笔记写上轮次名、题号、预期、证据原句、最先出现差异的字段和下一步验证。只写“回答有问题”无法让下一位同事重现你的诊断。


<a id="d146"></a>
## 第 146 天｜如何证明半轮数据没有留下来

### 上午 90 分钟 · 做三次故障实验

**实验一，重复录入。** 确认 R04 已存在，再执行同名写入。只执行第一条时应该失败，第二条仍应显示四轮。工具遇到可预期的错误会向标准错误输出原因，进程退出码为 2。PowerShell 可紧接第一条查看 `$LASTEXITCODE`，zsh 用 `echo $?`。

~~~text
Invoke-OpsPython src ledger ledger.db add R04 guard data/challenge.csv reports/flow/flow.json
Invoke-OpsPython src ledger ledger.db totals
~~~

**实验二，损坏一份副本。** 末尾加一个空格，JSON 仍可解析，但字节已经不同。保留原件，在新的文件上做。预计第二条拒绝写入，第三条查不到 bad 轮次。

~~~text
Invoke-OpsPython -c "from pathlib import Path; p=Path('reports/flow/flow.json'); f=Path('spaced.json').open('xb'); f.write(p.read_bytes()+b' '); f.close()"
Invoke-OpsPython src ledger ledger.db add bad guard data/challenge.csv spaced.json
Invoke-OpsPython src ledger ledger.db failures bad
~~~

**实验三，写到最后才出错。** 前两次的失败太早，不能证明写了 17 行后还能撤回。今天要在测试专用临时库直接调用 `write`，分别传入前 17 条和完整 18 条加一条重复明细。第一次在数量检查中抛出 ValueError，第二次在主键处抛出 IntegrityError。每次失败后，轮次和明细都应为 0，随后同一连接仍能成功写入完整一轮。

### 下午 75 分钟 · 保存测试，先读 test_transaction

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

~~~text
Invoke-OpsPython -m unittest -v test_ledger.Ledger.test_transaction
Invoke-OpsPython -m unittest -v test_ledger.Ledger.test_changed_dataset
Invoke-OpsPython -m unittest -v test_ledger
~~~

第二个测试把临时题库中的 F-12 换成 F-13，重新生成一份合法报告。两个轮次都能单独录入，但对比应被拒绝。虽然题号仍有 9 个、数量仍是 18，题目使用的证据已改变。需要查看这次变更时，先用 history 和 detail 看原文，把资料改动与配置改动分开记录。

### 下午 45 分钟 · 亲自破坏一条测试假设，再恢复

在 `test_ledger.py` 的 `test_transaction` 里临时把 `rows[:-1]` 改成 `rows[:]`。这会传入 18 条完整记录。只运行这一项，预期看到 `ValueError not raised`。测试失败说明它确实要求输入残缺。改回 `rows[:-1]`，随后执行以下命令。

~~~text
Invoke-OpsPython -m tabnanny src
Invoke-OpsPython -m tabnanny test_ledger.py
Invoke-OpsPython -m unittest discover -v
~~~

前两条正常时没有输出。全量预期为 92 项沿用测试加 16 项新增测试，共 108 项。测试用临时库，不要为了让测试通过而手动修改 `ledger.db`。

| 遇到的问题 | 哪一层应该发现 | 该检查什么 |
|---|---|---|
| 同名轮次再次写入 | runs 的唯一约束 | 原轮次名、配置和数量都保留 |
| 同轮同题同侧写两遍 | results 的复合主键 | 回滚整轮 |
| 只传了 17 条 | 写入事务的数量检查 | runs 和 results 都不留残缺数据 |
| 题号相同、证据改变 | compare 中的题库指纹 | 拒绝直接算修复和退化 |
| 手动删除过一对样本 | compare 中的完整性检查 | 防止内连接静默丢行 |
| 查询不存在的库 | 只读连接 | 磁盘上不产生新库 |
| 同名 CSV 再次导出 | 文件独占创建模式 | 原 CSV 保留 |

这些约束针对本章固定题库。`totals` 汇总现存明细，手动删过行的库也可能显示一组数字，必须检查每轮是否为 18 条。指纹能辅助对照输入，不能证明库从未被人修改。若来源不可信，请回到保存的原始报告和对应程序重建。

<a id="d147"></a>
## 第 147 天｜换一份程序，把结论再做一遍

### 40 分钟 · 打包命令行

先确认当前目录里没有需要保留的同名归档。只打包 `src` 顶层 Python 文件。数据、环境、测试和数据库都留在外面。生成的 pyz 仍依赖兼容的 Python 解释器。

~~~text
Invoke-OpsPython -c "import zipapp; from pathlib import Path; f=Path('opsmind-eval.pyz').open('xb'); zipapp.create_archive('src',f,filter=lambda p: p.suffix=='.py' and len(p.parts)==1); f.close()"
Invoke-OpsPython opsmind-eval.pyz flow data/challenge.csv --check reports/flow
~~~

看到“两份报告与重跑结果一致”再继续。若有差异，先核对当前程序是否包含今天写的文件、challenge.csv 是否被修改过，暂时不要覆盖旧报告。

### 50 分钟 · 使用新库重做四轮

下面四条写入的是 `packed.db`。用同一个旧库查两次只能验证查询，无法复查打包版的写入。为复用同一份输入，这里先用打包版核对过的 JSON 导入。

~~~text
Invoke-OpsPython opsmind-eval.pyz ledger packed.db add R01 base data/challenge.csv reports/flow/flow.json
Invoke-OpsPython opsmind-eval.pyz ledger packed.db add R02 expand data/challenge.csv reports/flow/flow.json
Invoke-OpsPython opsmind-eval.pyz ledger packed.db add R03 rank data/challenge.csv reports/flow/flow.json
Invoke-OpsPython opsmind-eval.pyz ledger packed.db add R04 guard data/challenge.csv reports/flow/flow.json
Invoke-OpsPython opsmind-eval.pyz ledger packed.db totals
Invoke-OpsPython opsmind-eval.pyz ledger packed.db diff R03 R04 --out packed-diff.csv
Invoke-OpsPython -c "from pathlib import Path; import sys; same=Path('diff.csv').read_bytes()==Path('packed-diff.csv').read_bytes(); print('逐字节一致',same); sys.exit(0 if same else 1)"
~~~

最后一行应显示 `逐字节一致 True`。这里核对了有明确排序的导出内容。数据库文件可能有不同的物理布局，因此主要核对查询结果。接着检查 SQLite 文件结构、外键和业务行数。

~~~text
Invoke-OpsPython -m sqlite3 packed.db "PRAGMA integrity_check;"
Invoke-OpsPython -m sqlite3 packed.db "PRAGMA foreign_key_check;"
Invoke-OpsPython -m sqlite3 packed.db "SELECT count(*),count(DISTINCT seq) FROM results;"
~~~

依次应得到 `('ok',)`、没有违规行、`(72, 4)`。如果第一项通过但只有 54 条，说明文件结构正常，仍缺一轮业务数据。请查 totals 确认缺哪一轮。

### 30 分钟 · 写一份交接意见

先自行回答开头的问题，再展开参考意见。

<details>
<summary>参考意见 · 值班组能否直接采用这条新规则？</summary>

本次只改变了回答检查。R03 到 R04 的逐条通过从 10/18 增至 13/18，整对通过从 1/9 增至 4/9。4 个拒答样本避免了误放，但 C06 的肯定材料也被拦住。两轮草稿和第一名证据都写着“复核签字使用 F-12 表单。”。新版识别出问题需要表单编号，却没有识别这个句式。建议先保留旧版作对照，新增不同编号、不同语序的肯定句和否定句，分别检验漏答与误放。把 C06 两侧留作回归样本，用尚未参与修改的新问题判断能否推广。

本次使用 9 对公开的合成题，未测真实模型、线上流量、延迟或业务损失。凭这 18 条结果无法判断生产环境的净收益。

</details>

### 30 分钟 · 收好复查材料

[实测包](./opsmind-chapter-21-runs.zip)里的 `source` 和 `packed` 是两套独立输出。每套包含流程 JSON、流程 CSV、SQLite 文件、控制台日志和 7 份查询导出。`tests.txt` 是全量运行日志。源码和打包版本分别生成流程报告，均已与第 20 章留存的两份报告对照。两套结果中的 7 份同名查询 CSV 均逐字节一致。

| 想复查的结论 | 打开哪个文件 |
|---|---|
| 逐条与整对表现 | `totals.csv` |
| 最后一轮还剩哪些错误 | `failures-R04.csv` |
| 扩展问法后的失败转移 | `diff-R01-R02.csv` |
| 4 条修复、1 条退化 | `diff-R03-R04.csv` |
| 同题两侧在四轮的轨迹 | `history-C06.csv`、`history-C07.csv` |
| 表单样本为何被拒答 | `detail-R04-C06-回答.csv`，过程列含多行 JSON |

自行导出时在每条查询末尾添加 `--out 文件名.csv`。例如 `Invoke-OpsPython src ledger ledger.db history C07 --out history-C07.csv`。CSV 的空排名表示数据库里的 NULL。请用支持带引号换行的 CSV 阅读器查看详细过程，不能把文件的物理行数当作记录数。

## 常见问题

| 症状 | 排查顺序 |
|---|---|
| 找不到 Invoke-OpsPython | 在项目根目录重建当前终端的临时函数，确认 .venv 路径 |
| 提示报告与本地重跑结果不同 | 先用 flow --check 核对，确认输入是 challenge.csv 和 flow.json，避免用编辑器重新保存 JSON |
| `UNIQUE constraint failed: runs.name` | 先查 totals。若已写入就跳过，确实要重跑则用新的轮次名和对应报告 |
| `unable to open database file` | 核对当前目录、数据库路径和上级目录。第一次请先用 add 建库 |
| 对照表为空或只有一半 | 确认轮次存在、题库一致、每轮 18 条，再检查连接条件 |
| 新版总分增加，但有用户抱怨 | 看 diff 中的退化，再用 history 和 detail 定位正反两侧的差异 |
| 导出时报文件已存在 | 指定新文件名。历史对照表可以用来查回意外变化 |

## 完成检查

- [ ] 只用本文能建立 33 份文件，运行原有八个入口和新增 ledger 入口。
- [ ] 四轮共 72 条，重开终端可以继续查。同轮重复导入失败后原记录仍在。
- [ ] 能手写失败分组，解释错误联表的 36 行和正确联表的 18 行。
- [ ] 能从 C06 找出一条修复和一条退化，从 C07 区分失败转移与修复。
- [ ] 能说明写入中断和题库变化分别由哪一层处理。
- [ ] 108 项测试通过，源码和打包版使用独立数据库，导出的逐条对照一致。

**实测范围**　Windows x64、CPython 3.14.3、SQLite 3.50.4。本章使用标准库和本机文件，未在 macOS 实机测试，也未连接在线服务。

[完整工程](./opsmind-chapter-21.zip) · [逐条对照表](./opsmind-chapter-21-diff.csv) · [实测记录](./opsmind-chapter-21-runs.zip) · [教程目录](../README.md)

**继续下一章的确认点**　完成检查后回复 **继续第 22 章**。下一章把目光移到一次评测执行的中途，练习识别超时、限制重试次数，并记录每次尝试的结果。
