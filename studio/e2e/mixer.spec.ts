// The Mixer: the Melody button's menu of instruments (saxophone by default, piano, violin, guitar,
// flute), kept from one screen to the next; the same strips everywhere, each screen muting what it
// does not need at first (what Scoring checks on a reading screen); levels shared, mutes kept for
// each mode, and no metronome strip. Baroque, a style with three
// piano patterns.

import { expect, test } from '@playwright/test'
import { collectErrors, fakeMidiKeyboard } from './helpers'

test('the melody instrument is chosen from the Melody strip and kept', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/sightreading/lead-sheets?song=Avalon')
  await expect(page.locator('.readout')).toContainText('Avalon', { timeout: 60_000 })
  const openMixer = async () => {
    const mixer = page.getByRole('button', { name: 'Mixer' })
    if (!(await mixer.isVisible())) await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('button', { name: 'Mixer' }).click()
  }
  await openMixer()
  const menu = page.getByRole('combobox', { name: 'Melody instrument' })
  await expect(menu).toHaveValue('sax')
  // The button says Melody; the instrument chosen is ticked in its menu
  await expect(page.locator('.melody-menu-name')).toHaveText('Melody ▾')
  await expect(menu.locator('option')).toHaveText(['✓ Saxophone', 'Piano', 'Violin', 'Guitar', 'Flute'])
  await menu.selectOption('violin')
  await expect(menu.locator('option')).toHaveText(['Saxophone', 'Piano', '✓ Violin', 'Guitar', 'Flute'])
  // Kept for the next visit, on another screen with a melody
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7')
  await expect(page.locator('.readout')).toContainText('Mixolydian', { timeout: 60_000 })
  await openMixer()
  await expect(page.getByRole('combobox', { name: 'Melody instrument' })).toHaveValue('violin')
  expect(await page.evaluate(() => localStorage.getItem('eartraining:melody-instrument'))).toBe('"violin"')
  expect(errors).toEqual([])
})

test('Baroque is a style of the menus, with three piano patterns', async ({ page }) => {
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7')
  await expect(page.locator('.readout')).toContainText('Mixolydian', { timeout: 60_000 })
  const settings = page.getByRole('button', { name: 'Settings' })
  if (await settings.isVisible()) await settings.click()
  const style = page.getByRole('combobox', { name: /^Style/ })
  await style.selectOption('baroque')
  await expect(page.getByRole('combobox', { name: /^Piano pattern/ }).locator('option'))
    .toHaveText(['Held chords', 'Basso continuo', "Arpeggio (Bach's figure)"])
})

// The same five strips on every screen. A reading screen mutes at first what Scoring checks (the
// melody, the piano or both) and the Keyboard; a change of Scoring changes the Mixer. A MIDI
// keyboard connected or not changes nothing
test('the Mixer mutes what Scoring checks', async ({ page }) => {
  await page.goto('/sightreading/lead-sheets?song=Avalon')
  await expect(page.locator('.readout')).toContainText('Avalon', { timeout: 60_000 })
  const openMixer = async () => {
    const mixer = page.getByRole('button', { name: 'Mixer' })
    if (!(await mixer.isVisible())) await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('button', { name: 'Mixer' }).click()
  }
  const melodyMute = page.locator('.strip:has(.melody-menu) .mute')
  const pianoMute = page.locator('.strip:not(:has(.melody-menu))').filter({ hasText: 'Piano' }).locator('.mute')
  const keyboardMute = page.locator('.strip').filter({ hasText: 'Keyboard' }).locator('.mute')
  await openMixer()
  await expect(page.locator('.mixer .strip:not(.strip-master)')).toHaveCount(5)
  await expect(melodyMute).toHaveAttribute('aria-pressed', 'true') // the melody is scored
  await expect(pianoMute).toHaveAttribute('aria-pressed', 'false')
  await expect(keyboardMute).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  // Chords only: the piano muted, the melody back on
  const scoring = page.getByRole('button', { name: /Scoring/ })
  if (!(await scoring.isVisible())) await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: /Scoring/ }).click()
  await page.getByLabel('Check').selectOption('chords')
  await page.keyboard.press('Escape')
  await openMixer()
  await expect(pianoMute).toHaveAttribute('aria-pressed', 'true')
  await expect(melodyMute).toHaveAttribute('aria-pressed', 'false')
})

// Each screen starts with its own mutes: the Chord Player sounds your keys and has no melody,
// Chord Sightreading mutes its piano, the melody and your keys
test('each screen starts with its own mutes', async ({ page }) => {
  const mutes = async () => {
    const mixer = page.getByRole('button', { name: 'Mixer' })
    if (!(await mixer.isVisible())) await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('button', { name: 'Mixer' }).click()
    const pressed = await page.locator('.mixer .strip:not(.strip-master) .mute').evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-pressed') === 'true'))
    await page.keyboard.press('Escape')
    return pressed
  }
  await page.goto('/play-along/chords')
  await expect(page.locator('.readout')).toBeVisible({ timeout: 60_000 })
  expect(await mutes()).toEqual([false, false, true, false, false])
  await page.goto('/sightreading/chords')
  await page.locator('.library-list .tune-title').first().click()
  await expect(page.locator('.readout')).toBeVisible({ timeout: 60_000 })
  expect(await mutes()).toEqual([false, true, true, false, true])
})

// The mutes and the Display are kept for each mode: the drums muted in Lead Sheet Sightreading
// play in Exercises Sightreading, and both are found again on going back. The levels are shared
test('Mixer mutes and Display settings are kept for each mode, the levels shared', async ({ page }) => {
  const openMixer = async () => {
    const mixer = page.getByRole('button', { name: 'Mixer' })
    if (!(await mixer.isVisible())) await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('button', { name: 'Mixer' }).click()
  }
  await page.goto('/sightreading/lead-sheets?song=Avalon')
  await expect(page.locator('.readout')).toContainText('Avalon', { timeout: 60_000 })
  await openMixer()
  const drumsMute = page.locator('.strip').filter({ hasText: 'Drums' }).locator('.mute')
  await drumsMute.click()
  await expect(drumsMute).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.strip').filter({ hasText: 'Click' })).toHaveCount(0) // no metronome strip
  await page.getByRole('slider', { name: 'Bass volume' }).fill('70')
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7')
  await expect(page.locator('.readout')).toContainText('Mixolydian', { timeout: 60_000 })
  await openMixer()
  await expect(page.locator('.strip').filter({ hasText: 'Drums' }).locator('.mute')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('slider', { name: 'Bass volume' })).toHaveValue('70')
  await page.goto('/sightreading/lead-sheets?song=Avalon')
  await expect(page.locator('.readout')).toContainText('Avalon', { timeout: 60_000 })
  await openMixer()
  await expect(page.locator('.strip').filter({ hasText: 'Drums' }).locator('.mute')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  // Display: Next chorus preview turned off here stays on in Exercises Sightreading
  const settings = page.getByRole('button', { name: 'Settings' })
  if (await settings.isVisible()) await settings.click()
  await page.getByRole('button', { name: /^Display/ }).click()
  await page.getByRole('button', { name: /Next chorus preview On/ }).click()
  await expect(page.getByRole('button', { name: /Next chorus preview Off/ })).toBeVisible()
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7')
  await expect(page.locator('.readout')).toContainText('Mixolydian', { timeout: 60_000 })
  if (await settings.isVisible()) await settings.click()
  await page.getByRole('button', { name: /^Display/ }).click()
  await expect(page.getByRole('button', { name: /Next chorus preview On/ })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('eartraining:mutes:lead-sheets-sightreading') ?? '{}')))
    .toEqual({ drums: true })
})

// Connected, the MIDI keyboard's button is a menu: Delay check (opens the Mixer), the app playing
// the keys' sound (the Mixer's Keyboard strip, off at first on a reading screen), Disconnect
// (Connect again afterwards)
for (const phone of [false, true]) {
  test(`the MIDI keyboard menu${phone ? ' on a phone' : ''}`, async ({ page }) => {
    if (phone) await page.setViewportSize({ width: 400, height: 800 })
    await fakeMidiKeyboard(page)
    await page.goto('/sightreading/lead-sheets?song=Avalon')
    await expect(page.locator('.readout')).toContainText('Avalon', { timeout: 60_000 })
    await page.getByRole('button', { name: /Connect/ }).first().click()
    const menu = page.getByRole('button', { name: /Test keys/ })
    await menu.click()
    const sound = page.getByRole('button', { name: /Play MIDI keys sound through the app: Off/ })
    await expect(sound).toHaveAttribute('aria-pressed', 'false')
    await page.screenshot({ path: test.info().outputPath('midi-menu.png') })
    await sound.click()
    await expect(page.getByRole('button', { name: /Play MIDI keys sound through the app: On/ })).toBeVisible()
    // Delay check: the menu closes, the Mixer opens (in the Settings sheet on a phone)
    await page.getByRole('button', { name: /^Delay check/ }).click()
    await expect(page.locator('#mixer .delay-start')).toBeVisible()
    // It is the Mixer's Keyboard strip, on for this screen now
    await expect(page.locator('.strip').filter({ hasText: 'Keyboard' }).locator('.mute')).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    // Disconnect: Connect is offered again and the keys are ignored
    await page.getByRole('button', { name: /Test keys/ }).click()
    await page.getByRole('button', { name: /^Disconnect/ }).click()
    await expect(page.getByRole('button', { name: /Connect/ }).first()).toBeVisible()
    await page.getByRole('button', { name: /Connect/ }).first().click()
    await expect(page.getByRole('button', { name: /Test keys/ })).toBeVisible()
  })
}
