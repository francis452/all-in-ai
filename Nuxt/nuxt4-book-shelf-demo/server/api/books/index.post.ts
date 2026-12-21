import { shelf, allocateId } from "../../utils/books";

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  console.log('title----', title)
  const author = typeof body?.author === 'string' ? body.author.trim() : ''
  console.log('author----', author)
  if (!title || !author || title.length > 60 || author.length > 40) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid book'
    })
  }

  const book = { id: allocateId(), title, author }
  shelf.push(book)
  setResponseStatus(event, 201)
  return book
})