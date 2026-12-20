<script setup>
const result = ref('')
async function preview(event) {
  const body = new FormData(event.currentTarget)
  try {
    const data = await $fetch('/api/preview', { method: 'POST', body })
    result.value = data.heading + '，共 ' + data.count + ' 行书目'
  } catch {
    result.value = '请选择不超过 64 KiB 的 txt 文件'
  }
}
</script>

<template>
  <form @submit.prevent="preview">
    <label>书目文本 <input type="file" name="catalog" accept=".txt" required></label>
    <button>预览文件</button>
    <output>{{ result }}</output>
  </form>
</template>
