<script setup lang="ts">
const props = defineProps<{ code: string }>()
const emit = defineEmits(['saved'])
const verdict = ref('unknown')
const reason = ref('')
const message = ref('')

async function save() {
  try {
    await $fetch('/api/reviews', {
      method: 'POST',
      body: {
        caseCode: props.code, verdict: verdict.value, reason: reason.value
      }
    })
    reason.value = ''
    message.value = '已保存'
    emit('saved')
  } catch {
    message.value = '保存未确认，请刷新核对。'
  }
}
</script>

<template>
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
    <p role="status">{{ message }}</p>
  </form>
</template>
