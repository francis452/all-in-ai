<script setup>
const route = useRoute()
const trail = computed(() => [route.params.parts].flat().filter(Boolean).join(' / '))
useHead({ title: '帮助' })
</script>

<template>
  <section>
    <h1>使用帮助</h1>
    <p>{{ trail || '目录' }}</p>
    <NuxtLink to="/lab">进入实验室</NuxtLink>
  </section>
</template>
