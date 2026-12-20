<script setup>
useHead({ title: '读者登录' })
const code = ref('')
const message = ref('')
const { fetch: refreshSession } = useUserSession()
async function login() {
  try {
    await $fetch('/api/desk-login', { method: 'POST', body: { code: code.value } })
    await refreshSession()
    await navigateTo('/desk', { replace: true })
  } catch {
    message.value = '登录失败，请核对本机访问码与配置'
  } finally {
    code.value = ''
  }
}
</script>

<template>
  <section>
    <h1>读者登录</h1>
    <form @submit.prevent="login">
      <label>访问码 <input type="password" v-model="code" required autocomplete="off"></label>
      <button>登录</button>
    </form>
    <p role="status">{{ message }}</p>
  </section>
</template>
