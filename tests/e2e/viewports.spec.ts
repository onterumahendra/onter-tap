import { test } from '@playwright/test'
import { expectNoScroll } from './helpers'

const viewports = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [412, 915],
  [667, 375],
  [568, 320],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1920, 1080],
] as const

for (const [width, height] of viewports) {
  test(`gallery and play have no scroll at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('./#/dev/gallery')
    await expectNoScroll(page)
  })
}
