// The game: the home screen's panel, buying for the studio room, and hiding the game's parts.

import { expect, test } from '@playwright/test'
import { collectErrors, fakeMidiKeyboard, midiKeys, plugInMidiKeyboard } from './helpers'

test('coins buy a thing for the studio room, and each part of the game can be hidden', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('eartraining:game', JSON.stringify({
    coins: 200, earned: 200, freezes: 1, frozen: [], streakRewards: [], gift: '', missions: { date: '', ids: [], done: [], swapped: false },
    days: {}, totals: {}, achievements: {}, owned: [], room: {}, best: {}, settings: { coins: true, streak: true, achievements: true, effects: true },
  })))
  await page.reload()
  // Three missions and the daily gift
  await expect(page.locator('.game-missions li')).toHaveCount(3)
  await page.getByRole('button', { name: /Daily gift/ }).click()
  await expect(page.locator('.game-counter strong').first()).toHaveText('210')
  await page.getByRole('link', { name: /My studio/ }).click()
  await page.getByRole('tab', { name: 'Seats' }).click()
  await page.locator('.shop-card', { hasText: 'Sofa' }).getByRole('button').click()
  await expect(page.locator('.shop-card', { hasText: 'Sofa' }).getByRole('button', { name: 'Put away' })).toBeVisible()
  // 150 coins, or nothing while the shop is free for testing
  await expect(page.locator('.studio-bar .game-counter strong')).toHaveText(/^(60|210)$/)
  // Hidden from Appearance: the panel goes when every part is off
  await page.goto('/')
  await page.getByRole('button', { name: /Appearance/ }).click()
  for (const name of [/Coins, daily missions/, /Streak/, /Achievements/]) await page.getByRole('checkbox', { name }).uncheck()
  await expect(page.locator('.game-home')).toHaveCount(0)
  await expect(page.locator('.stat-streak')).toHaveCount(0)
  expect(errors).toEqual([])
})

// The game readers: the falling notes (Lead Sheet Sightreading) and the Runner (Chord
// Sightreading) take the sheet's place when turned on in Display; on an upright phone they ask
// to be turned sideways
test('the falling notes and the Runner take the sheet\'s place, from the Display menu', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/sightreading/lead-sheets')
  await page.locator('.library-list .tune-title').first().click()
  await expect(page.locator('.lead-sheet').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Display' }).click()
  await page.getByRole('button', { name: /Falling notes Off/ }).click()
  await expect(page.locator('.falling-canvas')).toBeVisible()
  await expect(page.locator('.lead-sheet')).toHaveCount(0)
  // Its Sync, with the Delay check beside it
  await expect(page.getByRole('group', { name: 'Sync' }).getByRole('button', { name: 'Delay check' })).toBeVisible()
  await page.goto('/sightreading/chords')
  await page.locator('.library-list .tune-title').first().click()
  await page.getByRole('button', { name: 'Display' }).click()
  await page.getByRole('button', { name: /Runner Off/ }).click()
  await expect(page.locator('.runner-canvas')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText('Turn your phone sideways')).toBeVisible()
  expect(errors).toEqual([])
})

test('Interval & Chord Invaders: a wrong answer costs a shield and shows the right one', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/ear-training/invaders')
  await page.getByRole('radio', { name: 'Chords (Roman numerals)' }).click()
  await expect(page.getByRole('checkbox', { name: 'V7' })).toBeVisible()
  await page.getByRole('radio', { name: 'Intervals' }).click()
  await page.getByRole('button', { name: 'Start' }).click({ timeout: 60_000 })
  const answers = page.getByRole('group', { name: 'Answers' })
  await expect(answers).toBeVisible({ timeout: 10_000 })
  // Answer every question with every button in turn until the game ends
  for (let i = 0; i < 40 && await answers.isVisible(); i++) {
    await answers.locator('.pixel-button').nth(i % 5).click({ timeout: 2000 }).catch(() => {})
    await page.waitForTimeout(400)
  }
  await expect(page.getByText(/Game over · wave \d+ · \d+ points/)).toBeVisible({ timeout: 30_000 })
  // The wrong answers are remembered: the focus option counts them, the home screen lists them
  await expect(page.getByRole('checkbox', { name: /Focus on my mistakes/ })).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Focus on my mistakes \([1-9]\d* to work on\)/)).toBeVisible()
  await page.getByRole('checkbox', { name: /Focus on my mistakes/ }).check()
  await page.goto('/')
  await expect(page.locator('.stat-work-list')).toContainText(/Missed most in Interval & Chord Invaders: (M2|M3|P4|P5|P8)/)
  expect(errors).toEqual([])
})

test('Survival: chords played round the cycle of fifths set off a combo', async ({ page }) => {
  const errors = collectErrors(page)
  await fakeMidiKeyboard(page)
  await page.goto('/games')
  await page.getByRole('link', { name: /Survival/ }).click()
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await page.getByRole('button', { name: 'Start' }).click()
  const keys = (on: boolean, notes: number[]) => midiKeys(page, on, notes)
  for (const chord of [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]]) {
    await keys(true, chord)
    await page.waitForTimeout(200)
    await keys(false, chord)
  }
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('eartraining:game') ?? '{}').totals?.combo ?? 0)).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

test('a game opened from the Games menu goes back to it', async ({ page }) => {
  await page.goto('/games')
  await page.getByRole('link', { name: /^Runner/ }).click()
  await expect(page).toHaveURL(/reader=runner/)
  await page.locator('.wordmark').click()
  await expect(page).toHaveURL(/\/games$/)
  await page.getByRole('link', { name: /Interval & Chord Invaders/ }).click()
  await page.locator('.wordmark').click()
  await expect(page).toHaveURL(/\/games$/)
})

// The game screens scroll inside the app's fixed-height layout: their Start button, under the
// canvas and the settings, can be reached by scrolling on a phone held either way and on a laptop
test('the Start button of Survival and Invaders can be scrolled to on any screen', async ({ page }) => {
  const errors = collectErrors(page)
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 600 }]) {
    await page.setViewportSize(size)
    for (const path of ['/games/survival', '/ear-training/invaders']) {
      await page.goto(path)
      const start = page.getByRole('button', { name: 'Start' })
      await expect(start).toBeAttached()
      // Scroll with the wheel, as a person would (a click would scroll it into view by itself)
      await page.mouse.move(size.width / 2, size.height / 2)
      for (let i = 0; i < 15; i++) await page.mouse.wheel(0, 400)
      await expect(start, `${path} at ${size.width}x${size.height}`).toBeInViewport()
    }
  }
  expect(errors).toEqual([])
})

// The app keeps one MIDI connection: connected in one game, the keyboard is connected in the next
// screens too, and one plugged in while a game is playing is found and heard
test('a MIDI keyboard stays connected from screen to screen, and one plugged in later is found', async ({ page }) => {
  const errors = collectErrors(page)
  await fakeMidiKeyboard(page, { pluggedIn: false })
  await page.goto('/games')
  await page.getByRole('link', { name: /Survival/ }).click()
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: /Waiting for/ })).toBeVisible()
  await page.getByRole('checkbox', { name: /Practice/ }).check()
  await page.getByRole('button', { name: 'Start' }).click()
  await page.waitForTimeout(1500)
  await plugInMidiKeyboard(page)
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  // In the app (no reload): another game, then a sightreader, connected without a click
  const back = page.getByRole('link', { name: /^Back to the menu/ })
  await back.click()
  await page.getByRole('link', { name: /Invaders/ }).click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await back.click()
  await page.getByRole('link', { name: /^Runner/ }).click() // Chord Sightreading
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  expect(errors).toEqual([])
})

// A game's reader is for the game: opened from the Games menu, the Runner shows, but Chord
// Sightreading opened from its own menu shows the chart. Turned on in a sightreader's Display menu,
// a reader stays on there, and the Runner and the falling notes are kept apart
test('the game readers stay with the games unless chosen in a sightreader', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/games')
  await page.getByRole('link', { name: /^Runner/ }).click()
  await page.locator('.library-list .tune-title').first().click()
  await expect(page.locator('.runner-canvas')).toBeVisible()
  // Turned off and on again during the game: still for the game only
  await page.getByRole('button', { name: 'Display' }).click()
  await page.getByRole('button', { name: /Runner On/ }).click()
  await page.getByRole('button', { name: /Runner Off/ }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: /^Back to the menu/ }).click()
  await page.getByRole('link', { name: 'Back to the main menu' }).click()
  await page.getByRole('link', { name: /^Sightreading/ }).first().click()
  await page.getByRole('link', { name: /^Chord Sightreading/ }).click()
  await page.locator('.library-list .tune-title').first().click()
  await expect(page.locator('.runner-canvas')).toHaveCount(0)
  // Chosen here: kept when coming back; the falling notes stay off
  await page.getByRole('button', { name: 'Display' }).click()
  await page.getByRole('button', { name: /Runner Off/ }).click()
  await expect(page.locator('.runner-canvas')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: /^Back to the menu/ }).click()
  await page.getByRole('link', { name: /^Lead Sheet Sightreading/ }).click()
  await page.locator('.library-list .tune-title').first().click()
  await expect(page.locator('.lead-sheet').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.falling-canvas')).toHaveCount(0)
  await page.getByRole('link', { name: /^Back to the menu/ }).click()
  await page.getByRole('link', { name: /^Chord Sightreading/ }).click()
  await page.locator('.library-list .tune-title').first().click()
  await expect(page.locator('.runner-canvas')).toBeVisible()
  expect(errors).toEqual([])
})

// Connect with no keyboard there: Waiting for 10 s, Keyboard not found for a moment, then Connect again
test('a MIDI keyboard that is not found is looked for 10 seconds, then Connect comes back', async ({ page }) => {
  await page.clock.install()
  await fakeMidiKeyboard(page, { pluggedIn: false })
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: /Waiting for/ })).toBeVisible()
  await page.clock.fastForward(10_500)
  await expect(page.getByRole('button', { name: /Keyboard not found/ })).toBeVisible()
  await page.clock.fastForward(4500)
  await expect(page.getByRole('button', { name: /Connect/ }).first()).toBeEnabled()
  // Plugged in afterwards: found without pressing Connect
  await plugInMidiKeyboard(page)
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
})
