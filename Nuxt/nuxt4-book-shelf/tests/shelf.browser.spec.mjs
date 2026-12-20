import { test, expect } from '@playwright/test'

test('收藏同步到详情，刷新后可取消', async ({ page }) => {
  await page.goto('/about')
  await expect(page.getByText(/浏览器语言/)).toBeVisible()
  await page.getByRole('link', { name: '书架', exact: true }).click()
  const card = page.locator('article').first()
  await card.getByRole('button', { name: '收藏', exact: true }).click()
  await expect(card.getByRole('button')).toHaveText('取消收藏')
  await card.getByRole('link').click()
  await expect(page).toHaveURL(/\/books\/\d+$/)
  await page.reload()
  await page.getByRole('button', { name: '取消收藏' }).click()
  await page.getByRole('link', { name: '返回书架' }).click()
  await expect(page.getByText('已收藏 0 本')).toBeVisible()
})

test('访客不能直接进入工作台或读取其接口', async ({ page }) => {
  const response = await page.request.get('/api/desk')
  expect(response.status()).toBe(401)
  await page.goto('/desk')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: '读者登录' })).toBeVisible()
})

test('模块别名和 Layer 组件都生效', async ({ page }) => {
  await page.goto('/toolbox')
  await expect(page.getByRole('heading', { name: '书目概况' })).toBeVisible()
  await expect(page.getByText(/当前有 \d+ 本书，\d+ 位作者/)).toBeVisible()
})
