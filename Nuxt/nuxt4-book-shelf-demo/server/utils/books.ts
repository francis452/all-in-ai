// ~~ 指向项目根目录，~ 指向 Nuxt 4 默认的 app 目录
// import type { Library } from "../../shared/types/book"
import type { Library } from "~~/shared/types/book"

export async function loadLibrary(): Promise<Library> {
  const saved = await useStorage('library').getItem<Library>('category')
  return saved ?? {
    nextId: 4,
    books: [
      { id: 1, title: "小王子", author: '圣埃克苏佩里' },
      { id: 2, title: "呐喊", author: '鲁迅' },
      { id: 3, title: "边城", author: '沈从文' },
    ]
  }
}

export function saveLibrary(data: Library) {
  return useStorage('library').setItem('category', data)
}

export function findBook(data: Library, id?: string) {
  const book = data.books.find(b => String(b.id) === id)
  if (!book) throw createError({
    statusCode: 404,
    statusMessage: 'Book Not found',
  })
  return book
}

export function bookFields(body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const author = typeof input.author === 'string' ? input.author.trim() : ''
  if (!title || !author || title.length > 60 || author.length > 40) {
    throw createError({
      status: 400,
      statusMessage: 'Invalid book'
    })
  }
  return {
    title,
    author
  }
}