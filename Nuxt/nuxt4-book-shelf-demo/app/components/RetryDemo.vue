<template>
  <button @click="fail">模拟组件异常</button>
</template>
<script setup>
function fail() {
  throw new Error('演示局部错误')
}
</script>