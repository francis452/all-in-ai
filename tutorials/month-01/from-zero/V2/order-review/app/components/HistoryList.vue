<script setup lang="ts">
defineProps<{ rows: { reason:string, verdict:string, requestId?:string }[] }>()
</script>

<template>
  <section class="history">
    <h2>复核记录　{{ rows.length }}</h2>
    <p v-if="!rows.length">还没有复核记录。</p>
    <article v-for="(r,i) of rows" :key="r.requestId ?? i">
      <b>{{ r.verdict==='fail' ? '未通过' : r.verdict==='pass' ? '通过' : '证据不足' }}</b>
      <span>{{ r.reason }}</span>
      <code v-if="r.requestId">{{ r.requestId }}</code>
    </article>
  </section>
</template>
