import { test, expect } from '@playwright/test'

test('storage failures fall back to memory and show a warning', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Blocked', 'QuotaExceededError')
    }
  })
  await page.goto('./#/')
  await page.getByRole('button', { name: /Sound/i }).click()
  await expect(page.getByText(/Progress won't be saved/i)).toBeVisible()
  await page.getByRole('link', { name: /Computers/i }).click()
  await expect(page.getByRole('heading', { name: 'Computers' })).toBeVisible()
})
