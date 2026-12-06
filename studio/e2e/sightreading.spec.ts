// Chord and Lead Sheet Sightreading: the strip of mistakes per bar over the sheet

import { expect, test } from '@playwright/test'
import { fakeMidiKeyboard, play, setTempo } from './helpers'

// The mistakes per bar: chords left unplayed turn their bars red in the strip over the sheet, its
// button loops the hardest bars, and Display > Mistakes per bar hides it
test('the mistake strip shows the bars missed and loops the hardest ones', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  const strip = page.getByRole('group', { name: 'Mistakes per bar' })
  await expect(strip).toContainText('none yet')
  await setTempo(page, 300)
  await play(page)
  const loop = strip.getByRole('button', { name: /Loop the hardest bars/ })
  await expect(loop).toBeVisible({ timeout: 30_000 })
  await expect(strip.locator('.mistake-cell[data-missed="true"]').first()).toBeVisible()
  const bars = /\(bars? ([\d–]+)\)/.exec((await loop.textContent()) ?? '')![1]
  await loop.click()
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await expect(page.locator('.practice-loop')).toContainText(bars.replace('–', '-').split('-')[0])
  await page.keyboard.press('Escape')
  // Hidden from the Display menu
  await page.getByRole('button', { name: 'Display' }).click()
  await page.getByRole('button', { name: /Mistakes per bar On/ }).click()
  await expect(strip).toHaveCount(0)
})

// Lead Sheet Sightreading counts what Scoring checks: here the melody, its notes left unplayed
test('Lead Sheet Sightreading counts the melody notes missed in the strip', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/lead-sheets')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  const strip = page.getByRole('group', { name: 'Mistakes per bar' })
  await expect(strip).toContainText('none yet', { timeout: 60_000 })
  await setTempo(page, 300)
  await play(page)
  await expect(strip.getByRole('button', { name: /Loop the hardest bars/ })).toBeVisible({ timeout: 40_000 })
})

// Practice > Adapt the tempo: a chorus with nothing played right ends 5% slower (300 -> 285 bpm)
test('Adapt the tempo slows the band down after a chorus played badly', async ({ page }) => {
  test.setTimeout(150_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  await setTempo(page, 300)
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByRole('checkbox', { name: /After each chorus, 5% faster/ }).check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'More choruses' }).click() // a second chorus to reach
  await play(page)
  const tempo = page.locator('.control-tempo input[type=range]')
  await expect(tempo).toHaveValue('300')
  await expect(tempo).toHaveValue('285', { timeout: 60_000 })
})
