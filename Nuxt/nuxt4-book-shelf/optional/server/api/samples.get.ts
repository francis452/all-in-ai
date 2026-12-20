export default defineEventHandler(async () => {
  const db = useDatabase()
  await db.sql`CREATE TABLE IF NOT EXISTS samples (id INTEGER PRIMARY KEY, title TEXT)`
  const { rows } = await db.sql`SELECT id, title FROM samples ORDER BY id`
  return rows ?? []
})
