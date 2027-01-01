import { test, expect } from '@playwright/test'

test('refresh resumes the same question', async ({ page }) => {
  await page.goto('./#/')
  await page.getByRole('link', { name: /Computers/i }).click()
  await page.getByRole('button', { name: /Select all/i }).click()
  await page.getByRole('button', { name: /Next/i }).click()
  await page.getByRole('button', { name: /Mix/i }).click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await page.getByRole('button', { name: /Start/i }).click()
  await expect(page).toHaveURL(/#\/play/)
  await expect(page.locator('main h2')).toHaveCount(1)
  const prompt = await page.locator('main h2').textContent()
  await page.reload()
  await expect(page.locator('main h2')).toHaveText(prompt ?? '')
})

test('content hash change discards the session', async ({ page }) => {
  await page.goto('./#/')
  await page.getByRole('link', { name: /Computers/i }).click()
  await page.getByRole('button', { name: /Select all/i }).click()
  await page.getByRole('button', { name: /Next/i }).click()
  await page.getByRole('button', { name: /Mix/i }).click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await page.getByRole('button', { name: /Start/i }).click()
  await expect(page).toHaveURL(/#\/play/)
  await page.evaluate(() => {
    const key = 'onter-tap:session'
    const stored = sessionStorage.getItem(key)
    if (!stored) return
    const value = JSON.parse(stored) as { state: { session: { contentHash: string } } }
    value.state.session.contentHash = 'changed-for-test'
    sessionStorage.setItem(key, JSON.stringify(value))
  })
  await page.reload()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByText(/Questions were updated/i)).toBeVisible()
})
