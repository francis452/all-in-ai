<template>
  <section v-if="book">
    <h1>{{ book.title }}</h1>
    <p>作者 · {{ book.author }}</p>
    <button @click="toggle(book.id)">{{ ids.includes(book.id) ? '取消收藏' : '收藏' }}</button>
    <NuxtLink to="/">返回书架</NuxtLink>
  </section>
</template>
<script setup>
import { useFavorites } from '../../composables/useFavorites'

const route = useRoute()
const { data: book, error } = await useFetch(
  () => '/api/books/' + encodeURIComponent(String(route.params.id))
)

if (error.value || !book.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Cannot load book',
    fatal: true,
  })
}

useSeoMeta({
  title: () => book.value?.title,
  description: () => '' + book.value?.author + ' 的《' + book.value?.title + '》'
})

const { ids, toggle } = useFavorites()
</script>