<script setup>
useHead({ title: '关于' })
</script>

<template>
  <section>
    <h1>关于书架</h1>
    <p>先收藏感兴趣的书，再挑一本开始读。</p>
    <NuxtImg src="/cover.svg" width="240" height="160" fit="cover" alt="我的阅读角" />
    <ClientOnly fallback="正在读取浏览器信息…">
      <BrowserInfo />
    </ClientOnly>
  </section>
</template>
