import { eq } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { cases, reviews, events } from '../../db/tables'
import { input } from '../../input'

export default defineEventHandler(async event => {
  const result = input.safeParse(await readBody(event))
  if (!result.success) throw createError({ statusCode: 400 })
  const data = result.data
  const response = await getDb('demo').transaction(async tx => {
    const [item] = await tx.select().from(cases)
      .where(eq(cases.code, data.caseCode))
    if (!item) throw createError({ statusCode: 404 })

    const [saved] = await tx.insert(reviews).values(data)
      .onConflictDoNothing({ target: reviews.requestId }).returning()
    if (saved) {
      await tx.insert(events).values({ requestId: data.requestId, action: 'saved' })
      return { created: true, review: saved }
    }

    const [old] = await tx.select().from(reviews)
      .where(eq(reviews.requestId, data.requestId))
    if (!old || old.caseCode !== data.caseCode ||
        old.verdict !== data.verdict || old.reason !== data.reason) {
      throw createError({ statusCode: 409 })
    }
    return { created: false, review: old }
  })
  setResponseStatus(event, response.created ? 201 : 200)
  return response
})
