export default defineNuxtConfig({
  compatibilityDate: '2026-12-29',
  devtools: {
    enabled: false  // 关闭 Nuxt 开发工具浮层，仍可使用浏览器的开发者工具
  },
  modules: [
    '@nuxt/eslint'  // 启用 ESLint 集成
  ],
  runtimeConfig: {
    aiMode: 'mock',
    aiKey: '',
    aiModel: 'qwen-plus',
  },
  app: {
    head: {  // 直接影响浏览器标签标题和文档语言
      htmlAttrs: {
        lang: 'zh-CN'
      },
      title: 'OpsMind · 告警复核',
    }
  }
})