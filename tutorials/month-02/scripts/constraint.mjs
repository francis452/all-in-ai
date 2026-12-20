// 只操作连接内临时表。永不改动 reports 或 results。
import postgres from 'postgres'
import assert from 'node:assert/strict'
import {config,password} from './settings.mjs'
const weak=process.argv.includes('--weak')
const db=postgres({...config,password:password()})
try{
  await db.begin(async tx=>{
    await tx`CREATE TEMP TABLE scratch_result (id int PRIMARY KEY, report_id int UNIQUE) ON COMMIT DROP`
    if(weak) await tx`ALTER TABLE pg_temp.scratch_result DROP CONSTRAINT scratch_result_report_id_key`
    await tx`INSERT INTO pg_temp.scratch_result VALUES (1,42),(2,42) ON CONFLICT DO NOTHING`
    const [r]=await tx`SELECT count(*)::int AS n FROM pg_temp.scratch_result`
    assert.equal(r.n,1,'相同报告只应保留一个结果')
  })
  console.log('PASS UNIQUE rows=1')
}catch(e){
  if(weak && e.code==='ERR_ASSERTION' && e.actual===2){
    console.error('EXPECTED FAIL: UNIQUE removed, rows=2, expected=1')
    process.exitCode=1
  }else throw e
}finally{await db.end()}
