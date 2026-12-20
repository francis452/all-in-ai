import { readFileSync, existsSync } from 'node:fs'
import postgres from 'postgres'
import { settings } from './local.mjs'

const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
const cases = JSON.parse(read('server/seed.json'))
const demo = process.argv[2] === 'demo'
const sql = postgres({ ...settings(), onnotice: () => {} })
try {
  await sql.begin(async tx => {
    if (demo) {
      await tx`CREATE SCHEMA IF NOT EXISTS demo`
      await tx`SET LOCAL search_path TO demo`
    } else {
      await tx`SET LOCAL search_path TO public`
    }
    await tx.unsafe(read('sql/tables.sql')).simple()
    if (existsSync('sql/events.sql')) {
      await tx.unsafe(read('sql/events.sql')).simple()
    }
    for (const c of cases) {
      await tx`INSERT INTO cases(code, requirement, evidence, draft)
        VALUES(${c.code}, ${c.requirement}, ${c.evidence}, ${c.draft})
        ON CONFLICT(code) DO NOTHING`
    }
    const rows = await tx`SELECT code FROM cases ORDER BY code`
    console.log(demo ? 'demo' : 'public', rows.map(r => r.code).join(' '))
  })
} finally {
  await sql.end()
}
