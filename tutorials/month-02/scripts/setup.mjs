// 只在本项目内安装，不改系统 Node 和 PATH。
import { spawnSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { existsSync } from 'node:fs'
import { home } from './settings.mjs'

if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('需要 Windows 和 x64 版 Node.js')
if (existsSync(resolve(home,'data/postmaster.pid'))) throw Error('请先停止开发服务器并运行 npm.cmd run db:stop')
const node = resolve('runtime/node_modules/node-win-x64/bin/node.exe')
function install(exe, cwd) {
  const { status, error } = spawnSync(exe, [process.env.npm_execpath, 'ci', '--ignore-scripts', '--no-fund', '--no-audit'], {
    cwd, stdio: 'inherit', windowsHide: true,
    env: { ...process.env, PATH: dirname(exe) + ';' + process.env.PATH }
  })
  if (error) throw error
  if (status !== 0) process.exit(status ?? 1)
}
install(process.execPath, 'runtime')
install(node, '.')
console.log('Ready. npm.cmd run dev')
