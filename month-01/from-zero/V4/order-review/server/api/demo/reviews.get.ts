import { desc } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { reviews } from '../../db/tables'

export default defineEventHandler(() =>
  getDb('demo').select().from(reviews).orderBy(desc(reviews.createdAt))
)
