import { expect, type Page } from '@playwright/test'

export async function expectNoScroll(page: Page): Promise<void> {
  const dimensions = await page.evaluate(() => ({
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: window.innerHeight,
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  }))
  expect(dimensions.documentHeight).toBeLessThanOrEqual(dimensions.viewportHeight + 1)
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth + 1)
}

export async function expectTapTargets(page: Page): Promise<void> {
  const targets = await page.locator('button:visible, a:visible').evaluateAll((elements) =>
    elements
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0
      })
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          text: element.textContent?.trim() ?? '',
          tag: element.tagName,
          width: rect.width,
          height: rect.height,
          inlineLink:
            element.tagName === 'A' &&
            (element.closest('p') !== null || element.closest('li') !== null),
        }
      }),
  )
  for (const target of targets) {
    if (target.inlineLink) continue
    expect(target.width, `${target.tag} "${target.text}" width`).toBeGreaterThanOrEqual(56)
    expect(target.height, `${target.tag} "${target.text}" height`).toBeGreaterThanOrEqual(56)
  }
}

export async function expectNoTextInputs(page: Page): Promise<void> {
  await expect(page.locator('input, textarea, select, [contenteditable]').first()).toHaveCount(0)
}
