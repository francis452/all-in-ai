<script setup>
useHead({ title: '书架工具' })
const { data, error } = await useFetch('/api/books')
</script>

<template>
  <section>
    <h1>书架工具</h1>
    <ReadingPanel title="书目概况">
      <p v-if="error">读取书目失败</p>
      <p v-else>当前有 {{ data?.length ?? 0 }} 本书，{{ countWriters(data ?? []) }} 位作者</p>
      <template #actions>
        <NuxtLink to="/catalog.txt" external>保存一份书目</NuxtLink>
      </template>
    </ReadingPanel>
  </section>
</template>
