<script setup>
const likes = ref(0)
</script>

<template>
  <aside>
    <p>每天读十分钟，先从短篇开始。</p>
    <button @click="likes++">有帮助 · {{ likes }}</button>
  </aside>
</template>
