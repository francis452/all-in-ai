<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="panel">
    <h2>{{ title }}</h2>
    <slot />
    <footer><slot name="actions" /></footer>
  </section>
</template>

<style scoped>
.panel { padding: 20px; border: 1px solid #94afa5; border-radius: 10px }
footer { margin-top: 12px }
</style>
