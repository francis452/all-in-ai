export default defineEventHandler(async event =>
  findBook(await loadLibrary(), getRouterParam(event, 'id'))
)
