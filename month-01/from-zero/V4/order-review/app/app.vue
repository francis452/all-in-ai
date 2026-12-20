<script setup lang="ts">
const ready = ref(false)
onNuxtReady(() => { ready.value = true })
</script>

<template>
  <header><div class="bar">
    <b>订单复核台</b>
    <nav>
      <NuxtLink to="/">我的项目</NuxtLink>
      <NuxtLink to="/demo">成品演示</NuxtLink>
    </nav>
  </div></header>
  <p v-if="!ready" role="status">正在连接页面，稍候即可操作…</p>
  <main :data-ready="ready" :inert="!ready"><NuxtPage /></main>
</template>

<style src="./style.css"></style>
