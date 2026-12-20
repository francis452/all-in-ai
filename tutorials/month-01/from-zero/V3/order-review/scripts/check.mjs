import { chromium } from 'playwright-core'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const base = 'http://127.0.0.1:3111'
const demo = process.argv[2] === 'demo'
const v = demo ? 4 : Number(process.argv[2])
if (![1, 2, 3, 4].includes(v)) throw Error('指定 1、2、3、4 或 demo')
const note = 'TEST-' + randomUUID().slice(0, 8)
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage()
  const load = async () => {
    await p.goto(base + (demo ? '/demo' : '/'), { waitUntil: 'domcontentloaded' })
    await p.locator('main[data-ready="true"] textarea').waitFor()
  }
  await load()
  const form = p.locator('form')
  const button = form.getByRole('button', { name: '保存复核' })
  await form.locator('textarea').fill('   ')
  assert(await button.isDisabled(), '空格也能提交')
  await form.locator('select').selectOption('fail')
  await form.locator('textarea').fill(note)
  await button.click()
  const row = p.locator('.history article').filter({ hasText: note })
  await row.first().waitFor()
  assert.equal(await row.count(), 1)
  assert.match(await row.innerText(), /未通过/)
  await load()
  assert.equal(await row.count(), v === 1 ? 0 : 1)
  console.log('PASS UI')
  if (v >= 2) {
    const { checkHttp } = await import('./http.mjs')
    await checkHttp(p, base + (demo ? '/api/demo' : '/api'), v, demo)
  }
  if (v === 4) {
    const { retry } = await import('./retry.mjs')
    await retry(p)
  }
  console.log(demo ? 'PASS DEMO' : 'PASS V' + v)
} finally {
  await browser.close()
}
