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
  }
})