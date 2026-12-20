export default defineNitroPlugin(nitro => {
  if (!import.meta.dev) return
  nitro.hooks.hook('request', event => {
    const path = getRequestURL(event).pathname
    if (path === '/' || path === '/lab' || path === '/catalog.txt') {
      console.info('[服务端]', event.method, path)
    }
  })
})
