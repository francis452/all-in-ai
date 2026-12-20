import { sql } from 'drizzle-orm'
import { getDb } from '../db/client'
export default defineEventHandler(async event=>{
  setHeader(event,'Cache-Control','no-store')
  try {
    await getDb().execute(sql`SELECT 1 FROM reports JOIN results ON reports.id=results.report_id LIMIT 1`)
    return {ready:true}
  }catch{
    setResponseStatus(event,503)
    return {ready:false}
  }
})
