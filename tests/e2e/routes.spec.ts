import { test, expect } from '@playwright/test'

test('deep links and unknown routes behave safely', async ({ page }) => {
  await page.goto('./#/play')
  await expect(page).toHaveURL(/#\/$/)

  await page.goto('./#/not-a-real-route')
  await expect(page.getByRole('heading', { name: /Not found|Page not found/i })).toBeVisible()

  await page.goto('./#/s/unknown')
  await expect(page.getByRole('heading', { name: /Not found|Page not found/i })).toBeVisible()

  await page.goto('./#/s/computers/setup?c=missing')
  await expect(page).toHaveURL(/#\/s\/computers/)
})
