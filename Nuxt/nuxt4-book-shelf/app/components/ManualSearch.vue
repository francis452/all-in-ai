<script setup>
const keyword = ref('')
const { data, status, error, execute, clear } = await useShelfApi('/api/books', {
  key: 'lab-search',
  query: computed(() => ({ q: keyword.value.trim() })),
  immediate: false,
  watch: false,
  default: () => []
})
function search() {
  return execute({ dedupe: 'cancel' })
}
function reset() {
  keyword.value = ''
  clear()
}
</script>

<template>
  <section>
    <h2>手动查询</h2>
    <form @submit.prevent="search">
      <input v-model="keyword" aria-label="实验室关键词">
      <button>执行查询</button>
      <button type="button" @click="reset">重置查询</button>
    </form>
    <p v-if="status === 'idle'">等待提交</p>
    <p v-else-if="status === 'pending'">读取中…</p>
    <p v-else-if="error">查询失败，请重试。</p>
    <ResultCount />
    <ul><li v-for="b in data" :key="b.id">{{ b.title }}</li></ul>
  </section>
</template>
