import { defineHandler, createError } from 'nuxt/server'

export default defineHandler(async event => {
  const file = (await event.req.formData()).get('catalog')
  if (!file || typeof file === 'string' || file.size > 65536 || !/\.txt$/i.test(file.name)) {
    throw createError({ status: 400, message: 'Expected a small text file' })
  }
  const lines = (await file.text()).trim().split(/\r?\n/)
  return { heading: lines[0], count: Math.max(0, lines.length - 1) }
})
