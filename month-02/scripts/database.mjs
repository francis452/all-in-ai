// 本机练习用。只管理专用数据目录，拒绝接管其他实例。
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import postgres from 'postgres'
import { home, port, config, password } from './settings.mjs'

const bin = resolve('runtime/node_modules/@embedded-postgres/windows-x64/native/bin')
const data = resolve(home, 'data')
const log = resolve(home, 'postgres.log')
const cmd = process.argv[2]
const ready = () => existsSync(resolve(data, 'PG_VERSION'))
function pg(tool, args, quiet = false) {
  const p = spawnSync(resolve(bin, tool + '.exe'), ['-D',data,...args], {
    windowsHide:true, stdio: quiet ? 'ignore' : 'inherit'
  })
  if (p.error) throw p.error
  if (!quiet && p.status !== 0) throw Error(tool + ' 失败，请查看 ' + log)
  return p.status === 0
}
const active = () => ready() && pg('pg_ctl', ['status'], true)
console.log('Data:', data)
if (cmd === 'status') {
  console.log(active() ? 'running' : 'stopped')
} else if (cmd === 'stop') {
  if (active()) pg('pg_ctl', ['stop','-m','fast','-w'])
  console.log('stopped')
} else if (cmd === 'start') {
  mkdirSync(home, {recursive:true})
  if (!ready()) {
    for (const name of ['admin','app','pinA','pinB']) {
      const file = resolve(home, name + '.txt')
      if (!existsSync(file)) writeFileSync(file, randomBytes(24).toString('hex') + '\n', {flag:'wx'})
    }
    pg('initdb', ['-U','lab_owner','-E','UTF8','--locale=C','-A','scram-sha-256','--pwfile='+resolve(home,'admin.txt')])
  }
  if (!active()) pg('pg_ctl', ['start','-l',log,'-o','-h 127.0.0.1 -p '+port,'-w'])
  const admin = postgres({...config, database:'postgres', username:'lab_owner', password:password('admin')})
  try {
    if (!(await admin`select 1 from pg_roles where rolname='review_labs'`).length) {
      const pw = password()
      if (!/^[0-9a-f]{48}$/.test(pw)) throw Error('练习密码格式异常')
      await admin.unsafe("CREATE ROLE review_labs LOGIN PASSWORD '" + pw + "'")
    }
    if (!(await admin`select 1 from pg_database where datname='reliability_lab'`).length)
      await admin`CREATE DATABASE reliability_lab OWNER review_labs`
  } finally { await admin.end() }
  const app = postgres({...config,password:password()})
  try {
    const [info] = await app`SELECT current_database() AS db, current_user AS role, current_setting('server_version') AS version`
    console.log('ready', info)
  } finally { await app.end() }
} else throw Error('Expected start, stop or status')
