# 第 23 章｜评测跑到一半断了，重启后从哪道题继续？

> 第二阶段 · 6 月第 3 周 · 第 155 至 161 天 · 11 小时。首次安装和录入沿用文件另计。Python 3.14.3 标准库，SQLite 本地文件，本机 HTTP 服务。

终端最后一行显示“正在读取 C02-N”。重开程序，你在数据库里看到了六条尝试记录。有人建议从第七题开始，有人主张删掉进度从头跑。你能只查两列，就指出这两个办法会丢掉什么吗？

先看两份看似相同的现场。两边都是六条记录，最后一条的样本也相同。

| 现场 | sample | n | event | label |
|---|---|---:|---|---|
| 甲 | C02-N | 1 | open | NULL |
| 乙 | C02-N | 1 | received | 有候选拒答 |

乙已经保存了一个有效结果。甲只证明程序曾经准备调用，无法确认当时有没有收到回复。今天的目标是让程序自己区分这两种现场，再让一位没有参与运行的同事根据数据库复算最终成绩。

[第 22 章](../第22章/README.md) · [完整工程 ZIP](./opsmind-chapter-23.zip) · [五组中断对照](./opsmind-chapter-23-comparison.csv) · [中断快照、恢复库、逐题表和测试日志](./opsmind-chapter-23-runs.zip) · [教程目录](../README.md)

## 本周交付

| 课时 | 操作 | 验收结果 |
|---|---|---|
| [第 155 天](#d155) · 60 分钟 | 重跑 18 个样本，拆分主轮、续跑和补测 | 能解释为什么 6 条尝试不等于 6 道题 |
| [第 156 天](#d156) · 60 分钟 | 建立进度库，分两次提交一次调用 | 从 open 判断哪些事实尚不确定 |
| [第 157 天](#d157) · 60 分钟 | 在提交前强制退出子进程 | 查到 3 条已评分、1 条待确认、14 条待执行 |
| [第 158 天](#d158) · 60 分钟 | 在四个不同位置退出并恢复 | 解释 19、18 和 0 次新增调用 |
| [第 159 天](#d159) · 60 分钟 | 仅补测主轮未测项，导出两个版本 | 28 条尝试最终只计 18 个样本 |
| [第 160 天](#d160) · 210 分钟 | 验证并发保护、回滚、补测中断和输入变化 | 17 项新增测试和 142 项全量测试通过 |
| [第 161 天](#d161) · 150 分钟 | 用打包版接管源码版现场，交叉核对 | 独立恢复后逐题结果一致 |

### 从哪一步开始

1. **独立跟做**。本页给出全部 41 份文件。先录入折叠区内的 36 份沿用文件和入口，再按第 156、157、160 天保存 4 份新文件。文件按 UTF-8 保存。
2. **沿用第 22 章**。建立独立目录 `opsmind-23`，复制上一章 `data` 的三份 CSV、`src` 顶层 Python 文件和根目录十份测试。替换 `src/__main__.py`，新增 `src/checkpoint23.py`、`src/resume23.py`、`src/restart23.py`、`test_restart.py`。原工程、旧虚拟环境和练习记录保持原样。
3. **先看恢复效果**。解压[完整工程](./opsmind-chapter-23.zip)，在能看到 src、data 的那一层创建虚拟环境，然后直接从[中断演练](#crash)开始。要复查实测包，请另行解压，保留 before.db 原件，使用副本实验。

~~~text
opsmind-23/
├── data/                    3 份 CSV
├── src/                     27 个 Python 文件，含入口
├── test_*.py                11 份测试
├── .venv/                   以下由练习产生
├── base22/                  上一章的对照
├── scratch.db               第 156 天草稿库
├── lab.db                   提交前中断的主练习库
├── lab.db.lock              本地写入协调文件
├── reserved.db              尚未发请求
├── committed.db             已提交本题
├── complete.db              全部已提交
├── main.csv                 补测前导出
├── final.csv                补测后导出
└── opsmind-eval.pyz         打包版
~~~

**实验边界**。本章只对本机只读 GET 进行恢复。遇到未知结果时，允许在次数上限内再读一次。对创建工单、扣费等带副作用的请求，单靠本地数据库无法知道远端是否已执行。此时应先根据业务唯一编号查询远端结果或使用服务端支持的幂等机制。本文验证每个样本只计一次分，不能保证远端只收到一次请求。

<a id="d155"></a>
## 第 155 天｜先定义什么时候算做完

### 15 分钟 · 确认解释器和沿用模块

用编辑器和终端即可。安装 [CPython 3.14.3](https://www.python.org/downloads/release/python-3143/)，Windows 选择与本机匹配的安装程序并安装启动器，macOS 可用对应安装包。沿用模块含 `type Row = ...` 等语法，Python 3.11 会在入口处报语法错误。数据库随 Python 的 sqlite3 模块使用，无需安装数据库服务、驱动或第三方包。

**Windows PowerShell**。新建工程时执行第一组。解压或已建好目录的读者在工程根目录打开终端，从第二组开始。

~~~powershell
New-Item -ItemType Directory -Path "$HOME\Projects\opsmind-23" -Force
Set-Location "$HOME\Projects\opsmind-23"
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
mkdir -p ~/Projects/opsmind-23/{data,src}
cd ~/Projects/opsmind-23
~~~

~~~bash
python3.14 --version
python3.14 -m venv .venv
export PYTHONUTF8=1
function Invoke-OpsPython() { ./.venv/bin/python -B "$@"; }
Invoke-OpsPython -c "import sqlite3,sys; print(sys.executable, sys.version, sqlite3.sqlite_version)"
~~~

后文使用相同的 `Invoke-OpsPython` 命令。这是当前终端里的临时函数，负责调用项目解释器并传递参数。重开终端时回到项目根目录，重新执行环境变量和函数定义两行即可。看到解释器位于 `.venv`、版本为 3.14.3 并打印 SQLite 版本后继续。实测 SQLite 为 3.50.4。





### 15 分钟 · 保存沿用文件与完整入口

<details>
<summary>从零开始请展开。含 3 份 CSV、23 个模块和 10 份测试，文件名相对于 opsmind-23</summary>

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

`restart` 是新增的第十一个入口，`retry` 仍能独立执行。它们读取同一份题库。本章从执行开始就写入 SQLite，不能凭上一章缺了一半的 JSONL 还原当时没有写下来的状态。

### 30 分钟 · 复现原始成绩

~~~text
Invoke-OpsPython src retry data/challenge.csv run base22 --limit 3
Invoke-OpsPython src retry data/challenge.csv check base22
~~~

如果已经运行过，只执行 check。两次输出的计数都应为

~~~text
样本 18 | 请求 24 | 重试 6 | 计划等待毫秒 400 | 通过 11 | 失败 4 | 未测 3
~~~

**第一次读这套题的同学**。打开 `data/challenge.csv`。9 个问题各有两种证据。带 A 的样本预期可以回答，带 N 的样本预期要拒答。一对题分别计分。程序先算好 guard 的判定，再通过本机 HTTP 服务读取标签。故障只发生在读取环节。以下是主轮前六次尝试，先用手指遮住最后一行。

| 顺序 | 样本 | 本题第几次 | 事件 | 读完这行后已评分几题 |
|---:|---|---:|---|---:|
| 1 | C01-A | 1 | timeout | 0 |
| 2 | C01-A | 2 | received | 1 |
| 3 | C01-N | 1 | received | 2 |
| 4 | C02-A | 1 | http_503 | 2 |
| 5 | C02-A | 2 | received | 3 |
| 6 | C02-N | 1 | 取决于中断位置 | 3 或 4 |

首次超时和首次 503 都消耗了一次机会，但不产生最终分数。用 `COUNT(*)` 直接跳过六道题，会把本来还没处理的题也跳过去。相反，清空重跑会丢失前面三道题的已知结果和当时的故障记录。

从今天开始，把操作分清楚。

| 操作 | 什么时候用 | 哪些记录保持不变 |
|---|---|---|
| resume 续跑 | 主轮仍有未结束的样本 | 已通过、已失败和已结束的未测项 |
| refill 补测 | 主轮全部结束，故障已排除 | 全部主轮记录，尤其是已经确认的失败 |
| export 导出 | 需要交接当前已完成的结论 | 全部执行记录，无须新请求 |

例如 C06-A 提供了“复核签字使用 F-12 表单。”，检查规则误拒了它。这个错误已得到确认。C05-A 的 HTTP 响应却是损坏的 JSON，主轮无法评分。两者都没有得分，但只有 C05-A 应进入补测。

<a id="d156"></a>
## 第 156 天｜一次请求为什么要提交两次

### 15 分钟 · 在纸上划出两条提交线

~~~text
Python                    SQLite                         本机服务
  │  INSERT 第 n 次 open     │                              │
  ├────────────────────────→│ 提交 ①                       │
  │  GET /C02-N/1           │                              │
  ├─────────────────────────┼─────────────────────────────→│
  │←────────────────────────┼─────────── 返回标签 ──────────┤
  │  UPDATE 同一行          │                              │
  ├────────────────────────→│ 提交 ②                       │
  │  重新读状态，决定下一题   │                              │
~~~

第一次提交只保存“给这道题分配了一次尝试”。它让后来的人知道有过一次可能发出的请求。第二次提交把实际事件、标签与耗时一起保存。若在两条线之间退出，只能看见 open。程序重启时把它改成 unknown，保留原序号并消耗一次预算。这样即使反复在同一处中断，也不会无限重发。

**为什么不让一个事务包住网络调用？** 数据库能回滚本地改动，无法收回已经发出的网络请求。把打开的记录先提交，还能在中断后保留尝试痕迹。主进度库在等待 HTTP 时没有未提交的写事务。

### 30 分钟 · 写出进度模块

先读 SCHEMA，再读 reserve 和 finish，最后读 state 与 snapshot。读到 `with db` 时用铅笔标出正常提交和异常回滚分别发生在哪里。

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

| 结构 | 用途 | 约束解决的问题 |
|---|---|---|
| plan | 一份库对应一个运行编号和实验签名 | 题库或关键配置变化时不能接着旧结果跑 |
| jobs | 固定的 18 个样本和本地参照标签 | 未启动的样本也能出现在进度统计里 |
| attempts | 每一次主轮或补测的尝试 | 用阶段、样本、序号联合定位，不覆盖历史 |
| only_one_open | 只有 open 行进入这个唯一索引 | 串行练习中同一时刻最多一条待确认记录 |

`jobs.expected` 是这次本机服务应该返回的 guard 标签。它用于核对是否读对记录。即使参照标签为“检查误拒”，这道样本在服务返回前仍未完成，不能直接拿参照标签给它打分。

`state` 从头读同一阶段、同一题的尝试。若记录以 1、3 开头，或收到结果后还有第 2 次尝试，就停止并报告异常。它不保存一个可重复加一的总分。`snapshot` 始终遍历 18 个样本，每个样本只产生一行。

| 最近一次情况 | 状态 | 下一步 |
|---|---|---|
| 没有尝试，或暂时故障且还可再试 | 待执行 | 申请下一个序号 |
| open | 待确认 | 查询时原样显示，确定接管后再转 unknown |
| unknown 且还有预算 | 待执行 | 重新等一次退避，再按新序号读取 |
| 已收到可信标签 | 通过或失败 | 结束本题 |
| 永久错误、响应损坏或机会耗尽 | 未测 | 主轮停止，等待是否安排补测 |

### 15 分钟 · 草稿库只做第一步

~~~text
Invoke-OpsPython -c "import sys; sys.path.insert(0,'src'); from pathlib import Path; from checkpoint23 import create; create(Path('scratch.db'),Path('data/challenge.csv'))"
Invoke-OpsPython -c "import sys,sqlite3; sys.path.insert(0,'src'); from checkpoint23 import reserve; db=sqlite3.connect('scratch.db'); reserve(db,'main','C01-A',1); db.close()"
Invoke-OpsPython -m sqlite3 scratch.db "SELECT phase,sample,n,event,label FROM attempts;"
~~~

预期 `('main', 'C01-A', 1, 'open', None)`。刚才没有发出请求，数据库却确实有一行。再运行下面两条命令，想想保守处理的代价是什么。

~~~text
Invoke-OpsPython -c "import sys,sqlite3; sys.path.insert(0,'src'); from checkpoint23 import recover; db=sqlite3.connect('scratch.db'); recover(db); db.close()"
Invoke-OpsPython -m sqlite3 scratch.db "SELECT n,event,elapsed_ns FROM attempts;"
~~~

结果为 `(1, 'unknown', None)`。没有可靠耗时，所以空着。代价是本来没发出去的调用也占用了一次机会。收益是面对无法确认的现场，有明确的停止条件。正式代码只在拿到写入控制权后进行接管。


<a id="d157"></a>
## 第 157 天｜在 COMMIT 前退出，再从原库接着跑

### 25 分钟 · 执行器只取还需要做的工作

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

从 `work` 的第一行往下跟。先核对状态，再确认当前动作是否合适，然后接管未完成记录。若主轮已进入补测阶段，再调用 resume 会直接返回 0，避免把补测中断误当成主轮中断。`ExitStack` 把服务启动推迟到真的需要请求时。没有任务时连服务端口也不用申请。

单次尝试按 `reserve → fetch → finish` 执行。每次读取状态都从数据库重新计算是否还有预算。上次如果刚决定等待就中断，恢复时重新等完整的 50 或 100 毫秒，没有扣掉离线期间经过的时间。这是为了保持逻辑简单而选择的保守策略。

### 15 分钟 · 增加五个命令动作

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

命令按 `restart 题库路径 进度库路径 动作` 排列。`init` 独占创建空白练习库。`status` 和 `export` 只读现有库。`resume` 和 `refill` 需要写入权限。指定了不存在的库时，后四个动作都会报错，避免拼错路径后悄悄开始新任务。

<a id="crash"></a>
### 20 分钟 · 第一次真实退出

**请在项目根目录的终端逐行运行**。以下 `--cut` 选项只用于演练。它会让当前练习用的 Python 子进程通过 `os._exit(23)` 立即退出，跳过正常清理流程。不要在承载其他工作的 Python 解释器或笔记本内核里直接调用 interrupt。演练退出后终端仍可继续使用。

~~~text
Invoke-OpsPython src restart data/challenge.csv lab.db init
Invoke-OpsPython src restart data/challenge.csv lab.db resume --cut uncommitted
~~~

预期看到“演练中断 uncommitted，退出码 23”。PowerShell 立即查看 `$LASTEXITCODE`，zsh 使用 `echo $?`。若得到 2，请检查参数、权限或已有同名文件。不要手动删除 SQLite 的日志文件。现在启动另一个进程，只读取状态。

~~~text
Invoke-OpsPython src restart data/challenge.csv lab.db status
Invoke-OpsPython -m sqlite3 lab.db "SELECT sample,n,event,label FROM attempts ORDER BY sample,n;"
~~~

~~~text
尝试记录 6 | 未知 0 | 待执行 14 | 待确认 1 | 通过 3 | 失败 0 | 未测 0
('C01-A', 1, 'timeout', None)
('C01-A', 2, 'received', '正确引用')
('C01-N', 1, 'received', '有候选拒答')
('C02-A', 1, 'http_503', None)
('C02-A', 2, 'received', '正确引用')
('C02-N', 1, 'open', None)
~~~

C02-N 的响应已经回到 Python，程序也执行了 UPDATE，却在退出 `with db` 之前结束了进程。未提交的改动没有成为最终记录。这里只看到先前已提交的 open。status 不会自行把它改成 unknown，因为查看进度的人可能只是在旁观正在工作的进程。

**现在续跑，再重复一次。**

~~~text
Invoke-OpsPython src restart data/challenge.csv lab.db resume
Invoke-OpsPython src restart data/challenge.csv lab.db resume
Invoke-OpsPython -m sqlite3 lab.db "SELECT n,event,label FROM attempts WHERE sample='C02-N' ORDER BY n;"
~~~

~~~text
本次调用 19
尝试记录 25 | 未知 1 | 待执行 0 | 待确认 0 | 通过 11 | 失败 4 | 未测 3
本次调用 0
尝试记录 25 | 未知 1 | 待执行 0 | 待确认 0 | 通过 11 | 失败 4 | 未测 3
(1, 'unknown', None)
(2, 'received', '有候选拒答')
~~~

手算这 19 次。最初顺利结束的三题用了 5 次请求。完整主轮通常要 24 次，所以还要完成 24 − 5 = 19 次调用。第六次的结果丢失，需要再取 C02-N。历史未知数仍是 1，但现在每道题都有主轮结论，待确认数已经归零。

<a id="d158"></a>
## 第 158 天｜只移动中断点，为什么会多出一次调用

### 15 分钟 · 在发送前退出

~~~text
Invoke-OpsPython src restart data/challenge.csv reserved.db init
Invoke-OpsPython src restart data/challenge.csv reserved.db resume --cut reserved
Invoke-OpsPython src restart data/challenge.csv reserved.db status
Invoke-OpsPython src restart data/challenge.csv reserved.db resume
~~~

同样在 C02-N 第一次尝试处退出。这次已经提交 open，却还没有执行 fetch。现场与昨天一致，续跑仍会调用 19 次。两组主轮都是 25 条尝试记录。reserved 实际进入 fetch 的次数为 5 + 19 = 24，uncommitted 为 6 + 19 = 25。这个区别只有在实验中知道中断点时才算得出来。单凭数据库里的 unknown 无法还原真实请求数。

### 15 分钟 · 在提交后退出

~~~text
Invoke-OpsPython src restart data/challenge.csv committed.db init
Invoke-OpsPython src restart data/challenge.csv committed.db resume --cut committed
Invoke-OpsPython src restart data/challenge.csv committed.db status
Invoke-OpsPython src restart data/challenge.csv committed.db resume
~~~

这次 C02-N 已保存标签。status 应显示已通过 4 条，没有待确认记录。剩余调用数为 24 − 6 = 18。最后一次提交和终端打印之间也可能发生中断，所以恢复依据必须来自已经写入数据库的事实。

### 15 分钟 · 在任务完成、尚未导出报告时退出

~~~text
Invoke-OpsPython src restart data/challenge.csv complete.db init
Invoke-OpsPython src restart data/challenge.csv complete.db resume --cut complete
Invoke-OpsPython src restart data/challenge.csv complete.db status
Invoke-OpsPython src restart data/challenge.csv complete.db resume
Invoke-OpsPython src restart data/challenge.csv complete.db export complete.csv
~~~

这次退出发生在主轮最后一个样本提交之后、打印汇总之前。没有报告不代表没有进度。续跑应显示调用 0 次。可以从库直接导出 18 行主轮结果，包括 3 行未测。实验程序刻意把执行和导出分开。若导出时断电留下半份 CSV，保留旧副本并换新文件名重新导出。

### 15 分钟 · 和无中断基线比一次

~~~text
Invoke-OpsPython src restart data/challenge.csv baseline.db init
Invoke-OpsPython src restart data/challenge.csv baseline.db resume
~~~

以下为[实测表](./opsmind-chapter-23-comparison.csv)中的主要列。基线的“现场”取初始化完成时，第一条 resume 启动完整主轮。所有实验都用全新的库，其他条件相同。

| 演练 | 现场记录 | 现场已评分 | 待确认 | 接下来调用 | 主轮总记录 | 历史未知 |
|---|---:|---:|---:|---:|---:|---:|
| baseline | 0 | 0 | 0 | 24 | 24 | 0 |
| reserved | 6 | 3 | 1 | 19 | 25 | 1 |
| uncommitted | 6 | 3 | 1 | 19 | 25 | 1 |
| committed | 6 | 4 | 0 | 18 | 24 | 0 |
| complete | 24 | 15 | 0 | 0 | 24 | 0 |

**自查**。complete 一行只有 15 条已评分，为什么仍能零调用结束？因为剩下 3 条已有明确的未测结论。续跑会尊重原有的停止策略，不能因为程序重启就重置全部题目的重试预算。

<a id="d159"></a>
## 第 159 天｜只补测三道题，保留原来的四个错误

### 15 分钟 · 留存主轮，再找出需要补测的样本

回到第 157 天的 `lab.db`。先导出，后补测，保留主轮的完整交接表。选择补测对象时看每个样本的最后一条主轮尝试，不能把所有出现过超时的题都挑出来。

~~~text
Invoke-OpsPython src restart data/challenge.csv lab.db export main.csv
Invoke-OpsPython -m sqlite3 lab.db "SELECT a.sample,a.n,a.event FROM attempts a WHERE a.phase='main' AND a.n=(SELECT max(b.n) FROM attempts b WHERE b.phase=a.phase AND b.sample=a.sample) AND a.event!='received' ORDER BY a.sample;"
~~~

~~~text
('C03-A', 1, 'http_400')
('C04-A', 3, 'timeout')
('C05-A', 1, 'invalid')
~~~

这条 SQL 只在已确认主轮全部结束时使用。若仍有 open 或等候重试的 timeout，它们也会被条件选中。程序中的 `work` 会先检查主轮是否结束。C01-A 第一次虽超时，第二次已有标签。C02-N 虽保留 unknown，第二次也已成功。按“出现过错误”补测会误选它们。

### 15 分钟 · 补测并验证重复调用

~~~text
Invoke-OpsPython src restart data/challenge.csv lab.db refill
Invoke-OpsPython src restart data/challenge.csv lab.db refill
Invoke-OpsPython src restart data/challenge.csv lab.db resume
Invoke-OpsPython src restart data/challenge.csv lab.db export final.csv
~~~

refill 切换到不注入故障的 clean 服务，模拟读取问题已经排除。它只为主轮未测的样本创建 fill 记录。主轮用过的尝试不删除，补测从第 1 次开始，仍有三次机会。若补测自己也耗尽预算，它仍是未测，不能靠反复运行 refill 获得无限尝试。

三条执行命令的调用数应依次为 3、0、0。补测后状态为

~~~text
尝试记录 28 | 未知 1 | 待执行 0 | 待确认 0 | 通过 13 | 失败 5 | 未测 0
~~~

| 样本 | 主轮结论 | 补测结论 | 理由 |
|---|---|---|---|
| C03-A | 未测 | 通过 | 排除 400 后拿到正确引用 |
| C04-A | 未测 | 通过 | 取消慢响应后拿到正确引用 |
| C05-A | 未测 | 失败 | 现在能读到“检查误拒” |
| C06-A | 失败 | 没有补测 | 主轮已经确认过质量问题 |

通过从 11 增至 13，失败从 4 增至 5，未测从 3 降至 0。C05-A 的证据“时钟偏差上限为三秒。”包含中文数字。原有检查规则没有识别它。此前是损坏的响应遮住了这个问题，补测只让问题重新可见。

### 15 分钟 · 用两种方法核对没有重复计分

~~~text
Invoke-OpsPython -m sqlite3 lab.db "SELECT phase,count(*),count(DISTINCT sample) FROM attempts GROUP BY phase ORDER BY phase;"
Invoke-OpsPython -m sqlite3 lab.db "SELECT sample,count(*) FROM attempts WHERE event='received' GROUP BY sample HAVING count(*)>1;"
Invoke-OpsPython -c "import csv,pathlib,collections; read=lambda p:list(csv.DictReader(pathlib.Path(p).read_text(encoding='utf-8-sig').splitlines())); a,b=read('main.csv'),read('final.csv'); print(len(b),len(set(r['样本'] for r in b))); print(collections.Counter(r['最终结论'] for r in b)); print([r['样本'] for r in b if r['补测尝试']!='0']); print([r['主轮结论'] for r in a]==[r['主轮结论'] for r in b])"
~~~

第一条得到 fill 的 3 条记录、3 个样本，main 的 25 条记录、18 个样本。第二条不应输出任何行。第三条应显示 18 行、18 个唯一编号、13 条通过和 5 条失败，补测列表为 C03-A、C04-A、C05-A，主轮结论核对为 True。两个阶段里都有 C03-A，不能把 18 加 3 当成 21 道题。

### 15 分钟 · 思考补测自己中断时怎么办

假设已经补完 C03-A，程序在 C04-A 读结果时中断。重开后仍然执行 refill。程序会保留 C03-A 的补测结果，处理 C04-A 的待确认尝试，再继续 C05-A。此时执行 resume 只会返回 0，因为主轮已经结束。导出前先看 status，补测开始后剩余的未启动补测项会显示为待执行。

这也是为什么每个阶段都要能解释自己使用了多少次机会。主轮和补测共用的主键若只含 `sample,n`，C04-A 补测的第 1 次就会与主轮第 1 次冲突。


<a id="d160"></a>
## 第 160 天｜把退出、冲突和补测写进自动化测试

### 上午 45 分钟 · 找到能证明恢复有效的断言

只检查最后总分无法发现重算。例如第一次通过加 1，第二次错误地再加 1，另一个样本又被漏掉，最终数字可能碰巧对上。今天从六个方向检查。

| 风险 | 要验证的事实 | 对应测试 |
|---|---|---|
| 两次提交之间退出 | 原有 open 仍在，未提交的标签消失 | test_rollback、test_real_exit |
| 旧进程把同一行写了两次 | 第二次 UPDATE 命中 0 行，已有标签不变 | test_double_finish |
| 任务反复中断 | 三个未知尝试也耗尽该阶段预算 | test_unknown_budget |
| 题库被替换 | 即使文件仍有九对题，也拒绝接管 | test_input_changed |
| 补测自己中断 | 已确认的失败不被改写，待确认样本能继续 | test_partial_fill、test_refill_guard |
| 已经完成又按了一次运行 | 不启动本机服务，不添加记录 | test_no_calls_after_finish |

### 上午 45 分钟 · 先用临时库模拟两位操作者

看 `session` 中的两份连接。主库保留业务记录，旁边的 `.lock` 文件是另一个 SQLite 文件。写入者在这份文件上开启 `BEGIN IMMEDIATE`，直到本次执行结束才关闭连接。另一位遵守同样约定的本机写入者拿不到锁时立即失败。状态查询无需获取这把锁，可以查看已提交的记录。

**文件存在绝不等于锁仍被占用。** 进程退出后，原来连接占用的锁会释放，旁边仍可能有空文件。不要通过删除锁文件接管任务。这个设计只适用于共享同一路径、遵守相同约定的本机程序。直接执行 SQL 的写入者可能绕过它。它不提供多机调度或分布式互斥。

准备一个预测。在 test_two_writers 里，第二个写入者应得到什么异常？第一个退出后第三次能否打开？先读测试再实际运行。若你只想在终端观察，保留一份库副本用于练习，避免在真实工作目录里实验锁冲突。

### 下午 90 分钟 · 保存 17 项测试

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

先挑三条最重要的测试。最后一条会创建专用子进程，在里面触发真实退出，不会终止测试主进程。

~~~text
Invoke-OpsPython -m unittest -v test_restart.Checkpoint.test_two_writers
Invoke-OpsPython -m unittest -v test_restart.Checkpoint.test_partial_fill
Invoke-OpsPython -m unittest -v test_restart.Checkpoint.test_real_exit
Invoke-OpsPython -m unittest -v test_restart
~~~

如果想看到测试阻止错误改动，可在独立副本里把 test_real_exit 预期的 19 临时改为 18，单独跑一次，预期得到实际 19 与预期 18 不符。恢复后再继续。切勿把 `os._exit` 移到测试主进程。它不会像普通异常那样按顺序执行 finally。

### 下午 30 分钟 · 全量回归

~~~text
Invoke-OpsPython -m tabnanny src
Invoke-OpsPython -m tabnanny test_restart.py
Invoke-OpsPython -m unittest discover -v
~~~

正常情况下前两条不打印内容，全量应为 125 项沿用测试加 17 项新增测试，共 142 项。若与固定调用次数有关的断言失败，先查看本机回环请求是否发生额外超时。把偶发环境异常和状态推导错误分开记录。不要为了对上数字而清除旧库。

<a id="d161"></a>
## 第 161 天｜把中断现场交给另一份程序

### 35 分钟 · 先保存程序，再制造一个新现场

以下命令只打包 src 顶层模块。已有同名归档时请使用新文件名并调整后续命令。pyz 需要兼容的 Python 解释器。题库和进度库都保留在外部。

~~~text
Invoke-OpsPython -c "import zipapp; from pathlib import Path; f=Path('opsmind-eval.pyz').open('xb'); zipapp.create_archive('src',f,filter=lambda p: p.suffix=='.py' and len(p.parts)==1); f.close()"
Invoke-OpsPython src restart data/challenge.csv handoff.db init
Invoke-OpsPython src restart data/challenge.csv handoff.db resume --cut uncommitted
Invoke-OpsPython opsmind-eval.pyz restart data/challenge.csv handoff.db status
~~~

看到退出码 23 后，打包版应能看见 6 条尝试记录、1 条待确认和 3 条通过。先核对现场再执行恢复。若 signature 不同，回到原来的 CSV、代码和实验配置检查。签名组合了原题库字节、实验版本、配置、上限与参照标签。它不能替代完整的源码归档。改变规则含义时要同步更新版本标记，不能靠删除签名跳过核对。

### 45 分钟 · 打包版接着做，源码版复查

~~~text
Invoke-OpsPython opsmind-eval.pyz restart data/challenge.csv handoff.db resume
Invoke-OpsPython opsmind-eval.pyz restart data/challenge.csv handoff.db export handoff-main.csv
Invoke-OpsPython opsmind-eval.pyz restart data/challenge.csv handoff.db refill
Invoke-OpsPython opsmind-eval.pyz restart data/challenge.csv handoff.db export handoff-final.csv
Invoke-OpsPython src restart data/challenge.csv handoff.db status
Invoke-OpsPython -c "from pathlib import Path; import sys; checks={x:Path(x+'.csv').read_bytes()==Path('handoff-'+x+'.csv').read_bytes() for x in ('main','final')}; print(checks); sys.exit(0 if all(checks.values()) else 1)"
~~~

对照对象是第 157 天同一中断位置的 lab.db。两项应都为 True。比较的是按固定顺序导出的 CSV，库里的运行编号、时间戳和耗时会不同。若把 committed 和 uncommitted 横向比较，C02-N 的尝试次数会不同，应该逐题比较最终结论，而非要求整张表逐字节一致。

### 40 分钟 · 用 SQL 独立复核

~~~text
Invoke-OpsPython -m sqlite3 handoff.db "PRAGMA integrity_check;"
Invoke-OpsPython -m sqlite3 handoff.db "PRAGMA foreign_key_check;"
Invoke-OpsPython -m sqlite3 handoff.db "SELECT phase,event,count(*) FROM attempts GROUP BY phase,event ORDER BY phase,event;"
Invoke-OpsPython -m sqlite3 handoff.db "SELECT j.sample,count(a.n) FROM jobs j LEFT JOIN attempts a ON j.sample=a.sample AND a.event='received' GROUP BY j.sample HAVING count(a.n)<>1;"
~~~

前两条应得到 `('ok',)` 和空结果。第三条的 main 部分包含 15 条 received、4 条 timeout、3 条 http_503、1 条 http_400、1 条 invalid 和 1 条 unknown。fill 部分有 3 条 received。最后一条应无结果。

为什么最后用 LEFT JOIN？从 jobs 出发，即使某题从未收到过有效结果，它也会带着 NULL 留在分组里，`count(a.n)` 会得到 0。若把事件条件挪到 WHERE，这些缺失的样本会先被滤掉。只有在预期全部已测的补测后，才要求每题恰有一条 received。仅走完主轮时，三条未测记录应被这个查询列出来。

### 30 分钟 · 向下一位同事交接

先给自己出一道题。有人发现 lab.db 的 unknown 仍为 1，要求再跑一次以“消除告警”。你会接受吗？

<details>
<summary>参考交接记录</summary>

本次主轮曾在 C02-N 首次响应写入后、提交前退出。恢复时把该次记录保留为 unknown，第二次读取已得到“有候选拒答”。主轮完成后已评分 15 条，另 3 条因读取故障未测。故障排除后只补测了 C03-A、C04-A 和 C05-A。最终 18 个唯一样本中 13 条通过，5 条失败，没有待确认或待执行项。

unknown 记录的是过去无法确认的那一次，不能靠以后重跑抹掉。当前没有需要追加的调用。下一步应对现有 5 条失败做质量分析，保留原始证据和两份导出表。

</details>

## 如何使用实测包

[实测包](./opsmind-chapter-23-runs.zip)在 `source` 和 `packed` 下分别保存五组实验。baseline 是无中断对照，其余目录名与 --cut 参数相同。每个目录里有以下文件。

| 文件 | 用法 |
|---|---|
| before.db | 执行接管前的快照。baseline 取初始化后的空白进度 |
| progress.db | 主轮与补测结束后的库 |
| main.csv | 补测前的 18 行成绩 |
| final.csv | 补测后的 18 行成绩，仍保留主轮结论 |
| console.txt | 本组动作、调用数量和状态输出 |

每套实验另有 comparison.csv，根目录的 tests.txt 记录全量测试。快照在写入进程退出、状态检查完成且连接关闭后制作。若要复现，请把 `source/uncommitted/before.db` 复制到工程根目录另取文件名，用 status 先核对，再执行 resume 和 refill，最后与同目录下的 final.csv 对照。正在写入的数据库不要直接复制主文件当作一致备份。

## 常见问题

| 现象 | 建议排查 |
|---|---|
| 退出码 23 | 先核对是否主动使用了 --cut。用 status 看现场，再去掉 --cut 继续 |
| database is locked | 确认是否另一个写入者仍在工作。等其结束，避免删除 .lock 或数据库日志 |
| 同一条命令再次执行没有中断 | 演练点只在第一次进入指定尝试时触发。想重做实验需要另建空白库 |
| 未知 1，但待确认 0 | 查询该样本后续序号。过去的未知与当前待处理数量不同 |
| resume 调用 0，仍有未测 | 查看最后一个事件。主轮已结束时，排除故障后执行 refill |
| 补测后失败增加 | 对照 main.csv 与 final.csv，检查过去缺少结果的样本是否暴露质量问题 |
| 导出失败 | 先查是否有待执行或待确认，再核对目标文件是否已存在。重新导出请换新名字 |
| 输入、配置或样本清单不一致 | 使用原始 CSV 与对应版本恢复。不同实验分库存放，勿手改签名 |
| 真实断电后只读打开失败 | 保留数据库及其相关文件。先在可写的完整副本上处理数据库恢复问题，确认一致后再继续。本文只模拟进程退出 |

## 完成检查

- [ ] 能按本页创建 41 份文件，运行新增 restart 入口。
- [ ] 能画出两次提交的位置，说明为什么 reserved 和 uncommitted 有相同现场。
- [ ] 同一中断点恢复后再次执行 resume，新增调用为 0。
- [ ] 能区分待执行、待确认、历史未知、未测和已确认的质量失败。
- [ ] 只为三条主轮未测样本补测，最终按 18 个唯一编号计分。
- [ ] 142 项测试通过，打包版能够接管源码版留下的进度。

**实测范围**　Windows x64、CPython 3.14.3、SQLite 3.50.4、本机 HTTP 服务。两种运行方式分别完成五组实验。测试覆盖受控子进程退出，未模拟真实断电、磁盘损坏、多机抢占或外部业务写入。macOS 命令未做实机验证。

[完整工程](./opsmind-chapter-23.zip) · [五组对照](./opsmind-chapter-23-comparison.csv) · [实测快照和逐题报告](./opsmind-chapter-23-runs.zip) · [教程目录](../README.md)

**继续下一章的确认点**　完成检查后回复 **继续第 24 章**。下一章把本季度的评测工具、运行记录和故障演练整理为一套可交接的验收任务，让另一位使用者独立复现结论。
