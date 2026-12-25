import { findBook, loadLibrary, saveLibrary } from "../../utils/books"

export default defineEventHandler (async event => {
  const data = await loadLibrary()
  const book = findBook(data, getRouterParam(event, 'id'))
  data.books = data.books.filter(b => b.id !== book.id)
  await saveLibrary(data)
  return {
    deleted: book.id
  }
})