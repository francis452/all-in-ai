import { getDb } from '../../db/client'
import { cases } from '../../db/tables'

export default defineEventHandler(() =>
  getDb('demo').select().from(cases).orderBy(cases.code)
)
