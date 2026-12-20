<script setup>
const { data } = useNuxtData('lab-search')
</script>

<template>
  <p role="status">上次查询得到 {{ data?.length ?? 0 }} 本书</p>
</template>
