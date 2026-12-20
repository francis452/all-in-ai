import { homedir } from 'node:os'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'

export const home = process.env.ORDER_REVIEW_HOME ||
  join(homedir(), '.order-review-local')

export function settings(admin = false) {
  const file = join(home, admin ? 'admin.txt' : 'app.txt')
  return {
    host: '127.0.0.1', port: 55441, max: 1, connect_timeout: 4,
    database: admin ? 'postgres' : 'order_review',
    username: admin ? 'local_owner' : 'review_app',
    password: readFileSync(file, 'utf8').trim()
  }
}
