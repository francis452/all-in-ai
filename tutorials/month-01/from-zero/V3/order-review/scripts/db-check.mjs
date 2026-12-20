import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { settings } from './local.mjs'

export async function checkDb(id, v, demo) {
  const schema = demo ? 'demo' : 'public'
  const db = postgres({ ...settings(), connection: { search_path: schema } })
  try {
    const rows = await db`SELECT * FROM reviews WHERE request_id=${id}`
    assert.equal(rows.length, 1)
    assert.equal(rows[0].reason, 'R101 HTTP')
    console.log('PASS DB reviews=1')
    if (v === 4) {
      const events = await db`SELECT * FROM review_events WHERE request_id=${id}`
      assert.equal(events.length, 1)
      assert.equal(events[0].action, 'saved')
      const probe = randomUUID()
      await assert.rejects(db.begin(async tx => {
        await tx`INSERT INTO reviews(request_id,case_code,verdict,reason)
          VALUES(${probe},'A','fail','rollback')`
        await tx`INSERT INTO review_events(request_id,action)
          VALUES(${probe},'bad')`
      }), e => e.code === '23514')
      const rest = await db`SELECT * FROM reviews WHERE request_id=${probe}`
      assert.equal(rest.length, 0)
      console.log('PASS TX events=1 rollback=0')
    }
  } finally {
    await db.end()
  }
}
