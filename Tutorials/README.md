# TypeScript Agent 周教程

每天做一个可观察的实验，保留一次失败和修复记录。按周连续使用同一个[练习工程](../projects/opsmind/)，对照包供独立复现。选读材料来自 [TypeScript AI 开发课程](https://github.com/hqxczjx/ai-dev-course-ts)，各周已标明具体小节。

| 周次 | 动手任务 | 可独立复现的成果 |
|---|---|---|
| [第 1 周 · D01～07](./week-01/README.md) | 模型问答、证据校验、取消与乱序 | [Nuxt 问答页面和十题回归](./week-01/week-01.zip) |
| [第 2 周 · D08～14](./week-02/README.md) | SQL、站点权限、工具调用与回填 | [光伏练习库和离线 Agent](./week-02/week-02.zip) |
| [第 3 周 · D15～21](./week-03/README.md) | 工具协议、超时与取消、手册检索和证据核验 | [双工具 Agent 与十题评测](./week-03/week-03.zip) |
| [第 4 周 · D22～28](./week-04/README.md) | 人工确认、版本冲突、事务回滚与断网重放 | [交互式工单审批与测试](./week-04/week-04.zip) |
| [第 5 周 · D29～35](./week-05/README.md) | 本机生产构建、双会话确认、MCP 选修 | [交付检查与独立实验](./week-05/week-05.zip) |
| [第 6 周 · D36～42](./week-06/README.md) | 事件循环、总超时、日报、游标和索引 | [请求预算与 SQL 实验](./week-06/week-06.zip) |
| [第 7 周 · D43～49](./week-07/README.md) | 事件去重、断线续接、切站撤权和长列表 | [Vue 时间线与浏览器测试](./week-07/week-07.zip) |
| [第 8 周 · D50～56](./week-08/README.md) | 逐题对照、异常归因、留出评测与日志检查 | [评测脚本与两套题集](./week-08/week-08.zip) |
| [第 9 周 · D57～63](./week-09/README.md) | 离线演示、投递渠道、重答与机会跟进 | [演示和统计脚本](./week-09/week-09.zip) · [单页快照](./week-09/brief.html) |
| [第 10 周 · D64～70](./week-10/README.md) | 工具循环、未处理告警 SQL、竞态和人工接管 | [限时答题区与参考实现](./week-10/week-10.zip) |
| [第 11 周 · D71～77](./week-11/README.md) | 终面、职责边界、薪资与异地成本 | [匿名条件比较](./week-11/week-11.zip) |
| [第 12 周 · D78～84](./week-12/README.md) | 空目录安装、恢复演练、交接与隐私 | [交接说明和复现脚本](./week-12/week-12.zip) |
| [第 13 周 · D85～90](./week-13/README.md) | 证据归档、到岗目标或新一轮求职 | [完整工程和复盘表](./week-13/week-13.zip) |

[13 周选读与验收](./agent-track.md) · [90 天逐日安排](../ai-learning-roadmap-2027.md) · [面试复盘](../ai-learning-roadmap-2027.md#review)

**使用对照包**　Node.js 24、npm、PowerShell。解压到新的空目录，进入包含 package.json 的目录，执行 `npm ci` 和 `npm test`。第一周运行 `npm run dev`，第二周另外执行 `node tests/sql.mjs` 和 `node --test tests/agent.test.mjs`。第三、四周执行 `node --test tests/*.test.mjs` 跑累计测试，再分别运行 `node tests/week3.mjs` 和 `node tests/week4.mjs`。默认用脚本模型，无需密钥。

第五、六周继续用 `node --test tests/*.test.mjs`。另见[本机部署](./week-05/README.md#d31)、[独立 PostgreSQL 双会话实验](./week-05/README.md#d32)和[第六周验收命令](./week-06/README.md#d41)。

第七周按[启动与手动验收](./week-07/README.md#start7)打开时间线，浏览器测试的独立依赖见 [D47](./week-07/README.md#d47)。第八周运行 `node tests/week8.mjs` 生成离线报告，留出题等到 [D55](./week-08/README.md#d55) 再打开。

第九周按 [D57](./week-09/README.md#d57) 生成离线快照，个人求职记录放在工程外。第十周先看[答题区用法](./week-10/README.md#practice)，按天运行测试，最后再核对参考实现。

第十一周用 `node tests/terms.mjs` 核对样本。第十二、十三周按 [D81](./week-12/README.md#d81) 执行 `node tests/restore.mjs`。最后用 [D87](./week-13/README.md#d87) 的复盘表区分已验证的技能与下一步。
