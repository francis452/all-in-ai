# TypeScript Agent 周教程

每天做一个可观察的实验，保留一次失败和修复记录。按周连续使用同一个[练习工程](../projects/opsmind/)，对照包供独立复现。选读材料来自 [TypeScript AI 开发课程](https://github.com/hqxczjx/ai-dev-course-ts)，各周已标明具体小节。

| 周次 | 动手任务 | 可独立复现的成果 |
|---|---|---|
| [第 1 周 · D01～07](./week-01/README.md) | 模型问答、证据校验、取消与乱序 | [Nuxt 问答页面和十题回归](./week-01/week-01.zip) |
| [第 2 周 · D08～14](./week-02/README.md) | SQL、站点权限、工具调用与回填 | [光伏练习库和离线 Agent](./week-02/week-02.zip) |
| [第 3 周 · D15～21](./week-03/README.md) | 工具协议、超时与取消、手册检索和证据核验 | [双工具 Agent 与十题评测](./week-03/week-03.zip) |
| [第 4 周 · D22～28](./week-04/README.md) | 人工确认、版本冲突、事务回滚与断网重放 | [交互式工单审批与测试](./week-04/week-04.zip) |

[第 5～13 周选读与验收提纲](./agent-track.md#ship) · [90 天逐日安排](../ai-learning-roadmap-2027.md) · [面试复盘](../ai-learning-roadmap-2027.md#review)

**使用对照包**　Node.js 24、npm、PowerShell。解压到新的空目录，进入包含 package.json 的目录，执行 `npm ci` 和 `npm test`。第一周运行 `npm run dev`，第二周另外执行 `node tests/sql.mjs` 和 `node --test tests/agent.test.mjs`。第三、四周执行 `node --test tests/*.test.mjs` 跑累计测试，再分别运行 `node tests/week3.mjs` 和 `node tests/week4.mjs`。默认用脚本模型，无需密钥。
