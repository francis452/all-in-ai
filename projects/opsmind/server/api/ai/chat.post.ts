import { answerQuestion } from "~~/server/utils/answer";

export default defineEventHandler(async (event) => {
  const body = await readBody<{ question?: unknown } | null>(event)
  const question = body?.question

  if (typeof question !== 'string' || !question.trim() || question.length > 200) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid question',
    })
  }

  return answerQuestion(question)
})