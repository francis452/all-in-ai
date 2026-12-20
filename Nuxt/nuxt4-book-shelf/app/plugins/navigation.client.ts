export default defineNuxtPlugin({
  name: 'shelf-navigation',
  setup(nuxtApp) {
    if (!import.meta.dev) return
    nuxtApp.hook('app:mounted', () => console.info('[书架] 应用已挂载'))
    nuxtApp.hook('page:finish', () => console.info('[书架] 页面就绪', location.pathname))
  }
})
