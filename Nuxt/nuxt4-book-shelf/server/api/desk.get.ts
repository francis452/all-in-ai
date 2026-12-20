import { defineHandler } from 'nuxt/server'

export default defineHandler(async event => {
  event.res.headers.set('Cache-Control', 'private, no-store')
  await requireUserSession(event)
  const { books } = await loadLibrary()
  return { total: books.length, authors: new Set(books.map(b => b.author)).size }
})
