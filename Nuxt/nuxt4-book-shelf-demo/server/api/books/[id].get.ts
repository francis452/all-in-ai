import { findBook, loadLibrary } from "../../utils/books"

export default defineEventHandler(async event => {
  return findBook(await loadLibrary(), getRouterParam(event, 'id'))
})