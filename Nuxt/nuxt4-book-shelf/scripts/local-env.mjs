import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'

const path = new URL('../.env', import.meta.url)
const before = existsSync(path) ? readFileSync(path, 'utf8') : ''
const values = {
  NUXT_PUBLIC_SITE_NAME: '周末书架',
  NUXT_MAX_BOOKS: '100',
  NUXT_APP_SECRET: randomBytes(32).toString('hex'),
  NUXT_DESK_CODE: randomBytes(32).toString('hex')
}
const missing = Object.entries(values).filter(([key]) =>
  !before.split(/\r?\n/).some(line => line.trim().startsWith(key + '='))
)
if (missing.length) {
  const prefix = before && !before.endsWith('\n') ? '\n' : ''
  appendFileSync(path, prefix + missing.map(([k, v]) => k + '=' + v).join('\n') + '\n')
}
console.log('已检查本地配置。练习登录时使用 .env 中的 NUXT_DESK_CODE。')
