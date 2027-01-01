import { test, expect } from '@playwright/test'

test('offline reload and practice session work', async ({ page, context }) => {
  await page.goto('./#/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Onter Tap' })).toBeVisible()
  await page.getByRole('link', { name: /Computers/i }).click()
  await expect(page.getByRole('heading', { name: 'Computers' })).toBeVisible()
})
