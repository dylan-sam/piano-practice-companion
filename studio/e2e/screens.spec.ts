// Every screen opens without an error, on a computer and on phones held both ways, without a
// horizontal scroll bar.

import { expect, test } from '@playwright/test'
import { collectErrors, cutOff, overflows } from './helpers'

const SCREENS = [
  '/', '/play-along', '/ear-training', '/sightreading',
  '/play-along/chords', '/play-along/lead-sheets',
  '/ear-training/name-the-progression', '/ear-training/melodic-dictation',
  '/sightreading/chords', '/sightreading/lead-sheets', '/sightreading/exercises', '/sightreading/licks',
  '/improvisation', '/improvisation/free', '/lessons',
  '/lessons/step?id=w13-hands1', '/lessons/step?id=mblues1-hands1', // steps' pages: two staves; a 12-bar progression
  '/studio-room', '/achievements', '/ear-training/invaders', '/games', '/games/survival', // the game
]

const SIZES = [
  { name: 'computer', width: 1280, height: 860 },
  { name: 'phone portrait', width: 412, height: 900 },
  { name: 'phone landscape', width: 844, height: 390 },
]

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: size.name !== 'computer' })
    for (const path of SCREENS) {
      test(`${path} opens`, async ({ page }) => {
        const errors = collectErrors(page)
        await page.goto(path)
        await expect(page.locator('.topbar, .home').first()).toBeVisible()
        await page.waitForTimeout(1500)
        expect(await overflows(page)).toBe(false)
        expect(errors).toEqual([])
      })
    }
  })
}

// A- / A+ in the Display menu zoom the chart's bars, on a phone too, without a horizontal scroll bar
for (const size of SIZES) {
  test(`the sheet size of the Display menu (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height })
    const errors = collectErrors(page)
    await page.goto('/play-along/chords')
    const rows = page.locator('.sheet .rows')
    await expect(rows).toBeVisible()
    const before = (await rows.boundingBox())!.height
    // On a phone held upright, Display is in the More menu
    const more = page.getByRole('button', { name: 'More', exact: true }).first()
    if (await more.isVisible()) await more.click()
    await page.getByRole('button', { name: 'Display' }).click()
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Larger sheet' }).click()
    await expect(page.getByText('130%')).toBeVisible()
    expect((await rows.boundingBox())!.height).toBeGreaterThan(before * 1.2)
    expect(await overflows(page)).toBe(false)
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Smaller sheet' }).click()
    await expect(page.getByText('100%')).toBeVisible()
    expect(errors).toEqual([])
  })
}

// The crash catch: a screen whose code cannot be downloaded (offline after an update) shows a
// message with Reload instead of a blank page, and Reload brings the screen back
test('a screen that fails shows Reload instead of a blank page', async ({ page }) => {
  let block = true
  await page.route(/\/assets\/App-[^/]+\.js$/, (route) => (block ? route.abort() : route.continue()))
  await page.goto('/play-along/chords')
  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()
  block = false
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(page.locator('.sheet .bar').first()).toBeVisible({ timeout: 30_000 })
})

// The bottom bar fits every desktop width: below 1760 px its controls, Chords, Practice and Substitutions move
// into the Settings panel, as on tablets; the Chords button there closes the panel and opens the helper
for (const width of [1101, 1280, 1759, 1760]) {
  test(`the bottom bar fits a ${width} px wide window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/play-along/chords')
    await expect(page.locator('.sheet .bar').first()).toBeVisible()
    const [scroll, client] = await page.locator('.transport').evaluate((el) => [el.scrollWidth, el.clientWidth])
    expect(scroll).toBeLessThanOrEqual(client)
    const settings = page.getByRole('button', { name: 'Settings' })
    if (width < 1760) {
      await settings.click()
      await page.getByRole('button', { name: 'Chords', exact: true }).click()
      await expect(page.locator('.settings-sheet')).toHaveCount(0)
      await expect(page.getByRole('complementary', { name: 'Chord helper' })).toBeInViewport()
    } else {
      await expect(settings).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Mixer' })).toBeInViewport()
    }
  })
}

// A sightreading screen's bar has four buttons too (Scoring, Practice, Substitutions, Mixer): at 1760 px
// its controls stay on one line
test('the bottom bar of Lead Sheet Sightreading fits a 1760 px wide window on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1760, height: 800 })
  await page.goto('/sightreading/lead-sheets?song=Avalon')
  await expect(page.getByRole('button', { name: 'Substitutions' })).toBeInViewport({ timeout: 30_000 })
  const controls = (await page.locator('.transport .controls').boundingBox())!
  expect(controls.height).toBeLessThan(60)
  const [scroll, client] = await page.locator('.transport').evaluate((el) => [el.scrollWidth, el.clientWidth])
  expect(scroll).toBeLessThanOrEqual(client)
})

test('the home screen: today\'s lesson, the statistics, the tiles, and the themes', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')
  await expect(page.getByRole('region', { name: "Today's lesson" })).toContainText('Week 1')
  await expect(page.getByRole('heading', { name: 'Your statistics' })).toBeVisible()
  await expect(page.getByRole('img', { name: /^Skills out of 100: Reading 0/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Practice' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main menu' }).getByRole('link')).toHaveCount(6)
  // Jazz in dark mode by default
  const root = () => page.evaluate(() => ({ style: document.documentElement.dataset.style, mode: document.documentElement.dataset.mode,
    accent: document.documentElement.style.getPropertyValue('--accent') }))
  expect(await root()).toEqual({ style: 'jazz', mode: 'dark', accent: '' })
  await page.getByRole('button', { name: /Appearance/ }).click()
  const themes = page.getByRole('radiogroup', { name: 'Theme' })
  await expect(themes.getByRole('radio')).toHaveCount(4)
  for (const [name, style] of [['Watercolour', 'watercolour'], ['Cartoon', 'cartoon'], ['Sober', 'sober'], ['Jazz', 'jazz']]) {
    await themes.getByRole('radio', { name: new RegExp(name) }).click()
    expect((await root()).style).toBe(style)
  }
  await themes.getByRole('radio', { name: /Watercolour/ }).click()
  await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Light' }).click()
  expect(await root()).toEqual({ style: 'watercolour', mode: 'light', accent: '' })
  // A colour changed for Watercolour in light mode only
  await page.getByText('Colours of Watercolour in light mode').click()
  await page.getByLabel('Accent', { exact: true }).fill('#123456')
  expect((await root()).accent).toBe('#123456')
  await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Dark' }).click()
  expect((await root()).accent).toBe('')
  await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Light' }).click()
  // Kept after a reload
  await page.reload()
  expect(await root()).toEqual({ style: 'watercolour', mode: 'light', accent: '#123456' })
  await page.getByRole('button', { name: /Appearance/ }).click()
  await page.getByRole('button', { name: "Back to the theme's colours" }).click()
  expect((await root()).accent).toBe('')
  expect(errors).toEqual([])
})

test('To work on says what is hard, what is played instead and the notes mixed up (game/skills.ts)', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('eartraining:skill-model', JSON.stringify({
      weights: { 'c:always': [0.2, 100], 'c:chord:half': [-1.2, 40], 'n:triplet': [-0.9, 30], 'c:move:fourth': [0.9, 60] },
      slips: { 'third-major|min7': [3, 6] }, mixed: { '10>11': 3 }, seen: 120, weak: ['c:chord:half', 'n:triplet'],
    }))
  })
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const work = page.locator('.stat-work')
    await expect(work).toContainText('Hardest for you: half-diminished chords (m7♭5), triplets')
    await expect(work).toContainText('You play a major third on minor 7 chords (50% of the chances lately)')
    await expect(work).toContainText('Notes you play for others: B for B♭')
    await expect(work).toContainText('Going well: roots moving up a fourth (ii–V–I)')
  }
})

// On a phone the other panels span the screen above the transport; Appearance opens under its
// own button, above the home screen's cards
test('the Appearance panel opens under its button on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 900 })
  await page.goto('/')
  const button = page.getByRole('button', { name: /Appearance/ })
  await button.click()
  const panel = page.locator('#appearance-panel')
  await expect(panel).toBeInViewport()
  expect((await panel.boundingBox())!.y).toBeGreaterThan((await button.boundingBox())!.y)
  await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Light' }).click()
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe('light')
})

// Every screen and menu scrolls: no button, link or field is left below a part of the page that
// hides what overflows it, on a phone held upright or sideways
test('every screen can be scrolled to its last control on a phone', async ({ page }) => {
  test.setTimeout(240_000)
  const paths = ['/', '/play-along', '/ear-training', '/sightreading', '/improvisation', '/games', '/play-along/chords',
    '/play-along/lead-sheets', '/ear-training/name-the-progression', '/ear-training/melodic-dictation', '/ear-training/invaders',
    '/sightreading/chords', '/sightreading/lead-sheets', '/sightreading/exercises', '/sightreading/licks', '/improvisation/free',
    '/lessons', '/lessons/step?id=w2-hands1', '/games/survival', '/studio-room', '/achievements']
  const found: string[] = []
  for (const size of [{ width: 360, height: 640 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size)
    for (const path of paths) {
      await page.goto(path)
      await page.waitForTimeout(800)
      for (const control of await cutOff(page)) found.push(`${path} at ${size.width}x${size.height}: ${control}`)
    }
  }
  expect(found).toEqual([])
})

// In the Settings panel, Practice, Substitutions and the Mixer open in place: a tap elsewhere in
// the panel leaves them open (a swipe that scrolls the panel never closes them); a tap outside the
// panel closes it
test('a section of the Settings panel stays open when the panel is used elsewhere', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/play-along/chords')
  await page.getByRole('button', { name: /Songs/ }).first().click()
  await page.locator('.library-list .tune-title').first().click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const mixer = page.getByRole('button', { name: /Mixer/ })
  await mixer.click()
  await expect(mixer).toHaveAttribute('aria-expanded', 'true')
  // A tap on the panel above the Mixer (the Settings title), then the wheel from there
  const panel = page.locator('.transport-settings > .popover-panel')
  await panel.getByText('Settings', { exact: true }).first().click()
  await expect(mixer).toHaveAttribute('aria-expanded', 'true')
  const box = (await panel.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + 40)
  const before = await panel.evaluate((el) => el.scrollTop)
  await page.mouse.wheel(0, 300)
  await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(before)
  await expect(mixer).toHaveAttribute('aria-expanded', 'true')
  // A tap outside the panel closes it
  await page.mouse.click(box.x + box.width / 2, 20)
  await expect(panel).toHaveCount(0)
})

// A practice screen keeps the screen on while in use (Screen Wake Lock) and lets it go on the menus
test('the screen stays on while practising, not on the menus', async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = []
    Object.assign(window, { wakeLog: log })
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
      log.push('on')
      const listeners: (() => void)[] = []
      return { addEventListener: (_: string, f: () => void) => listeners.push(f), release: async () => { log.push('off'); listeners.forEach((f) => f()) } }
    } } })
  })
  const log = () => page.evaluate(() => (window as unknown as { wakeLog: string[] }).wakeLog.join(' '))
  await page.goto('/')
  expect(await log()).toBe('')
  await page.getByRole('link', { name: /^Sightreading/ }).first().click()
  await page.getByRole('link', { name: /^Chord Sightreading/ }).click()
  await expect.poll(log).toBe('on')
  await page.getByRole('link', { name: /^Back to the menu/ }).click()
  await expect.poll(log).toBe('on off')
})

// The home page's footer links the GitHub repository (the source, the licences and the credits)
test('the home page links the GitHub repository', async ({ page }) => {
  await page.goto('/')
  const footer = page.locator('.home-footer')
  await expect(footer.getByRole('link')).toHaveCount(1)
  await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/dylan-sam/piano-practice-companion')
})
