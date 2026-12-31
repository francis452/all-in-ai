# 第 11 周｜终面怎么讲清自己的决定，怎么比较两份机会

**3 月 12～18 日 · D71～77**　[日历](../../ai-learning-roadmap-2027.md#week11) · [第十周](../week-10/README.md) · [完整对照包](./week-11.zip)

主管问“你做了十年前端，加入后能独立负责哪一块？”先用过去交付的一项需求说明判断力，再用个人练习展示你能核验的 Agent 行为。另一方向也要问清楚，入职后能否参与工具、权限、评测与故障处理，谁会验收你的交付。

| 日期 | 练习 | 留下的证据 |
|---|---|---|
| [D71](#d71) | 从真实经历还原一次取舍 | 两分钟回答 |
| [D72](#d72) | 演练一次跨团队分歧 | 三轮追问 |
| [D73](#d73) | 分开任职经历、个人项目和岗位承诺 | 职责核对表 |
| [D74](#d74) | 排入职前两周，比较书面条件 | 一页计划与可复算样例 |
| [D75](#d75) | 补答一题，换算异地成本 | 两个影响结果的变量 |
| [D76](#d76) | 复测、检查外发材料 | 三项待核实条件，半天机动 |
| [D77](#d77) | 休息 | 不补题 |

D71～75 优先留 5 小时求职或面试，练习与复盘各 90 分钟。没有终面就用最近一次面试或岗位说明练习。没有书面报价用虚构样本，避免把期望值当成用人单位承诺。选读 [TS 22 §22.3～22.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第22章-毕业设计与求职冲刺.md)，读完只改简历里一行缺证据的描述。

<a id="d71"></a>

## D71 · 把“负责一个系统”还原成一个可以追问的决定

从亲手交付的光伏、储能或其他系统选一项需求。优先选择你能解释为什么没有采用另一个方案的例子。关掉简历，先按下面顺序写五句话，再计时录音。

| 时间 | 要回答的问题 | 淘汰哪类空话 |
|---|---|---|
| 0～20 秒 | 谁在什么情况下遇到什么困难 | 只讲项目规模 |
| 20～40 秒 | 哪两个约束互相影响 | 只说业务很复杂 |
| 40～80 秒 | 哪个决定由你推动，放弃了什么，谁参与拍板 | 一直用“我们” |
| 80～105 秒 | 用什么记录验证，观察到了什么 | 无出处的性能百分比 |
| 105～120 秒 | 还留了什么风险，再做一次会改什么 | 宣称彻底解决 |

**先用练习校准尺度。** 第七周页面收到缺号事件时会停止推进，重连多收一行也不重复。代价是不能在缺口前继续显示后续步骤。证据是 `node --test tests/timeline.test.mjs`。页面刷新不会找回草稿。把这段拆成选择、代价、验证、边界，再用同样结构重写一项自己参与的真实需求。不要把这段练习归到前公司。

<a id="d72"></a>

## D72 · 主管追问“当时对方为什么不同意”

从真实协作里找一次意见不同的讨论。先用对方能接受的方式复述对方目标，再写达成共识所需的最小验证。想不出合适经历时，用下面的模拟题练结构，面试时明说是设计推演。

**模拟情境**　产品希望模型一给出建议就建工单，运维希望保留人工确认。你有十分钟说明如何判断是否值得减少一次点击。

1. 先定义两种损失。等待复核会拖长处理时间，误建单会打断值班流程。分别问谁能给出历史样本和可接受边界。
2. 提出可撤回的最小改动。先预填草稿，保留不同角色确认。记录从生成到确认的耗时、驳回原因和重复提交次数。没有线上数据就写“待验证”。
3. 用[第四周审批](../week-04/README.md)举反例。等待期间告警可能已被处理，确认前要再次核对。能证明重放不重复写入，仍无法推出业务上应自动派单。

**模拟主管面**　分别用 45 秒回答“你让了哪一步”“如果对方继续反对谁决定”“哪条反馈会让你改变方案”。回听时给每段标出对方诉求、本人行动、团队决定。漏一项重答一次。

<a id="d73"></a>

## D73 · 把项目边界和岗位职责都问清楚

把简历中最显眼的三句话放进下表。给每句话找一项能当场解释的证据。真实任职经历只用可公开描述，个人项目用虚构数据演示。

| 层次 | 可核实的内容 | 不能由此推出 |
|---|---|---|
| 前公司 | 自己负责的界面、联调、上线或故障复盘 | 曾将 Agent 用于生产值班 |
| 个人工程 | 本人重做的题、补的测试和复现的失败 | 整包代码均由本人独立设计 |
| 实验数字 | 两版规则在 20 道开发题中各过 19 道 | 在线模型准确率 95% |

反问时先请对方举最近一次上线的需求。接着问这个岗位在其中交付哪些代码，工具权限和评测由谁维护，最近一个迭代 AI 相关工作大约占多少，试用期结束用什么判断完成。把每条回答记为“已明确 / 只有方向 / 需再问”，别从岗位标题猜职责。

<a id="d74"></a>

## D74 · 用一页计划和同一口径比较机会

**前十个工作日的模拟计划**

| 时间 | 可执行动作 | 找谁验收 |
|---|---|---|
| 第 1～2 天 | 确认环境权限和发布流程，在允许范围内复现一条只读请求 | 带教或模块负责人 |
| 第 3～5 天 | 画出鉴权、数据源和失败处理，补一条能复现问题的测试 | 前后端共同核对 |
| 第 6～8 天 | 交付一个可回退的小改动，例如旧请求不能关闭新请求的加载状态 | 代码评审人 |
| 第 9～10 天 | 回看失败记录，演示修复与回退，约定下个目标 | 业务负责人 |

### 先手算，再核对脚本

把固定税前月薪与保证薪数放在一起，只算完整正常年度。月薪目标为 20,000 元。奖金、补贴、股权、试用期差额和首年按比例发放的部分另列，别直接塞进月薪。未核实的字段用 `null`。以下是三条教学数据，与实际招聘行情无关。

<details>
<summary>对照代码 · tests/terms.example.json</summary>

~~~json
[
  { "id": "A", "monthly": 21000, "months": 13, "netYear": 222000, "rent": 0, "travel": 400, "minutes": 50, "days": 220 },
  { "id": "B", "monthly": 24500, "months": 12, "netYear": 236000, "rent": 2800, "travel": 700, "minutes": 90, "days": 200 },
  { "id": "C", "monthly": 19500, "months": null, "netYear": null, "rent": null, "travel": 300, "minutes": 40, "days": null }
]
~~~

</details>

`monthly` 是固定税前月薪，`months` 是保证发放的等额月薪份数，`netYear` 是**自行核实的全年税后固定收入**，脚本不推算税费。`rent` 和 `travel` 是相对现有生活安排每月新增的住房与交通支出。`minutes` 是每天往返分钟，`days` 是全年到场天数。金额填整数元。演练只支持整数保证薪数，非等额或首年特殊安排请另列逐月明细。

从[第十周包](../week-10/week-10.zip)继续时，在 tests 下补齐本节四个文件。直接解压本周包时只需进入根目录。使用 Node 24 和 PowerShell，计算脚本本身无需第三方依赖。样例仅允许 A～Z 的单个大写字母作为匿名编号，不能重复。保留八个字段，未核实的数值填 null，不能用空字符串代替。

<details>
<summary>对照代码 · tests/terms.ts</summary>

~~~ts
// 单位为元、分钟、天。只接受匿名、同一完整年度的输入。
export function compareTerms(input: unknown) {
  if (!Array.isArray(input) || !input.length) throw new Error('BAD_INPUT')
  const ids = new Set<string>()
  return input.map((row) => {
    if (!row || typeof row !== 'object' || Object.keys(row).sort().join() !== 'days,id,minutes,monthly,months,netYear,rent,travel'
      || typeof row.id !== 'string' || !/^[A-Z]$/.test(row.id) || ids.has(row.id))
      throw new Error('BAD_ROW')
    ids.add(row.id)
    for (const [name, value] of Object.entries(row)) {
      if (name === 'id' || value === null) continue
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 100000000
        || (name === 'days' && value > 366) || (name === 'minutes' && value > 1440)
        || (name === 'months' && (value < 1 || value > 24))) throw new Error('BAD_VALUE')
    }
    const { id, monthly, months, netYear, rent, travel, minutes, days } = row
    const cost = rent === null || travel === null ? null : 12 * (rent + travel)
    return {
      id,
      月薪达标: monthly === null ? '待核实' : monthly >= 20000 ? '是' : '否',
      税前固定年额: monthly === null || months === null ? null : monthly * months,
      年新增开销: cost,
      年净额扣新增开销: netYear === null || cost === null ? null : netYear - cost,
      年通勤小时: minutes === null || days === null ? null : Math.round(minutes * days / 6) / 10,
    }
  })
}
~~~

</details>

<details>
<summary>对照代码 · tests/terms.mjs</summary>

~~~js
import { readFile } from 'node:fs/promises'
import { compareTerms } from './terms.ts'

const file = process.argv[2]
try {
  const raw = await readFile(file || new URL('./terms.example.json', import.meta.url), 'utf8')
  const rows = compareTerms(JSON.parse(raw.replace(/^\uFEFF/, '')))
  console.log(file ? '本地匿名输入' : '虚构样本', '· null 表示待核实')
  console.table(rows)
}
catch {
  console.error('请检查文件、日期口径、字段名、匿名编号与数值。')
  process.exitCode = 1
}
~~~

</details>

<details>
<summary>对照代码 · tests/terms.test.mjs</summary>

~~~js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import samples from './terms.example.json' with { type: 'json' }
import { compareTerms } from './terms.ts'

test('月薪与扣除新增开销的结果分开比较', () => {
  const [a, b] = compareTerms(samples)
  assert.equal(a.税前固定年额, 273000)
  assert.equal(b.税前固定年额, 294000)
  assert.equal(a.年净额扣新增开销, 217200)
  assert.equal(b.年净额扣新增开销, 194000)
  assert.equal(b.年通勤小时, 300)
})
test('未知与零分开，月薪恰好两万符合目标', () => {
  const [c, d] = compareTerms([samples[2], { ...samples[0], monthly: 20000, days: 0 }])
  assert.equal(c.月薪达标, '否')
  assert.equal(c.年通勤小时, null)
  assert.equal(c.税前固定年额, null)
  assert.equal(c.年净额扣新增开销, null)
  assert.equal(d.月薪达标, '是')
  assert.equal(d.年通勤小时, 0)
})
test('拒绝重号、额外字段和错误单位', () => {
  assert.throws(() => compareTerms([samples[0], samples[0]]))
  for (const patch of [{ name: 'private' }, { monthly: '20K' }, { travel: -1 }, { days: 400 }])
    assert.throws(() => compareTerms([{ ...samples[0], ...patch }]))
})
~~~

</details>

```powershell
node tests/terms.mjs
node --test tests/terms.test.mjs
```

应有 3 项通过。A 的税前固定年额为 21,000 × 13 = 273,000 元。B 为 24,500 × 12 = 294,000 元。C 的月薪已知且低于目标，未知的保证薪数和成本仍显示 null。任何一栏未知都不该偷偷换成零。要换成自己的数据，在工程外保存匿名 JSON，将路径作为脚本的第一个参数。不要把真实条件写进对照包、截图或公开简历。

<a id="d75"></a>

## D75 · 异地岗位，哪些变化能改变结论

先重听一段没答完的面试题，写一条能补上的证据。例如“重复点击如何避免重复工单”，把回答指到[第十周 D68](../week-10/README.md#d68)的复核人、版本与回放断言。录一遍 60 秒回答，明确未验证项。

接着假设 A 在苏州，B 在上海。用 D74 的虚构输入手算一遍。

| 年度口径 | A | B |
|---|---:|---:|
| 税后固定收入 | 222,000 | 236,000 |
| 新增住房及交通成本 | 4,800 | 42,000 |
| 扣除这两项后的余额 | 217,200 | 194,000 |
| 年通勤时间 | 183.3 小时 | 300 小时 |

把 B 的新增住房从 2,800 改为 800，其他不变，年余额应变为 218,000。再只把到场天数从 200 改为 150，年通勤降为 225 小时。此处交通按固定月支出输入，所以不会自动变化。若按次付费需另改月均交通费。两次实验分别回答住房成本和时间问题。两地共同承担的房贷在差额里只需保持同一口径，实际月度现金安排仍须计入。

**收工**　写下可能改变选择的两个未确认条件，例如实际到场频率和谁负责 Agent 核心服务。把薪资、时间与职责并排列出，由自己给出取舍理由。

<a id="d76"></a>

## D76 · 半天，复测材料与核对条件

**第 1 小时**　新解压的目录先执行 `npm ci`。退出第十周答题模式后运行下列命令，累计 88 项测试。若快照或实验不一致，停止引用旧数字。

```powershell
Remove-Item Env:PRACTICE_10 -ErrorAction SilentlyContinue
node --test tests/*.test.mjs
node tests/snapshot.mjs
node tests/brief.mjs
```

**第 2 小时**　新建一个空的展示目录，只放核对过的 `brief.html` 与脱敏录像。打开每一份，检查姓名、内部地址、浏览器标签、通知、路径和文件属性。真实岗位表、合同、会话信息及调试日志留在私人位置。

**第 3 小时**　已有意向时逐项对照书面条件，标出固定月薪、保证薪数、试用期、职责、工作地点、入职日期和待确认项。可用这句话核对“我理解固定部分为〔数额和周期〕，另外〔项目〕取决于考核。请问这两项和试用期标准会分别写在哪里？”没有意向时复查第九周的成熟投递，优先补充职责和地域匹配的岗位。

**第 4 小时**　把最重要的三项疑问写成可被明确回答的问题，给每项加一位核实对象与复查日期。后半天机动。

<a id="d77"></a>

## D77 · 休息

保留一张案例卡、一份匿名比较表和一页接手计划。[第十二周](../week-12/README.md)从空目录验证别人能否复现你的项目。
