<template>
  <section v-if="book">
    <h1>{{ book.title }}</h1>
    <p>作者 · {{ book.author }}</p>
    <button @click="toggle(book.id)">{{ ids.includes(book.id) ? '取消收藏' : '收藏' }}</button>

    <h2>编辑图书</h2>
    <form @submit.prevent="change(false)">
      <input v-model="draft.title" aria-label="书名" required maxlength="60" />
      <input v-model="draft.author" aria-label="作者" required maxlength="40" />
      <button :disabled="busy">保存</button>
      <button type="button" :disabled="busy" @click="change(true)">删除</button>
    </form>
    <p role="status">{{ note }}</p>
    <NuxtLink to="/">返回书架</NuxtLink>
  </section>
</template>
<script setup>
import { reactive } from 'vue'
import { useFavorites } from '../../composables/useFavorites'

definePageMeta({ key: route => route.path })
const route = useRoute()

const url = '/api/books/' + encodeURIComponent(String(route.params.id))
const { data: book, error } = await useFetch(url)

if (error.value || !book.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Cannot load book',
    fatal: true,
  })
}

useSeoMeta({
  title: () => book.value?.title,
  description: () => book.value?.author + ' 的《' + book.value?.title +'》'
})

const { ids, toggle } = useFavorites()
const draft = reactive({
  title: book.value?.title,
  author: book.value?.author,
})
const busy = ref(false)
const note = ref('')

async function change(remove) {
  if (busy.value) return
  if (remove && !window.confirm('确定要删除这本书吗？')) return
  busy.value = true
  note.value = ''

  try {
    if (remove) {
      await $fetch(url, { method: 'DELETE' })
      ids.value = ids.value.filter(id => id !== book.value.id)
      return await navigateTo('/', { replace: true })
    }

    book.value = await $fetch(url, { method: 'PUT', body: { ...draft } })
    Object.assign(draft, book.value)
    note.value = '修改已保存'
  } catch (err) {
    note.value = err.statusCode === 404 ? '这本书已被删除' : '操作失败，请检查输入或网络'
  } finally {
    busy.value = false
  }
}
</script>