import { test } from '@playwright/test'
import { expectNoTextInputs, expectTapTargets } from './helpers'

test('Home, Chapters and Setup have compliant tap targets and no text inputs', async ({ page }) => {
  await page.goto('./#/')
  await expectTapTargets(page)
  await expectNoTextInputs(page)
  await page.getByRole('link', { name: /Computers/i }).click()
  await expectTapTargets(page)
  await expectNoTextInputs(page)
  await page.getByRole('button', { name: /Select all/i }).click()
  await page.getByRole('button', { name: /Next/i }).click()
  await expectTapTargets(page)
  await expectNoTextInputs(page)
})
