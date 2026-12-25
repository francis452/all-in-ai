<template>
  <main :style="{'--accent': ui.shelf.accent }">
    <strong>{{ config.public.siteName }}</strong>
    <nav>
      <NuxtLink to="/">书架</NuxtLink>
      <NuxtLink to="/about">关于</NuxtLink>
      <NuxtLink to="/render">阅读中心</NuxtLink>
    </nav>
    <slot />
  </main>
</template>
<script setup>
const config = useRuntimeConfig()
const ui = useAppConfig()
</script>
<style>
body {
  margin: 0;
  background: #f6f5ef;
  color: #203e38;
  font: 17px / 1.65 system-ui;
}
main {
  max-width: 680px;
  margin: 6vh auto;
  padding: 0 20px;
}
nav,
article,
form {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
nav {
  border-bottom: 1px solid #ccd6cd;
  padding-bottom: 12px;
}
a {
  color: #126751;
}
.router-link-exact-active {
  font-weight: bold;
}
article {
  background: #fff;
  margin: 14px 0;
  padding: 18px;
  border-radius: 12px;
}
article button {
  margin-left: auto;
}
input button {
  padding: 9px 12px;
  font: inherit;
  border: 1px solid #94afa5;
  border-radius: 8px;
}
button {
  background: #175848;
  color: #fff;
  cursor: pointer;
}
button:disabled {
  opacity: 0.6;
}
</style>
