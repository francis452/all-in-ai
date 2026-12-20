import postgres from 'postgres'
import { settings } from './local.mjs'

const admin = postgres(settings(true))
try {
  const [role] = await admin`SELECT 1 FROM pg_roles WHERE rolname='review_app'`
  if (!role) {
    const password = settings().password
    if (!/^[a-f0-9]{48}$/.test(password)) throw Error('口令文件格式错误')
    await admin.unsafe("CREATE ROLE review_app LOGIN PASSWORD '" + password + "'")
  }
  const [db] = await admin`SELECT 1 FROM pg_database WHERE datname='order_review'`
  if (!db) await admin`CREATE DATABASE order_review OWNER review_app`
} finally {
  await admin.end()
}

const app = postgres(settings())
try {
  const [info] = await app`SELECT current_database() AS db, current_user AS role`
  console.log(info.db, info.role)
} finally {
  await app.end()
}
