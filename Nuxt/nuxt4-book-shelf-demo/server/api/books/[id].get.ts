import { shelf } from "../../utils/books";

export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id')
  const book = shelf.find(item => String(item.id) === id)
  if (!book) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Book not found'
    })
  }
  return book
})