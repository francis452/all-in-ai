import { getDb } from '../db/client'
import { cases } from '../db/tables'

export default defineEventHandler(() =>
  getDb().select().from(cases).orderBy(cases.code)
)
