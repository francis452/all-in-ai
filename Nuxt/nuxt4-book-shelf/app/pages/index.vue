<script setup>
useHead({ title: '书架' })
const { data: books, status, error, refresh } = await useFetch('/api/books')
const keyword = ref('')
const results = computed(() =>
  (books.value ?? []).filter(book => book.title.includes(keyword.value.trim()))
)
const { ids, toggle } = useFavorites()
const title = ref('')
const author = ref('')
const saving = ref(false)
const message = ref('')

async function addBook() {
  if (saving.value) return
  saving.value = true
  message.value = ''
  try {
    await $fetch('/api/books', {
      method: 'POST',
      body: { title: title.value, author: author.value }
    })
    title.value = ''
    author.value = ''
    keyword.value = ''
    await refresh()
    message.value = error.value ? '已保存，请重试加载列表。' : '已添加到书架。'
  } catch (err) {
    if (err.statusCode === 409) {
      message.value = '书架已满，请先删除一本书。'
      return
    }
    message.value = err.statusCode === 400
      ? '请填写有效的书名和作者。'
      : '提交失败，请检查开发服务。'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section>
    <h1>书架</h1>
    <form @submit.prevent="addBook">
      <input v-model="title" placeholder="书名" aria-label="书名" required maxlength="60">
      <input v-model="author" placeholder="作者" aria-label="作者" required maxlength="40">
      <button :disabled="saving">{{ saving ? '保存中…' : '新增' }}</button>
    </form>
    <p role="status">{{ message }}</p>
    <input v-model="keyword" placeholder="按书名搜索" aria-label="按书名搜索">
    <button @click="keyword = ''">清空</button>
    <p v-if="status === 'pending'">正在读取…</p>
    <p v-else-if="error">加载失败 <button @click="refresh()">重试</button></p>
    <p v-else-if="!results.length">换个关键词试试。</p>
    <p v-else>找到 {{ results.length }} 本书</p>
    <p>已收藏 {{ ids.length }} 本</p>
    <BookCard
      v-for="book in results"
      :key="book.id"
      :book="book"
      :saved="ids.includes(book.id)"
      @toggle="toggle"
    />
  </section>
</template>
