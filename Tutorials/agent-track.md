# 企业 Agent 开发与 FDE 交付练习

[周教程目录](./README.md) · [逐日任务](../ai-learning-roadmap-2027.md)

按周进入正文，遇到问题再打开对应的 TS 选读。全程 13 周，最后一周为 6 天。

<a id="delivery"></a>

## 从 Agent 应用到前线部署工程师（FDE）

一份个人交付笔记贯穿 13 周，保存在工程外。每周把下面一项放进已有复盘时段。按“用户原话 → 本次范围 → 验收证据 → 失败退路 → 谁签收”更新同一份记录。无真实客户时扮演两种角色，清楚标注模拟。每个环节都允许写“待核实”。

| 到哪一天做 | 留下什么 |
|---|---|
| [D01 · 访谈与范围](./week-01/README.md#fde) | 写一张需求卡，确认谁在何时做什么决定。 |
| [D10 · 系统与权限](./week-02/README.md#fde) | 画一张系统对接表，给越权和空结果分别指定处理人。 |
| [D17 · 证据与对照](./week-03/README.md#fde) | 先约定错误成本，再决定哪些问题交给模型。 |
| [D22 · 职责与验收](./week-04/README.md#fde) | 写出审批的验收剧本和失败退路。 |
| [D30 · 试点与退出](./week-05/README.md#fde) | 用三分钟演示争取一次有边界的试用。 |
| [D40 · 第二个行业](./week-06/README.md#fde) | 交付实收核对单，解释为什么数字变化不能证明原因。 |
| [D46 · 试用与撤权](./week-07/README.md#fde) | 让接手人按步骤复现一次会话切换。 |
| [D55 · 效果与成本](./week-08/README.md#fde) | 算一笔含人工复核的试点账，给出继续或暂停的建议。 |
| [D57 · 双案例演示](./week-09/README.md#fde) | 用两份离线证据回答跨行业问题。 |
| [D64 · 需求变更面试](./week-10/README.md#fde) | 现场回应临时增加自动退款的要求。 |
| [D73 · 岗位反向面试](./week-11/README.md#fde) | 查明一份职位能否积累工程与客户交付经验。 |
| [D80 · 交接与回退](./week-12/README.md#fde) | 给两位验收人分别写出成功条件和停止条件。 |
| [D88 · 入职后争取交付](./week-13/README.md#fde) | 把第一个月的任务写成一条能被验收的承诺。 |

**一张填好的卡片**　模拟零售分析员想找到“销售下降的原因”。先比较本租户 2026 年四季度的已支付金额，只承诺区域和商品拆分。由分析员对照原表核实全店变化 -300 元。若跨租户、漏月或分项不平，停止出报表并回原表对账。没有销量与单价证据时不做因果归因。试用、签收与收益均未验证。

**换行业时保留什么**　复用工具调用的解析、服务端授权原则、测试和交接方法。分别确认数据源、口径、动作权限和验收人。第六周[从 701 迁移到零售分析](./week-06/README.md#sales)，第九周展示两份材料，第十三周交接后进入[Python、FastAPI 与审批集成](./fde/README.md)。

<a id="ask"></a>

## 第一周｜回答有依据吗

[进入第一周](./week-01/README.md) · [D05 取消与乱序](./week-01/README.md#d05) · [D06 模拟十题](./week-01/README.md#d06)

<a id="loop"></a>
<a id="solar"></a>

## 第二周｜手写只读工具循环

[进入第二周](./week-02/README.md) · [D09 光伏案例](./week-02/README.md#d09) · [练习数据](./solar-701.sql)

<a id="rag"></a>

## 第三周｜给出可核对的手册依据

[进入第三周](./week-03/README.md) · [十题验收](./week-03/README.md#d20) · [日历 D15～21](../ai-learning-roadmap-2027.md#week3)

1. **D15～16** 给第二周的 next 函数接模型服务，声明只读工具，传入 history，取 choices[0]。先用一条查询验证 INV-001，接第二个工具前将去重键改成工具名和规范化参数的组合，并把最终编号校验扩展为告警和引用两项。保存脱敏的工具名、调用 ID、数据库返回的 701 和最终回答。用延迟工具验证超时和取消。没有可用接口时继续使用脚本响应。
2. **D17～18** 读 [TS 13 §13.1～13.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/04-RAG篇/第13章-RAG全链路实战.md)。给 PV-A 和 PV-B 各写 v1、v2 两份短手册。PV-A-v2-E17 写“采集数据过期，核对最近采集时间并交运维复核”。旧版本和其他型号设置不同说明。先写 10 个问题的期望证据，覆盖改写、过期版本、无证据和越权。片段保留编号、站点、适用型号和版本。先过滤到唯一适用条款，再匹配告警码、关键词和少量同义表达。多条候选按冲突处理。
3. **D19** 读 [TS 13 §13.6、13.8](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/04-RAG篇/第13章-RAG全链路实战.md)。增加 `searchManual` 工具。由服务端用已授权的 701 查出设备、型号和版本，只能引用 PV-A-v2-E17。返回引用编号时，服务端须核对编号属于本次结果，还要抽查原文是否支持结论。无匹配、版本冲突、无访问权限分别测试。本周先做自己的 10 题。

**D20 分开验收。** 先看一次真实模型是否发出工具请求、收到正确编号的回执并据此回答。只有脚本响应时写“真实工具调用未测”并注明原因。再用 10 题记录预期证据、命中、引用、拒答和最先失败的环节。错误案例区分搜错手册与读错原文。

<a id="approve"></a>

## 第四周｜让工单只在人工确认后创建一次

[进入第四周](./week-04/README.md) · [交互演示](./week-04/README.md#d26) · [日历 D22～28](../ai-learning-roadmap-2027.md#week4) · [幂等参考实现](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/code/src/reliability/ledger.ts)

- **D22～23** 读 [TS 20 §20.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第20章-AgenticUI与生成式界面.md) 和 [TS 18 §18.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第18章-AI安全.md)。模型只生成建议，用户编辑后提交待确认。确认接口重新核对身份、站点、版本和状态。已驳回或被修改的草稿不能沿用旧确认。 在 `solar` 练习库为 701 增加草稿版本、确认记录及审核人，继续使用 D10 的站点权限规则。
- **D24～25** 读 [TS 17 §17.1](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第17章-可靠性与成本工程.md)。沿用每条告警最多一张工单的业务假设。事务内同时写工单、确认记录和草稿状态，数据库唯一约束防重复。断网后先按业务键查结果。内存或 JSON 日志只能演示思路。
- **D26～27** 读 [TS 16](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第16章-可观测性与LLMOps.md) 的调用追踪和 [TS 17 §17.3](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第17章-可靠性与成本工程.md)。同一请求串联模型、工具和审批事件。记录一次跨站拒绝和一次正常确认，缺用量数据时标未知。超时实验见 [D16](./week-03/README.md#d16)。用干净目录跑安装、测试和构建。

**D27 演示**　先查 701 和 PV-A-v2-E17，人工确认后重放相同请求。`SELECT count(*) FROM solar.orders WHERE alarm_id = 701` 应为 1，未建单列表里不再有 701。重新演示请用新的练习库。D32 再在独立 PostgreSQL 实例中做双会话测试，单进程重放只证明重复请求处理。

<a id="ship"></a>

## 第五周｜交付可复现版本，按需接 MCP

[进入第五周](./week-05/README.md) · [双会话确认](./week-05/README.md#d32) · [日历 D29～35](../ai-learning-roadmap-2027.md#week5) · [TS 19](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第19章-部署与上线.md) · [TS 09 §9.1、9.2、9.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第09章-MCP协议.md)

D29～30 固定一份可用版本。README 写运行环境、安装命令、模拟入口、真实模式所需的变量名、演示问题、测试步骤和已知限制。3 分钟视频分配给业务问题 30 秒、工具与引用 80 秒、拒绝或恢复 50 秒、个人实现范围 20 秒。

D31～32 用另一目录复现，按同一套样例完成建单，核对 701 只对应一张工单。D33～34 优先补面试短板。仅当岗位需要且主流程稳定时，给原只读函数加一个本地 MCP 适配层。客户端列出工具后请求 INV-001，对比直接调用的结果和拒绝逻辑。不要让模型指定连接身份。若时间紧，保留本地函数即可。

<a id="backend"></a>

## 第六周｜补 Node 和数据库基础

[进入第六周](./week-06/README.md) · [总超时](./week-06/README.md#d37) · [索引对照](./week-06/README.md#d40) · [日历 D36～42](../ai-learning-roadmap-2027.md#week6)

对同一接口复现慢模型、慢查询、客户端取消。用时间戳区分等待与 CPU 计算。SQL 按 SELECT、WHERE、JOIN、GROUP BY、排序、索引、事务的顺序练，每条查询先手算一组。对设备无告警、同一秒两条告警、已恢复但无工单各加一个样本。验收时关掉教程写出第二周的查询，解释索引选择和并发确认。

<a id="ui"></a>

## 第七周｜把执行过程做成可靠的前端交互

[进入第七周](./week-07/README.md) · [断线续接](./week-07/README.md#d44) · [浏览器测试](./week-07/README.md#d47) · [日历 D43～49](../ai-learning-roadmap-2027.md#week7) · [TS 14](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第14章-上下文工程与记忆系统.md) · [TS 20 §20.1～20.4](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第20章-AgenticUI与生成式界面.md)

把用户可见时间线与送回模型的历史分开。按请求编号和事件序号去重，终态后到达的旧事件不覆盖结果。换账号后不能看到前一人的摘要和草稿。区分静态报表与实时授权。录一段中途断网、重新进入并核对工单状态的演示。只在目标职位明确需要时，用 React 重做这一个组件。

<a id="eval"></a>

## 第八周｜用同一组题比较改动

[进入第八周](./week-08/README.md) · [逐题比较](./week-08/README.md#d52) · [留出评测](./week-08/README.md#d55) · [日历 D50～56](../ai-learning-roadmap-2027.md#week8) · [TS 15 §15.6～15.9](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/05-工程化篇/第15章-评测体系.md)

先从 10 题扩到 20 题，另留 5 道新题做盲测。用 TypeScript 对照两个版本。固定样本、输入权限、判定标准和模型配置。先看两个版本都测过的题，再列新增失败、恢复通过、执行异常和未测。工具权限用确定性断言，回答是否有依据按原文复核。留出题在规则固定后单跑，不用来调提示词。讲清一次实际取舍，如减少无依据回答时多拒答了几道可答题。

**有余力再做向量对照。** 读 [TS 12 §12.1～12.3、12.7](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/04-RAG篇/第12章-Embedding与向量数据库.md)。用“采集过期”和“多久没收到新数据”比较关键词与内存向量检索。两组题和可见文档一致。记录前 3 条是否包含期望片段。先不搭第二个数据库。

<a id="feedback"></a>

## 第九周｜离线演示与求职复盘

[进入第九周](./week-09/README.md) · [一页演示](./week-09/brief.html) · [确定两周调整](./week-09/README.md#d60) · [日历 D57～63](../ai-learning-roadmap-2027.md#week9)

用虚构样本演示审批和评测，把个人经历与独立练习分开讲。按投递周、方向和渠道查看成熟样本，选一个有证据的卡点，约定复查日期。

<a id="interview"></a>

## 第十周｜技术面限时练习

[进入第十周](./week-10/README.md) · [告警查询](./week-10/README.md#d66) · [模型故障交接](./week-10/README.md#d68) · [日历 D64～70](../ai-learning-roadmap-2027.md#week10)

先画出查询、工具回填与审批的边界。用同一份测试检查自己的作答和参考实现，保留一个可以复现的失败。按面试反馈只重做一题。

<a id="review"></a>

## 第十一周｜终面与机会比较

[进入第十一周](./week-11/README.md) · [条件对照](./week-11/README.md#d74) · [日历 D71～77](../ai-learning-roadmap-2027.md#week11)

准备一个真实的需求取舍和一次协作分歧，区分团队交付、个人贡献与练习验证。把固定月薪、保证薪数、异地成本和时间分开核对。

## 第十二周｜交接与复现

[进入第十二周](./week-12/README.md) · [空目录恢复](./week-12/README.md#d81) · [日历 D78～84](../ai-learning-roadmap-2027.md#week12)

从原始压缩包复现一次，导出可离线阅读的四个文件（含销售核对单）。记录安装、复测、展示各自的边界。私人材料单独保存。

## 第十三周｜到岗或下一轮

[进入第十三周](./week-13/README.md) · [证据与复盘](./week-13/README.md#d87) · [日历 D85～90](../ai-learning-roadmap-2027.md#week13)

把亲手改过的代码和只阅读过的内容分开。按实际状态选定一个待验收的业务任务、到岗安排或下一轮求职实验。

## 最后三周共用选读

[日历 D71～90](../ai-learning-roadmap-2027.md#week11) · [TS 22 §22.2～22.5](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第22章-毕业设计与求职冲刺.md)

准备三个版本的介绍。60 秒讲过去真实的企业软件问题和个人职责。3 分钟演示工单与零售两个个人练习。10 分钟白板画出从用户输入、授权、工具回填到人工确认的全过程。每次面试后记下原问题、当时的回答、遗漏、怎样用代码或数据核实，下一次先练最薄弱的一题。

| 外部课其余内容 | 何时再读 |
|---|---|
| [TS 06](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/02-核心技能篇/第06章-AI编程工具方法论.md) 编程工具 | 需要解释怎样审查 AI 生成代码时，对照一条真实回归测试 |
| [TS 10](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第10章-Agent框架实战.md) 框架 | 岗位指定框架时，用同一组测试替换一次手写循环 |
| [TS 11](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/03-Agent篇/第11章-多Agent系统.md) 多 Agent | 能明确指出单 Agent 的限制且目标岗位需要时 |
| [TS 21](https://github.com/hqxczjx/ai-dev-course-ts/blob/cc314d1a0e7152a69a27aff119e6b6364995dfaf/06-进阶篇/第21章-多模态与选修专题.md) 多模态 | 岗位涉及图纸、仪表截图识别时 |

[返回日历](../ai-learning-roadmap-2027.md)
