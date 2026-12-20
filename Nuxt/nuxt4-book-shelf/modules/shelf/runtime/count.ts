export function countWriters(books: ReadonlyArray<{ author: string }>) {
  return new Set(books.map(b => b.author.trim()).filter(Boolean)).size
}
