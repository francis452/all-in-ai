import cases from '../seed.json'
import { input } from '../input'
import { insert } from '../memory'

export default defineEventHandler(async event => {
  const result = input.safeParse(await readBody(event))
  if (!result.success) throw createError({ statusCode: 400 })
  if (!cases.some(c => c.code === result.data.caseCode)) {
    throw createError({ statusCode: 404 })
  }
  const review = insert(result.data)
  setResponseStatus(event, 201)
  return { created: true, review }
})
