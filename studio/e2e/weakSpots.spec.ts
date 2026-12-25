// Practice weak spots: the button under To work on, its menu of three drills written from the
// model (game/skills.ts, game/drills.ts), and the drills on Chord and Lick Sightreading

import { expect, test, type Page } from '@playwright/test'
import { collectErrors } from './helpers'

/** A model that knows enough: half-diminished chords and triplets are hard, a major third is played on minor 7 chords. */
async function knownPlayer(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('eartraining:skill-model', JSON.stringify({
      weights: { 'c:always': [0.8, 120], 'n:always': [0.6, 90], 'c:chord:half': [-1.4, 40], 'n:triplet': [-1, 30] },
      slips: { 'third-major|min7': [3, 6] }, mixed: {}, seen: 210, weak: ['c:chord:half', 'n:triplet'],
    }))
  })
}

test('before anything is known, the drills say what they wait for', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Practice weak spots' }).click()
  await expect(page.getByRole('heading', { name: 'Practice weak spots' })).toBeVisible()
  const menu = page.getByRole('navigation', { name: 'Practice weak spots menu' })
  await expect(menu.locator('[aria-disabled="true"]')).toHaveCount(3)
  await expect(menu).toContainText('Nothing stands out yet')
  await expect(menu).toContainText('Read 40 chords (Chord, Lead Sheet or Exercises Sightreading) with a MIDI keyboard first (0 so far)')
})

test('the three drills are written for the player, twelve bars played three times', async ({ page }) => {
  const errors = collectErrors(page)
  await knownPlayer(page)
  await page.goto('/weak-spots')
  const menu = page.getByRole('navigation', { name: 'Practice weak spots menu' })
  await expect(menu.getByRole('link')).toHaveCount(3)
  await expect(menu.getByRole('link', { name: /Your most common mistake/ })).toContainText('You play a major third on minor 7 chords')
  await expect(menu.getByRole('link', { name: /Chord Sightreading's weak spots/ })).toContainText('half-diminished')
  await expect(menu.getByRole('link', { name: /Melody lines' weak spots/ })).toContainText('triplets')

  // The most common mistake: each bar a minor 7 chord, then its dominant
  await menu.getByRole('link', { name: /Your most common mistake/ }).click()
  await expect(page).toHaveURL(/\/sightreading\/chords\?drill=mistake/)
  await expect(page.locator('.drill-note')).toContainText('You play a major third on minor 7 chords')
  await expect(page.locator('.sheet .bar').first()).toBeVisible({ timeout: 30_000 })
  // Twelve bars (the sheet also previews the first bar of the next time through), three times through
  await expect(page.locator('.sheet .bar:not(.bar-preview)')).toHaveCount(12)
  await expect(page.locator('.control', { has: page.locator('#chorus-label') }).locator('.stepper-value')).toHaveText('3')
  await page.getByRole('link', { name: 'Back to Practice weak spots' }).click()
  await expect(page).toHaveURL(/\/weak-spots$/)

  // The chord weak spots
  await page.goto('/sightreading/chords?drill=chords')
  await expect(page.locator('.drill-note')).toContainText('Written for: half-diminished')

  // The melody weak spots: a lick over the line
  await page.goto('/sightreading/licks?drill=melody')
  await expect(page.locator('.drill-note')).toContainText('Written for: triplets', { timeout: 30_000 })
  await expect(page.locator('.lead-score, .sheet').first()).toBeVisible({ timeout: 30_000 })
  expect(errors).toEqual([])
})
