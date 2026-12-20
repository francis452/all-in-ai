import { desc } from 'drizzle-orm'
import { getDb } from '../db/client'
import { reviews } from '../db/tables'

export default defineEventHandler(() =>
  getDb().select().from(reviews).orderBy(desc(reviews.createdAt))
)
