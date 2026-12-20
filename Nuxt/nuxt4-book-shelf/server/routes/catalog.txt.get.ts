import { defineHandler } from 'nuxt/server'

export default defineHandler(async event => {
  const heading = await useStorage('assets:server').getItem<string>('heading.txt')
  const { books } = await loadLibrary()
  const lines = books.map(b => [b.id, b.title, b.author].join(' · '))
  event.res.headers.set('Content-Type', 'text/plain; charset=utf-8')
  event.res.headers.set('Content-Disposition', 'attachment; filename="catalog.txt"')
  event.res.headers.set('Cache-Control', 'no-store')
  return [String(heading ?? '').trim(), ...lines].join('\n')
})
