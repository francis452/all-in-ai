<script setup>
const issue = ref(1)
const open = ref(false)
useHead({ title: '阅读实验' })
</script>

<template>
  <main>
    <h1>阅读实验</h1>
    <ReadingStamp :issue="issue" />
    <button @click="issue++">下一期</button>
    <button @click="open = true">说明</button>
    <Teleport to="#teleports">
      <aside v-if="open">
        书签由服务器渲染。
        <button @click="open = false">关闭</button>
      </aside>
    </Teleport>
  </main>
</template>
