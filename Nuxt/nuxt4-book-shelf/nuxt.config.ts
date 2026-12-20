export default defineNuxtConfig({
  devtools: { enabled: true },
  compatibilityDate: '2025-07-15',
  modules: ['@nuxt/image', '@nuxt/fonts', 'nuxt-auth-utils'],
  fonts: {
    families: [{ name: 'Roboto', provider: 'npm', weights: [400] }]
  },
  css: ['~/assets/css/theme.css'],
  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    layoutTransition: { name: 'layout', mode: 'out-in' },
    head: { htmlAttrs: { lang: 'zh-CN' }, titleTemplate: '%s · 我的书架' }
  },
  nitro: {
    devStorage: { library: { driver: 'fs', base: './.data/library' } }
  },
  runtimeConfig: {
    maxBooks: 100,
    deskCode: '',
    session: { maxAge: 3600 },
    public: { siteName: '我的书架' }
  }
})
