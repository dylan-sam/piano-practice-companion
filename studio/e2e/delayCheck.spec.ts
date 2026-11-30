// The delay check (Mixer > Sync): ten clicks, a key on each (Space, or a key of a MIDI keyboard,
// about 150 ms after each click is heard), and the Sync box set from how late the keys came.
// The Sync box also takes a number written in it, kept between -300 and +300 ms.

import { expect, test, type Page } from '@playwright/test'

/** Open the Mixer of the chord play-along once the band is loaded. */
async function openMixer(page: Page) {
  await page.goto('/play-along/chords')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Mixer' }).click()
}

/** Run the check, playing each click about 150 ms late with `play`, then read the Sync box. */
async function runCheck(page: Page, play: () => Promise<void>) {
  await page.getByRole('button', { name: 'Delay check' }).click()
  for (let k = 1; k <= 10; k++) {
    await expect(page.getByLabel(`Click ${k} of 10`)).toBeVisible({ timeout: 5_000 })
    await page.waitForTimeout(150)
    await play()
  }
  await expect(page.getByText(/Sync set to \+\d+ ms/)).toBeVisible({ timeout: 5_000 })
  const sync = Number(await page.locator('#mixer-sync').inputValue())
  expect(sync).toBeGreaterThanOrEqual(100)
  expect(sync).toBeLessThanOrEqual(300) // the test's own round trip to the page adds a little
}

test('the delay check sets Sync from keys played after the clicks', async ({ page }) => {
  test.setTimeout(90_000)
  await openMixer(page)
  await runCheck(page, () => page.keyboard.press('Space'))
})

test('the delay check hears a MIDI keyboard the screen has not connected', async ({ page }) => {
  test.setTimeout(90_000)
  await page.addInitScript(() => {
    const listeners = new Set<(event: { data: Uint8Array }) => void>()
    const input = {
      name: 'Test keys', state: 'connected', onmidimessage: null,
      addEventListener: (_: string, f: (event: { data: Uint8Array }) => void) => listeners.add(f),
      removeEventListener: (_: string, f: (event: { data: Uint8Array }) => void) => listeners.delete(f),
    }
    Object.assign(window, { pressTestKey: () => listeners.forEach((f) => f({ data: new Uint8Array([0x90, 60, 90]) })) })
    Object.assign(navigator, { requestMIDIAccess: async () => ({ inputs: new Map([['1', input]]), onstatechange: null }) })
  })
  await openMixer(page)
  await runCheck(page, () => page.evaluate(() => (window as unknown as { pressTestKey: () => void }).pressTestKey()))
})

test('the Sync box takes a written number and keeps it in range', async ({ page }) => {
  test.setTimeout(90_000)
  await openMixer(page)
  const box = page.locator('#mixer-sync')
  await box.fill('120')
  await box.press('Enter')
  await expect(box).toHaveValue('120')
  await box.fill('900')
  await box.press('Enter')
  await expect(box).toHaveValue('300')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(box).toHaveValue('0')
})
