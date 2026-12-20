import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

export async function retry(page) {
  const note = 'RETRY-' + randomUUID().slice(0, 8)
  const ids = []
  await page.route('**/api/**', async route => {
    const req = route.request()
    if (req.method() !== 'POST' || !req.url().endsWith('/reviews')) {
      return route.continue()
    }
    ids.push(req.postDataJSON().requestId)
    if (ids.length === 1) {
      const res = await route.fetch()
      assert.equal(res.status(), 201)
      return route.abort('failed')
    }
    return route.continue()
  })
  const form = page.locator('form')
  await form.locator('textarea').fill(note)
  await form.locator('button').click()
  await form.getByText(/保存未确认/).waitFor()
  await form.locator('button').click()
  await form.getByText('已确认上次保存').waitFor()
  const hit = page.locator('.history article').filter({ hasText: note })
  await hit.first().waitFor()
  assert.equal(ids.length, 2)
  assert.ok(ids[0] && ids[0] === ids[1])
  assert.equal(await hit.count(), 1)
  console.log('PASS RETRY')
}
