export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  experimental: { componentIslands: true },
  nitro: {
    experimental: { tasks: true, database: true, websocket: true },
    devDatabase: {
      default: { connector: 'node-sqlite', options: { name: ':memory:' } }
    }
  }
})
