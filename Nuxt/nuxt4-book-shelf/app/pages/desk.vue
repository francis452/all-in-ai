<script setup>
definePageMeta({ middleware: 'reader-only' })
useHead({ title: '读者工作台' })
const { clear: logout } = useUserSession()
const { data, error, clear } = await useFetch('/api/desk', { key: 'desk-summary' })
async function leave() {
  await logout()
  clear()
  await navigateTo('/login', { replace: true })
}
</script>

<template>
  <section>
    <h1>读者工作台</h1>
    <p v-if="error">无法读取，请重新登录。</p>
    <p v-else-if="data">共 {{ data.total }} 本书，{{ data.authors }} 位作者</p>
    <button @click="leave">退出登录</button>
  </section>
</template>
