import {existsSync, mkdirSync,readFileSync,cpSync,renameSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomBytes,randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {home,stage,password,config} from './settings.mjs'
const part=process.argv[2]
const stop=msg=>{console.error('STOP '+msg);process.exit(1)}
if(part==='doctor'){
  const exe='runtime/node_modules/node-win-x64/bin/node.exe'
  const modules=[exe,'node_modules/nuxt/bin/nuxt.mjs','node_modules/postgres/package.json','node_modules/drizzle-orm/package.json','runtime/node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe']
  if(!modules.every(f=>existsSync(f)))stop('请在本目录运行 npm.cmd run setup')
  if(spawnSync(exe,['--version'],{windowsHide:true}).status!==0)stop('本机 Node 启动失败')
  console.log('OK month-02 | 3102 | 55433 | Windows x64')
}else if(part==='pin'){
  const id=process.argv[3]
  if(!['A','B'].includes(id))stop('请指定 A 或 B')
  try {process.stdout.write(password('pin'+id))}
  catch{stop('请先在本地启动练习数据库')}
}else if(part==='init'){
  const db=(await import('postgres')).default({...config,password:password()})
  try{
    await db.unsafe(readFileSync('sql/01-init.sql','utf8')).simple()
    await db`SELECT id FROM reports LEFT JOIN results ON results.report_id=reports.id LIMIT 1`
    console.log('OK reports + results')
  }finally{await db.end()}
}else if(part==='stage'){
  if(!existsSync('.output/server/index.mjs'))stop('先运行 npm.cmd run build')
  mkdirSync(home,{recursive:true})
  const temp=resolve(home,'staging-'+randomUUID())
  cpSync('.output',temp,{recursive:true,errorOnExist:true,force:false})
  if(existsSync(stage))renameSync(stage,resolve(home,'stage-old-'+randomUUID()))
  renameSync(temp,stage)
  console.log('OK stage:',stage)
}else if(part==='env'){
  if(!existsSync('.env')){
    const rand=()=>randomBytes(24).toString('hex')
    writeFileSync('.env','M2_PG='+rand()+'\nM2_OWNER='+rand()+'\nM2_A='+password('pinA')+'\nM2_B='+password('pinB')+'\n',{flag:'wx'})
  }
  console.log('OK .env (local only)')
}else stop('doctor | init | pin A | pin B | stage | env')
