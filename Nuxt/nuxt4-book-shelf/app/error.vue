<script setup lang="ts">
import type { NuxtError } from '#app'
defineProps<{ error: NuxtError }>()
</script>

<template>
  <main>
    <h1>{{ error.statusCode }}</h1>
    <p>{{ error.statusCode === 404 ? '找不到这本书或页面' : '页面暂时无法打开' }}</p>
    <button @click="clearError({ redirect: '/' })">回到书架</button>
  </main>
</template>
