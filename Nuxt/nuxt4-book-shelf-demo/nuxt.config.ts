export default defineNuxtConfig({
  compatibilityDate: '2026-12-20',
  app: {
    head: {
      htmlAttrs: {
        lang: 'zh-CN'
      },
      titleTemplate: '%s · 我的书架'
    }
  },
  css: ['~/assets/css/theme.css'],
  modules: ['@nuxt/image'],
  nitro: {
    devStorage: {
      library: {
        driver: 'fs',
        base: './.data/library'
      }
    }
  },
  runtimeConfig: {
    maxBooks: 100,
    public: {
      siteName: '我的书架'
    }
  },
  routeRules: {
    '/reader': { redirect: '/render' },
    '/reader/search': { redirect: '/render/search' }
  }
})
