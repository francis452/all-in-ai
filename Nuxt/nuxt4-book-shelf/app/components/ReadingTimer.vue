<script setup>
const elapsed = ref(0)
let timer
onMounted(() => {
  const start = Date.now()
  timer = setInterval(() => { elapsed.value = Math.floor((Date.now() - start) / 1000) }, 1000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <p>本次阅读已过 {{ elapsed }} 秒</p>
</template>
