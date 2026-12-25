import test from 'node:test'
import assert from 'node:assert/strict'

const base = (process.env.TEST_ORIGIN || 'http://localhost:3000') + '/api/books'
const send = (url, method, body) => fetch(url, {
  method,
  headers: {
    'content-type': 'application/json'
  },
  body: JSON.stringify(body)
})

test('空白书名被拒绝', async () => {
  const res = await send(base, 'POST', { title: ' ', author: '测试' })
  assert.equal(res.status, 400)
})

test('新增、查询、修改、删除、再次查询', async () => {
  const title = '临时书-' + Date.now()
  const created = await send(base, 'POST', { title, author: '测试' })
  assert.equal(created.status, 201)
  const book = await created.json()
  assert.ok(Number.isSafeInteger(book.id))
  const url = base + '/' + book.id
  let removed = false
  test.after(async () => {
    if (!removed) await fetch(url, { method: 'DELETE' })
  })

  const list = await (await fetch(base + '?q=' + encodeURIComponent(title))).json()
  assert.ok(list.some(b => b.id === book.id))
  const updated = await send(url, 'PUT', { title, author: '新作者' })
  assert.equal(updated.status, 200)
  assert.equal((await (await fetch(url)).json()).author, '新作者')
  const deleted = await fetch(url, { method: 'DELETE' })
  assert.equal(deleted.status, 200)
  removed = true
  assert.equal((await fetch(url)).status, 404)
})