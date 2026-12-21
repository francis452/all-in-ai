import { readonly } from "vue"
import { bookFields, findBook, loadLibrary, saveLibrary } from "../../utils/books"

export default defineEventHandler(async event => {
  const fields = bookFields(await readBody(event))
  const data = await loadLibrary()
  const book = findBook(data, getRouterParam(event, 'id'))
  Object.assign(book, fields)
  await saveLibrary(data)
  return book
})