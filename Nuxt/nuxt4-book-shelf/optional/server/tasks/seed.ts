export default defineTask({
  meta: { name: 'seed', description: '添加阅读样例' },
  async run() {
    const db = useDatabase()
    await db.sql`CREATE TABLE IF NOT EXISTS samples (id INTEGER PRIMARY KEY, title TEXT)`
    const title = '边城'
    await db.sql`INSERT OR IGNORE INTO samples (id, title) VALUES (1, ${title})`
    const { rows } = await db.sql`SELECT id, title FROM samples`
    return { result: rows }
  }
})
