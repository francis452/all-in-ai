export default defineEventHandler(async event => {
  const fields = bookFields(await readBody(event))
  const data = await loadLibrary()
  if (data.books.length >= Number(useRuntimeConfig(event).maxBooks))
    throw createError({ statusCode: 409, statusMessage: 'Shelf full' })
  const book = { id: data.nextId++, ...fields }
  data.books.push(book)
  await saveLibrary(data)
  setResponseStatus(event, 201)
  return book
})
