<script setup lang="ts">
const props = defineProps<{ code: string }>()
const emit = defineEmits(['saved'])
const verdict = ref('unknown')
const reason = ref('')
const message = ref('')
const busy = ref(false)
let id = ''
watch([reason, verdict], () => { id = '' }, { flush: 'sync' })

async function save() {
  if (busy.value || !reason.value.trim()) return
  busy.value = true
  id ||= crypto.randomUUID()
  try {
    const res = await $fetch('/api/demo/reviews', {
      method: 'POST',
      body: {
        requestId: id, caseCode: props.code,
        verdict: verdict.value, reason: reason.value
      }
    })
    reason.value = ''
    message.value = res.created ? '已保存' : '已确认上次保存'
    emit('saved')
  } catch {
    message.value = '保存未确认。先查历史，原样重试可复用编号。'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form @submit.prevent="save">
    <label>我的结论
      <select v-model="verdict" :disabled="busy">
        <option value="pass">通过</option>
        <option value="fail">未通过</option>
        <option value="unknown">证据不足</option>
      </select>
    </label>
    <label>复核理由
      <textarea v-model="reason" maxlength="300" :disabled="busy"></textarea>
    </label>
    <button :disabled="busy || !reason.trim()">保存复核</button>
    <p role="status">{{ message }}</p>
  </form>
</template>
