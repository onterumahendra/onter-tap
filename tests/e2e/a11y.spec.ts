import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('main routes have no serious or critical axe violations', async ({ page }) => {
  test.setTimeout(60_000)
  for (const route of ['/', '/s/computers', '/s/computers/setup?c=e2e-practice', '/progress', '/about']) {
    await page.goto(`./#${route}`)
    const result = await new AxeBuilder({ page }).analyze()
    const serious = result.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    )
    expect(serious, route).toEqual([])
  }
})
