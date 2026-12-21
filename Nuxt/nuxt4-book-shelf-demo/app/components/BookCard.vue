<template>
  <article>
    <NuxtLink :to="'/books/' + book.id">{{ book.title }}</NuxtLink>
    <span>{{ book.author }}</span>
    <button :aria-pressed="saved" @click="emit('toggle', book.id)">
      {{ saved ? '取消收藏' : '收藏' }}
    </button>
  </article>
</template>
<script setup>
defineProps({
  book: Object,
  saved: Boolean,
})

const emit = defineEmits(['toggle'])
</script>