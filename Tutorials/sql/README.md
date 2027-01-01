# SQL 零基础实战｜从查两台设备到写出一张日报

假设今天是 2027 年 1 月 10 日，你刚接班，要回答三个问题。**A 站有哪些设备？哪些待复核告警还没建工单？昨天每站有多少条告警，没发生告警的站能不能也列出来？** 你会用同一份虚构数据，先查出两行，再逐步写出完整日报。

不要求学过编程，也不用先完成其他周的课程。SQL 是向数据库提问、修改数据的语言。PostgreSQL 是能执行 SQL 的数据库系统。本教程用 PGlite 在你电脑的内存里运行 PostgreSQL，和[第二周](../week-02/README.md#d08)的练习库相互独立。

| 学习目标 | 建议路线 | 做完能独立完成 |
|---|---|---|
| 第一次，约 15 分钟 | [准备环境](#start) → [读表](#tables) → [01～03](#select) | 看懂一条查询，自己按条件查数据 |
| 查值班记录 | [04～06](#filters) → [07～10](#expressions) | 排序、翻页、选日期、处理空值 |
| 写出日报 | [11～13](#group) → [14～17](#join) → [37～38](#report) | 按站统计、关联三张表、查漏单 |
| 练习写入与进阶查询 | [18～22](#write) → [23～28](#advanced) → [29～30](#performance) | 用约束和事务保护数据，取每组最新一条，读执行计划 |
| 闭卷验收 | [独立练习](#practice) → [值班日报](#report) → [速查与排错](#help) | 从问题写到 SQL，再用明细验算 |

<a id="start"></a>

## 0　先跑通第一条 SQL

### 第一步　打开终端

以下步骤以 Windows 和 PowerShell 为例。在 VS Code 的「文件 → 打开文件夹」中选择 `all-in-ai`，左侧应能看到 `Tutorials` 和 `projects`。点「终端 → 新建终端」，选 PowerShell。输入下面两行，分别按回车。

```powershell
node -v
npm.cmd -v
```

第一行应显示类似 `v24.x.x` 的版本号，第二行也会显示一个版本号。若提示找不到命令，从 [Node.js 下载页](https://nodejs.org/zh-cn/download)安装 Node.js 24，保留 npm 和 PATH 选项，重启 VS Code 再试。Node.js 负责启动数据库和打印结果，npm 负责安装需要的软件包。

### 第二步　安装一次，跑出两行

从仓库根目录逐行运行。第一行进入练习目录，第二行按 `package-lock.json` 记录的版本安装依赖，最后一行执行 [practice.sql](./practice.sql)。如果已经在 `Tutorials/sql` 目录，直接从第二行开始。

```powershell
Set-Location ./Tutorials/sql
npm.cmd ci
node run.mjs
```

第一次安装通常需要联网。之后的练习都在这个目录里运行，无需启动服务、注册账号或配置数据库密码。看到 `SELECT 返回 2 行`，对照这两行即可，终端里的 `(index)` 是打印时加的行号。

| id | site | model |
|---|---|---|
| INV-001 | A | PV-A |
| INV-002 | A | PV-A |

### 第三步　亲手改一次

1. 在左侧打开 [practice.sql](./practice.sql)。`WHERE` 指定要保留的行，`site = 'A'` 表示站点为 A。把 `A` 换成 `B`，保留英文单引号。
2. 按 `Ctrl+S` 保存，回到终端，按 ↑ 找回 `node run.mjs`，回车。现在应该只有 `INV-003`。
3. 换成 `Z` 再跑。看到 `返回 0 行` 就说明查询成功，但没有符合条件的记录。
4. 试试 `node run.mjs 01`。你会重新看到 A 站两台设备，因为**带编号时直接运行本文对应的原例**，不会读写你的练习文件。

**从现在起，先预测结果，再运行，最后只改一个条件试试。** 本文每个 SQL 代码块第一行都有编号。带字母的是拆开讲的小步骤，同样可以单独运行。

| 你想做什么 | 在哪里操作 | 在 PowerShell 运行 |
|---|---|---|
| 看例 01 的热身步骤 | 不用改文件 | `node run.mjs 01a` |
| 看例 01 的完整写法 | 不用改文件 | `node run.mjs 01` |
| 修改例子或自己答题 | 在 `practice.sql` 里按 `Ctrl+A`，用整段 SQL 替换，按 `Ctrl+S` | `node run.mjs` |

如果刚做完第三步，练习文件里还是 `Z`，直接运行会返回 0 行。现在可以把例 01 的代码复制回去。只复制代码块里的内容，SQL 不要直接粘到 PowerShell。

**每次命令都从同一份初始数据开始。** [run.mjs](./run.mjs) 每次先执行 [seed.sql](./seed.sql) 创建表并填入样本，再执行你选择的 SQL。同一次运行里的多条语句按顺序共用一个库。程序退出时练习库消失，保存的文件还在。要观察写入后的结果，把写入和查询放在同一个文件里一次运行。日常使用的持久数据库会保留已提交的修改。

<a id="tables"></a>

## 1　学会读表，先判断一行代表什么

### 表、行、列、值

关系型数据库用表组织数据。回看刚才的结果，竖着看 `site` 这一**列**，记录的是设备所在站点。横着看 `INV-001 / A / PV-A` 这一**行**，描述一台设备。行与列交叉处的 `A` 是一个**值**。查询可以只返回你关心的行和列，原表依然保留全部设备。

一个站点可以有多台设备。设备上报的异常记录叫**告警**，值班人员为跟踪处理而创建的任务记录叫**工单**。这里把三类记录分别存进三张表。写查询前先问自己「我希望结果里的一行代表什么？」

| 表 | 一行代表 | 要认识的列 |
|---|---|---|
| `devices` | 一台设备 | `id` 设备号，`site` 站点，`model` 型号 |
| `alarms` | 一条告警 | `id` 告警号，`device_id` 设备号，`occurred_at` 发生时间，`code` 告警码，`severity` 级别，`status` 复核状态，`note` 备注 |
| `orders` | 一张工单 | `id` 工单号，`alarm_id` 告警号，`status` 工单进度 |

### 主键和外键怎样把三张表连起来

拿工单 W702 举例。从下往上找，每次用右边的编号去上一张表查同一个值。`表名.列名` 指定某张表里的某一列。

| 在哪张表里 | 这一行自己的编号（主键） | 指向其他记录的编号（外键） | 还知道什么 |
|---|---|---|---|
| `devices` | `id = 'INV-003'` | — | 设备属于 B 站 |
| `alarms` | `id = 702` | `device_id = 'INV-003'` | 告警待复核 |
| `orders` | `id = 'W702'` | `alarm_id = 702` | 工单进度为新建 |

- **主键**唯一标识一行，不能重复或为空。`alarms.id` 是告警号。`code` 是告警类别，701 和 702 都是 E17，所以不能靠 E17 唯一找到某一条。
- **外键**要求填入的编号在被引用的表里能找到。例如 `alarms.device_id` 引用 `devices.id`，不存在的设备编号会被拒绝。同一台设备可以有多条告警，设备号可以重复出现，这叫一对多。
- 本例另外要求 `orders.alarm_id` 唯一，所以一条告警可以暂时没有工单，最多也只能有一张。这个限制来自业务规则。

### 先用眼睛查一次

下面把告警和工单放在一起，方便手算。时间均为 2027 年北京时间，级别 3 最高。横线表示没有匹配的工单。设备 001、002 属于 A 站，003 属于 B 站，004 属于 C 站。查库时请用完整设备号，如 `'INV-001'`。

| 告警号 | 设备号末三位 | 月日 时分秒 | 码 | 级别 | 状态 | 工单 |
|---:|---|---|---|---:|---|---|
| 701 | 001 | 01-09 10:00 | E17 | 3 | 待复核 | — |
| 702 | 003 | 01-09 10:05 | E17 | 2 | 待复核 | W702 |
| 703 | 001 | 01-09 09:00 | E03 | 1 | 已复核 | W703 |
| 704 | 002 | 01-09 11:00 | E17 | 2 | 待复核 | — |
| 705 | 001 | 01-09 11:00 | E08 | 3 | 待复核 | — |
| 706 | 003 | 01-09 23:59:59.500 | E03 | 1 | 已复核 | — |
| 707 | 002 | 01-10 00:00 | E08 | 2 | 待复核 | W707 |
| 708 | 003 | 01-08 23:59 | E17 | 2 | 待复核 | — |

**想一想，702 和 706 都算「待复核且没建单」吗？** 702 待复核但已建单，706 没建单但已复核，所以两条都不算。后文把同时满足两个条件的告警简称为「漏单」。先在表里找出符合条件的告警号，例 17 和例 25 会用两种写法验证。

<a id="select"></a>

## 2　单表查询，先把想看的行找出来

### 01　挑列、挑行、排序

先用 `node run.mjs 01a` 执行下面两条语句。`SELECT` 后面写要显示的列，`FROM` 后面写表名，`*` 表示所有列。每个英文分号结束一条语句。`--` 到行尾是注释，数据库会忽略它。

```sql
-- 01a 看整张表，再只看两列
SELECT * FROM devices;
SELECT id, site FROM devices;
```

第一份结果有 4 行 3 列，第二份仍有 4 行，但只剩 `id`、`site` 两列。它们都包含 C 站的 `INV-004`。没有指定排序时，行的先后顺序没有保证。

现在想看 A 站设备的全部信息，并让编号小的排在前面。运行 `node run.mjs 01`。

```sql
-- 01 查 A 站的设备
SELECT id, site, model
FROM devices
WHERE site = 'A'
ORDER BY id;
```

读这条语句可以从 `FROM` 开始。到 `devices` 里找数据，用 `WHERE` 留下 A 站的行，`SELECT` 只展示三列，最后 `ORDER BY` 按设备号升序排列。结果是 `INV-001`、`INV-002`。

- 换行和缩进是为了方便阅读。`SELECT id, site FROM devices;` 也可以在 `FROM` 前换行。
- 列之间用英文逗号，最后一列后面不加逗号。`SELECT *` 可以临时查看全部列，写正式报表时明确列名更容易核对。
- 文字用英文单引号，数字可以直接写。`=` 表示相等，`<>` 表示不相等。SQL 关键字大小写都行，本文统一大写。

**试一试**　删掉 `WHERE` 那一整行。四台设备都出现了，最后一台是 C 站的 `INV-004`。

### 02　去重、起别名

```sql
-- 02 看看总共有哪几个站
SELECT DISTINCT site AS station
FROM devices
ORDER BY station;
```

`AS` 给结果列起别名，本次表头显示 `station`，原表列名仍是 `site`。`DISTINCT` 去掉完全相同的结果行。保留 `FROM` 和 `ORDER BY` 两行，每次只替换 `SELECT` 这一行，对照三次输出。

| 以 `SELECT` 开头的那一行 | 结果 | 原因 |
|---|---|---|
| `SELECT site AS station` | A、A、B、C | A 站有两台设备 |
| `SELECT DISTINCT site AS station` | A、B、C | 两行都只显示 A，去重后留一行 |
| `SELECT DISTINCT site AS station, id` | 共 4 行 | 两台 A 站设备的 `id` 不同，两行都保留 |

### 03　把多条筛选条件组合起来

```sql
-- 03 找待复核、且符合两种条件之一的告警
SELECT id, code, severity, status
FROM alarms
WHERE status = '待复核'
  AND (severity = 3 OR code = 'E03')
ORDER BY id;
```

`AND` 要求两边都成立，`OR` 至少有一边成立就行。先看括号，再看状态。

| 告警 | 级别为 3 或码为 E03 | 待复核 | 保留吗 |
|---|---|---|---|
| 701 | 是，级别为 3 | 是 | 保留 |
| 702 | 否 | 是 | 去掉 |
| 703 | 是，码为 E03 | 否 | 去掉 |

最终只剩 701、705。**去掉括号再跑一次**，会多出 703 和 706。因为 `AND` 比 `OR` 先结合，条件变成「待复核且级别为 3，或者码为 E03」。恢复括号后，试着把 `status = '待复核'` 换成 `NOT (status = '待复核')`。`NOT` 把真和假互换，这次会选出已复核的 703 和 706。

<a id="filters"></a>

### 04　名单、区间和模糊匹配

需求是「只看前两台设备，级别为 2 或 3，告警码以 E0 开头且总共三个字符」。在 `WHERE` 里，每条条件都可以单独判断真假。

```sql
-- 04 组合三个条件
SELECT id, device_id, code, severity
FROM alarms
WHERE device_id IN ('INV-001', 'INV-002')
  AND severity BETWEEN 2 AND 3
  AND code LIKE 'E0_'
ORDER BY id;
```

先运行原例，结果是 705、707。再把两行以 `AND` 开头的条件暂时删掉，按下表逐行加回去，每次都保留末尾的 `ORDER BY id;`。

| 用到的条件 | 含义 | 还剩哪些告警 |
|---|---|---|
| `IN ('INV-001', 'INV-002')` | 命中名单中的任意一项 | 701、703、704、705、707 |
| 再加 `BETWEEN 2 AND 3` | 大于等于 2 且小于等于 3，两端都包含 | 701、704、705、707 |
| 再加 `LIKE 'E0_'` | 匹配 E0 加任意一个字符 | 705、707 |

`LIKE` 里的 `_` 匹配恰好一个字符，`%` 匹配零个或多个字符。`'E0_'` 能匹配 E08，不能匹配 E008。把它换成 `'E%'`，701、704 就也符合条件了。

### 05　拿到最新三条，处理并列

**先弄清函数。** 函数接收输入，按规则返回一个值。`to_char(时间, 格式)` 的第一个输入是发生时间，第二个输入指定显示格式。用告警 706 试一次。

```sql
-- 05a 同一时刻，显示成两种文本
SELECT id, to_char(occurred_at, 'MM-DD') AS day_text,
       to_char(occurred_at, 'HH24:MI:SS.MS') AS time_text
FROM alarms
WHERE id = 706;
```

结果是 `706 / 01-09 / 23:59:59.500`。`MM` 是月份，`DD` 是日，`HH24` 是 24 小时制的小时，`MI` 才是分钟，`SS` 是秒，`MS` 是毫秒。现在把日期和时间放在一起显示，用 `ORDER BY` 决定次序，用 `LIMIT 3` 只取前三行。

```sql
-- 05 按时间倒序，时间相同时让编号大的在前
SELECT id, to_char(occurred_at, 'MM-DD HH24:MI:SS.MS') AS local_time
FROM alarms
ORDER BY occurred_at DESC, id DESC
LIMIT 3;
```

结果依次为 707、706、705。`ASC` 升序是默认值，`DESC` 是降序。`to_char` 只把时间格式化给人看，排序仍使用原时间列。704 和 705 同时发生，加上唯一的 `id` 才能稳定决定第三名。

把最后一行换成 `LIMIT 3 OFFSET 3;`，跳过前三条，第二页得到 704、702、701。没有 `ORDER BY` 时，不能依赖数据库的返回次序。数据频繁变化时，按偏移量翻页还可能重复或漏行，见[第六周 D39](../week-06/README.md#d39)。

### 06　查完整的一天

`>` 和 `<` 分别表示大于、小于，添上 `=` 就包含边界。把「1 月 9 日全天」拆成「到达 9 日零点」和「还没到 10 日零点」，两项必须同时成立。

```sql
-- 06 查北京时间 1 月 9 日
SELECT id, to_char(occurred_at, 'HH24:MI:SS.MS') AS local_time
FROM alarms
WHERE occurred_at >= '2027-01-09 00:00+08'
  AND occurred_at <  '2027-01-10 00:00+08'
ORDER BY occurred_at, id;
```

得到 703、701、702、704、705、706。起点包含，终点排除。写到 `23:59:59` 会漏掉多出半秒的 706，写成 `<=` 次日零点又会把 707 算进两天。把起点改成 `'2027-01-10 00:00+08'`，终点改成 `'2027-01-11 00:00+08'`，应该只剩 707。

`occurred_at` 使用带时区的时间戳 `timestamptz`，记录一个确定的时刻。`+08` 表示比协调世界时（UTC）快 8 小时。脚本把本次连接的显示时区设成上海。如果你直接查询原时间列，Node.js 可能打印带 `Z` 的 UTC 时间。例如 707 的北京时间是 10 日零点，对应 UTC 的 9 日 16 点，两者是同一时刻。

<a id="expressions"></a>

## 3　让结果更好读，先弄清空值

### 07　找没有备注的告警

`NULL` 表示缺失或未知。没有填备注和填了空字符串 `''` 是两种情况，后者是长度为 0 的已知文本。查缺失用 `IS NULL`。

```sql
-- 07 缺少备注
SELECT id, note
FROM alarms
WHERE note IS NULL
ORDER BY id;
```

得到 701、704、706、707、708。把 `IS NULL` 改成 `= NULL` 再运行，结果变成 0 行。SQL 的条件有真、假、未知三种结果。和 `NULL` 做普通等号比较得到未知，`WHERE` 只保留条件为真的行，`NOT` 也不能把未知变成真。改为 `IS NOT NULL` 得到 702、703、705。

### 08　填充显示值，拼出一列摘要

**表达式**是一段可以算出值的 SQL。比如 `length(note)` 计算备注的字符数，`COALESCE(note, '无备注')` 从左到右取第一个非 `NULL` 的值。用 `||` 把几段文本拼在一起，就能得到摘要。

```sql
-- 08 让缺少备注的行也能展示摘要
SELECT id, code || ' / ' || COALESCE(note, '无备注') AS summary,
       length(note) AS note_length
FROM alarms
WHERE id IN (701, 705)
ORDER BY id;
```

701 显示 `E17 / 无备注`，原备注长度仍为 `NULL`。705 显示 `E08 / 再次出现`，长度为 4。把 `COALESCE(note, '无备注')` 整体换成 `note`，701 的整个摘要都会变成 `NULL`。这些表达式只改变查询输出。

### 09　用 CASE 给每条记录打标签

`CASE` 让不同的行返回不同的值。`WHEN` 写条件，`THEN` 写满足条件时的结果，`ELSE` 写都不满足时的结果，`END` 结束表达式。先判断是否已复核，剩下的再按级别分类。

```sql
-- 09 从上到下，命中第一条条件就停止
SELECT id, severity, status,
       CASE
         WHEN status = '已复核' THEN '归档'
         WHEN severity >= 3 THEN '优先处理'
         ELSE '常规复核'
       END AS action
FROM alarms
ORDER BY id;
```

701、705 优先处理，703、706 归档，其余四条常规复核。把 `>= 3` 改为 `>= 2`，六条待复核告警都会变成优先处理。省略 `ELSE` 时，没有命中任何条件的行会得到 `NULL`。

### 10　计算比例，避开整数除法

8 条告警里有 6 条待复核，比例是 6 ÷ 8 = 0.75。SQL 里 `/` 表示除法，`*` 在两个数之间表示乘法。先比较三个简单表达式。

```sql
-- 10a 同一组数字，先观察整数与小数的差别
SELECT 6 / 8 AS integer_result,
       6.0 / 8 AS ratio,
       100.0 * 6 / 8 AS pct;
```

依次得到 0、0.75、75，末尾可能有多余的零。PostgreSQL 对两个整数做除法会截去小数部分，所以要在除法前就用小数。接下来还要解决分母为 0 和小数位太多的问题。

```sql
-- 10 八条告警里有六条待复核，先手算
SELECT 6 / 8 AS integer_result,
       ROUND(100.0 * 6 / NULLIF(8, 0), 1) AS pending_pct;
```

得到 0 和 75.0。只算常量时，`SELECT` 可以不写 `FROM`。读多层表达式时，从里向外看。

1. `NULLIF(8, 0)` 比较两个数。相等时返回 `NULL`，否则返回第一个数，这里是 8。
2. `100.0 * 6 / 8` 得到百分数 75。
3. `ROUND(75.0, 1)` 把结果四舍五入到小数点后 1 位，显示 75.0。

把 `NULLIF(8, 0)` 换成 `NULLIF(0, 0)` 再跑，百分比为 `NULL`。没有样本时比例无法计算，这和有 8 条样本、其中 0 条待复核的 0% 有区别。例 12 会把固定数字换成实际计数。

<a id="group"></a>

## 4　从明细得到统计结果

例 08 的 `length(note)` 对每行分别计算。**聚合函数**把一组行汇总成一个值。比如 `COUNT(*)` 把 8 条告警变成数字 8。先对全表算一次，再按设备分别算。

### 11　整张表压成一行

先用 `node run.mjs 11a` 比较两种计数。`COUNT(*)` 数所有行，`COUNT(note)` 只数 `note` 有值的行。

```sql
-- 11a 先只看两种计数
SELECT COUNT(*) AS total, COUNT(note) AS with_note
FROM alarms;
```

得到 8 和 3。缺备注的有 8 − 3 = 5 条，正好对应例 07 的五个编号。试试删掉 `AS total` 和 `AS with_note`，两个结果列默认都叫 `count`。脚本会提示重名，并在显示时给后一列加上后缀。正式查询给它们取不同的名字更容易读。

```sql
-- 11 统计行数、备注数、设备数，以及级别的最小值、最大值、合计和平均值
SELECT COUNT(*) AS total,
       COUNT(note) AS with_note,
       COUNT(DISTINCT device_id) AS active_devices,
       MIN(severity) AS lowest, MAX(severity) AS highest,
       SUM(severity) AS level_sum, ROUND(AVG(severity), 2) AS avg_level
FROM alarms;
```

| total | with_note | active_devices | lowest | highest | level_sum | avg_level |
|---:|---:|---:|---:|---:|---:|---:|
| 8 | 3 | 3 | 1 | 3 | 16 | 2.00 |

`COUNT(DISTINCT device_id)` 数出现过的不同设备，004 没有告警，所以只有 3 台。`MIN`、`MAX`、`SUM`、`AVG` 分别求最小值、最大值、和、平均值，忽略空值。这里用级别演示算术，平均值为 16 ÷ 8 = 2。

把末尾换成 `FROM alarms WHERE id < 0;`。没有匹配记录时，三个计数都为 0，其余四个值为 `NULL`。如果业务规定空集的合计显示 0，可用 `COALESCE(SUM(severity), 0)`。

### 12　每台有告警的设备占一行

**第一步，只分组计数。** `GROUP BY device_id` 把设备号相同的行放在一组，对每组单独执行 `COUNT(*)`。这次希望每台设备得到一个数字。

```sql
-- 12a 先数每台设备的告警
SELECT device_id, COUNT(*) AS total
FROM alarms
GROUP BY device_id
ORDER BY device_id;
```

| 设备 | 分组时放在一起的告警 | total |
|---|---|---:|
| INV-001 | 701、703、705 | 3 |
| INV-002 | 704、707 | 2 |
| INV-003 | 702、706、708 | 3 |

**第二步，把「待复核」变成可以加起来的数字。** 暂时只看第一台设备，先保留每一行。

```sql
-- 12b 待复核记为 1，其余记为 0
SELECT id, status,
       CASE WHEN status = '待复核' THEN 1 ELSE 0 END AS is_pending
FROM alarms
WHERE device_id = 'INV-001'
ORDER BY id;
```

701、703、705 分别得到 1、0、1。三行相加是 2，待复核占比就是 100 × 2 ÷ 3 ≈ 66.7%。如果先用 `WHERE status = '待复核'` 去掉 703，分母也会变成 2，结果就误算成 100%。

**第三步，合并计算。** 回到例 12a 的设备分组，用 `SUM(例 12b 的 CASE 表达式)` 得到每组待复核数。把例 10 的分子 6 换成这个合计，分母 8 换成 `COUNT(*)`。同时算出总数、待复核数和百分比。

```sql
-- 12 分设备计算待复核占比
SELECT device_id, COUNT(*) AS total,
       SUM(CASE WHEN status = '待复核' THEN 1 ELSE 0 END) AS pending,
       ROUND(100.0 * SUM(CASE WHEN status = '待复核' THEN 1 ELSE 0 END)
             / NULLIF(COUNT(*), 0), 1) AS pending_pct
FROM alarms
GROUP BY device_id
ORDER BY device_id;
```

| device_id | total | pending | pending_pct |
|---|---:|---:|---:|
| INV-001 | 3 | 2 | 66.7 |
| INV-002 | 2 | 2 | 100.0 |
| INV-003 | 3 | 2 | 66.7 |

核对三行的 `total` 之和为 8，`pending` 之和为 6，和例 10 对上了。这里两次写出 `SUM(...)`，是因为同一个 `SELECT` 列表里不能在后面的表达式中直接引用刚起的别名 `pending`。例 25 会学到怎样先保存中间结果的名字，再用外层查询计算。

**试一试**　在例 12a 中只把 `SELECT` 开头的那一行改成 `SELECT device_id, code, COUNT(*) AS total`。会报 `42803`，因为 001 有三种告警码，数据库无法替这组挑一个。再把最后两行改成 `GROUP BY device_id, code` 和 `ORDER BY device_id, code;`。现在一行代表一种「设备号与告警码」组合，共 7 行，003 的 E17 有两条。

### 13　先筛行，再筛组

```sql
-- 13 至少出现两次的待复核告警码
SELECT code, COUNT(*) AS pending
FROM alarms
WHERE status = '待复核'
GROUP BY code
HAVING COUNT(*) >= 2
ORDER BY pending DESC, code;
```

得到 E17 共 4 条，E08 共 2 条。把门槛改成 3 就只剩 E17。`WHERE` 在分组前去掉已复核的行，`HAVING` 在分组后去掉数量不足的组。在同一层查询中，不能写 `WHERE COUNT(*) >= 2`。

**两种顺序要分清。** 写的时候从 `SELECT` 开头。理解结果时可以按下面的顺序推导，数据库实际执行时可能选择不同的读取方式。

```text
FROM / JOIN  取表并匹配
WHERE        筛选单行
GROUP BY     形成组，计算聚合
HAVING       筛选组
SELECT       计算输出列，指定别名
DISTINCT     对输出去重
ORDER BY     排序
OFFSET/LIMIT 跳过并截取
```

<a id="join"></a>

## 5　三张表怎么连，怎么发现漏单

**连接（JOIN）** 根据条件把不同表的行配成对，让它们的列能出现在同一行里。告警表知道设备号，却没有站点。要知道 701 属于哪个站，可以先在告警表读到 `INV-001`，再去设备表找到 `INV-001` 对应的 A 站。SQL 用一条连接查询就能对所有告警完成这个动作。

### 14　INNER JOIN 找双方都能匹配的记录

`INNER JOIN` 叫内连接，只输出匹配成功的行对。`ON` 后面写两行怎样算匹配。两张表的 `id` 分别是告警号和设备号，真正能对上的字段是 `alarms.device_id` 和 `devices.id`。

```sql
-- 14 给每条 A 站告警补上设备信息
SELECT a.id AS alarm_id, d.site, d.id AS device_id, a.code
FROM alarms AS a
INNER JOIN devices AS d ON d.id = a.device_id
WHERE d.site = 'A'
ORDER BY a.id;
```

结果是 701、703、704、705、707。`JOIN` 单独写时默认是 `INNER JOIN`。这里 `AS` 出现在两个地方，作用各有不同。

| 写法 | 在做什么 | 如何使用 |
|---|---|---|
| `FROM alarms AS a`、`JOIN devices AS d` | 为数据来源取表别名 | `a.id` 指告警号，`d.id` 指设备号。只写 `id` 会因来源不清报错 |
| `a.id AS alarm_id`、`d.id AS device_id` | 给输出列起不同的名字 | 表头显示 `alarm_id` 和 `device_id`，方便区分两个编号 |

**检查行数**　A 站只有两台设备，怎么出现了五行？因为一台设备可以匹配多条告警。统计设备数量要按设备号去重。如果两边各有多条相同键的记录，匹配行会相乘，先确认两张表各自一行表示什么。

### 15　LEFT JOIN 让零告警设备也出现

**左连接**保留左表中每一行。这里 `FROM` 后的设备表在左，`LEFT JOIN` 后的告警表在右。先不统计，逐行看配对结果。

```sql
-- 15a 展开左连接明细
SELECT d.id AS device_id, a.id AS alarm_id
FROM devices AS d
LEFT JOIN alarms AS a ON a.device_id = d.id
ORDER BY d.id, a.id;
```

共 9 行。前三行的设备号都是 `INV-001`，对应 701、703、705。最后一行是 `INV-004 / NULL`。右表没有匹配项时，数据库仍为第四台设备保留一行，右侧各列填 `NULL`。把 `LEFT JOIN` 改成 `INNER JOIN` 再跑，剩下 8 行，第四台设备消失了。

现在回到左连接，按设备分组，对比「一共几行」和「告警号有值的有几行」。

```sql
-- 15 对比数行和数告警号
SELECT d.id, COUNT(*) AS joined_rows, COUNT(a.id) AS alarm_count
FROM devices AS d
LEFT JOIN alarms AS a ON a.device_id = d.id
GROUP BY d.id
ORDER BY d.id;
```

| id | joined_rows | alarm_count |
|---|---:|---:|
| INV-001 | 3 | 3 |
| INV-002 | 2 | 2 |
| INV-003 | 3 | 3 |
| INV-004 | 1 | 0 |

`INV-004` 的占位行也会被 `COUNT(*)` 计入。数真实告警用 `COUNT(a.id)`，因为每条真实告警的主键都有值。四行的 `alarm_count` 加起来等于 8，恰好是原表的行数。

### 16　右表的筛选条件放哪里

```sql
-- 16 每台设备在 1 月 9 日有几条待复核告警
SELECT d.id, COUNT(a.id) AS pending
FROM devices AS d
LEFT JOIN alarms AS a
  ON a.device_id = d.id
 AND a.status = '待复核'
 AND a.occurred_at >= '2027-01-09 00:00+08'
 AND a.occurred_at <  '2027-01-10 00:00+08'
GROUP BY d.id
ORDER BY d.id;
```

按设备顺序是 2、1、1、0。现在把 `AND a.status = '待复核'` 从 `ON` 中删掉，在 `GROUP BY` 上方增加 `WHERE a.status = '待复核'`。第四台消失了。

| 条件位置 | 判断的时机 | 对 004 的影响 |
|---|---|---|
| `ON ... AND a.status = '待复核'` | 匹配时决定哪些右表行符合要求 | 找不到匹配，仍保留设备，告警数为 0 |
| `WHERE a.status = '待复核'` | 连接之后再筛行 | 右侧状态是 `NULL`，条件为未知，整行被去掉 |

### 17　哪些待复核告警还没有工单

```sql
-- 17 查 A 站所有日期的待复核漏单
SELECT d.site, a.id AS alarm_id, a.code, o.id AS order_id
FROM devices AS d
JOIN alarms AS a ON a.device_id = d.id
LEFT JOIN orders AS o ON o.alarm_id = a.id
WHERE d.site = 'A'
  AND a.status = '待复核'
  AND o.id IS NULL
ORDER BY a.id;
```

1. 把整段复制到 `practice.sql`，暂时只删掉 `AND o.id IS NULL` 这一行，保留 `ORDER BY a.id;`。保存并运行 `node run.mjs`。
2. A 站待复核的有 701、704、705、707，只有 707 对应 W707。工单表必须用左连接，否则只剩 707。
3. 恢复刚才的条件再跑，剩下 **701、704、705**。`o.id` 是工单主键，真实工单一定有编号，因此这里的 `NULL` 能证明没有匹配的工单。

**到这里先停一下。** 把问题换成「B 站所有日期的待复核漏单」。正确结果只有 708。若查到 702，检查是否漏掉了工单条件。若查到 706，检查是否漏掉了复核状态条件。现在可以直接做[日报实战](#report)的查询部分，最后一项写入检查留到例 18 之后。

<a id="write"></a>

## 6　自己建表，练习增删改和事务

### 18　从空表开始保存复核记录

前面只读取已有的表。接下来要自己设计一张表，保存「谁复核了哪条告警、打了几分」。每行是一条复核记录。先练最小的建表和写入过程。

```sql
-- 18a 从空表到第一行
CREATE TABLE reviews (
  id integer PRIMARY KEY,
  reviewer text NOT NULL
);
SELECT * FROM reviews;
INSERT INTO reviews (id, reviewer) VALUES (1, '小林');
SELECT * FROM reviews;
```

运行 `node run.mjs 18a`，按顺序看四次输出。

| 语句 | 操作 | 应看到 |
|---|---|---|
| `CREATE TABLE` | 定义表名和各列的规则 | `CREATE` |
| 第一次 `SELECT` | 读空表 | 返回 0 行 |
| `INSERT INTO ... VALUES ...` | 把 1 写到 `id`，把小林写到 `reviewer` | `INSERT 影响 1 行` |
| 第二次 `SELECT` | 读回新记录 | `1 / 小林` |

**怎样读一列的定义？** 通常从左到右依次写列名、数据类型和约束。类型规定可以存哪一类值，约束是数据库在写入时检查的规则。例如 `score integer NOT NULL CHECK (score BETWEEN 1 AND 5)` 可以拆开读。

| 片段 | 含义 |
|---|---|
| `score` | 列名，表示分数 |
| `integer` | 存整数 |
| `NOT NULL` | 必须有值 |
| `CHECK (score BETWEEN 1 AND 5)` | 分数得在 1～5 之间，填 6 会失败 |

**再建完整版。** 在新一次运行中单独执行例 18。不要把 18a 和 18 拼在一起，否则会重复创建同名表。先找出分数列，再找出连接告警表的外键列。

```sql
-- 18 建表、加列、写两行、读回
CREATE TABLE reviews (
  id integer PRIMARY KEY,
  alarm_id integer NOT NULL UNIQUE REFERENCES alarms(id),
  reviewer text NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 1 AND 5),
  approved boolean NOT NULL DEFAULT false
);

ALTER TABLE reviews ADD COLUMN comment_text text;

INSERT INTO reviews (id, alarm_id, reviewer, score)
VALUES (1, 701, '小林', 5),
       (2, 704, '小周', 4);

SELECT * FROM reviews ORDER BY id;
```

1. `alarm_id` 记录告警号。`REFERENCES alarms(id)` 让它只能指向已有告警，`UNIQUE` 让同一告警最多有一条复核记录。
2. `ALTER TABLE ... ADD COLUMN` 在已有表上新增一列 `comment_text`。这改变了表结构，行数仍为 0。
3. `INSERT` 的列名决定每个值写到哪里，两组括号对应两行。第三个值分别是小林和小周，都写入 `reviewer`。
4. 最后的 `SELECT` 返回两行。没有提供 `approved`，两行都采用 `DEFAULT false` 指定的默认值。`comment_text` 没有默认值且允许为空，两行都是 `NULL`。显式传入 `NULL` 不会触发默认值。

| 选什么类型 | 示例 | 适用情况 |
|---|---|---|
| `integer` / `bigint` | 701 | 整数，后者范围更大 |
| `numeric(10,2)` | 128.50 | 整数部分最多 8 位，小数部分保留 2 位，适合精确金额 |
| `text` | `'INV-001'` | 文本，能保留编号前导零 |
| `boolean` | `true`、`false` | 是或否 |
| `date` / `timestamptz` | `'2027-01-09'` / `'2027-01-09 10:00+08'` | 日历日期 / 一个具体时刻 |

**故意让它失败。** 把例 18 整段复制到练习文件，每次只修改 `(2, 704, '小周', 4)` 中的一项，保存，运行，核对下面的错误编号。还原后再做下一项。脚本一次执行整段，遇到错误会显示报错，之前各句的结果可能不会打印。

| 怎么改 | 预期错误 | 哪条规则拦住了你 |
|---|---|---|
| `2` 改成 `1` | 23505 | `PRIMARY KEY` 要求主键唯一且非空 |
| `704` 改成 `701` | 23505 | `UNIQUE` 规定这里每条告警只允许一条复核记录 |
| `704` 改成 `999` | 23503 | `REFERENCES` 指向的告警必须存在 |
| `'小周'` 改成 `NULL` | 23502 | `NOT NULL` 拒绝空值 |
| `4` 改成 `6` | 23514 | `CHECK` 要求分数在 1～5 之间 |

**想一想，为什么限制重复？** 本题假定每条告警只有一份复核记录。如果改成「一人能复核多条告警，一条告警也能由多人复核」，这就叫多对多。可以移除 `alarm_id` 上的单列 `UNIQUE`，在表定义中增加组合约束 `UNIQUE (alarm_id, reviewer)`。这样 701 可以同时有小林和小周的记录，小林不能对 701 重复提交。实际业务中宜用稳定的人员编号区分同名的人。

### 19　先查再改，用 RETURNING 核对影响范围

`UPDATE` 改已有行，`SET` 指定新值，`WHERE` 决定改哪些行，`RETURNING` 让数据库把实际改到的行返回给你。先只练这四个词。

```sql
-- 19a 先核对目标，再改一列
SELECT id, status FROM alarms WHERE id = 701;
UPDATE alarms SET status = '已复核' WHERE id = 701 RETURNING id, status;
```

第一条读到 `701 / 待复核`，第二条返回 `701 / 已复核`。执行 `node run.mjs 19a` 会一次跑完这两句。想在修改前自己核对，可以先只把第一条复制到练习文件运行，确认条件后再运行完整示例。

**事务**让一组操作一起生效或一起取消。`BEGIN` 开始事务，`COMMIT` 提交修改，`ROLLBACK` 放弃这次事务尚未提交的修改。下面在同一次运行里先改再撤销，观察三个时间点。脚本不会在中间暂停等待输入。

```sql
-- 19 在一个事务中试改，再撤回
BEGIN;
SELECT id, status FROM alarms WHERE id = 701 AND status = '待复核';

UPDATE alarms
SET status = '已复核', note = '已核对记录'
WHERE id = 701 AND status = '待复核'
RETURNING id, status, note;

ROLLBACK;
SELECT id, status, note FROM alarms WHERE id = 701;
```

| 观察位置 | 看到的结果 | 原因 |
|---|---|---|
| 第一次 `SELECT` | `701 / 待复核` | 编号和原状态都符合 |
| `UPDATE ... RETURNING` | `701 / 已复核 / 已核对记录` | 事务里已经能看到新值 |
| `ROLLBACK` 后的 `SELECT` | `701 / 待复核 / NULL` | 同一次运行中撤销了修改 |

**换一个已经复核过的编号。** 把例 19 里三处 `701` 全部换成 `703`，包括最后一次查询。第一次筛选和更新都返回 0 行，因为 703 已复核。最后一次只按编号查询，仍能读到 `703 / 已复核 / 误报`。

**动手习惯**　先写带 `WHERE` 的 `SELECT` 核对目标，再把相同条件用于 `UPDATE` 或 `DELETE`。漏写 `WHERE` 会让整张表的行都成为操作目标。`SET` 后多列用逗号分隔。

### 20　让两次写入一起成功或一起撤销

```sql
-- 20 建单并更新备注，提交后核对两张表
BEGIN;
INSERT INTO orders (id, alarm_id)
VALUES ('W701', 701)
RETURNING id, alarm_id, status;

UPDATE alarms
SET note = '已派单'
WHERE id = 701
RETURNING id, note;
COMMIT;

SELECT a.id, a.note, o.id AS order_id
FROM alarms AS a
LEFT JOIN orders AS o ON o.alarm_id = a.id
WHERE a.id = 701;
```

最后一行结果是 `701 / 已派单 / W701`。把 `COMMIT` 换成 `ROLLBACK`，重新运行整个例 20。两次 `RETURNING` 仍能看到写入的值，但最后查询的后两列都变成 `NULL`。两次写入一起提交或一起撤销，这就是事务的**原子性**。已提交的事务不能靠随后再写一句 `ROLLBACK` 来撤销。本练习下一次启动时数据恢复初始值，是因为新建了另一个库。

要注意，更新 0 行也可能是成功执行。若业务规定必须恰好更新一行，应用应检查影响行数，符合预期再提交。SQL 报错后，普通 PostgreSQL 连接里的失败事务需要回滚后才能继续。这里直接重新运行即可。

### 21　处理重复插入

假设连续两次为 701 建单。两次工单号不同，但 `orders.alarm_id` 都是 701。它有唯一约束，默认情况下第二次写入会报 `23505`。如果业务允许保留第一张、忽略后来的重复请求，可以这样写。

```sql
-- 21 两次给同一条告警申请工单
INSERT INTO orders (id, alarm_id) VALUES ('W701', 701)
ON CONFLICT (alarm_id) DO NOTHING
RETURNING id;

INSERT INTO orders (id, alarm_id) VALUES ('W701-B', 701)
ON CONFLICT (alarm_id) DO NOTHING
RETURNING id;

SELECT id, alarm_id FROM orders WHERE alarm_id = 701;
```

第一次返回 W701，第二次返回 0 行，最后只查到 W701。`ON CONFLICT` 借助 `orders.alarm_id` 的唯一约束处理冲突。`DO NOTHING` 会跳过冲突行。若需求是覆盖旧数据，可以用 `DO UPDATE SET`，要先想清楚允许覆盖哪些字段。

### 22　删除行、清空表、删除表有什么区别

先从告警表复制两列到 `scratch`。`TEMP` 表示这是一张临时表，当前数据库连接关闭后就会消失。下面三种删除操作都只针对这份副本。

```sql
-- 22 只操作本次创建的临时表
CREATE TEMP TABLE scratch AS SELECT id, code FROM alarms;
DELETE FROM scratch WHERE id = 701 RETURNING id;
SELECT COUNT(*) AS remaining FROM scratch;
TRUNCATE TABLE scratch;
SELECT COUNT(*) AS remaining FROM scratch;
DROP TABLE scratch;
SELECT COUNT(*) AS original_total FROM alarms;
```

依次看到被删除的 701、剩余 7 行、清空后 0 行、原表仍有 8 行。`CREATE TEMP TABLE ... AS SELECT` 用查询结果创建临时表，不会复制原表的所有约束和索引。`DELETE` 可以按条件删行，`TRUNCATE` 清空整张表，`DROP TABLE` 连表结构一起删掉。最后在文件末尾加上 `SELECT * FROM scratch;`，会得到表不存在的报错。

<a id="advanced"></a>

## 7　进阶查询，把复杂问题拆开

先判断你要从另一条查询里取什么。只取一个值来比较，看例 23。只问有没有匹配行，看例 24。想把一整张中间结果当作表继续查，看例 25。想给每组的明细排名，看例 26。

### 23　标量子查询，先求平均值再比较

放在另一条查询里的查询叫**子查询**。这里要找「高于平均级别」的告警，但平均值会随数据变化。先在练习文件里单独运行 `SELECT AVG(severity) FROM alarms;`，得到 2。把这个查询放在比较符号右边，放进括号时去掉里面的分号。

```sql
-- 23 哪些告警级别高于全表平均值
SELECT id, severity
FROM alarms
WHERE severity > (SELECT AVG(severity) FROM alarms)
ORDER BY id;
```

结果是 701、705。这里括号内的查询用在一个值的位置，叫**标量子查询**。它只能返回一列，最多一行。试着每次用下表中的一项替换 `SELECT AVG(severity) FROM alarms`，外层保留不动。

| 内层查询 | 内层结果 | 外层发生什么 |
|---|---|---|
| `SELECT severity FROM alarms WHERE id = 702` | 一个值 2 | 仍然得到 701、705 |
| `SELECT severity FROM alarms WHERE id = 999` | 0 行，按 `NULL` 处理 | 比较结果未知，筛不出任何行 |
| `SELECT severity FROM alarms` | 8 行 | 报错 `21000`，无法确定该和哪个值比较 |

### 24　只关心有没有匹配时，用 EXISTS

`EXISTS (子查询)` 只判断子查询能否返回至少一行，找到就为真。`NOT EXISTS` 则要求一行也找不到。拿 001 和 004 分别代入想一想，哪台设备从未发生过告警？

```sql
-- 24 查所有站点里，从未发生告警的设备
SELECT d.id, d.site
FROM devices AS d
WHERE NOT EXISTS (
  SELECT 1 FROM alarms AS a WHERE a.device_id = d.id
)
ORDER BY d.id;
```

只有 C 站的 `INV-004`。内层的 `d.id` 来自外层当前设备，这叫**相关子查询**。理解时可以把 `d.id` 替换成具体设备号。001 能匹配到 701 等告警，被 `NOT EXISTS` 排除。004 匹配不到任何告警，所以被保留。这里只关心有没有行，内层可以写常量 1。去掉 `NOT` 就得到前三台设备。

**为什么有时用 `NOT IN` 查不到预期结果？** 试着给排除名单加一个未知值。

```sql
-- 24a 排除名单里有一个未知编号
SELECT 701 NOT IN (702, 703) AS known_list,
       701 NOT IN (702, NULL) AS unknown_list;
```

第一列为 `true`，第二列为 `NULL`。第二个判断相当于 `701 <> 702 AND 701 <> NULL`。我们无法确定未知编号是否就是 701，`WHERE` 也就不会保留这一行。右侧查询可能含有空值时，可以像例 24 一样用 `NOT EXISTS` 查有没有匹配。

### 25　用 WITH 给中间结果命名

**公共表表达式（CTE）** 用 `WITH 名字 AS (查询)` 给中间结果取名。外层可以像查表一样查这个名字，作用范围是当前这条语句。先回到例 12，把「统计」和「算百分比」拆开。

```sql
-- 25a 内层先数行，外层就可以直接使用 total 和 pending
WITH counts AS (
  SELECT device_id, COUNT(*) AS total,
         SUM(CASE WHEN status = '待复核' THEN 1 ELSE 0 END) AS pending
  FROM alarms
  GROUP BY device_id
)
SELECT device_id, total, pending,
       ROUND(100.0 * pending / NULLIF(total, 0), 1) AS pending_pct
FROM counts
ORDER BY device_id;
```

输出和例 12 相同，三台设备的待复核比例是 66.7%、100.0%、66.7%。内层生成的 `total` 和 `pending` 已经是 `counts` 的列，外层可以直接引用这两列。两列都是整数，算百分比时仍要先乘 `100.0`，再除以总数。留意右括号和外层 `SELECT` 之间没有分号。

再用这个方法分两步解决漏单问题。先找所有待复核且没有工单的告警，命名为 `missing`，再查每个站有多少条。

```sql
-- 25 分站统计所有日期里还没建单的待复核告警
WITH missing AS (
  SELECT a.id, a.device_id
  FROM alarms AS a
  WHERE a.status = '待复核'
    AND NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.alarm_id = a.id)
)
SELECT d.site, COUNT(*) AS missing_count
FROM missing AS m
JOIN devices AS d ON d.id = m.device_id
GROUP BY d.site
ORDER BY d.site;
```

把从 `SELECT d.site` 到最后分号的部分换成 `SELECT * FROM missing ORDER BY id;`，先核对 701、704、705、708。再恢复外层查询，得到 A 站 3 条、B 站 1 条。这里从漏单出发，所以没有 C 站。

**如果只问「所有没建单的告警」呢？** 把内层的 `WHERE a.status = '待复核'` 一行删掉，再把下一行开头的 `AND NOT EXISTS` 改成 `WHERE NOT EXISTS`。这次 B 站还要包括已复核的 706，结果变成 A 站 3 条、B 站 2 条。

### 26　窗口函数，每站只取最新一条

想看 1 月 9 日每个有告警的站点最新一条告警的编号和告警码。`MAX(occurred_at)` 能找到最晚时间，可 A 站的 704 和 705 恰好同时发生。这里先约定同一时刻取编号较大的那条。

**窗口函数**能在保留每一行明细的同时，对相关的一组行做计算。`ROW_NUMBER()` 给行依次编号，`OVER (...)` 指定怎样划分和排列这些行。先只按设备编号，暂时不限日期。

```sql
-- 26a 对比每台设备内部的编号
SELECT device_id, id,
       ROW_NUMBER() OVER (
         PARTITION BY device_id
         ORDER BY occurred_at DESC, id DESC
       ) AS rn
FROM alarms
ORDER BY device_id, rn;
```

`PARTITION BY device_id` 让每台设备从 1 重新编号。`rn` 是行号的别名，最新的告警为第 1 行。原来的 8 行一行也没少。

| 设备 | 第 1 行 | 第 2 行 | 第 3 行 |
|---|---:|---:|---:|
| INV-001 | 705 | 701 | 703 |
| INV-002 | 707 | 704 | — |
| INV-003 | 706 | 702 | 708 |

**现在把分区改成站点。** 先联表取得站点，筛出当天的行，再用 `PARTITION BY d.site` 按站编号。同一层的 `WHERE` 在窗口函数生成行号之前就要筛行，无法直接使用刚算出的 `rn`。所以把带行号的结果命名为 `ranked`，在外层筛选。

```sql
-- 26 先按站编号，再只取每站第 1 行
WITH ranked AS (
  SELECT d.site, a.id, a.code,
         ROW_NUMBER() OVER (
           PARTITION BY d.site
           ORDER BY a.occurred_at DESC, a.id DESC
         ) AS rn
  FROM alarms AS a
  JOIN devices AS d ON d.id = a.device_id
  WHERE a.occurred_at >= '2027-01-09 00:00+08'
    AND a.occurred_at <  '2027-01-10 00:00+08'
)
SELECT site, id, code, rn
FROM ranked
WHERE rn = 1
ORDER BY site, rn;
```

1. 去掉外层的 `WHERE rn = 1` 运行。保留内层日期条件。A 站顺序为 705、704、701、703，B 站为 706、702。
2. 恢复外层条件，得到 A 站 705、B 站 706。窗口内的 `ORDER BY` 决定谁排第一，外层的 `ORDER BY` 决定怎么展示。
3. 改成 `WHERE rn <= 2` 就是各站前两条，共 4 行。直接在末尾写 `LIMIT 2` 只能限制整张结果表。

**如果想保留并列第一呢？** 从原例 26 重新开始，保留 `WHERE rn = 1`。将 `ROW_NUMBER()` 替换成允许并列的 `RANK()`，再把窗口内整行排序改成 `ORDER BY a.occurred_at DESC`。仅按时间比较时，704、705 都是 A 站第一，加上 B 站的 706，共 3 行。

### 27　合并两份名单

第一份名单取发生过 E17 的设备，按编号看是 001、002、003、003。第二份取发生过 E08 的设备，有 001、002。把两份名单上下叠起来得到 6 行，再去掉重复项，预期有 3 台设备。

```sql
-- 27 出现过 E17 或 E08 的设备
SELECT device_id FROM alarms WHERE code = 'E17'
UNION
SELECT device_id FROM alarms WHERE code = 'E08'
ORDER BY device_id;
```

得到 001、002、003 三台设备的完整编号。`UNION` 纵向合并并去重，两边要有同样多的列，对应数据类型要兼容。`JOIN` 则把匹配记录的列横向放到一起。保留其他部分，只换中间的关键字，观察结果。

| 关键字 | 取哪些行 | 本题结果 |
|---|---|---|
| `UNION ALL` | 两边都保留，不去重 | 6 行，每台各出现两次 |
| `INTERSECT` | 两边都出现过 | 001、002 |
| `EXCEPT` | 只在左边出现过 | 003 |

### 28　用视图保存常用查询

**普通视图**是数据库中有名字、能反复查询的查询定义。下面把「筛出所有待复核告警」命名为 `pending_alarms`。每次查视图时，数据库会根据底层表中当前可见的数据得出结果。

```sql
-- 28 用同一个视图观察修改前后
CREATE VIEW pending_alarms AS
SELECT id, device_id, code FROM alarms WHERE status = '待复核';

SELECT COUNT(*) AS before_count FROM pending_alarms;
UPDATE alarms SET status = '已复核' WHERE id = 701;
SELECT COUNT(*) AS after_count FROM pending_alarms;
```

第一次是 6，第二次是 5。701 仍然存在于 `alarms`，只是它已不满足视图里的条件。和只在一条语句里有效的 CTE 相比，普通视图可以被后续多条语句引用。本练习的内存库关闭后，视图也会消失。

<a id="performance"></a>

## 8　把 SQL 放进应用，弄懂索引和参数

### 29　同一条查询，加索引前后读法有何不同

**索引**是数据库额外维护的数据结构，可以按指定列的值快速定位记录。例如经常要查某设备最新的 3 条读数，可以把设备号和序号一起建成索引。**执行计划**是数据库为回答这条查询选择的读取、筛选和排序步骤。下面用 `EXPLAIN` 比较建索引前后的计划。

先看模拟数据是怎么来的。假设序号 `seq` 越大，读数越新。`generate_series(1, 30000)` 生成从 1 到 30000 的整数。`AS g(n)` 把生成的这张表叫作 `g`，它的那一列叫作 `n`。`%` 在算术表达式里表示求余数。

```sql
-- 29a 先核对设备号怎样从序号得到
SELECT n AS seq, n % 100 AS device_no
FROM generate_series(1, 210) AS g(n)
WHERE n % 100 = 7
ORDER BY seq;
```

7、107、207 除以 100 的余数都是 7，所以都分给 7 号设备。下面把数据扩大到 3 万行，设备号从 0 到 99，每台有 300 条读数。

```sql
-- 29 先看计划，建索引，再看同一条查询的计划
CREATE TEMP TABLE readings AS
SELECT n AS seq, n % 100 AS device_no
FROM generate_series(1, 30000) AS g(n);
ANALYZE readings;

EXPLAIN
SELECT seq FROM readings WHERE device_no = 7 ORDER BY seq DESC LIMIT 3;

CREATE INDEX readings_device_seq ON readings (device_no, seq DESC);

EXPLAIN
SELECT seq FROM readings WHERE device_no = 7 ORDER BY seq DESC LIMIT 3;

SELECT seq FROM readings WHERE device_no = 7 ORDER BY seq DESC LIMIT 3;
```

1. `ANALYZE` 采集统计信息，帮助数据库估计会找到多少行。先忽略计划里的 `cost` 数字，它们是估计成本，单位不是毫秒。找到缩进最深的扫描步骤，再往上看。
2. 第一次通常会看到 `Seq Scan` 顺序扫描，`Filter` 筛选，`Sort` 排序，再由 `Limit` 取 3 行。
3. `CREATE INDEX` 创建索引。这里的组合索引先按设备号组织，再在同一设备内按序号倒序排列。第二次通常能看到 `Index Scan` 或 `Index Only Scan`，可以从 7 号设备对应的一段按索引顺序取前几条。
4. 最后一条才真正返回查询结果，应该是 29907、29807、29707。把第一个 `EXPLAIN` 删掉再跑，比较两次实际结果。

索引会占空间，写入数据时还要维护它。小表或需要读取大部分行时，顺序扫描可能更合算。执行计划随着数据和统计信息变化。`EXPLAIN ANALYZE` 会实际执行语句并报告运行情况，在这里可以用它观察两条 `SELECT`，尤其要注意它也会真的执行写操作。

### 30　站点来自用户输入时，怎么传值

**参数**是执行时才提供的值。回看例 01，如果站点来自用户选择，就把 `WHERE site = 'A'` 里的固定文本 `'A'` 换成占位符 `$1`，把具体值单独提供。这样同一个查询可以重复使用，也不用把输入内容拼进 SQL 字符串。

```sql
-- 30 同一条查询，用两组参数执行
PREPARE find_devices(text) AS
SELECT id FROM devices WHERE site = $1 ORDER BY id;

EXECUTE find_devices('A');
EXECUTE find_devices('B');
DEALLOCATE find_devices;
```

`$1` 代表第一个参数，类型为 `text`。`PREPARE` 定义带参数的语句，`EXECUTE` 分别传入 A、B，看到两台、一台。`DEALLOCATE` 释放这个准备好的语句。不要给 `$1` 加引号，否则数据库会把它当成普通字符串。

**选做，连接 Node.js。** 在当前目录新建 `by-site.mjs`，保存以下 JavaScript。它和 SQL 练习文件分开放。

```js
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
try {
  await db.exec(await readFile(new URL('./seed.sql', import.meta.url), 'utf8'))
  const site = process.argv[2] ?? 'A'
  const result = await db.query(
    'SELECT id FROM devices WHERE site = $1 ORDER BY id',
    [site]
  )
  console.table(result.rows)
} finally {
  await db.close()
}
```

```powershell
node by-site.mjs A
node by-site.mjs B
```

第一次返回 `INV-001`、`INV-002`，第二次返回 `INV-003`。`process.argv[2]` 读取命令末尾的站点，没写站点时 `?? 'A'` 提供默认值。`db.query` 的第一个参数是 SQL，第二个参数 `[site]` 是值列表，列表里的第一项对应 `$1`。

占位符用于数据值。表名、列名、排序方向应从程序预设的选项里选择。参数化处理输入值，站点访问权限还要由服务端单独检查。练习脚本 `run.mjs` 直接执行你自己写的整段 SQL，只适合个人本地练习。

<a id="practice"></a>

## 9　六道独立练习

先不要展开答案。每题把自己的 SQL 写进 `practice.sql`，保存，运行 `node run.mjs`。用表里的验收条件对照，再展开参考解法。答案编号同样能直接运行。想保留自己的答案，可以先另存一份再练下一题。

| 题号 | 需求 | 验收条件 |
|---|---|---|
| 31 | 查所有待复核且没有备注的告警，按编号升序 | 701、704、707、708 |
| 32 | 哪些设备出现过至少两种告警码？再把门槛改成至少三种 | 第一次 001 有 3 种，002、003 各 2 种。第二次只有 001 |
| 33 | 只列出有工单的告警，同时展示两种状态 | 702、703、707，列名不会混淆 |
| 34 | 每个站点有多少台设备、多少条告警？包含零告警站 | A 为 2 和 5，B 为 1 和 3，C 为 1 和 0 |
| 35 | 为 704 建工单，核对后回滚，再确认没留下工单 | 回滚前 1 张，回滚后 0 张 |
| 36 | 每台出现过告警的设备，取最新一条，时间相同时取告警号大的 | 001 对应 705，002 对应 707，003 对应 706 |

<details>
<summary>31～33 参考答案 · 空值、去重计数和内连接</summary>

**31**　先列出没有备注的五条，再排除已复核的 706。两个条件要同时成立。

```sql
-- 31 两个条件都符合才保留
SELECT id FROM alarms
WHERE status = '待复核' AND note IS NULL
ORDER BY id;
```

**32**　003 的 702 和 708 都是 E17，算两条告警，却只算一种码。`DISTINCT` 在计数前去重，`HAVING` 在计数后筛组。

```sql
-- 32 同一设备的相同告警码只计一次
SELECT device_id, COUNT(DISTINCT code) AS kinds
FROM alarms
GROUP BY device_id
HAVING COUNT(DISTINCT code) >= 2
ORDER BY device_id;
```

把 `>= 2` 改成 `>= 3` 后，如果 003 仍出现，检查是否写成了 `COUNT(*)`。如果 002 也出现了，检查有没有筛选分组结果。

**33**　只需要已建单的告警，用内连接。两张表都有 `status`，要同时指明来源和输出列名。例如 702 这一行应该同时看到待复核和新建。

```sql
-- 33 告警状态和工单状态分别命名
SELECT a.id, a.status AS alarm_status, o.status AS order_status
FROM alarms AS a
JOIN orders AS o ON o.alarm_id = a.id
ORDER BY a.id;
```

</details>

<details>
<summary>34～36 参考答案 · 一对多计数、事务和窗口函数</summary>

**34**　先回想例 15a 的 9 行。A 站的两台设备各重复多次，要按设备号去重。C 站有设备，告警号却为空，两列要分开计数。

```sql
-- 34 设备在连接后可能出现多次，告警号可能为空
SELECT d.site, COUNT(DISTINCT d.id) AS devices, COUNT(a.id) AS alarms
FROM devices AS d
LEFT JOIN alarms AS a ON a.device_id = d.id
GROUP BY d.site
ORDER BY d.site;
```

**35**　两次计数必须放在同一次运行中。若分开运行，第二次看到 0 可能仅仅是换了一个新库。

```sql
-- 35 在同一次运行中比较回滚前后
BEGIN;
INSERT INTO orders (id, alarm_id) VALUES ('W704', 704);
SELECT COUNT(*) AS before_rollback FROM orders WHERE alarm_id = 704;
ROLLBACK;
SELECT COUNT(*) AS after_rollback FROM orders WHERE alarm_id = 704;
```

**36**　把例 26a 的明细查询放到 `WITH` 里，每台设备只保留行号 1。`MAX(id)` 无法替代时间排序，例如 003 的 708 比 706 发生得更早。

```sql
-- 36 每台设备单独编号
WITH ranked AS (
  SELECT device_id, id,
         ROW_NUMBER() OVER (
           PARTITION BY device_id ORDER BY occurred_at DESC, id DESC
         ) AS rn
  FROM alarms
)
SELECT device_id, id FROM ranked WHERE rn = 1 ORDER BY device_id;
```

</details>

<a id="report"></a>

## 10　结课实战，交一张能验算的值班日报

**需求**　按北京时间统计 2027 年 1 月 9 日。每站一行，展示当天总告警数、待复核数、待复核且没有工单的数量。按站点升序，设备表里出现过的站都要有一行。用样本中的当前状态统计。

先用明细表手算一次，再用 SQL 验证。

| 站点 | total | pending | missing | 怎么核对 |
|---|---:|---:|---:|---|
| A | 4 | 3 | 3 | 701、703、704、705，排除已复核的 703 后，三条都未建单 |
| B | 2 | 1 | 0 | 702 待复核但已有工单，706 已复核 |
| C | 0 | 0 | 0 | 004 没有告警，仍保留一行 |

**第一步，先查明细。** 从例 16 出发，去掉状态限制，保留日期条件。加上工单表，暂时不做统计。

```sql
-- 37 每条告警是否有工单
SELECT d.site, a.id AS alarm_id, a.status, o.id AS order_id
FROM devices AS d
LEFT JOIN alarms AS a
  ON a.device_id = d.id
 AND a.occurred_at >= '2027-01-09 00:00+08'
 AND a.occurred_at <  '2027-01-10 00:00+08'
LEFT JOIN orders AS o ON o.alarm_id = a.id
ORDER BY d.site, a.id;
```

你会看到 7 行。最后一行 C 站的告警号为空，所以只有 6 条真实告警。工单表对告警号有唯一约束，每条告警最多匹配一张工单。如果允许一条告警多张工单，统计前还要把工单表按告警号去重，避免重复计算同一条告警。

**第二步，把每行对三个数字的贡献写出来。** 像例 12b 那样，用 1 表示计入，0 表示跳过。以这三行为例。

| 明细 | 计入总数 | 计入待复核 | 计入漏单 | 理由 |
|---|---:|---:|---:|---|
| A 站 701 | 1 | 1 | 1 | 待复核，无工单 |
| B 站 702 | 1 | 1 | 0 | 待复核，已有工单 |
| C 站空行 | 0 | 0 | 0 | 没有关联告警，不能只凭工单号为空就算漏单 |

把例 37 复制到练习文件，保留从 `FROM devices AS d` 到 `LEFT JOIN orders AS o ON o.alarm_id = a.id` 的内容。

1. 把 `SELECT` 开头的整行换成 `SELECT d.site, COUNT(a.id) AS total`。
2. 把 `ORDER BY` 开头的整行换成 `GROUP BY d.site ORDER BY d.site;`。运行一次，确认总数是 4、2、0。
3. 在 `total` 后面用逗号分隔，追加两列 `SUM(CASE ... END)`。第一列只判断状态，第二列同时判断状态和工单号。

<details>
<summary>第三步，展开对照完整日报 SQL</summary>

```sql
-- 38 统计 1 月 9 日每个站的总数、待复核数和漏单数
SELECT d.site,
       COUNT(a.id) AS total,
       SUM(CASE WHEN a.status = '待复核' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN a.status = '待复核' AND o.id IS NULL
                THEN 1 ELSE 0 END) AS missing
FROM devices AS d
LEFT JOIN alarms AS a
  ON a.device_id = d.id
 AND a.occurred_at >= '2027-01-09 00:00+08'
 AND a.occurred_at <  '2027-01-10 00:00+08'
LEFT JOIN orders AS o ON o.alarm_id = a.id
GROUP BY d.site
ORDER BY d.site;
```

</details>

**最后做三次交叉检查。**

- 总告警数相加为 6，和例 06 明细一致。待复核数相加为 4，和例 16 一致。每行都满足 `missing <= pending <= total`。
- 改查 1 月 10 日零点到 1 月 11 日零点。只有 A 站是 `1 / 1 / 0`，原因是 707 恰好发生在 10 日零点且已有工单。B、C 站全为 0。
- **学完例 18 再做**　恢复原日期，在查询前加一行 `INSERT INTO orders (id, alarm_id) VALUES ('W701', 701);`，同一次运行后 A 站变为 `4 / 3 / 2`。建单只影响漏单数，不会自动把状态改成已复核。

<a id="help"></a>

## 11　速查与排错

| 我想做什么 | 先想哪个写法 |
|---|---|
| 选择列、过滤行、去重 | `SELECT`、`WHERE`、`DISTINCT` |
| 最近 N 条 | `ORDER BY 时间 DESC, 唯一编号 DESC LIMIT N` |
| 处理缺值、条件显示 | `IS NULL`、`COALESCE`、`CASE WHEN ... THEN ... ELSE ... END` |
| 每组一行、过滤组 | `GROUP BY`、`HAVING` |
| 每组保留多行 | `ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)` |
| 只保留匹配、保留左边、查缺失 | `JOIN`、`LEFT JOIN`、`NOT EXISTS` |
| 新建、改结构、删表 | `CREATE TABLE`、`ALTER TABLE`、`DROP TABLE` |
| 新增、修改、删除行 | `INSERT INTO`、`UPDATE ... SET ... WHERE`、`DELETE FROM ... WHERE` |
| 一组修改一起生效或撤销 | `BEGIN`，核对结果，再 `COMMIT` 或 `ROLLBACK` |

| 现象 | 怎么处理 |
|---|---|
| 找不到 `run.mjs` 或 `package-lock.json` | 运行 `Get-Location` 和 `Get-ChildItem`，确认当前目录有这两个文件。若已在 `Tutorials/sql`，不要再次进入同一路径 |
| PowerShell 提示禁止运行 `npm.ps1` | 用 `npm.cmd -v` 查版本，用 `npm.cmd ci` 安装 |
| `ERR_MODULE_NOT_FOUND` | 在练习目录执行 `npm.cmd ci`，确认安装成功后再运行 |
| 改了 SQL 却没变化 | 确认已保存，执行不带编号的 `node run.mjs` |
| 提示「有同名结果列」 | 输出时脚本会加后缀保留各列，参考例 11a、14、33 用 `AS` 起清楚的名字 |
| 同一次运行包含多条语句，出错后只看到报错 | 从报错行附近检查，或先只运行前面完整的语句，确认结果后再逐条加回 |
| `42601` 语法错误 | 看提示行及上一行，检查英文逗号、引号、括号、分号，确认没把 Markdown 围栏复制进去 |
| `42P01` 找不到表 | 对照表名。自建表要在同一次运行中先创建，练习库的表名直接写 `alarms`，没有 `solar.` 前缀 |
| `42703` 找不到列，或 `42702` 列名有歧义 | 检查拼写，文本值用单引号，联表时给同名列加上表别名 |
| `42803` 分组错误 | 检查每个输出列是分组依据还是聚合结果，先想清楚一行代表什么 |
| 小数带引号 | 练习驱动可能把精确小数显示成字符串，如 `'66.7'`，先对照数值 |
| 结果行数不对 | 暂时去掉聚合，像例 37 那样先看连接明细，再检查重复行、空值和时间边界 |

**换数据库时**　`SELECT`、`WHERE`、`JOIN`、`GROUP BY` 等思路可以复用。`timestamptz`、`to_char`、`RETURNING`、`ON CONFLICT`、参数占位符和分页写法在不同数据库中有差异。本练习按 PostgreSQL 写，使用 MySQL 或 SQLite 时要调整相应语法。

**下一步**　能独立写出例 17 后，可以接着做[第二周 D09 的真实查询练习](../week-02/README.md#d09)。能解释日报里的两个左连接后，去做[第六周 D38～D40](../week-06/README.md#d38)，练习按日统计、翻页和索引。若要验证多个用户同时写入，继续看[第五周 D32](../week-05/README.md#d32)的独立 PostgreSQL 双会话实验。
