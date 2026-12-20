import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const topic=process.argv[2]
if(!['safe','retry'].includes(topic))throw Error('请指定 safe 或 retry')
if (!existsSync('practice/'+topic+'.mjs')) {
  console.error('STOP 请保存 practice/'+topic+'.mjs 后重试。')
  process.exit(1)
}
try{
  const {default:fn}=await import('../practice/'+topic+'.mjs')
  if(topic==='safe'){
    const raw={traceId:'demo-01',status:400,code:'INVALID_INPUT',reason:'FAKE_PRIVATE_02',pin:'NOT_A_REAL_PIN',cookie:'demo'}
    const result=fn(raw)
    assert.deepEqual(result,{traceId:'demo-01',status:400,code:'INVALID_INPUT'})
    assert.ok(!JSON.stringify(result).includes('FAKE_PRIVATE_02'))
    assert.deepEqual(fn({...raw,status:503,traceId:'demo-02',code:'DB_UNAVAILABLE'}),{traceId:'demo-02',status:503,code:'DB_UNAVAILABLE'})
    console.log('PASS safe 3 fields / no input')
  }else{
    for(const [code,n,expected] of [['STEP_TIMEOUT',1,300],['STEP_TIMEOUT',2,600],['STEP_TIMEOUT',3,null],['LIMIT_REACHED',3,null],['INVALID_INPUT',1,null],['BUSY',1,null]]){
      assert.equal(fn(code,n),expected)
    }
    console.log('PASS retry 300 / 600 / stop')
  }
}catch(e){
  console.error('STOP '+(e.code==='ERR_ASSERTION'?'检查返回字段、上限或延迟值。':e.message))
  process.exitCode=1
}
