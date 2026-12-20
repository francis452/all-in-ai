import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { getDb } from '../db/client'
import { cases, reviews } from '../db/tables'
import { input } from '../input'

export default defineEventHandler(async event => {
  const result = input.safeParse(await readBody(event))
  if (!result.success) throw createError({ statusCode: 400 })
  const db = getDb()
  const [item] = await db.select().from(cases)
    .where(eq(cases.code, result.data.caseCode))
  if (!item) throw createError({ statusCode: 404 })
  const [review] = await db.insert(reviews)
    .values({ ...result.data, requestId: randomUUID() })
    .returning()
  setResponseStatus(event, 201)
  return { created: true, review }
})
