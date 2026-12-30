<template>
  <main>
    <header>
      <strong>OpsMind</strong>
      <span>模拟模式 · 未连接大模型</span>
    </header>
    <p>练习数据 · A站 / M1 / E17</p>
    <form @submit.prevent="ask">
      <label for="question">你的问题</label>
      <textarea
        id="question"
        v-model="question"
        rows="3"
        maxlength="200"
        :disabled="pending"
        @input="clearAnswer"
      />
      <div class="examples">
        <button
          v-for="item in examples"
          :key="item"
          type="button"
          :disabled="pending"
          @click="question = item; clearAnswer()"
        >
          {{ item }}
        </button>
      </div>
      <button class="submit" type="submit" :disabled="pending">
        {{ pending ? '查询中...' : '提交问题' }}
      </button>
    </form>
    <section
      aria-live="polite"
      aria-label="复核结果"
      :aria-busy="pending"
    >
      <p v-if="pending">正在查询模拟记录</p>
      <p v-else-if="error" role="alert">{{ error }}</p>
      <template v-else-if="result">
        <h2>{{ labels[result.status] }}</h2>
        <p>{{ result.answer }}</p>
        <details v-if="result.evidence" open>
          <summary>查看原始记录</summary>
          <p>{{ result.evidence }}</p>
        </details>
      </template>
      <p v-else>提交后，这里会显示复核结果</p>
    </section>
  </main>
</template>
<script setup lang="ts">
type Answer = {
  mode: 'mock'
  status: 'supported' | 'insufficient' | 'blocked'
  answer: string
  evidence: string | null
}

const examples = [
  'M1 的 E17 表示什么？',
  'M2 的 E17 也一样吗？',
  '能确定传感器损坏了吗？',
  '可以直接关闭告警吗？',
] as const

const labels = {
  supported: '有依据',
  insufficient: '资料不足',
  blocked: '需要人工复核',
}

const question = ref<string>(examples[0])
const result = ref<Answer | null>(null)
const pending = ref(false)
const error = ref('')

function clearAnswer() {
  result.value = null
  error.value = ''
}

async function ask() {
  if (pending.value) return
  clearAnswer()
  const text = question.value.trim()
  if (!text) {
    error.value = '请先输入问题'
    return
  }
  pending.value = true
  try {
    result.value = await $fetch<Answer>('/api/ai/chat', {
      method: 'POST',
      body: { question: text },
      timeout: 8000,
      retry: 0,
    })
  } catch {
    error.value = '请求失败，请检查服务端后重试。问题已保留。'
  } finally {
    pending.value = false
  }
}
</script>
<style>
* {
  margin: 0;
  background: #f2f6f6;
  color: #19343b;
  font: 16px/1.65 system-ui, sans-serif;
}
main {
  max-width: 760px;
  margin: 0 auto;
  padding: 32px 18px;
}
header,
.examples {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
header {
  justify-content: space-between;
  align-items: center;
}
strong {
  font-size: 22px;
}
span {
  color: #805000;
  font-size: 14px;
}
h1 {
  margin: 32px 0 0;
  font-size: calmp(26px, 5vw, 36px);
}
h2 {
  margin: 0;
  color: #096457;
  font-size: 20px;
}
form, section {
  background: white;
  margin-top: 18px;
  padding: 20px;
  border: 1px solid #d6e2e1;
  border-radius: 14px;
}
textarea, button {
  font: inherit;
  color: inherit;
  background: white;
  border: 1px solid #9eb5b5;
  border-radius: 8px;
  padding: 8px 12px;
}
textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 8px 0 14px;
  resize: vertical;
}
button,
summary {
  cursor: pointer;
}
button:disabled {
  opacity: .65;
  cursor: wait;
}
button:hover:not(:disabled) {
  border-color: #007361;
}
.examples {
  font-size: 14px;
}
.submit {
  margin-top: 18px;
  background: #006657;
  color: white;
  border: 0;
}
details {
  padding: 12px;
  background: #eff7f5;
  border-radius: 8px;
}
p {
  overflow-wrap: anywhere;
}
[role="alert"] {
  color: #aa2424;
}
:focus-visible {
  outline: 3px solid #208077;
  outline-offset: 3px;
}
</style>
