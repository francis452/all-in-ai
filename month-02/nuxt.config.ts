export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  sourcemap: { server: false, client: false },
  runtimeConfig: { labPassword: '', labHost: '127.0.0.1', labPort: '55433', pinA:'', pinB:'' },
  app: { head: { htmlAttrs: { lang:'zh-CN' }, title: '复核台 · 可靠性练习' } }
})
