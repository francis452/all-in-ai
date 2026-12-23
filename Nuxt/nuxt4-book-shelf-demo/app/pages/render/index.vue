<template>
  <section>
    <label><input v-model="compact" type="checkbox" />只看标题</label>
    <button @click="refresh()">同步书目</button>
    <p v-if="error">同步失败</p>
    <p v-else-if="!saved.length">还没有收藏，去首页挑一本。</p>
    <ul v-else-if="compact">
      <li v-for="book in saved" :key="book.id">
        <NuxtLink :to="'/books/' + book.id">{{ book.title }}</NuxtLink>
      </li>
    </ul>
    <template v-else>
      <BookCard
        v-for="b in saved"
        :key="b.id"
        :book="b"
        saved
        @toggle="toggle"
      />
    </template>
  </section>
</template>
<script setup>
useHead({
  title: "我的收藏",
});

const { ids, toggle } = useFavorites();
const compact = useCookie("compact", { default: () => false });
const { data, error, refresh } = await useAsyncData(
  "render-books",
  async () => {
    const books = await $fetch("/api/books");
    return [...books].sort((a, b) => b.id - a.id);
  },
  {
    default: () => [],
  },
);

const saved = computed(() =>
  data.value.filter((b) => ids.value.includes(b.id)),
);
</script>
