import {resolve} from 'node:path'
import {existsSync,writeFileSync,readFileSync,cpSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import postgres from 'postgres'
import assert from 'node:assert/strict'
import {home,password,config} from './settings.mjs'
const cmd=process.argv[2]
const exe=resolve('runtime/node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe')
const marker=resolve(home,'marker.json')
const latest=resolve(home,'latest.json')
const data=resolve(home,'data')
const pg=(dir,args)=>{const r=spawnSync(exe,['-D',dir,...args],{stdio:'inherit',windowsHide:true});if(r.status!==0) throw Error('pg_ctl '+args[0]+' failed')}
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const start=Date.now()
async function verify(db,expected){
  const [row]=await db`SELECT r.id,r.owner,r.reason,r.verdict,r.state,s.summary FROM reports r
    JOIN results s ON s.report_id=r.id WHERE r.id=${expected.id}`
  assert.ok(row,'找不到带结果的标记记录')
  assert.deepEqual({...row},expected)
  console.log('MATCH',row.id,row.owner,row.verdict,row.state,row.summary)
}
if(cmd==='mark'||cmd==='verify'){
  const db=postgres({...config,password:password()})
  try{
    if(cmd==='mark'){
      const id=randomUUID()
      const sample={id,owner:'A',reason:'M02 recovery / R101',verdict:'fail',state:'done',summary:'M02-KNOWN-ROW'}
      await db.begin(async tx=>{
        await tx`INSERT INTO reports(id,owner,request_key,verdict,reason,mode,state,attempts)
          VALUES(${id},'A',${randomUUID()},'fail',${sample.reason},'normal','done',1)`
        await tx`INSERT INTO results(report_id,summary) VALUES (${id},${sample.summary})`
      })
      writeFileSync(marker,JSON.stringify(sample))
    }
    await verify(db,read(marker))
  }finally{await db.end()}
}else if(cmd==='backup'){
  if(!existsSync(marker))throw Error('请先运行 node scripts/recovery.mjs mark')
  if(!existsSync(resolve(data,'PG_VERSION')) || existsSync(resolve(data,'postmaster.pid')))
    throw Error('请先正常停止本地练习库，切勿手动删除 pid 文件。')
  const name='backup-'+randomUUID()
  const dest=resolve(home,name)
  console.log('Copying offline cluster',dest)
  cpSync(data,dest,{recursive:true,force:false,errorOnExist:true})
  assert.ok(!existsSync(resolve(dest,'postmaster.pid')))
  writeFileSync(latest,JSON.stringify({name,sample:read(marker)}))
  console.log('BACKUP OK',name)
}else if(cmd==='restore'){
  const {name,sample}=read(latest)
  assert.match(name,/^backup-[a-f0-9-]{36}$/)
  const dir=resolve(home,'restore-'+randomUUID())
  cpSync(resolve(home,name),dir,{recursive:true,force:false,errorOnExist:true})
  console.log('New restore directory:',dir)
  pg(dir,['start','-l',resolve(home,'restore.log'),'-o','-h 127.0.0.1 -p 55434','-w'])
  try{
    const db=postgres({...config,port:55434,password:password()})
    try{
      const [info]=await db`SELECT inet_server_port() AS port`
      assert.equal(info.port,55434)
      await verify(db,sample)
      console.log('RESTORE OK 55434',Date.now()-start,'ms')
    }finally{await db.end()}
  }finally{pg(dir,['stop','-m','fast','-w'])}
}else throw Error('mark | backup | restore | verify')
