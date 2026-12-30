# 告警交接的数据流

~~~mermaid
flowchart TD
  U[浏览器 · 不可信输入] -->|个人演练码| L[session 与 login.ts]
  L -->|HttpOnly 会话| U
  U -->|会话和编号| R[durable · read]
  R -->|核实会话和站点| D[(PostgreSQL)]
  D -->|设备、型号、发生时间、工单| R
  R -->|站点、设备、型号、版本和段号| M[manuals.ts]
  M -->|单段原文| R
  R -->|可显示字段| U
  U -->|编号和 trace| S[stream · 核实会话]
  S -->|按编号选择| A[本地模拟回答器]
  A -->|只读文字或离线| U
  U -->|Alice 提交编号和正文| P[durable · submit]
  P -->|核实身份和提交权限| D
  U -->|Carol 确认编号、正文、版本和操作号| C[durable · confirm]
  C -->|事务内再次核对权限、快照和重复操作| D
  D -->|工单与复核回执| C
  C --> U
~~~

- 会话在服务端内存中。身份不接受浏览器自报。部署接口由 server/middleware/lab10.ts 限制。每次 POST 需要演练请求头，服务端还会检查登录态。
- 告警查询在 server/api/desk/durable.post.ts 中只允许 A 站白名单角色和 601 至 603。发生时间统一为北京时间。交接依据来自 server/utils/manuals.ts 的固定版本。它只说明交接规则，不能替现场诊断。
- 浏览器向 stream 发送 alarm 与 trace。模拟回答器只按编号选文，trace 用于关联日志，正文和口令不进入回答器。没有真实模型网络请求。离线只影响建议。
- 唯一允许写工单的路径是 sql/approval.sql 中的 ops06.confirm_order。提交只写待复核记录。401 重新登录，403 核对角色，409 重新读取，503 先区分数据库与建议接口。
- 历史调试题在另一条路径上经 visible、review、verifyChoice 处理。真实服务分支设计为只传问题与候选段落的编号和正文，本轮仅模拟首个候选。
