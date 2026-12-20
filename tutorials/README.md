# 从 Vue 到全栈开发 · 订单复核台

[返回仓库首页](../README.md)

筛选订单时，页面本该回到第 1 页，却还在请求第 3 页。列表明明是空的，测试初稿却写着“通过”。这套中文教程从这条模拟订单开始，带你写出一个能保留证据、修正判断、追踪处理结果的应用。

**第一次学习**　打开 [第一个月教程](./第1个月-从Vue到全栈实战教程.md)，从第 1.1 步开始，在空文件夹里搭建项目。想直接运行成品，可以看 [四版源码运行说明](./month-01/from-zero/先读我.md)。

## 教程导航

| 阶段 | 学习内容 | 在线阅读 | 交互跟练 | PDF | 记录模板 |
| --- | --- | --- | --- | --- | --- |
| 第 1 个月 · 54 步 | Vue、Nuxt、HTTP 接口、PostgreSQL、事务与重试 | [Markdown](./第1个月-从Vue到全栈实战教程.md) | [HTML](./第1个月-跟练教程.html) | [56 页](./output/pdf/第1个月-订单复核台实战.pdf) | [验收单](./month-01/from-zero/学习记录模板.md) |
| 第 2 个月 · 第 21～40 课 | 账号隔离、任务重试、自动化测试、部署与恢复 | [Markdown](./第2个月-可靠交付实战教程.md) | [HTML](./第2个月-跟练教程.html) | [59 页](./output/pdf/第2个月-跟练教程.pdf) | [学习记录](./month-02/学习记录模板.md) |

**使用 HTML 跟练**　[下载完整仓库 ZIP](https://github.com/francis452/all-in-ai/archive/refs/heads/main.zip)，解压后进入 `tutorials/`，双击对应月份的 HTML。保留目录结构，第二个月的配图和模板在 `month-02` 中。浏览器在本地保存勾选进度。PDF 可用支持表单的阅读器填写，记得另存。

## 第一个月 · 在同一个项目里完成四次改造

每周保存一条复核记录，观察它在刷新页面、重启程序或丢失响应后会怎样。可以随时对照 [四版源码压缩包](./output/order-review-from-zero.zip) 或直接浏览下面的目录。

| 版本 | 动手做什么 | 怎样验证 |
| --- | --- | --- |
| [V1　页面与表单](./month-01/from-zero/V1/order-review) | 把原始证据、复核表单和历史列表接在一起 | 连续录入两条，刷新后记录清空 |
| [V2　服务端接口](./month-01/from-zero/V2/order-review) | 发送 POST，校验输入，再用 GET 读回 | 刷新后保留，重启服务后清空 |
| [V3　数据库](./month-01/from-zero/V3/order-review) | 用 Drizzle 读写 PostgreSQL | 重启网页和数据库后仍可查到原编号 |
| [V4　事务与重试](./month-01/from-zero/V4/order-review) | 处理并发提交、响应丢失和失败回滚 | 同一编号原样重试只留下一个结果 |

<details>
<summary>查看最终运行界面</summary>

![案例 A 的原始证据、复核结论和已保存的历史记录](./month-01/fromzero-demo.png)

</details>

## 第二个月 · 首次运行练习工程

[第二个月的工程](./month-02) 使用独立的数据库和端口。第 21 课里的 `D:\Codes\all-in-ai\tutorials\month-02` 是示例路径。用 VS Code 打开仓库中的 `tutorials/month-02` 文件夹，在该目录新建两个 PowerShell 终端 A 和 B。已在正确目录时可以跳过切换路径的命令。

1. 首次安装时，在 B 依次运行以下命令。等待每一条完成后再执行下一条。

   ```powershell
   npm.cmd run setup
   npm.cmd run doctor
   npm.cmd run db:start
   npm.cmd run init
   ```

2. 在 A 执行 `npm.cmd run dev`，保持终端运行。用浏览器打开 <http://127.0.0.1:3102>，按第 21 课获取本机生成的练习口令。
3. 结束时，先在 A 按 Ctrl+C，再在 B 执行 `npm.cmd run db:stop`。下次启动可跳过安装步骤。

## 运行环境与数据

- 练习脚本面向 Windows x64。建议准备 Node.js 24、npm、Microsoft Edge 和 VS Code。首次安装需要联网，配套锁文件使用 `registry.npmmirror.com`。
- 第一个月的网页与数据库端口分别为 `3111`、`55441`。第二个月使用 `3102`、`55433`。
- 全程使用模拟数据，仅供本机练习。口令、数据库、备份和个人学习记录请留在本地。
