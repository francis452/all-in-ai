import { defineHandler, readBody, createError, useRuntimeConfig } from 'nuxt/server'

export default defineHandler(async event => {
  const { deskCode } = useRuntimeConfig()
  const body = await readBody<{ code?: string }>(event)
  if (!import.meta.dev || !deskCode || typeof body?.code !== 'string' || body.code !== deskCode) {
    throw createError({ status: 401, message: 'Invalid code' })
  }
  await replaceUserSession(event, { user: { name: '本机读者' } })
  return { ok: true }
})
