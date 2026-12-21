import { loadLibrary } from "../../utils/books";

export default defineEventHandler(async event => {
  const { books } = await loadLibrary()
  const q = String((getQuery(event).q ?? '')).trim().toLowerCase()
  return books.filter(b => (b.title + ' ' + b.author).toLowerCase().includes(q))
})