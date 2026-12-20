import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { home } from './local.mjs'

const data = join(home, 'data')
const bin = resolve('node_modules/@embedded-postgres/windows-x64/native/bin')
const cmd = process.argv[2]
function pg(name, args, quiet = false) {
  const exe = join(bin, name + '.exe')
  const r = spawnSync(exe, ['-D', data, ...args], {
    stdio: quiet ? 'ignore' : 'inherit', windowsHide: true
  })
  if (r.error) throw r.error
  if (!quiet && r.status !== 0) throw Error('检查 ' + join(home, 'pg.log'))
  return r.status === 0
}
const ready = () => existsSync(join(data, 'PG_VERSION'))
const active = () => ready() && pg('pg_ctl', ['status'], true)

if (cmd === 'start') {
  mkdirSync(home, { recursive: true })
  if (!ready()) {
    for (const name of ['admin.txt', 'app.txt']) {
      const path = join(home, name)
      if (!existsSync(path)) {
        writeFileSync(path, randomBytes(24).toString('hex') + '\n', { flag: 'wx' })
      }
    }
    pg('initdb', ['-U', 'local_owner', '-E', 'UTF8', '--locale=C',
      '-A', 'scram-sha-256', '--pwfile=' + join(home, 'admin.txt')])
  }
  if (!active()) pg('pg_ctl', ['start', '-l', join(home, 'pg.log'),
    '-o', '-h 127.0.0.1 -p 55441', '-w'])
  console.log('PostgreSQL 55441 ready')
} else if (cmd === 'stop') {
  if (active()) pg('pg_ctl', ['stop', '-m', 'fast', '-w'])
  console.log('stopped')
} else throw Error('start or stop')
