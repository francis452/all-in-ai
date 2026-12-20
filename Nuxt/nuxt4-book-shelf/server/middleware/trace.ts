export default defineEventHandler(event => {
  const path = getRequestURL(event).pathname
  if (path.startsWith('/api/books')) console.info(event.method, path)
})
