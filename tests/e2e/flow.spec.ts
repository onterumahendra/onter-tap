import { test, expect } from '@playwright/test'
import { expectNoScroll, expectNoTextInputs, expectTapTargets } from './helpers'

async function answerFive(page: import('@playwright/test').Page): Promise<void> {
  for (let index = 0; index < 5; index += 1) {
    await page.locator('[data-correct="true"]').click()
    await expectNoScroll(page)
    await expect(page.locator('footer').getByText(/Correct!|Try again|Here it is/)).toBeVisible()
    await page.waitForTimeout(450)
    await page.getByRole('button', { name: index === 4 ? /See my stars/i : /Next/i }).click()
  }
}

test('practice flow reaches three stars and Learn has an end screen', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('./#/')
  await page.getByRole('link', { name: /Computers/i }).click()
  await page.getByRole('button', { name: /Select all/i }).click()
  await page.getByRole('button', { name: /Next/i }).click()
  await page.getByRole('button', { name: /Mix/i }).click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await page.getByRole('button', { name: /Start/i }).click()
  await answerFive(page)

  await expect(page).toHaveURL(/#\/result/)
  await expect(page.getByLabel('3 stars')).toBeVisible()
  await expectNoScroll(page)
  await expectTapTargets(page)
  await expectNoTextInputs(page)

  await page.getByRole('button', { name: /Practise again/i }).click()
  await answerFive(page)
  await page.getByRole('button', { name: /Home/i }).click()
  await page.getByRole('link', { name: /Computers/i }).click()
  await page.getByRole('button', { name: /Select all/i }).click()
  await page.getByRole('button', { name: /Next/i }).click()
  await page.getByRole('button', { name: /Learn/i }).click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await page.getByRole('button', { name: /Start/i }).click()
  for (let index = 0; index < 5; index += 1) {
    await page.getByRole('button', { name: /Tap to flip/i }).click()
    await page.waitForTimeout(400)
    await page.getByRole('button', { name: /Knew it/i }).click()
  }
  await expect(page.getByRole('heading', { name: /You knew 5 of 5/i })).toBeVisible()
})
