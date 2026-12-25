// The form of a song (music/form.ts): its sections over the sheet, and Practice > Section

import { expect, test } from '@playwright/test'
import { collectErrors } from './helpers'

test('the sections of a song are boxes over its sheet; a box or Practice > Section loops one', async ({ page }) => {
  const errors = collectErrors(page)
  await page.setViewportSize({ width: 1400, height: 900 })
  await page.goto('/play-along/lead-sheets')
  await page.locator('.library-search').first().fill("Ain't  Misbehavin")
  await page.locator('.library-list .tune-title').first().click()
  const form = page.getByRole('navigation', { name: 'Form of the song' })
  // A A (written once, repeated), B, then the last A, changed: C
  await expect(form.getByRole('button')).toHaveText(['A', 'A', 'B', 'C'], { timeout: 30_000 })
  await form.getByRole('button', { name: 'B' }).click()
  await expect(form.getByRole('button', { name: 'B' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.transport')).toContainText('Bars 9–16')
  // Practice > Section says it, and another section can be chosen there
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: /Practice/ }).first().click()
  const section = page.getByRole('combobox', { name: 'Section' })
  await expect(section.locator('option:checked')).toHaveText('B: bars 9–16')
  await section.selectOption({ label: 'A: bars 1–8' })
  await expect(page.locator('.transport')).toContainText('Bars 1–8')
  await expect(form.getByRole('button', { name: 'A' }).first()).toHaveAttribute('aria-pressed', 'true')
  // A second click on the box looped plays the whole song again
  await page.keyboard.press('Escape')
  await form.getByRole('button', { name: 'A' }).first().click()
  await expect(form.getByRole('button', { name: 'A' }).first()).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})
