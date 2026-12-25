<template>
  <section>
    <form @submit.prevent="search">
      <input v-model="input" aria-label="书名或作者" placeholder="书名或作者" />
      <button>查询</button>
    </form>
    <p v-if="status === 'pending'">查询中...</p>
    <p v-else-if="error">查询失败</p>
    <p v-else-if="!data.length">没有匹配的书</p>
    <ul v-else>
      <li v-for="b in data" :key="b.id">
        <NuxtLink :to="'/books/' + b.id">{{ b.title }} · {{ b.author }}</NuxtLink>
      </li>
    </ul>
  </section>
</template>
<script setup>
useHead({
  title: "查作者",
});

const route = useRoute();
const query = computed(() => ({ q: String(route.query.q ?? "") }));
const input = ref(query.value.q);

watch(
  () => route.query.q,
  (q) => {
    console.log('route.query.q----', route.query.q)
    console.log('q----', q)
    input.value = q;
  },
);

const { data, status, error } = await useFetch("/api/books", {
  query,
  lazy: true,
  default: () => [],
});

function search() {
  console.log('search function run ...')
  return navigateTo({
    path: "/render/search",
    query: { q: input.value.trim() },
  });
}
</script>
