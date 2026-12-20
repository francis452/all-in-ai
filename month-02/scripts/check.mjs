import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { base, password, config } from './settings.mjs'
const target=process.argv.includes('--docker')?'http://127.0.0.1:3103':base
const docker=target!==base
async function api(session,action,data={},expected=200){
  const r=await fetch(target+'/api/lab',{method:'POST',headers:{'content-type':'application/json',cookie:session||''},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(20000)})
  const result=await r.json()
  assert.equal(result.traceId,r.headers.get('x-request-id'))
  assert.match(result.traceId,/^[a-f0-9-]{36}$/)
  assert.ok([expected].flat().includes(r.status),action+' expected '+expected+' got '+r.status+' '+result.code)
  return {status:r.status,...result,cookie:r.headers.get('set-cookie')?.split(';')[0]}
}
async function auth(user){
  const session=(await api('','login',{user,pin:password('pin'+user)})).cookie
  assert.ok(session)
  return session
}
export async function verify(part){
  const a=await auth('A')
  const report={key:randomUUID(),reason:'R101 page=3',verdict:'fail',mode:'normal'}
  const create=async (mode='normal')=>(await api(a,'create',{...report,key:randomUUID(),mode},201)).data.id
  const detail=async id=>(await api(a,'detail',{id})).data
  const run=(id,status=200)=>api(a,'run',{id},status)
  let b
  try{
    if(part==='trace'){
      const out=await api(a,'create',{...report,reason:'',pin:'FAKE_PRIVATE_02'},400)
      assert.equal(out.code,'INVALID_INPUT')
      assert.ok(!JSON.stringify(out).includes('FAKE_PRIVATE_02'))
      console.log('PASS trace 400 INVALID_INPUT',out.traceId)
    }else if(part==='isolation'){
      b=await auth('B')
      const id=await create()
      assert.equal((await detail(id)).owner,'A')
      const file=await api(a,'evidence',{id})
      assert.match(file.data.content,/R101/)
      for(const action of ['detail','evidence','run']) await api(b,action,{id},404)
      const list=(await api(b,'list')).data.rows
      assert.ok(!list.some(r=>r.id===id))
      await api('','list',{},401)
      await api(b,'logout')
      await api(b,'list',{},401)
      b=null
      console.log('PASS isolation A=200 B=404 list=hidden guest=401 logout=401')
    }else if(part==='once'||part==='limit'){
      const id=await create(part==='once'?'once':'always')
      const r=await run(id,504)
      assert.equal(r.code,'STEP_TIMEOUT')
      assert.equal((await detail(id)).state,'retry')
      if(part==='once'){
        await run(id)
        const item=await detail(id)
        assert.equal(item.state,'done');assert.equal(item.attempts,2);assert.ok(item.summary)
        console.log('PASS once 504 -> 200 done attempts=2')
      }else{
        await run(id,504)
        assert.equal((await run(id,504)).code,'LIMIT_REACHED')
        await run(id,409)
        const item=await detail(id)
        assert.equal(item.state,'failed');assert.equal(item.attempts,3);assert.equal(item.summary,null)
        console.log('PASS limit failed attempts=3 results=0')
      }
    }else if(part==='concurrent'){
      const both=await Promise.all([api(a,'create',report,[200,201]),api(a,'create',report,[200,201])])
      const id=both[0].data.id
      assert.equal(id,both[1].data.id)
      assert.deepEqual(both.map(x=>x.status).sort(),[200,201])
      assert.equal((await api(a,'create',{...report,reason:'changed'},409)).code,'KEY_CONFLICT')
      const calls=await Promise.all([run(id,[409,200]),run(id,[409,200])])
      assert.equal(calls.filter(x=>x.status===200&&!x.data.repeat).length,1)
      const again=await run(id)
      assert.ok(again.data.repeat)
      const row=await detail(id)
      assert.equal(row.attempts,1);assert.ok(row.summary)
      if (!docker) {
        const sql=(await import('postgres')).default({...config,password:password()})
        try {
          const [counts]=await sql`SELECT
            (SELECT count(*)::int FROM reports WHERE owner='A' AND request_key=${report.key}) AS reports,
            (SELECT count(*)::int FROM results WHERE report_id=${id}) AS results`
          assert.equal(counts.reports,1)
          assert.equal(counts.results,1)
        } finally {await sql.end()}
      }
      console.log('PASS concurrent create=201+200 attempts=1 '+(docker?'summary=present':'results=1')+' conflict=409')
    }else if(part==='recover'){
      if(docker)throw Error('本项只在本机练习库演练')
      const id=await create()
      const sql=(await import('postgres')).default({...config,password:password()})
      try {
        // 只改动本次新建的模拟记录。故意模拟“进程领到任务但没写回”。
        const changed=await sql`UPDATE reports SET state='running', attempts=1,lease_until=now()+interval '3 seconds'
          WHERE id=${id} AND owner='A' AND state='pending'`
        assert.equal(changed.count,1)
        assert.equal((await run(id,409)).code,'BUSY')
        await new Promise(r=>setTimeout(r,3300))
        await run(id)
        const row=await detail(id)
        assert.equal(row.attempts,2);assert.equal(row.state,'done')
        const [count]=await sql`SELECT count(*)::int AS n FROM results WHERE report_id=${id}`
        assert.equal(count.n,1)
        console.log('PASS recover BUSY -> expired -> done attempts=2 results=1')
      }finally{await sql.end()}
    }else if(part==='outage'){
      const reply=await api(a,'list',{},503)
      assert.equal(reply.code,'DB_UNAVAILABLE')
      console.log('PASS outage 503 DB_UNAVAILABLE',reply.traceId)
    }else if(part==='health'){
      const r=await fetch(target+'/api/health')
      assert.ok(r.ok && (await r.json()).ready)
      await api(a,'list')
      console.log('PASS health ready',target)
    }else throw Error('unknown check: '+part)
  }finally{
    await api(a,'logout').catch(()=>{})
    if(b)await api(b,'logout').catch(()=>{})
  }
}
if(process.argv[1]?.endsWith('check.mjs')){
  const name=process.argv[2]||'health'
  try{
    for(const part of name==='all'?['health','trace','isolation','once','limit','concurrent',...(docker?[]:['recover'])]:[name])await verify(part)
  }catch(e){
    console.error('STOP '+e.message+'。检查 A 服务、端口、登录口令和数据库状态。')
    process.exitCode=1
  }
}
