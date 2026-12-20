<script setup lang="ts">
const { data: cases, error: caseError } = await useFetch('/api/demo/cases')
const { data: rows, refresh, error } = await useFetch('/api/demo/reviews')
const code = ref('A')
const item = computed(() => cases.value?.find(c => c.code === code.value))
const visible = computed(() =>
  (rows.value ?? []).filter(row => row.caseCode === code.value)
)
</script>

<template>
  <p v-if="caseError">案例读取失败，请检查终端 A。</p>
  <template v-else>
    <label>选择案例
      <select v-model="code">
        <option v-for="c in cases" :key="c.code" :value="c.code">
          {{ c.code }}
        </option>
      </select>
    </label>
    <CaseCard v-if="item" :item="item" />
    <DemoForm :key="code" :code="code" @saved="refresh()" />
    <p v-if="error">历史读取失败，请刷新后核对。</p>
    <HistoryList v-else :rows="visible" />
  </template>
</template>
