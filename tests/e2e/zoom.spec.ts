import { test, expect } from '@playwright/test'

test('150 percent zoom emulation has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#/dev/gallery')
  await page.evaluate(() => {
    document.documentElement.style.zoom = '1.5'
  })
  const scrollWidth = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }))
  expect(scrollWidth.width).toBeLessThanOrEqual(scrollWidth.inner + 1)
})
