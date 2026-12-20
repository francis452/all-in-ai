import { sql } from 'drizzle-orm'
import { setTimeout as wait } from 'node:timers/promises'
import { getDb } from '../db/client'

export class Fault extends Error {
  constructor(public status:number, public label:string) { super(label) }
}

// HTTP 请求只执行一轮。领取和收尾分别原子提交，等待期间不占着事务。
export async function runJob(owner:string,id:string) {
  const db = getDb()
  // 已用尽最后一次机会且持有者消失，应变为可解释的失败。
  await db.execute(sql`UPDATE reports SET state='failed',lease_until=NULL
    WHERE id=${id} AND owner=${owner} AND state='running' AND attempts>=3 AND lease_until<=now()`)
  const [ticket] = await db.execute(sql`
    UPDATE reports SET state='running',attempts=attempts+1,
      lease_until=now()+interval '8 seconds'
    WHERE id=${id} AND owner=${owner} AND attempts<3
      AND (state IN ('pending','retry') OR (state='running' AND lease_until<=now()))
    RETURNING attempts,mode,verdict`)
  if (!ticket) {
    const [row]=await db.execute(sql`SELECT state,attempts FROM reports WHERE id=${id} AND owner=${owner}`)
    if (!row) throw new Fault(404,'NOT_FOUND')
    if (row.state==='done') return {state:'done',attempts:row.attempts,repeat:true}
    if (row.state==='failed') throw new Fault(409,'LIMIT_REACHED')
    throw new Fault(409,'BUSY')
  }
  const attempt=Number(ticket.attempts)
  const slow=ticket.mode==='always'||(ticket.mode==='once' && attempt===1)
  try {
    // 此处模拟“整理回归证据”。支持取消的等待，不访问外部模型。
    await wait(slow?2600:650, undefined, { signal:AbortSignal.timeout(1300) })
  } catch(e) {
    if (!(e instanceof Error) || e.name!=='AbortError') throw e
    const next=attempt>=3?'failed':'retry'
    const [updated]=await db.execute(sql`UPDATE reports SET state=${next},lease_until=NULL
      WHERE id=${id} AND owner=${owner} AND attempts=${attempt} AND state='running'
      RETURNING state`)
    if(!updated) throw new Fault(409,'STALE')
    throw new Fault(504,next==='retry'?'STEP_TIMEOUT':'LIMIT_REACHED')
  }
  await db.transaction(async tx=>{
    const [win]=await tx.execute(sql`UPDATE reports SET state='done',lease_until=NULL
      WHERE id=${id} AND owner=${owner} AND state='running'
      AND attempts=${attempt} AND lease_until>now() RETURNING id`)
    if(!win) throw new Fault(409,'STALE')
    const summary='R101 · page=3 · '+ticket.verdict
    await tx.execute(sql`INSERT INTO results(report_id,summary) VALUES (${id},${summary})`)
  })
  return {state:'done',attempts:attempt,repeat:false}
}
