import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const read = name => readFile(new URL(name, import.meta.url), 'utf8')
// 按列位置读取结果，避免同名列在转成对象时相互覆盖。
function displayRows({ fields, rows }) {
  const used = new Set()
  const columns = fields.map(({ name }) => {
    let label = name
    let i = 2
    while (used.has(label)) label = name + '_' + i++
    used.add(label)
    return label
  })
  if (columns.some((label, i) => label !== fields[i].name)) {
    console.log('有同名结果列，显示时已自动加后缀。试试用 AS 分别命名。')
  }
  if (rows.length) {
    console.table(rows.map(row => Object.fromEntries(columns.map((name, i) => [name, row[i]]))))
  }
}

const number = process.argv[2]
let sql
if (number === undefined) {
  sql = await read('practice.sql')
} else {
  const book = (await read('README.md')).replaceAll('\r\n', '\n')
  const blocks = book.matchAll(/^```sql\n(-- (\d+[a-z]?) [^\n]+\n[\s\S]*?)\n```$/gm)
  const requested = number.toLowerCase().replace(/^(\d)(?=[a-z]?$)/, '0$1')
  sql = Array.from(blocks).find(([, , id]) => id === requested)?.[1]
  if (!sql) {
    console.error('没有这个示例。运行 node run.mjs 01 查看第一例，或用 node run.mjs 执行 practice.sql。')
    process.exit(1)
  }
}
console.log(sql.trim())
const db = new PGlite()
let source = 'seed.sql'
try {
  await db.exec(await read('seed.sql'))
  source = number === undefined ? 'practice.sql' : '示例 ' + number
  const results = await db.exec(sql, { rowMode: 'array' })
  if (!results.some(result => result.command)) console.log('没有可执行的语句，请在 practice.sql 中写入 SQL 并保存。')
  for (const result of results) {
    if (!result.command) continue
    if (result.fields.length) {
      console.log(result.command, '返回 ' + result.rows.length + ' 行')
      displayRows(result)
    } else if (['INSERT', 'UPDATE', 'DELETE'].includes(result.command)) {
      console.log(result.command, '影响 ' + result.rowCount + ' 行')
    } else {
      console.log(result.command)
    }
  }
} catch (error) {
  console.error(source + ' 执行失败')
  if (error.position) {
    const line = Array.from(error.query ?? sql).slice(0, Number(error.position) - 1).join('').split('\n').length
    console.error('请检查第 ' + line + ' 行附近')
  }
  console.error([error.code, error.message, error.detail, error.hint].filter(Boolean).join('\n'))
  process.exitCode = 1
} finally {
  await db.close()
}
