# 第 24 章｜换一台电脑，别人能复现你的评测结论吗？

> 第二阶段收尾 · 6 月第 4 周 · 第 162 至 168 天 · 11 小时。首次安装与录入旧文件另计。CPython 3.14.3 标准库，SQLite 与本机 HTTP，离线完成。

你把评测工具交给值班组。对方打开三个文件，看见三种成绩。

- 老报告上写着 **45/50**。
- 新程序输出 **40/40**。
- 新问法挑战只过了 **13/18**。

“到底好没好？昨天断在一半的任务还能接着跑吗？如果我把你的工程目录关掉，这些数字还能复现吗？”

这是第 13 至 23 章的综合验收。你将先当交付人，把程序、题库、预期和中断现场装进一个小目录。然后换成接收人，只拿这份材料重新跑一遍。最后要用具体题号解释改动带来的收益、代价和仍未验证的范围。

[完整工程 ZIP](./opsmind-chapter-24.zip) · [独立接收包 ZIP](./opsmind-chapter-24-kit.zip) · [验收记录表 CSV](./opsmind-chapter-24-checklist.csv) · [双方实测记录 ZIP](./opsmind-chapter-24-runs.zip) · [参考交付报告](./report.md) · [教程目录](../README.md)

## 先选一个角色

**只做接收验收**。下载独立接收包，解压到新目录。进入包含 `accept24.py`、`opsmind-eval.pyz` 和 `before.db` 的那层。确认使用可信来源的课程代码，安装好 CPython 3.14.3 后，在 Windows PowerShell 逐行运行下列命令。macOS 把每行开头的 `py -3.14` 换成 `python3.14`。无需源码、Git、模型账号或外部服务。

~~~powershell
py -3.14 -I -B -X utf8 accept24.py receive ../my-result
py -3.14 -I -B -X utf8 accept24.py check ../my-result
~~~

输出目录须尚不存在。第一条会使用临时本地端口并启动多个短时子进程，请等它结束。第二条只检查已有文件。若只想复查教学实测包，把它单独解压后，在其中的 kit 目录运行第二条，将路径换成 `../receiver`。接下来从[第 165 天](#d165)读起。

**完整跟做**。独立建工程时，本页给出 43 份文件的全文。已有[第 23 章](../第23章/README.md)工程的同学，新建 `opsmind-24`，只复制 data 内三份 CSV、src 顶层 27 份 Python 文件和根目录 11 份测试，再新增根目录 `accept24.py` 和 `test_accept.py`。本章保持旧程序不变，这样同一批输入上的差异才便于解释。也可直接解压完整工程并创建虚拟环境。

**验收纪律**。先在[空白记录表](./opsmind-chapter-24-checklist.csv)的副本里填写自己的证据和判定，再看[参考报告](./report.md)。题库、规则和预期均已公开，这是一场可复现实验，不能当成全新盲测。只有一台电脑时，使用分开的目录和进程，报告里写明没有做跨机器验证。

| 课时 | 任务 | 留下的证据 |
|---|---|---|
| [第 162 天](#d162) · 60 分钟 | 分清三套口径，预先约定通过条件 | 验收表、环境信息 |
| [第 163 天](#d163) · 60 分钟 | 读验收脚本，找出哪些错误必须停止 | 文件清单与退出码规则 |
| [第 164 天](#d164) · 60 分钟 | 源码版生成报告和交付包 | sender、kit、断点快照 |
| [第 165 天](#d165) · 60 分钟 | 新目录独立复现，接管中断任务 | receiver、receipt.json |
| [第 166 天](#d166) · 60 分钟 | 回到 Q43、Q48、Q49 和 C06 解释变化 | 可追溯的逐题结论 |
| [第 167 天](#d167) · 210 分钟 | 破坏输入和输出副本，测试拒收逻辑 | 两项反例、156 项测试 |
| [第 168 天](#d168) · 150 分钟 | 复核计分、评估维护成本、完成交接 | 一页交付报告与下一阶段选择 |

<a id="d162"></a>
## 第 162 天｜先写清要验收的三个问题

### 15 分钟 · 先锁定通过条件

| 问题 | 接受条件 | 即使满足也不能声称 |
|---|---|---|
| 工具能独立复现吗 | 接收端不依赖源码，13 份稳定文件与交付端一致，两次复查能给出相同结论 | 已在各种操作系统上验证 |
| 中断恢复可靠吗 | 从 C02-N 接管，主轮、重复续跑、补测、重复补测分别调用 19、0、3、0 次，每题只有一个有效结果 | 网络请求永远只发一次 |
| 回答质量如何 | 明确列出两类题库、共同可比样本、退化和未测项，回到证据解释变化 | 已达到生产上线标准 |

下面的脚本会检查本章冻结的预期。如果将来修改了规则，成绩即使提高也可能导致验收中止。应先审查差异，再决定是否形成新基线。不能把“改到通过”为目标。

### 15 分钟 · 确认解释器和沿用模块

用编辑器和终端即可。安装 [CPython 3.14.3](https://www.python.org/downloads/release/python-3143/)，Windows 选择与本机匹配的安装程序并安装启动器，macOS 可用对应安装包。沿用模块含 `type Row = ...` 等语法，Python 3.11 会在入口处报语法错误。数据库随 Python 的 sqlite3 模块使用，无需安装数据库服务、驱动或第三方包。

**Windows PowerShell**。新建工程时执行第一组。解压或已建好目录的读者在工程根目录打开终端，从第二组开始。

~~~powershell
New-Item -ItemType Directory -Path "$HOME\Projects\opsmind-24" -Force
Set-Location "$HOME\Projects\opsmind-24"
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
mkdir -p ~/Projects/opsmind-24/{data,src}
cd ~/Projects/opsmind-24
~~~

~~~bash
python3.14 --version
python3.14 -m venv .venv
export PYTHONUTF8=1
function Invoke-OpsPython() { ./.venv/bin/python -B "$@"; }
Invoke-OpsPython -c "import sqlite3,sys; print(sys.executable, sys.version, sqlite3.sqlite_version)"
~~~

后文使用相同的 `Invoke-OpsPython` 命令。这是当前终端里的临时函数，负责调用项目解释器并传递参数。重开终端时回到项目根目录，重新执行环境变量和函数定义两行即可。看到解释器位于 `.venv`、版本为 3.14.3 并打印 SQLite 版本后继续。实测 SQLite 为 3.50.4。

### 30 分钟 · 备齐文件，第一次核对分母

<details>
<summary>独立跟做请展开，含 3 份 CSV、27 个 Python 模块和 11 份测试。按标题相对路径保存，不要复制代码围栏</summary>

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
    if sys.argv[1:2] == ["restart"]:
        from restart23 import restart_cli
        return restart_cli(sys.argv[2:])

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

### `src/checkpoint23.py`

~~~python
"""一本练习库只对应一个固定计划。通过尝试记录推导每题状态。"""
import json
import sqlite3
from contextlib import closing, contextmanager
from uuid import uuid4

from policy22 import decide
from retry22 import sha
from runner14 import now
from service22 import OK_LABELS, samples

SCHEMA = """
CREATE TABLE plan (
    slot INTEGER PRIMARY KEY CHECK(slot=1),
    run_id TEXT NOT NULL, signature TEXT NOT NULL
);
CREATE TABLE jobs (
    sample TEXT PRIMARY KEY NOT NULL, expected TEXT NOT NULL
);
CREATE TABLE attempts (
    phase TEXT NOT NULL CHECK(phase IN ('main','fill')),
    sample TEXT NOT NULL REFERENCES jobs(sample),
    n INTEGER NOT NULL CHECK(n BETWEEN 1 AND 3),
    started TEXT NOT NULL,
    event TEXT NOT NULL,
    label TEXT,
    elapsed_ns INTEGER CHECK(elapsed_ns >= 0),
    PRIMARY KEY(phase, sample, n),
    CHECK((event='received') = (label IS NOT NULL)),
    CHECK((event IN ('open','unknown')) = (elapsed_ns IS NULL))
);
CREATE UNIQUE INDEX only_one_open ON attempts(event) WHERE event='open';
"""

LIMIT = 3
TIMEOUT = 500


def signature(source, labels):
    rules = ["lab23-v1", "guard", "mixed", "clean", LIMIT, TIMEOUT, labels]
    return sha(source.read_bytes() + json.dumps(rules, sort_keys=True).encode())


def create(path, source):
    labels = samples(source)
    token = signature(source, labels)
    with path.open("xb"):
        pass
    with closing(sqlite3.connect(path)) as db:
        db.executescript(SCHEMA)
        with db:
            db.execute("INSERT INTO plan VALUES(1,?,?)", (str(uuid4()), token))
            db.executemany("INSERT INTO jobs VALUES(?,?)", labels.items())


@contextmanager
def session(path, source, write=False):
    mode = "rw" if write else "ro"
    uri = path.resolve().as_uri() + "?mode=" + mode
    with closing(sqlite3.connect(uri, uri=True)) as db:
        db.execute("PRAGMA foreign_keys=ON")
        labels = samples(source)
        row = db.execute("SELECT signature FROM plan WHERE slot=1").fetchone()
        if row != (signature(source, labels),) or dict(db.execute("SELECT * FROM jobs")) != labels:
            raise ValueError("输入、配置或样本清单不一致")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise ValueError("存在未知样本")
        if write:
            # 另一份 SQLite 文件只用来协调本机进程，不存业务进度。
            with closing(sqlite3.connect(str(path.resolve()) + ".lock", timeout=0)) as gate:
                gate.execute("BEGIN IMMEDIATE")
                yield db, labels
        else:
            db.execute("BEGIN")
            yield db, labels


def reserve(db, phase, key, n):
    with db:
        db.execute("INSERT INTO attempts VALUES(?,?,?,?,'open',NULL,NULL)",
                   (phase, key, n, now()))


def finish(db, phase, key, n, event, label, elapsed, hook):
    with db:
        result = db.execute(
            """UPDATE attempts SET event=?,label=?,elapsed_ns=?
               WHERE phase=? AND sample=? AND n=? AND event='open'""",
            (event, label, elapsed, phase, key, n))
        if result.rowcount != 1:
            raise ValueError("找不到待完成的尝试")
        hook("uncommitted")


def recover(db):
    with db:
        db.execute("UPDATE attempts SET event='unknown' WHERE event='open'")


def decision(event, n):
    if event == "unknown":
        return ("retry", 50 * 2 ** (n - 1)) if n < LIMIT else ("exhausted", 0)
    return decide(event, n, LIMIT)


def state(db, phase, key, expected):
    rows = db.execute(
        """SELECT n,event,label FROM attempts
           WHERE phase=? AND sample=? ORDER BY n""", (phase, key))
    count, status, delay, value = 0, "待执行", 0, ""
    for n, event, label in rows:
        if n != count + 1 or status != "待执行":
            raise ValueError(f"{key} 序号不连续或结束后又有记录")
        count = n
        if event == "open":
            status = "待确认"
        elif event == "received":
            if label != expected:
                raise ValueError(f"{key} 标签不一致")
            value = label
            status = "通过" if label in OK_LABELS else "失败"
        else:
            if event not in {"timeout", "unknown", "invalid", "transport"} and not (
                event.startswith("http_") and len(event) == 8 and event[5:].isdigit()
                and 100 <= int(event[5:]) <= 599 and event != "http_200"
            ):
                raise ValueError(f"{key} 事件不合法")
            action, delay = decision(event, n)
            if action != "retry":
                status = "未测"
    return count, status, delay, value


def snapshot(db, labels):
    rows = []
    for key, expected in labels.items():
        a, first, _, old = state(db, "main", key, expected)
        b, second, _, new = state(db, "fill", key, expected)
        if b and first != "未测":
            raise ValueError("补测对象不合法")
        rows.append([key, a, first, b, second if b else "—", new or old,
                     second if b else first])
    if any(r[3] for r in rows) and any(r[2] in ("待执行", "待确认") for r in rows):
        raise ValueError("主轮未结束却有补测记录")
    if any(r[3] for r in rows):
        for row in rows:
            if row[2] == "未测" and row[3] == 0:
                row[4] = row[6] = "待执行"
    return rows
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

### `src/restart23.py`

~~~python
import argparse
import csv
import sqlite3
import sys
from pathlib import Path

from checkpoint23 import create, session
from resume23 import describe, export, work


def restart_cli(argv):
    parser = argparse.ArgumentParser(description="SQLite 断点续跑练习")
    parser.add_argument("source", type=Path)
    parser.add_argument("db", type=Path)
    actions = parser.add_subparsers(dest="action", required=True)
    actions.add_parser("init")
    actions.add_parser("status")
    actions.add_parser("resume").add_argument(
        "--cut", choices=("reserved", "uncommitted", "committed", "complete"))
    actions.add_parser("refill")
    actions.add_parser("export").add_argument("target", type=Path)
    args = parser.parse_args(argv)
    try:
        if args.action == "init":
            create(args.db, args.source)
        writing = args.action in ("resume", "refill")
        with session(args.db, args.source, writing) as (db, labels):
            if writing:
                phase = "main" if args.action == "resume" else "fill"
                calls = work(db, labels, phase, getattr(args, "cut", None))
                print(f"本次调用 {calls}")
            elif args.action == "export":
                export(db, labels, args.target)
            print(describe(db, labels))
    except (OSError, ValueError, csv.Error, sqlite3.Error) as exc:
        print(f"恢复练习失败：{exc}", file=sys.stderr)
        return 2
    return 0
~~~

### `src/resume23.py`

~~~python
import csv
import os
import time
from collections import Counter
from contextlib import ExitStack

from checkpoint23 import TIMEOUT, finish, recover, reserve, snapshot, state
from service22 import fetch, local_service


def interrupt(point):
    print(f"演练中断 {point}，退出码 23", flush=True)
    os._exit(23)


def work(db, labels, phase, cut=None, crash=interrupt):
    rows = snapshot(db, labels)
    if phase == "fill" and any(r[2] in ("待执行", "待确认") for r in rows):
        raise ValueError("请先续跑主轮")
    if phase == "main" and any(r[3] for r in rows):
        return 0
    recover(db)
    calls = 0
    profile = "mixed" if phase == "main" else "clean"
    with ExitStack() as stack:
        port = None
        for key, expected in labels.items():
            if phase == "fill" and state(db, "main", key, expected)[1] != "未测":
                continue
            while True:
                count, status, delay, _ = state(db, phase, key, expected)
                if status != "待执行":
                    break
                if port is None:
                    port = stack.enter_context(local_service(labels, profile, TIMEOUT))
                if delay:
                    time.sleep(delay / 1000)
                n = count + 1

                def hook(point):
                    if cut == point and key == "C02-N" and n == 1:
                        crash(point)

                reserve(db, phase, key, n)
                hook("reserved")
                tick = time.perf_counter_ns()
                event, label = fetch(port, key, n, TIMEOUT, expected)
                elapsed = time.perf_counter_ns() - tick
                calls += 1
                finish(db, phase, key, n, event, label, elapsed, hook)
                hook("committed")
    if cut == "complete" and calls:
        crash("complete")
    return calls


def describe(db, labels):
    rows = snapshot(db, labels)
    counts = Counter(r[-1] for r in rows)
    total, unknown = db.execute(
        "SELECT count(*),count(*) FILTER (WHERE event='unknown') FROM attempts").fetchone()
    return " | ".join([f"尝试记录 {total}", f"未知 {unknown}"] +
                      [f"{s} {counts[s]}" for s in ("待执行", "待确认", "通过", "失败", "未测")])


def export(db, labels, target):
    rows = snapshot(db, labels)
    if any(r[-1] in ("待执行", "待确认") for r in rows):
        raise ValueError("尚未执行完毕，不能导出最终表")
    with target.open("x", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(["样本", "主轮尝试", "主轮结论", "补测尝试", "补测结论", "标签", "最终结论"])
        writer.writerows(rows)
~~~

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

### `test_restart.py`

~~~python
import csv
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "challenge.csv"
sys.path.insert(0, str(ROOT / "src"))

from checkpoint23 import create, finish, recover, reserve, session, snapshot, state
from resume23 import export, work


def noop(point):
    pass


class Checkpoint(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "恢复 23.db"
        self.target = self.path.with_suffix(".csv")
        create(self.path, DATA)

    def put(self, db, key, event, label=None, phase="main", n=1):
        reserve(db, phase, key, n)
        finish(db, phase, key, n, event, label, 1000, noop)

    def test_new(self):
        with session(self.path, DATA) as (db, labels):
            self.assertEqual([r[-1] for r in snapshot(db, labels)], ["待执行"] * 18)

    def test_create_twice(self):
        with self.assertRaises(FileExistsError):
            create(self.path, DATA)

    def test_input_changed(self):
        other = self.path.with_suffix(".txt")
        other.write_bytes(DATA.read_bytes().replace(b"F-12", b"F-13"))
        with self.assertRaises(ValueError), session(self.path, other):
            pass

    def test_unknown_budget(self):
        with session(self.path, DATA, True) as (db, labels):
            for n in (1, 2, 3):
                reserve(db, "main", "C01-A", n)
                self.assertEqual(state(db, "main", "C01-A", labels["C01-A"])[1], "待确认")
                recover(db)
                result = state(db, "main", "C01-A", labels["C01-A"])
                self.assertEqual(result[1], "待执行" if n < 3 else "未测")

    def test_rollback(self):
        def crash(point):
            raise InterruptedError
        with session(self.path, DATA, True) as (db, labels):
            reserve(db, "main", "C01-A", 1)
            with self.assertRaises(InterruptedError):
                finish(db, "main", "C01-A", 1, "received", labels["C01-A"], 10, crash)
            self.assertEqual(db.execute("SELECT event,label FROM attempts").fetchone(), ("open", None))

    def test_double_finish(self):
        with session(self.path, DATA, True) as (db, labels):
            self.put(db, "C01-A", "received", labels["C01-A"])
            with self.assertRaises(ValueError):
                finish(db, "main", "C01-A", 1, "timeout", None, 2, noop)
            self.assertEqual(snapshot(db, labels)[0][-1], "通过")

    def test_only_one_open(self):
        with session(self.path, DATA, True) as (db, labels):
            reserve(db, "main", "C01-A", 1)
            with self.assertRaises(sqlite3.IntegrityError):
                reserve(db, "main", "C02-A", 1)

    def test_two_writers(self):
        with session(self.path, DATA, True):
            with self.assertRaises(sqlite3.OperationalError), session(self.path, DATA, True):
                pass
        with session(self.path, DATA, True):
            pass

    def test_gap(self):
        with session(self.path, DATA, True) as (db, labels):
            self.put(db, "C01-A", "timeout", n=2)
            with self.assertRaises(ValueError):
                snapshot(db, labels)

    def test_after_terminal(self):
        with session(self.path, DATA, True) as (db, labels):
            self.put(db, "C01-A", "invalid")
            self.put(db, "C01-A", "timeout", n=2)
            with self.assertRaises(ValueError):
                snapshot(db, labels)

    def test_mismatched_label(self):
        with session(self.path, DATA, True) as (db, labels):
            self.put(db, "C01-A", "received", "误放")
            with self.assertRaises(ValueError):
                snapshot(db, labels)

    def test_refill_too_early(self):
        with session(self.path, DATA, True) as (db, labels):
            reserve(db, "main", "C01-A", 1)
            with self.assertRaises(ValueError):
                work(db, labels, "fill")
            self.assertEqual(snapshot(db, labels)[0][-1], "待确认")

    def test_export_incomplete(self):
        with session(self.path, DATA) as (db, labels), self.assertRaises(ValueError):
            export(db, labels, self.target)
        self.assertFalse(self.target.exists())

    def test_refill_guard(self):
        with session(self.path, DATA, True) as (db, labels):
            for key, label in labels.items():
                self.put(db, key, "received", label)
            self.put(db, "C06-A", "received", labels["C06-A"], phase="fill")
            with self.assertRaises(ValueError):
                snapshot(db, labels)

    def test_partial_fill(self):
        with session(self.path, DATA, True) as (db, labels):
            for key, label in labels.items():
                if key in ("C03-A", "C05-A"):
                    self.put(db, key, "invalid")
                else:
                    self.put(db, key, "received", label)
            reserve(db, "fill", "C03-A", 1)
            with self.assertRaises(ValueError):
                export(db, labels, self.target)
            self.assertEqual(work(db, labels, "fill"), 2)
            rows = snapshot(db, labels)
            self.assertEqual([r[0] for r in rows if r[3]], ["C03-A", "C05-A"])
            self.assertEqual(sum(r[-1] == "失败" for r in rows), 5)

    def test_no_calls_after_finish(self):
        with session(self.path, DATA, True) as (db, labels):
            for key, label in labels.items():
                self.put(db, key, "received", label)
            with patch("resume23.local_service", side_effect=AssertionError):
                self.assertEqual(work(db, labels, "main"), 0)
                self.assertEqual(work(db, labels, "fill"), 0)
            export(db, labels, self.target)
            with self.assertRaises(FileExistsError):
                export(db, labels, self.target)
        with self.target.open(encoding="utf-8-sig", newline="") as f:
            rows = list(csv.reader(f))[1:]
        self.assertEqual(len(rows), len({r[0] for r in rows}))
        self.assertEqual(len(rows), 18)

    def test_real_exit(self):
        result = subprocess.run(
            [sys.executable, "-B", ROOT / "src", "restart", DATA, self.path,
             "resume", "--cut", "uncommitted"], capture_output=True, timeout=30)
        self.assertEqual(result.returncode, 23, result.stderr)
        with session(self.path, DATA, True) as (db, labels):
            self.assertEqual(snapshot(db, labels)[3][-1], "待确认")
            self.assertEqual(work(db, labels, "main"), 19)
            self.assertEqual(work(db, labels, "main"), 0)
            self.assertEqual(work(db, labels, "fill"), 3)
            self.assertEqual(work(db, labels, "fill"), 0)
            rows = snapshot(db, labels)
            self.assertEqual(sum(r[-1] == "通过" for r in rows), 13)
            self.assertEqual(sum(r[-1] == "失败" for r in rows), 5)
~~~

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

~~~text
Invoke-OpsPython src data/cases50.csv
Invoke-OpsPython src batch data/cases50.csv --plan
Invoke-OpsPython src flow data/challenge.csv
~~~

第一条读取第 12 章已经归档的成绩，第二条只安排本次可以执行哪些任务，第三条让 9 对挑战样本经过完整问答流程。先在纸上写出它们的分母。

| 数据来源 | 一行代表什么 | 可以回答的问题 |
|---|---|---|
| cases50.csv 的历史归档 | 一次历史验收中的一个案例 | 当时的模拟验收怎样记录 |
| 对 cases50.csv 的本地批次 | 一项计划，可能缺少运行条件 | 同一批可执行问答在不同版本上如何变化 |
| challenge.csv | 一种问法配正反两段材料 | 系统能否在有依据时回答、依据不足时拒答 |
| attempts 和执行日志 | 一次读取尝试 | 执行是否完整，调用是否发生重试 |

第 12 章归档的 50 例里包括异常与业务操作，本地问答只能执行其中 40 例。9 对新问法分成 18 条，A 侧应当回答，N 侧应当拒答。不要把 50、40、18 或请求次数加在一起当作总题数。

<a id="d163"></a>
## 第 163 天｜让验收脚本像接收人一样使用工具

### 15 分钟 · 画出交付边界

~~~text
opsmind-24/
├── data/、src/、test_*.py       原工具和测试
├── accept24.py                 新增，独立验收脚本
├── test_accept.py              新增，验收脚本的测试
├── release/                    由 build 生成
│   ├── sender/                 源码版的证据，接收人无需带走
│   └── kit/                    实际交付的八份文件
│       ├── accept24.py
│       ├── opsmind-eval.pyz
│       ├── data/               cases50.csv、dev.csv、challenge.csv
│       ├── before.db           写入结果但尚未提交时中断的快照
│       ├── expected.json       预期清单和 13 份稳定文件的指纹
│       └── manifest.json       上述七个文件的指纹
├── inbox/                      完整复制 kit 到这里
└── receiver/                   接收人新生成的证据
    ├── commands.txt            命令、退出码、标准输出与标准错误
    ├── progress.db             从快照副本接着执行的结果
    ├── receipt.json            这次运行生成的文件清单
    └── …                       报告、逐题表、日志及输入副本
~~~

验收脚本只通过子进程调用旧工具。交付端传入源码目录，接收端传入 pyz 文件。两边共用相同的命令和评分检查。子进程工作目录指向新的证据目录，`-I` 启用解释器隔离模式，`-B` 不生成字节码缓存，`-X utf8` 明确指定 UTF-8。隔离模式不能代替操作系统沙箱，不要运行陌生人提供的可执行包。

### 30 分钟 · 保存完整的根目录脚本

不要放进 src。先顺着 `build → run_suite → review` 读一遍，再顺着 `receive → verify_kit → run_suite → verify_map` 读一遍。最后看 check，它不会重新生成报告。

### `accept24.py`

~~~python
"""独立验收脚本。只通过子进程调用应用，不导入 src。"""
import argparse
import csv
import hashlib
import json
import shutil
import sqlite3
import subprocess
import sys
import zipapp
from collections import Counter
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ("cases50.csv", "dev.csv", "challenge.csv")
FILES = ("accept24.py", "opsmind-eval.pyz", "before.db", "expected.json",
         *(f"data/{name}" for name in DATA))
STABLE = ("audit.json", "stages/stages.csv", "changes/changes.csv",
          "support/support.csv", "dev/pairs.csv", "challenge/pairs.csv",
          "flow/flow.csv", "flow/flow.json", "totals.csv", "diff.csv",
          "mixed/results.csv", "main.csv", "final.csv")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def load(path):
    return json.loads(path.read_bytes())


def save(path, obj):
    with path.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(obj, stream, ensure_ascii=False, indent=2, sort_keys=True)
        stream.write("\n")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def hashes(root, names):
    return {name: digest(root / name) for name in names}


def verify_map(expected, actual):
    require(isinstance(expected, dict) and isinstance(actual, dict), "清单必须是对象")
    for name in sorted(set(expected) | set(actual)):
        require(name in expected and name in actual and expected[name] == actual[name],
                f"缺失、新增或内容变化：{name}")


def verify_kit(root):
    manifest = load(root / "manifest.json")
    require(isinstance(manifest, dict), "无效交付清单")
    verify_map(manifest, hashes(root, FILES))


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def scored(table, field):
    require(len(table) == 18, "逐题表必须有 18 行")
    values = {r[field] for r in table}
    keys = {f"C{i:02d}-{side}" for i in range(1, 10) for side in "AN"}
    require(values == keys, "存在重复或缺失样本")
    return {r[field]: r for r in table}


def review(root):
    audit = load(root / "audit.json")
    require((audit["有效编号"], audit["历史通过"]) == (50, "45/50"), "历史归档不符")
    for version, score in (("source", 37), ("action", 38), ("guard", 40)):
        batch = load(root / version / "summary.json")
        require((batch["planned"], batch["returned"], batch["passed_in_returned"])
                == (50, 40, f"{score}/40"), f"{version} 分母或成绩不符")
    stages = rows(root / "stages/stages.csv")
    require([r["code"] for r in stages if r["source_position"] == "2"
             and r["action_position"] == "1"] == ["Q43"], "排序修复不符")
    changes = rows(root / "changes/changes.csv")
    skipped = [r["code"] for r in changes if r["tag"] == "仍未测"]
    require(skipped == [f"Q{i}" for i in range(31, 40)] + ["Q50"], "未测清单变化")
    require([r["code"] for r in changes if r["tag"] == "恢复通过"] == ["Q48", "Q49"],
            "历史修复清单变化")
    diff = rows(root / "diff.csv")
    plus = [r["编号"] + r["预期"] for r in diff if r["变化"] == "修复"]
    minus = [r["编号"] + r["预期"] for r in diff if r["变化"] == "退化"]
    require(len(diff) == 18 and plus == ["C01拒答", "C02拒答", "C03拒答", "C06拒答"]
            and minus == ["C06回答"], "挑战题修复或退化不符")
    network = load(root / "mixed/summary.json")
    require([network[k] for k in ("样本", "请求", "重试", "通过", "失败", "未测")]
            == [18, 24, 6, 11, 4, 3], "混合故障计数不符")
    flow = rows(root / "flow/flow.csv")
    expected = {r["编号"] + ("-A" if r["预期"] == "回答" else "-N"): r["guard"] for r in flow}
    baseline = scored(rows(root / "mixed/results.csv"), "sample")
    main = scored(rows(root / "main.csv"), "样本")
    final = scored(rows(root / "final.csv"), "样本")
    require(len(flow) == 18 and expected == {k: r["标签"] for k, r in final.items()},
            "补测后标签与 guard 不一致")
    for key, item in baseline.items():
        require(item["verdict"] == main[key]["最终结论"] == final[key]["主轮结论"]
                and item["label"] == main[key]["标签"], f"{key} 主轮变化")
        require(main[key]["补测尝试"] == "0", "主轮报告混入补测")
        if item["verdict"] != "未测":
            require(item["verdict"] == final[key]["最终结论"], f"{key} 已测结论改变")
            require(final[key]["补测尝试"] == "0" and item["label"] == final[key]["标签"],
                    f"{key} 已测项被替换")
    fill = sorted(k for k, r in final.items() if r["补测尝试"] != "0")
    require(all(final[k]["补测尝试"] == "1" and
                final[k]["补测结论"] == final[k]["最终结论"] for k in fill), "补测计分不符")
    require(fill == ["C03-A", "C04-A", "C05-A"], "补测范围不符")
    counts = Counter(r["最终结论"] for r in final.values())
    require(counts == {"通过": 13, "失败": 5}, "最终计分不符")
    failures = sorted(k for k, r in final.items() if r["最终结论"] == "失败")
    require(failures == ["C05-A", "C06-A", "C07-N", "C08-N", "C09-N"], "失败样本变化")
    with closing(sqlite3.connect((root / "progress.db").resolve().as_uri() + "?mode=ro",
                                 uri=True)) as db:
        require(db.execute("PRAGMA integrity_check").fetchall() == [("ok",)], "进度库损坏")
        require(not db.execute("PRAGMA foreign_key_check").fetchall(), "外键错误")
        seen = db.execute("SELECT sample,label FROM attempts WHERE event='received'").fetchall()
        require(len(seen) == 18 and dict(seen) == {k: r["标签"] for k, r in final.items()},
                "数据库和逐题表不一致")
        require(db.execute("SELECT sample,n FROM attempts WHERE event='unknown'").fetchall()
                == [("C02-N", 1)], "中断位置不符")
    return {"历史未测": skipped, "挑战修复": plus, "挑战退化": minus,
            "补测": fill, "最终失败": failures, "稳定文件": hashes(root, STABLE)}


def run_suite(tool, folder, before=None):
    folder.mkdir(parents=True, exist_ok=False)
    runner = tool.resolve()
    for name in DATA:
        shutil.copyfile(tool.parent / "data" / name, folder / name)

    def cmd(*args, code=0):
        result = subprocess.run(
            [sys.executable, "-I", "-B", "-X", "utf8", runner, *args],
            cwd=folder, capture_output=True, encoding="utf-8", timeout=60)
        with (folder / "commands.txt").open("a", encoding="utf-8", newline="\n") as log:
            print(f"[{result.returncode}] {' '.join(args)}", file=log)
            log.write(result.stdout + result.stderr)
        require(result.returncode == code, f"{args} 预期退出码 {code}，实际 {result.returncode}")
        return result.stdout

    old, source = "cases50.csv", "challenge.csv"
    cmd(old, "--out", "audit.json")
    cmd("run", old, "--out", "four")
    cmd("run", old, "--check", "four")
    for variant in ("source", "action", "guard"):
        cmd("batch", old, "--out", variant, "--variant", variant, code=4)
        cmd("batch", old, "--check", variant, code=4)
    cmd("stages", old, "source", "action", "--out", "stages", code=4)
    cmd("compare", old, "action", "guard", "--out", "changes", code=4)
    cmd("support", old, "action", "guard", "--out", "support", code=4)
    for group in ("dev", "challenge"):
        cmd("pairs", group, group + ".csv", "--out", group)
    cmd("flow", source, "--out", "flow")
    cmd("flow", source, "--check", "flow")
    for i, mode in enumerate(("base", "expand", "rank", "guard"), 1):
        cmd("ledger", "ledger.db", "add", f"R0{i}", mode, source, "flow/flow.json")
    cmd("ledger", "ledger.db", "totals", "--out", "totals.csv")
    cmd("ledger", "ledger.db", "diff", "R03", "R04", "--out", "diff.csv")
    cmd("retry", source, "run", "mixed", "--limit", "3")
    cmd("retry", source, "check", "mixed")
    prefix = ("restart", source, "progress.db")
    db = folder / "progress.db"
    if before is None:
        cmd(*prefix, "init")
        cmd(*prefix, "resume", "--cut", "uncommitted", code=23)
        cmd(*prefix, "status")
        shutil.copyfile(db, folder / "before.db")
    else:
        shutil.copyfile(before, db)
    status = cmd(*prefix, "status")
    require("待确认 1" in status and "通过 3" in status, "接管现场不符")
    for action, calls in (("resume", 19), ("resume", 0), ("refill", 3), ("refill", 0)):
        text = cmd(*prefix, action)
        require(text.splitlines()[0] == f"本次调用 {calls}", "恢复调用数不符")
        if action == "resume" and calls == 19:
            cmd(*prefix, "export", "main.csv")
    cmd(*prefix, "export", "final.csv")
    return review(folder)


def inventory(root):
    names = [p.relative_to(root).as_posix() for p in root.rglob("*")
             if p.is_file() and p != root / "receipt.json" and p.suffix != ".lock"]
    return hashes(root, names)


def build(folder):
    folder.mkdir(parents=True, exist_ok=False)
    source = folder / "sender"
    expected = run_suite(ROOT / "src", source)
    kit = folder / "kit"
    (kit / "data").mkdir(parents=True)
    for name in DATA:
        shutil.copyfile(source / name, kit / "data" / name)
    shutil.copyfile(source / "before.db", kit / "before.db")
    shutil.copyfile(ROOT / "accept24.py", kit / "accept24.py")
    zipapp.create_archive(ROOT / "src", kit / "opsmind-eval.pyz",
                          filter=lambda p: p.suffix == ".py" and len(p.parts) == 1)
    save(kit / "expected.json", expected)
    save(kit / "manifest.json", hashes(kit, FILES))


def receive(folder):
    verify_kit(ROOT)
    actual = run_suite(ROOT / "opsmind-eval.pyz", folder, ROOT / "before.db")
    verify_map(load(ROOT / "expected.json"), actual)
    verify_kit(ROOT)
    save(folder / "receipt.json", inventory(folder))


def check(folder):
    verify_kit(ROOT)
    verify_map(load(folder / "receipt.json"), inventory(folder))
    verify_map(load(ROOT / "expected.json"), review(folder))


def main():
    parser = argparse.ArgumentParser(description="OpsMind 第二阶段离线交接验收")
    parser.add_argument("action", choices=("build", "receive", "check"))
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    try:
        {"build": build, "receive": receive, "check": check}[args.action](args.folder)
    except (OSError, ValueError, KeyError, TypeError, IndexError, sqlite3.Error,
            csv.Error, subprocess.TimeoutExpired) as exc:
        print(f"验收中止：{exc}", file=sys.stderr)
        return 2
    print(args.action, "完成。历史计划仍有 10 条未测，挑战题仍有 5 条失败。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
~~~

### 15 分钟 · 判断该停还是继续

有些旧命令的退出码写明了评测结果。只要非零就忽略，和只要非零就终止，都可能得到错误结论。看 `cmd` 的 code 参数，它只接受当前步骤事先约定的一个退出码。

| 退出码 | 对应情形 | 接受方式 |
|---:|---|---|
| 0 | 该步骤按预期完成 | 还要检查样本和输出 |
| 4 | 本地批次仍有需要隔离环境的案例 | 只在指定批次和相关报告中接受，另核对 10 个编号 |
| 23 | 刻意在 C02-N 提交前退出 | 只在交付端制造现场时接受，随后还要检查状态 |
| 2 | 参数、文件、数据或验收条件错误 | 保留现场，停止本次交付 |
| 3 或 5 | 旧批次的执行异常或某些比较产生新增失败 | 本轮预期中没有这些退出码，需排查 |

例如 run 的四条小样本里有一条回答失败，命令仍可能退出 0。反过来，batch 返回 4 却恰好揭示了运行环境的限制。命令是否完成、题目能否执行、回答是否正确是三个独立判断。

**自查**。如果所有版本都把 Q48 答错，而接收端和交付端输出完全一致，应如何判定？执行结果可复现，但本章冻结的 Q48 修复条件不成立。脚本会停止，报告需要指出具体回归。

<a id="d164"></a>
## 第 164 天｜交付端先把自己的结论跑一遍

### 20 分钟 · 创建一份独立交付物

始终在 opsmind-24 根目录运行。若目录已经存在，请给新实验换一个名字，并同步调整下文路径。

~~~text
Invoke-OpsPython -I -X utf8 accept24.py build release
~~~

执行期间会出现一次预定的进程退出，父进程会检查退出码并接管现场。每条子命令最多等待 60 秒，这个上限与第 22 章每次本机 HTTP 调用的 500 毫秒超时是两层不同的限制。正常结束后看到

~~~text
build 完成。历史计划仍有 10 条未测，挑战题仍有 5 条失败。
~~~

若提前停止，先查看 `release/sender/commands.txt` 的最后一条已记录命令和终端错误。若子进程本身超过 60 秒，它可能没有写入这条命令日志。此时只留下 sender 的部分文件，不构成一次完成的交付。

### 20 分钟 · 不靠总分，检查现场

~~~text
Invoke-OpsPython -m sqlite3 release/kit/before.db "SELECT sample,n,event,label FROM attempts ORDER BY sample,n;"
Invoke-OpsPython -c "import pathlib,json; p=pathlib.Path('release/kit'); print(sorted(json.loads((p/'manifest.json').read_bytes()))); print(len(json.loads((p/'expected.json').read_bytes())['稳定文件']))"
~~~

现场应该是六条尝试，其中 C01-A 和 C02-A 各用两次请求才完成，C01-N 一次完成，C02-N 只有一条 open。第 23 章用第一次事务保存尝试，第二次事务写入结果。子进程在更新结果后、第二次提交前退出，因而快照里只有前三条已评分。生成脚本先等子进程退出并检查状态，在没有活动写入的情况下复制进度。不要把直接复制正在写入的主库文件当成通用备份方式。

### 20 分钟 · 明确哪些文件应该一样

| 对照方式 | 文件 | 理由 |
|---|---|---|
| 两边逐字节比较 | audit.json；stages、changes、support 各一份 CSV；dev 和 challenge 两份 pairs.csv | 输入和判定固定，列顺序也固定，共 6 份 |
| 两边逐字节比较 | flow 下 CSV 与 JSON，totals.csv、diff.csv、mixed/results.csv、main.csv、final.csv | 问答过程、配置对照和逐题成绩固定，共 7 份 |
| 只核对本轮完整性 | 含运行编号、耗时的日志与汇总，SQLite 文件，commands.txt | 每次运行的时间、编号或存储布局可能不同 |

三份清单各负责一件事。manifest 检查带来的文件是否变化，expected 对照这一版程序应当得到的结果，receipt 复查接收端这次产生的文件。指纹用来发现意外变化。如果文件和清单被一起替换，不能单靠这组指纹证明来源可信。


<a id="d165"></a>
## 第 165 天｜只带走八个文件，在新目录接手

### 15 分钟 · 离开交付端的工作目录

完整跟做的同学执行以下命令，将 kit 复制到独立的 inbox。为便于沿用第 162 天的解释器函数，命令仍从工程根目录发起。脚本根据自身所在目录找程序包、题库与快照，子进程只在新证据目录运行。若要做更严格的交接，把 kit 单独交给另一位同事，按本章开头的接收路线操作。

~~~text
Invoke-OpsPython -c "from pathlib import Path; import shutil; p=shutil.copytree('release/kit',Path('inbox')); print(sorted(x.name for x in p.iterdir())); print(sum(x.is_file() for x in p.rglob('*')))"
~~~

必须能看到八个文件。这里没有 src、.venv、tests 或 sender。如果使用独立接收包，后面的 `inbox/accept24.py` 换成你实际解压出来的文件路径，`receiver` 换成你自己的结果目录。不要在同一个结果目录运行两次 receive。

### 20 分钟 · 从接收包独立重跑

~~~text
Invoke-OpsPython -I -X utf8 inbox/accept24.py receive receiver
Invoke-OpsPython -I -X utf8 inbox/accept24.py check receiver
~~~

第一次先查七个交付文件，随后由 pyz 重跑评测。接收端直接复制 before.db 到 receiver/progress.db，绝不会为了得到相同结果先删库重建。最后复查输入、比较两边的稳定文件与逐题条件，完成后才写 receipt.json。第二条只读接收端留下的材料，不启动 HTTP 服务。

实测中交付端调用 34 次，接收端调用 31 次。少的三条用于初始化、主动退出和复制前检查。可以在各自的 commands.txt 中逐行查到。接收端的 source 子目录是名叫 source 的评测版本输出，不含 Python 源码。

### 15 分钟 · 查恢复是否真的发生

~~~text
Invoke-OpsPython -c "from pathlib import Path; s=Path('receiver/commands.txt').read_text(encoding='utf-8').splitlines(); print([x for x in s if x.startswith('本次调用')]); print(sum(x.startswith('[4]') for x in s))"
Invoke-OpsPython -m sqlite3 receiver/progress.db "SELECT sample,n,event,label FROM attempts WHERE sample='C02-N' ORDER BY n;"
Invoke-OpsPython -m sqlite3 inbox/before.db "SELECT sample,n,event,label FROM attempts WHERE sample='C02-N' ORDER BY n;"
~~~

第一条应得到 19、0、3、0 四个调用数和 9 次事先约定的退出码 4。第二条包含历史 unknown 和第二次读取的“有候选拒答”。第三条仍只有第一次的 open。先读原件，再看副本，可以证明接收人没有把交付现场当作可随意改写的工作库。

| 动作 | 调用次数 | 操作后的成绩 |
|---|---:|---|
| 第一次 resume | 19 | 11 通过、4 失败、3 未测 |
| 第二次 resume | 0 | 无变化 |
| 第一次 refill | 3 | 13 通过、5 失败、0 未测 |
| 第二次 refill | 0 | 无变化 |

### 10 分钟 · 记录交付边界

~~~text
Invoke-OpsPython -c "from pathlib import Path; import json; r=json.loads(Path('receiver/receipt.json').read_bytes()); print(len(r)); print('progress.db' in r, 'receipt.json' in r, 'progress.db.lock' in r)"
~~~

本版本预期 `39` 和 `True False False`。收据不包含自己及用于协调进程的 .lock 文件。请把个人笔记、截图和验收表放在 receiver 外面。目录中新增其他文件，check 也会拒收，便于识别两轮报告误混在一起的情况。

<a id="d166"></a>
## 第 166 天｜找出三处真正的改进和一处代价

### 15 分钟 · 在相同 40 例上比较三个版本

打开 receiver 下 source、action、guard 三个目录的 summary.json。每个版本的计划都有 50 例，40 例返回。先确认 changes/changes.csv 里的未测项没有发生变化，再比较共同的问答样本。

| 版本 | 已执行的问答 | 已确认通过占全计划 | 变化 |
|---|---:|---:|---|
| source | 37/40 | 37/50 | 参照 |
| action | 38/40 | 38/50 | 1 条恢复通过 |
| guard | 40/40 | 40/50 | 再恢复 2 条 |

三版都缺 Q31 至 Q39 及 Q50。它们需要隔离的应用环境，不能从历史归档借来十个旧成绩填空。45/50 是历史记录，40/40 是当前只对已返回问答的统计。这里没有得到“全计划新版本下降五分”或“全计划百分之百通过”的证据。

### 15 分钟 · 用三条原始记录解释增量

~~~text
Invoke-OpsPython -c "from pathlib import Path; import csv; read=lambda p:csv.DictReader(Path('receiver',p).read_text(encoding='utf-8-sig').splitlines()); print([r for r in read('stages/stages.csv') if r['code']=='Q43']); print([r for r in read('support/support.csv') if r['code'] in ('Q48','Q49')])"
~~~

1. **Q43**。source 已召回 A03 与 A04，目标 A04 只排第 2，实际引用 A03。action 把 A04 调到第 1，最终引用也变成 A04。要保留这次改进，回归测试必须同时看候选、排名和引用。
2. **Q48**。用户需要复核签字表单编号。旧规则引用了相关段落，却没有足够材料回答编号。guard 把这次引用改为资料不足，结果从失败转为通过。
3. **Q49**。用户需要时钟偏差上限。出现“时钟偏差”四个字还不能证明上限是多少。检查器在没有所需事实时拒答，避免把主题相关当成答案充分。

尝试复述：每个改动修复的首个问题在哪里？如果只保存最终回答，会少哪一段证据？把你的答案填入记录表。

### 15 分钟 · 换一组新问法，检查规则代价

~~~text
Invoke-OpsPython -c "from pathlib import Path; import csv; d=list(csv.DictReader(Path('receiver/diff.csv').read_text(encoding='utf-8-sig').splitlines())); print([(r['编号'],r['预期'],r['变化']) for r in d if r['变化'] in ('修复','退化')])"
Invoke-OpsPython -I -X utf8 inbox/opsmind-eval.pyz ledger receiver/ledger.db detail R04 C06 回答
~~~

在完整流程的 rank → guard 对照中，C01、C02、C03、C06 的拒答侧修复，C06 回答侧退化。新旧通过数分别为 13 和 10。旧版能直接引用“复核签字使用 F-12 表单。”，新版要求识别表单编号，却没有覆盖这种语序。把这条误拒登记为已知问题。

`challenge/pairs.csv` 观察的是单段证据检查，`diff.csv` 观察的是检索、排序、回答和检查串起来之后的变化。两组实验使用同一批题，这次得出一致的修复与退化清单，不代表获得了两份独立的泛化证据。

### 15 分钟 · 再看覆盖率为什么改变

~~~text
Invoke-OpsPython -c "from pathlib import Path; import csv; d=list(csv.DictReader(Path('receiver/final.csv').read_text(encoding='utf-8-sig').splitlines())); print([(r['样本'],r['主轮结论'],r['最终结论']) for r in d if r['补测尝试']!='0']); print([r['样本'] for r in d if r['最终结论']=='失败'])"
~~~

C03-A、C04-A 补测通过，C05-A 补测失败。故障排除后，多看到了一条原来被损坏响应遮住的误拒。C06-A 已经有结果，不能因为答错就把它当作未测重跑。最终五条失败是 C05-A、C06-A、C07-N、C08-N、C09-N，包含两条误拒和三条误放。

至此可分别回答三个问题。工具能否复现，看交付文件和接管步骤。哪几题的回答变好，看同输入上的逐条差异。还有哪些没测，看每个计划自己的缺口。不要把完成挑战题的三条补测误写成补齐了历史批次的十条异常案例。

<a id="d167"></a>
## 第 167 天｜主动做坏两份副本，确认错误不会被放过

### 上午 45 分钟 · 修改交付输入

在新的副本里给 challenge.csv 追加一个换行。用追加操作只是为了稳定制造一个字节差异。原始 inbox 和 receiver 均保留不动。

~~~text
Invoke-OpsPython -c "import shutil; from pathlib import Path; p=shutil.copytree('inbox',Path('bad-input'))/'data'/'challenge.csv'; p.write_bytes(p.read_bytes()+bytes([10]))"
Invoke-OpsPython -I -X utf8 bad-input/accept24.py receive refused
~~~

预期提示 `缺失、新增或内容变化：data/challenge.csv`，退出码为 2。PowerShell 立即输入 `$LASTEXITCODE`，zsh 使用 `echo $?`。因为校验在启动程序前执行，refused 不会被创建。若错误提示是“目录已存在”，请确认前一轮操作没有留下同名目录。

### 上午 45 分钟 · 修改接收端结果

这次保留输入，单独复制输出，给 final.csv 追加一个空行。文件在表格软件里可能看起来完全一样。

~~~text
Invoke-OpsPython -c "import shutil; from pathlib import Path; p=shutil.copytree('receiver',Path('bad-output'))/'final.csv'; p.write_bytes(p.read_bytes()+bytes([10]))"
Invoke-OpsPython -I -X utf8 inbox/accept24.py check bad-output
Invoke-OpsPython -I -X utf8 inbox/accept24.py check receiver
~~~

副本应以 2 退出，指出 final.csv。原件仍能通过。说明本次收据可以发现文件在交接后发生变化。不要在坏副本里重新计算收据来消除报错，应查明为何改变、是否需要重新执行，以及哪份记录应该保留。

**额外练习**。判断仅改一条耗时是否需要让不同运行的结果比较失败。两次独立执行的耗时允许不同；同一次执行的原始日志被人改写，收据应报告变化。比较范围不同，结论也不同。

### 下午 75 分钟 · 保存根目录的验收测试

### `test_accept.py`

~~~python
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import accept24 as app


class Acceptance(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.table = [{"sample": f"C{i:02d}-{s}"} for i in range(1, 10) for s in "AN"]

    def make_kit(self):
        for name in app.FILES:
            path = self.base / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(b"sample")
        app.save(self.base / "manifest.json", app.hashes(self.base, app.FILES))

    def test_order(self):
        self.assertEqual(app.scored(self.table, "sample"), app.scored(self.table[::-1], "sample"))

    def test_duplicate(self):
        self.table[-1] = self.table[0]
        with self.assertRaisesRegex(ValueError, "重复"):
            app.scored(self.table, "sample")

    def test_missing_side(self):
        with self.assertRaisesRegex(ValueError, "18"):
            app.scored(self.table[:-1], "sample")

    def test_wrong_side(self):
        self.table[2] = {"sample": "C02-X"}
        with self.assertRaises(ValueError):
            app.scored(self.table, "sample")

    def test_changed_input(self):
        self.make_kit()
        app.verify_kit(self.base)
        (self.base / "data/challenge.csv").write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "challenge.csv"):
            app.verify_kit(self.base)

    def test_missing_checkpoint(self):
        self.make_kit()
        (self.base / "before.db").unlink()
        with self.assertRaises(FileNotFoundError):
            app.verify_kit(self.base)

    def test_refuse_before_launch(self):
        self.make_kit()
        (self.base / "opsmind-eval.pyz").write_bytes(b"broken")
        with patch.object(app, "ROOT", self.base), patch.object(app, "run_suite") as runner:
            with self.assertRaises(ValueError):
                app.receive(self.base / "new")
            runner.assert_not_called()

    def test_extra_report(self):
        expected = app.inventory(self.base)
        (self.base / "late.csv").write_bytes(b"extra")
        with self.assertRaisesRegex(ValueError, "late.csv"):
            app.verify_map(expected, app.inventory(self.base))

    def test_missing_log(self):
        p = self.base / "events.jsonl"
        p.write_bytes(b"{}")
        expected = app.inventory(self.base)
        p.unlink()
        with self.assertRaises(ValueError):
            app.verify_map(expected, app.inventory(self.base))

    def test_receipt_and_lock(self):
        app.save(self.base / "receipt.json", {})
        (self.base / "progress.db.lock").touch()
        self.assertEqual(app.inventory(self.base), {})

    def test_changed_result(self):
        with self.assertRaisesRegex(ValueError, "最终失败"):
            app.verify_map({"最终失败": ["C05-A"]}, {"最终失败": ["C06-A"]})

    def test_existing_output(self):
        with self.assertRaises(FileExistsError):
            app.run_suite(self.base / "missing.pyz", self.base)

    def test_changed_receipt(self):
        with self.assertRaises(ValueError):
            app.verify_map([], {})

    def test_existing_summary(self):
        path = self.base / "summary.json"
        app.save(path, {"count": 18})
        with self.assertRaises(FileExistsError):
            app.save(path, {"count": 24})
        self.assertEqual(app.load(path), {"count": 18})
~~~

先运行这 14 项，再执行全部测试。这里使用工程根目录的普通解释器调用 unittest，才能从根目录导入 accept24。子进程调用旧工具时仍使用隔离模式。

~~~text
Invoke-OpsPython -m tabnanny accept24.py
Invoke-OpsPython -m tabnanny test_accept.py
Invoke-OpsPython -m unittest -v test_accept
Invoke-OpsPython -m unittest discover -v
~~~

上章的 142 项加本章的 14 项，共 156 项。前两条正常时没有输出。新增测试针对清单变化、重复样本、缺少文件和拒绝覆盖。真正的端到端运行由 build、receive、check 三步完成；仅单元测试全绿不能替代实际交接。

### 下午 45 分钟 · 对照失败位置排查

| 现象 | 先找什么 | 处理方式 |
|---|---|---|
| build 找不到 src | 当前脚本旁是否有工程源码 | 回到完整工程构建，接收包只做 receive 和 check |
| 某条子命令退出码不对 | 对应证据目录下 commands.txt 的最后几行 | 先读具体报错，保留现场，修复后换新目录 |
| 收到“混合故障计数不符” | mixed/attempts.jsonl 里的 timeout 和 http_503 | 排查本机额外延迟，记录异常运行，再独立重测 |
| 找不到 pyz 或 before.db | 是否只拿走了脚本 | 重新复制完整 kit，保留 data 子目录 |
| 只在换目录后失败 | 是否对应同一份输入，能否启动本机服务 | 不要从原工程临时导入缺失模块来掩盖交付缺陷 |
| check 提示清单不同 | 是输入文件、导出报告还是临时新增的笔记 | 确认来源，笔记另存，保留原件 |
| 已有同名输出目录 | 是否想查看旧交付 | 复查用 check，重新运行用全新的输出目录 |


<a id="d168"></a>
## 第 168 天｜一页报告完成第二阶段交接

### 40 分钟 · 从底层记录复核三个结论

先不用脚本打印的汇总。在接收端数据库执行以下查询，核对样本身份、补测范围与完成次数。

~~~text
Invoke-OpsPython -m sqlite3 receiver/ledger.db "SELECT r.name,r.mode,count(*),sum(s.ok) FROM runs r JOIN scored s USING(seq) GROUP BY r.seq,r.name,r.mode ORDER BY r.seq;"
Invoke-OpsPython -m sqlite3 receiver/progress.db "SELECT phase,count(*),count(DISTINCT sample) FROM attempts GROUP BY phase ORDER BY phase;"
Invoke-OpsPython -m sqlite3 receiver/progress.db "SELECT j.sample,count(a.n) FROM jobs j LEFT JOIN attempts a ON a.sample=j.sample AND a.event='received' GROUP BY j.sample HAVING count(a.n)<>1;"
~~~

第一条每轮都是 18 条，依次通过 7、5、10、13 条。第二条主轮 25 次尝试记录涉及 18 个样本，补测 3 次涉及 3 个样本。最后一条应无返回行。这里要求每个样本恰有一条已接收记录。不能从 attempts 总行数推断题目数量，也不能据此证明远端只处理过一次请求。

### 35 分钟 · 衡量维护成本

填一张取舍表。每行至少举一个这次真正发生的现象，写清谁能从中受益、哪种故障仍可能出现。

| 功能 | 可量化的收益 | 要付出的代价 | 决定 |
|---|---|---|---|
| 逐题对照 | 能发现净增 3 条背后的 1 条退化 | 要维护稳定的编号和预期侧 | 保留 |
| 本机有限重试 | 相同故障下从 12 条已测恢复到 15 条 | 第 22 章实测多发 6 次请求，有额外等待 | 仅保留在可安全重复的读取环节 |
| 断点记录 | 接管后再次运行不增加调用 | 每次尝试有两次提交，未知尝试占用预算 | 保留，并监控未知记录比例 |
| 字节级复查 | 能指出被改动的具体文件 | 格式、编码、排序变化也会触发拒收 | 固定输出保留；动态日志只做同轮检查 |
| 对外在线接口 | 此次离线交付没有调用方需要它 | 需要额外管理权限、部署和服务故障 | 本轮暂缓 |

第 22 章的重试收益引用的是[固定故障对照实验](../第22章/opsmind-chapter-22-comparison.csv)，不是从本章单组运行推算出来的。若计划更换超时或重试次数，再跑一组单变量实验。

### 45 分钟 · 完成交付报告

按下面四段自己写一次，再对照[参考交付报告](./report.md)。每个数字都要附一个相对路径或可复查命令。

1. **环境与复现方式**。交付了哪些材料？是在同机新目录、另一台电脑，还是由另一位同事复测？没有做过的验证明确标为未测。
2. **同输入改动效果**。写出可比集合、版本、Q43 与 Q48、Q49 的变化。解释 C06 为什么同时出现在修复和退化清单里。
3. **已知风险与边界**。列出历史计划 10 条未测与挑战题 5 条失败。两组编号和含义不同。另列未接入的真实模型和未验证的业务写入。
4. **保留、延期与下一步**。说明哪些成本值得承担，哪个风险需要先消除。不要只写“优化模型”，要给下一位同事一条可执行的验证任务。

### 30 分钟 · 独立复述，选择下一阶段任务

关掉报告，让同伴从下面的问题中任挑两题。独自练习时可先录下答案，再打开证据核对。

- 既然已经 40/40，为什么不能批准全量上线？
- 如果没有源代码，怎样确认接收端真的接管了中断现场？
- 为什么 C05-A 补测后失败数反而增加？
- 如果下一轮调整检查规则，哪些固定预期需要重新审查？
- 只能保留两项测试时，你会用哪些具体故障说明选择？

给下一阶段保留一个可重复的交互问题。建议从第一季度应用选“切换手册版本后，旧请求晚到”这个场景。冻结同一份材料、接口延迟和预期画面，再比较 Vue 与 React 的处理。先确认现有行为，避免同时更换框架、数据与接口。

## 实测包怎么读

[完整实测材料](./opsmind-chapter-24-runs.zip)按下面的角色分开保存。请将原件保留在工作目录之外。

| 路径 | 用途 |
|---|---|
| sender/commands.txt | 交付端源码版执行经过，包括预定的退出码 23 |
| kit/ | 当时冻结的八个接收文件，与独立接收包内容相同 |
| receiver/commands.txt | 不带源码独立执行的记录 |
| receiver/receipt.json | 接收端本轮证据清单 |
| receiver/changes/、receiver/support/ | 旧题版本对照与拒答依据 |
| receiver/flow/、receiver/ledger.db、receiver/diff.csv | 挑战题全流程、四轮评分与逐条变化 |
| receiver/mixed/、receiver/progress.db | 故障读取与中断恢复记录 |
| receiver/main.csv、receiver/final.csv | 补测前后逐题结果 |
| tests.txt、negative.txt | 全量测试与两项故障注入的实际输出 |

## 完成检查

- [ ] 能仅凭本页的 43 份工程文件建出交付目录，旧工具的 11 个入口可运行。
- [ ] 只带走 kit，不依赖 src 和旧输出，接收人能完成 receive 和 check。
- [ ] 能指出哪 13 份文件必须一致，为什么不直接比较整份数据库。
- [ ] 能区分历史归档 45/50、可执行问答 40/40、挑战题 13/18。
- [ ] 损坏输入和结果的副本均被拒收，原件仍可复查，156 项测试通过。
- [ ] 完成一页交付报告，说明维护成本、保留范围、已知失败和未测项。

**实测范围**　Windows x64、CPython 3.14.3、SQLite 3.50.4，同机隔离目录与独立进程，本地 HTTP 读取。未由第二位真人独立操作，未在另一台机器或 macOS 上验证，未接入在线模型或真实业务环境。

[完整工程](./opsmind-chapter-24.zip) · [独立接收包](./opsmind-chapter-24-kit.zip) · [空白验收表](./opsmind-chapter-24-checklist.csv) · [参考交付报告](./report.md) · [教程目录](../README.md)

**第二阶段完成后的确认点**　完成交接后回复 **继续第 25 章**。下一阶段从手册版本切换与请求清理入手，在相同交互条件下对照 Vue 与 React 的状态更新和渲染时机。
