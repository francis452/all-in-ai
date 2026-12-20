import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export async function checkHttp(page, api, v, demo) {
  const pick = page.locator('main > label select')
  await pick.selectOption('B')
  await page.getByText(/R102/).first().waitFor()
  await pick.selectOption('C')
  await page.getByText(/R103/).first().waitFor()
  await pick.selectOption('A')
  await page.getByText(/R101/).first().waitFor()
  const send = body => fetch(api + '/reviews', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = {
    caseCode: 'A', verdict: 'fail', reason: '  R101 HTTP  ',
    ...(v === 4 ? { requestId: randomUUID() } : {})
  }
  assert.equal((await send({ ...data, reason: ' ' })).status, 400)
  assert.equal((await send({ ...data, caseCode: 'Z' })).status, 404)
  assert.equal((await send({ ...data, extra: true })).status, 400)
  const calls = v === 4 ? [send(data), send(data)] : [send(data)]
  const replies = await Promise.all(calls)
  const codes = replies.map(r => r.status).sort()
  assert.deepEqual(codes, v === 4 ? [200, 201] : [201])
  const id = (await replies[0].json()).review.requestId
  const rows = await (await fetch(api + '/reviews')).json()
  const seen = rows.filter(r => r.requestId === id)
  assert.equal(seen.length, 1)
  assert.equal(seen[0].reason, 'R101 HTTP')
  if (v === 4) {
    assert.equal(id, data.requestId)
    assert.equal((await send({ ...data, reason: 'changed' })).status, 409)
    console.log('PASS 201 + 200 / 409')
  }
  console.log('PASS HTTP')
  if (v >= 3) {
    const { checkDb } = await import('./db-check.mjs')
    await checkDb(id, v, demo)
  }
}
