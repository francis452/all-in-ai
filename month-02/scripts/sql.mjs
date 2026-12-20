// 只运行自己检查过的本地 .sql 文件。网页不暴露此能力。
import { readFileSync } from 'node:fs'
import postgres from 'postgres'
import { config, password } from './settings.mjs'
const file = process.argv[2] || 'sql/try.sql'
if (!file.endsWith('.sql')) throw Error('需要 .sql 文件')
const db = postgres({...config, password:password(), onnotice:n=>console.log(n.message)})
try {
  const rows = await db.unsafe(readFileSync(file,'utf8').replace(/^\uFEFF/,'')).simple()
  for (const result of rows.command ? [rows] : rows) {
    console.log(result.command, result.count ?? '')
    if (result.length) console.table([...result])
  }
} catch(e) {
  console.error(e.code, e.message, e.detail || '', e.constraint_name || '')
  process.exitCode = 1
} finally { await db.end() }
