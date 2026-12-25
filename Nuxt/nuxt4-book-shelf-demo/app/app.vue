<!-- <template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template> -->

<template>
  <NuxtLoadingIndicator />
  <p v-if="warning" role="status">{{ warning }}</p>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
<script setup>
import { onMounted, watch } from 'vue'

// import { useFavorites } from './composables/useFavorites';

const { ids } = useFavorites()
const ready = ref(false)
const warning = ref('')
const key = 'book-shelf:favorites:v1'

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) ids.value = [...new Set(saved.filter(Number.isSafeInteger))]
  } catch {
    warning.value = '未能读取本机收藏'
  }
  ready.value = true
})

watch(ids, value => {
  if (!ready.value) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    warning.value = '收藏只在本次打开期间有效'
  }
})
</script>