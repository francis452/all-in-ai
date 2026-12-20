<template>
  <main class="focus">
    <nav>
      <NuxtLink to="/">返回书架</NuxtLink>
      <NuxtLink to="/lab">实验室</NuxtLink>
      <NuxtLink to="/lab/notes">便签</NuxtLink>
      <NuxtLink to="/guide/reader/search" prefetch-on="interaction">搜索帮助</NuxtLink>
    </nav>
    <slot />
  </main>
</template>

<style scoped>
.focus { border-left: 4px solid var(--accent); padding-left: 24px }
</style>
