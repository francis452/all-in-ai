export default defineNuxtRouteMiddleware((to) => {
  if (to.path === '/library') {
    return navigateTo('/')
  }
})
