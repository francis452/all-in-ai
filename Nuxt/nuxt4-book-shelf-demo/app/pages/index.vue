<template>
  <section>
    <h1>书架</h1>
    <input v-model="keyword" placeholder="按书名搜索" aria-label="按书名搜索" />
    <button @click="keyword = ''">清空</button>
    <p>找到了 {{ results.length }} 本书</p>
    <p v-if="!results.length">没有找到，换个关键词试试</p>
    <article v-for="book in results" :key="book.id">
      <strong>{{ book.title }}</strong>
      <span>{{ book.author }}</span>
    </article>
  </section>
</template>
<script setup>
useHead({
  title: "书架",
});

const books = ref([
  { id: 1, title: "小王子", author: "圣埃克苏佩里" },
  { id: 2, title: "呐喊", author: "鲁迅" },
]);

const keyword = ref("");
const results = computed(() => {
  return (books.value ?? []).filter((book) =>
    book.title.includes(keyword.value.trim()),
  );
});
</script>
