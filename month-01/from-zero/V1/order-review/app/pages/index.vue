<script setup lang="ts">
import { ref } from 'vue'

const item = {
  code: 'A',
  requirement: '筛选待付款后，应回到第 1 页，显示两条订单。',
  evidence: 'R101 · 请求 page=3，响应 total=2、items=[]，列表为空。',
  draft: 'pass'
}
const verdict = ref('unknown')
const reason = ref('')
const rows = ref<{ verdict: string, reason: string }[]>([])

function save() {
  const text = reason.value.trim()
  if (!text) return
  rows.value.unshift({ verdict: verdict.value, reason: text })
  reason.value = ''
}
</script>

<template>
  <CaseCard :item="item" />
  <form @submit.prevent="save">
    <label>我的结论
      <select v-model="verdict">
        <option value="pass">通过</option>
        <option value="fail">未通过</option>
        <option value="unknown">证据不足</option>
      </select>
    </label>
    <label>复核理由<textarea v-model="reason" maxlength="300"></textarea></label>
    <button :disabled="!reason.trim()">保存复核</button>
  </form>
  <HistoryList :rows="rows" />
</template>
