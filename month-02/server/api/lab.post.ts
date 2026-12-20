import { randomUUID, randomBytes } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../db/client'
import { Fault, runJob } from '../lib/job'
import { audit } from '../lib/audit'

// 单进程、本机、模拟账号。进程重启或重新编译后需要重新登录。
const sessions=new Map<string,{owner:string,until:number}>()
const cookie='reliability_session'
const role=z.enum(['A','B'])
const uuid=z.string().uuid().transform(v=>v.toLowerCase())
const ref=z.object({id:uuid})
const write=z.object({
  key:uuid, verdict:z.enum(['pass','fail','unknown']),
  reason:z.string().trim().min(1).max(300), mode:z.enum(['normal','once','always'])
})
const operations=z.enum(['login','logout','list','create','detail','evidence','run'])

export default defineEventHandler(async event=>{
  const started=Date.now(), traceId=randomUUID()
  let action='invalid'
  setHeader(event,'X-Request-Id',traceId)
  setHeader(event,'Cache-Control','no-store')
  const respond=(status:number,code:string,data:unknown=null)=>{
    setResponseStatus(event,status)
    audit(traceId,action,status,code,Date.now()-started)
    return {traceId,code,data}
  }
  try{
    if(getHeader(event,'content-type')?.toLowerCase().split(';')[0]?.trim()!=='application/json')
      throw new Fault(415,'JSON_ONLY')
    const body=await readBody(event).catch(()=>{throw new Fault(400,'BAD_JSON')})
    action=operations.parse(body?.action)
    const token=getCookie(event,cookie) || ''
    for(const [key,val] of sessions) if(val.until<=Date.now()) sessions.delete(key)
    if(action==='login'){
      const {user,pin}=z.object({user:role,pin:z.string().trim().max(100)}).parse(body)
      const cfg=useRuntimeConfig(event)
      const expected=user==='A'?cfg.pinA:cfg.pinB
      if(!expected || pin!==expected) throw new Fault(401,'LOGIN_FAILED')
      sessions.delete(token)
      const session=randomBytes(32).toString('hex')
      sessions.set(session,{owner:user,until:Date.now()+3600000})
      setCookie(event,cookie,session,{httpOnly:true,sameSite:'strict',maxAge:3600,path:'/'})
      return respond(200,'OK',{user})
    }
    if(action==='logout'){
      sessions.delete(token)
      deleteCookie(event,cookie,{path:'/'})
      return respond(200,'OK')
    }
    const owner=sessions.get(token)?.owner
    if(!owner) throw new Fault(401,'LOGIN_REQUIRED')
    const db=getDb()
    if(action==='list'){
      const rows=await db.execute(sql`SELECT id,state,attempts,mode,verdict,created_at
        FROM reports WHERE owner=${owner} ORDER BY created_at DESC,id LIMIT 30`)
      return respond(200,'OK',{user:owner,rows})
    }
    if(action==='create'){
      const { key, verdict, reason, mode }=write.parse(body)
      const [fresh]=await db.execute(sql`INSERT INTO reports(id,owner,request_key,verdict,reason,mode)
        VALUES (${randomUUID()},${owner},${key},${verdict},${reason},${mode})
        ON CONFLICT(owner,request_key) DO NOTHING RETURNING id`)
      if(fresh) return respond(201,'CREATED',fresh)
      const [old]=await db.execute(sql`SELECT id,verdict,reason,mode FROM reports
        WHERE owner=${owner} AND request_key=${key}`)
      if(!old || old.verdict!==verdict || old.reason!==reason || old.mode!==mode)
        throw new Fault(409,'KEY_CONFLICT')
      return respond(200,'REPLAY',{id:old.id})
    }
    const {id}=ref.parse(body)
    if(action==='run') return respond(200,'OK',await runJob(owner,id))
    const [row]=await db.execute(sql`SELECT r.id,r.owner,r.verdict,r.reason,r.mode,r.state,r.attempts,s.summary
      FROM reports r LEFT JOIN results s ON r.id=s.report_id WHERE r.id=${id} AND r.owner=${owner}`)
    if(!row) throw new Fault(404,'NOT_FOUND')
    if(action==='evidence') return respond(200,'OK',{name:'R101.txt',content:'R101 / page=3 / total=2 / items=[] · '+row.reason})
    return respond(200,'OK',row)
  } catch(e){
    if(e instanceof Fault) return respond(e.status,e.label)
    if(e instanceof z.ZodError) return respond(400,'INVALID_INPUT')
    const err=e as {code?:string,cause?:{code?:string}}
    const dbCode=err.cause?.code||err.code||''
    if(['ECONNREFUSED','ECONNRESET','CONNECTION_CLOSED','CONNECTION_ENDED','CONNECT_TIMEOUT','57P01','57P03','EPIPE'].includes(dbCode))
      return respond(503,'DB_UNAVAILABLE')
    if(dbCode==='42P01') return respond(503,'TABLE_MISSING')
    return respond(500,'INTERNAL')
  }
})
