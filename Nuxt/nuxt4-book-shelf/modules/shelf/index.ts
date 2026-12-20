import { addImports, createResolver, defineNuxtModule } from 'nuxt/kit'

export default defineNuxtModule({
  meta: { name: 'shelf-tools' },
  setup(_, nuxt) {
    const resolver = createResolver(import.meta.url)
    addImports({ name: 'countWriters', from: resolver.resolve('./runtime/count') })
    nuxt.hook('pages:extend', pages => {
      const tools = pages.find(page => page.path === '/tools')
      if (tools) tools.alias = ['/toolbox']
    })
  }
})
