import { spawnSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { existsSync } from 'node:fs'
import { stage, password } from './settings.mjs'
const exe=resolve('runtime/node_modules/node-win-x64/bin/node.exe')
const cmd=process.argv[2]
const preview=cmd==='preview'
const env={...process.env,PATH:dirname(exe)+';'+process.env.PATH,NUXT_TELEMETRY_DISABLED:'1'}
if(cmd==='dev'||preview){
  try{
    Object.assign(env,{NUXT_LAB_HOST:'127.0.0.1',NUXT_LAB_PORT:'55433',NUXT_LAB_PASSWORD:password(),
      NUXT_PIN_A:password('pinA'),NUXT_PIN_B:password('pinB'),NITRO_PORT:'3102',NITRO_HOST:'127.0.0.1'})
  }catch { console.error('STOP 先在 B 运行 npm.cmd run db:start，再运行 npm.cmd run init。');process.exit(1) }
}
const args=preview?['server/index.mjs']:['node_modules/nuxt/bin/nuxt.mjs',cmd]
if(cmd==='dev') args.push('--host','127.0.0.1','--port','3102','--no-fork')
if(preview&&!existsSync(resolve(stage,args[0])))throw Error('先运行 npm.cmd run stage')
const proc=spawnSync(exe,args,{cwd:preview?stage:process.cwd(),env,windowsHide:true,stdio:'inherit'})
if(proc.error) throw proc.error
process.exitCode=proc.status??1
