export default defineNuxtConfig({
  compatibilityDate: "2026-12-20",
  app: {
    head: {
      htmlAttrs: {
        lang: "zh-CN",
      },
      titleTemplate: "%s · 我的书架",
    },
  },
  css: ['~/assets/css/theme.css'],
  runtimeConfig: {
    public: {
      siteName: "我的书架",
    },
  },
  modules: ['@nuxt/image'],
  // routeRules: {
  //   '/about': { ssr: false }
  // }
});
