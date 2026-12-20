import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'

function connect(schema: 'public' | 'demo') {
  const root = process.env.ORDER_REVIEW_HOME ||
    join(homedir(), '.order-review-local')
  const sql = postgres({
    host: '127.0.0.1', port: 55441, database: 'order_review',
    username: 'review_app',
    password: readFileSync(join(root, 'app.txt'), 'utf8').trim(),
    connection: { search_path: schema },
    max: 4, idle_timeout: 15, connect_timeout: 4
  })
  return drizzle(sql)
}

type Pool = ReturnType<typeof connect>
const pools: Partial<Record<'public' | 'demo', Pool>> = {}
export function getDb(schema: 'public' | 'demo' = 'public') {
  return pools[schema] ??= connect(schema)
}
