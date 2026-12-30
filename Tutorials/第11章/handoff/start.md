# OpsMind 交接台 · 本机快速启动

供负责人使用。试用者只拿任务卡、页面地址和自己的临时登录码。请用全新目录、单独终端和模拟数据。不要在这里放入日常开发使用的环境文件。

## 环境

Node 24.24.0、npm 11.16.0、PostgreSQL 19 的完整工具集。完整自动检查需要 Edge 或 Chrome 桌面版。终端 A 跑应用，终端 B 管数据库。两者的当前目录都应包含 package.json。以下命令每次选本机系统一组，每行成功后再继续。

Windows PowerShell，项目根目录，两个终端分别执行。安装器未把工具加入 PATH 时先通过“编辑账户的环境变量 → Path → 新建”加入 PostgreSQL 的 bin 目录，重新打开终端。

~~~powershell
node --version
npm.cmd --version
$env:PG_BIN = Split-Path -Parent (Get-Command pg_ctl.exe -ErrorAction Stop).Source
& "$env:PG_BIN\pg_dump.exe" --version
~~~

macOS zsh，项目根目录，两个终端分别执行。使用官方安装器的默认目录。

~~~zsh
node --version
npm --version
export PG_BIN=/Library/PostgreSQL/19/bin
"$PG_BIN/pg_dump" --version
~~~

## 首次启动

Windows PowerShell，项目根目录，终端 B。

~~~powershell
npm.cmd ci --no-audit --no-fund
npm.cmd run build
npm.cmd run lab -- local init
npm.cmd run lab -- local db
npm.cmd run lab -- local seed
~~~

macOS zsh，项目根目录，终端 B。

~~~zsh
npm ci --no-audit --no-fund
npm run build
npm run lab -- local init
npm run lab -- local db
npm run lab -- local seed
~~~

预期看到构建完成、独立实例已创建、六表计数 3/10/3/4/1/1。已有锁文件用 ci，没有锁文件的手写工程先按教程完成首次安装。init 和 seed 每套环境只运行一次。

Windows PowerShell，项目根目录，终端 A。

~~~powershell
npm.cmd run lab -- local web source mock
~~~

macOS zsh，项目根目录，终端 A。

~~~zsh
npm run lab -- local web source mock
~~~

Windows PowerShell，项目根目录，终端 B。最后一行会显示个人登录码，避开录屏。

~~~powershell
npm.cmd run lab -- local probe
npm.cmd run lab -- local codes
~~~

macOS zsh，项目根目录，终端 B。

~~~zsh
npm run lab -- local probe
npm run lab -- local codes
~~~

看到 live 和 ready 都为 200。在本机浏览器打开 http://127.0.0.1:3110/ ，使用 Alice 的演练码登录。默认 603，切换到 601 能看到一张历史工单。切换回 603 后退出。为 T1 与 T2 使用 mock，T3 时先在终端 A 按 Ctrl+C 关闭应用，再将上述 web 命令的最后一个参数改为 offline。重启应用后重新登录。没有真实模型服务。

## 备份、恢复与停止

停止页面写入。以下示例只使用新的备份标签和新的目标库。先在终端 B 运行前三行，再在 A 关闭 web 并执行切库命令，登录核对同一单号。最后先在 A 按 Ctrl+C 停掉 web，再在 B 停库。

Windows PowerShell，项目根目录。

~~~powershell
# B
npm.cmd run lab -- local backup trial
npm.cmd run lab -- local restore trial copy11
npm.cmd run lab -- local verify copy11
# A
npm.cmd run lab -- local web copy11 mock
# B
npm.cmd run lab -- local stop
~~~

macOS zsh，项目根目录。

~~~zsh
# B
npm run lab -- local backup trial
npm run lab -- local restore trial copy11
npm run lab -- local verify copy11
# A
npm run lab -- local web copy11 mock
# B
npm run lab -- local stop
~~~

下次用同一目录，B 执行 local db，再在 A 执行 local web source mock，最后 B 执行 local probe。恢复库需要把 source 改成 copy11。源库始终保留。不要用新的 init 覆盖已有状态。

## 两条故障记录

- 缺少 PG_BIN 时，db 命令提示先设置 PG_BIN。检查当前终端能否找到 pg_ctl，重新执行本页环境检查，确认输出 PostgreSQL 19。
- 只有 live 成功而 ready 为 503 时，先核对数据库进程，再检查是否漏掉首次 seed 或连接了错误的库。先在当前工作目录检查演练状态是否存在。不要反复初始化。若只有建议请求 503 而 ready 正常，检查当前是否处于 offline。

应用的运行配置由 tests/cluster10.mjs 生成。仅登记 NUXT_PUBLIC_DEPLOYMENT、NUXT_PUBLIC_TRIAL、OPS10_ENABLED、OPS10_MODEL、PGHOST、PGPORT、PGDATABASE、PGPASSWORD 和 OPSMIND_ALICE、OPSMIND_BOB、OPSMIND_CAROL 的用途。不要复制 .ops10 目录给其他人。
