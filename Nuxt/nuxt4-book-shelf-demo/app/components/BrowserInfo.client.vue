<template>
<p>浏览器语言 · {{ language }}</p>

</template>
<script setup>
const language = navigator.language
</script>