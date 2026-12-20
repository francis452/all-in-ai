<script setup lang="ts">
defineProps<{ item: { code:string, requirement:string, evidence:string, draft:string } }>()
</script>

<template>
  <section>
    <small>回归测试　/　案例 {{ item.code }}</small>
    <h1>筛选订单后，页码重置了吗？</h1>
    <p><b>预期</b>　{{ item.requirement }}</p>
    <p class="proof"><b>证据</b>　{{ item.evidence }}</p>
    <p>原始初稿　<strong>{{ item.draft === 'pass' ? '通过' : item.draft === 'fail' ? '未通过' : '证据不足' }}</strong></p>
  </section>
</template>
