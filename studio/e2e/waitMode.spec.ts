// Wait mode (Practice menu): the band stops at each note due until it is played on the MIDI
// keyboard (a fake one here), then goes on to the next.

import { expect, test } from '@playwright/test'
import { fakeMidiKeyboard, tapMidiKey } from './helpers'

test('wait mode: the band waits for each note of the melody', async ({ page }) => {
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7&bpm=120')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  // Turned on in the Practice menu, for every screen
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.getByRole('checkbox', { name: /The band stops at each note/ }).check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const score = page.getByRole('status', { name: 'Score' })
  await expect(score).toContainText('Waiting for you', { timeout: 60_000 })
  // Nothing goes on while the note is not played: nothing is missed
  await page.waitForTimeout(2000)
  await expect(score).toContainText('0 missed')
  // Mixolydian over C7 from C: C, then D
  await tapMidiKey(page, 60)
  await expect(score).toContainText('1 right')
  await expect(score).toContainText('Waiting for you')
  await tapMidiKey(page, 61) // a wrong key: the band goes on waiting
  await page.waitForTimeout(500)
  await expect(score).toContainText('Waiting for you')
  await tapMidiKey(page, 62)
  await expect(score).toContainText('2 right')
  await expect(score).toContainText('0 missed')
})

test('wait mode on an endless chord line: the band waits for the chord, and goes on when it is turned off', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.addInitScript(() => localStorage.setItem('eartraining:wait-mode', 'true'))
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await page.getByRole('button', { name: 'Infinite progressions' }).click()
  const start = page.getByRole('button', { name: 'New infinite line' })
  await expect(start).toBeEnabled({ timeout: 60_000 })
  await start.click()
  const waiting = page.getByText('Waiting for you: play the chord due')
  await expect(waiting).toBeVisible({ timeout: 60_000 })
  const readout = () => page.locator('.readout').innerText()
  const before = await readout()
  await page.waitForTimeout(2000)
  expect(await readout()).toBe(before)
  // On an endless line the Practice menu offers wait mode alone
  await page.getByRole('button', { name: 'Practice' }).click()
  await expect(page.getByText('Speed up')).toHaveCount(0)
  await page.getByRole('checkbox', { name: /The band stops at each note/ }).uncheck()
  await expect(waiting).toHaveCount(0)
  await expect.poll(readout, { timeout: 10_000 }).not.toBe(before)
})

test('read ahead: a card covers the music as it is reached, and is gone with it off', async ({ page }) => {
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7&bpm=120')
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.getByRole('combobox', { name: 'Read ahead' }).selectOption('beats')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Practice' })).toHaveClass(/band-toggle-active/)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.read-cover').first()).toBeVisible({ timeout: 60_000 })
  const width = await page.locator('.read-cover').first().evaluate((el) => el.getBoundingClientRect().width)
  expect(width).toBeGreaterThan(10)
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.getByRole('combobox', { name: 'Read ahead' }).selectOption('off')
  await expect(page.locator('.read-cover')).toHaveCount(0)
})
