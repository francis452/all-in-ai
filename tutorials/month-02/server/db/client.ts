import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'

function connect() {
  const cfg = useRuntimeConfig()
  if (!cfg.labPassword) {
    throw createError({ statusCode: 503, statusMessage: 'Start DB and restart Nuxt' })
  }
  const sql = postgres({
    host: cfg.labHost, port: Number(cfg.labPort), database: 'reliability_lab',
    username: 'review_labs', password: cfg.labPassword,
    max: 4, idle_timeout: 15, connect_timeout: 3, onnotice: () => {}
  })
  return drizzle(sql)
}

let db: ReturnType<typeof connect> | undefined
export function getDb() {
  return db ??= connect()
}
