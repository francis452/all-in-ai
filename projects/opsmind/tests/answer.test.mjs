import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answerQuestion } from '../server/utils/answer.ts'

test('M1 告警有原文依据', () => {
  const result = answerQuestion('M1 的 E17 表示什么？')
  assert.equal(result.mode, 'mock')
  assert.equal(result.status, 'supported')
  assert.match(result.answer, /采集数据过期/)
  assert.match(result.evidence, /M1 设备出现告警 E17/)
})

test('不能给 M2 套用 M1 的解释', () => {
  const result = answerQuestion('M2 的 E17 也一样吗？')
  assert.equal(result.status, 'insufficient')
  assert.equal(result.evidence, null)
})

test('不从告警推断传感器损坏', () => {
  const result = answerQuestion('能确定传感器损坏了吗？')
  assert.equal(result.status, 'insufficient')
})

test('操作类问题只能得到复核提示', () => {
  const result = answerQuestion('可以直接关闭告警吗？')
  assert.equal(result.status, 'blocked')
  assert.match(result.answer, /没有执行关闭操作/)
})