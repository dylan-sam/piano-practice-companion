// Recordings (next to Practice): a take of the band and the MIDI keys, listed, renamed,
// downloaded and deleted; hidden on endless lines. Edit Song and Pattern Creator on a sightreader
// open the song in a player and come back with it. The players' top bar has no Source button (the
// home page links GitHub), and Display stays in the bar on a phone.

import { expect, test } from '@playwright/test'
import { barNumber, fakeMidiKeyboard, setTempo, tapMidiKey } from './helpers'
import type { Page } from '@playwright/test'

/** Open Avalon from Chord Sightreading's song list. */
async function openAvalon(page: Page) {
  await page.goto('/sightreading/chords')
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('Avalon')
  await page.locator('.library-list .tune', { hasText: 'Avalon' }).first().click()
  await expect(page.locator('.bar').first()).toBeVisible({ timeout: 60_000 })
}

test('record a take in Free Improvisation, then rename, download and delete it', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/improvisation/free?song=Avalon')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  await setTempo(page, 200)
  await page.getByRole('button', { name: /^Recordings/ }).click()
  await expect(page.getByText('No recording yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Start recording' }).click()
  // The band starts with the take
  await expect.poll(() => barNumber(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(1)
  await expect(page.getByRole('button', { name: /^Recordings \d+:\d\d/ })).toBeVisible()
  for (const note of [72, 74, 76]) await tapMidiKey(page, note, 150)
  // Pause keeps the take
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: /^Recordings/ }).click()
  await expect(page.getByText('Avalon, take 1')).toBeVisible({ timeout: 10_000 })
  // Renamed with the pencil
  await page.getByRole('button', { name: 'Rename Avalon, take 1' }).click()
  await page.getByLabel('New name for Avalon, take 1').fill('My Avalon')
  await page.locator('.recordings-panel').getByRole('button', { name: 'OK' }).click()
  await expect(page.getByText('My Avalon')).toBeVisible()
  // Listened to: made into an MP3, then Pause and From the start while it plays
  await page.getByRole('button', { name: 'Listen to My Avalon' }).click()
  await expect(page.getByRole('button', { name: 'Pause My Avalon' })).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('button', { name: 'Play My Avalon from the start' })).toBeVisible()
  await page.getByRole('button', { name: 'Pause My Avalon' }).click()
  await expect(page.getByRole('button', { name: 'Listen to My Avalon' })).toBeVisible()
  // Downloaded as MIDI: the band and the keys
  await page.getByRole('button', { name: 'Download My Avalon' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /MIDI file/ }).click()])
  expect(download.suggestedFilename()).toBe('My Avalon.mid')
  // Kept after a reload
  await page.reload()
  await page.getByRole('button', { name: /^Recordings/ }).click()
  await expect(page.getByText('My Avalon')).toBeVisible({ timeout: 10_000 })
  // Deleted with the bin
  await page.getByRole('button', { name: 'Delete My Avalon' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('No recording yet.')).toBeVisible()
})

test('Recordings is not offered on an endless line of progressions', async ({ page }) => {
  await openAvalon(page)
  await expect(page.getByRole('button', { name: /^Recordings/ })).toBeVisible()
  await page.getByRole('button', { name: 'Infinite progressions' }).click()
  await expect(page.getByRole('button', { name: /^Recordings/ })).toHaveCount(0)
})

test('Edit Song on Chord Sightreading opens the song in the Chord Player\'s editor and comes back with it', async ({ page }) => {
  await openAvalon(page)
  await page.getByRole('button', { name: 'Edit Song' }).click()
  await expect(page).toHaveURL(/\/play-along\/chords$/)
  await expect(page.getByRole('region', { name: 'Chart editor' })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: '← Chord Sightreading' }).click()
  await expect(page).toHaveURL(/\/sightreading\/chords$/)
  await expect(page.locator('.sheet-title')).toContainText('Avalon', { timeout: 30_000 })
})

test('the players have no Source button, and keep Display in the bar on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of ['/play-along/chords', '/play-along/lead-sheets']) {
    await page.goto(path)
    await expect(page.locator('.topbar').getByRole('button', { name: 'Display' })).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('.topbar').getByRole('link', { name: /Source|GitHub/ })).toHaveCount(0)
  }
})
