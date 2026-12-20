<script setup>
definePageMeta({
  layout: 'focus',
  validate: to => !to.params.tab || to.params.tab === 'notes'
})
const route = useRoute()
const router = useRouter()
const notes = computed(() => route.params.tab === 'notes')
const draft = ref('')
const title = computed(() => notes.value ? '便签' : '实验室')
useSeoMeta({
  title, ogTitle: title,
  description: '探索书架的使用方法与阅读工具',
  robots: 'noindex, nofollow'
})
onBeforeRouteLeave(() => {
  if (draft.value && !window.confirm('离开将丢失未清空的便签，继续吗？')) return false
})
const running = ref(false)
const firstVisit = useState('lab-start', () => '')
await callOnce('lab-clock', () => {
  firstVisit.value = new Date().toISOString()
})
</script>

<template>
  <section>
    <h1>{{ title }}</h1>
    <template v-if="notes">
      <label>临时便签 <input v-model="draft"></label>
      <button @click="draft = ''">清除便签</button>
      <button @click="router.push('/')">返回首页</button>
    </template>
    <div v-else>
      <p>这里可以试用阅读工具。</p>
      <!-- 工具区 -->
      <NuxtLink to="/catalog.txt" external>下载书目</NuxtLink>
      <CatalogPreview />
      <LazyReadingTip hydrate-on-interaction="click" />
      <button :aria-expanded="running" @click="running = !running">
        {{ running ? '结束计时' : '开始计时' }}
      </button>
      <LazyReadingTimer v-if="running" />
      <ManualSearch />
      <p>首次进入 <NuxtTime :datetime="firstVisit" locale="zh-CN" /></p>
    </div>
  </section>
</template>
