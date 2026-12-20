import postgres from 'postgres'
import { settings } from './local.mjs'
const sql = postgres(settings())
try {
  console.table(await sql`SELECT code, draft FROM cases ORDER BY code`)
  console.table(await sql`SELECT request_id, case_code, verdict, reason
    FROM reviews ORDER BY created_at DESC LIMIT 10`)
  const [ev] = await sql`SELECT to_regclass('public.review_events') AS ok`
  if (ev.ok) {
    console.table(await sql`SELECT r.request_id, e.action
      FROM reviews r JOIN review_events e USING(request_id)
      ORDER BY r.created_at DESC LIMIT 10`)
  }
} finally {
  await sql.end()
}
