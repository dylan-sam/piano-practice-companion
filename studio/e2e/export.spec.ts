// The Export menu of the players: Export song as... (links copied, a .json file, MusicXML),
// Export playlist as... (a playlist, the App Playlist too, in four formats), the band's track.

import { expect, test } from '@playwright/test'
import { collectErrors, libraryMenu, menuList, setTempo, shownList } from './helpers'

test('a new song is saved into a playlist, exported under a name and imported into a new playlist', async ({ page }) => {
  await page.goto('/play-along/chords')
  // A new song asks for its playlist: a new one, "My songs" suggested
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('button', { name: 'Save new song' }).click()
  const save = page.getByRole('dialog', { name: /Save/ })
  await expect(save.getByRole('textbox', { name: /Name of the new playlist/ })).toHaveValue('My songs')
  await save.getByRole('button', { name: 'Save' }).click()
  // Saved: the editor now offers the song's playlists, then closes
  await page.getByRole('button', { name: 'Manage playlists' }).click()
  const manage = page.getByRole('dialog', { name: /Playlists of/ })
  await expect(manage.getByRole('checkbox', { name: /in My songs/ })).toBeChecked()
  await manage.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(shownList(page)).toHaveText('My songs')
  await expect(menuList(page, 'My songs').locator('.library-menu-count')).toHaveText('1')

  // Export the playlist as a PPC .json file, then import it back into a new playlist
  await page.getByRole('button', { name: 'Export' }).click()
  const menu = page.locator('#export-playlists')
  await menu.getByRole('button', { name: /Export playlist as/ }).click()
  await menu.getByRole('combobox', { name: 'Playlist' }).selectOption({ label: 'My songs (1)' })
  const download = page.waitForEvent('download')
  await menu.getByRole('button', { name: /Piano Practice Companion \.json file/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('my-songs.json')
  const text = (await import('node:fs')).readFileSync((await file.path())!, 'utf8')

  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import songs' })
  await dialog.getByRole('button', { name: 'PPC .json export' }).click()
  await dialog.getByRole('textbox', { name: 'PPC .json export' }).fill(text)
  await dialog.getByRole('button', { name: 'Next' }).click()
  const name = dialog.getByRole('textbox', { name: 'Name of the new playlist for My songs' })
  await name.fill('Set list')
  await dialog.getByRole('button', { name: 'Add the songs' }).click()
  await expect(dialog.getByRole('status')).toHaveText('Added 1 song to Set list.')
  await dialog.getByRole('button', { name: 'Close' }).click()

  // The same song is now in both playlists; both deleted with the song kept, it goes to "Without playlist"
  const lists = await libraryMenu(page)
  for (const name of ['My songs', 'Set list']) {
    await menuList(page, name).click()
    await lists.getByRole('button', { name: `Delete ${name}` }).click()
    await lists.getByRole('button', { name: 'none of its songs' }).click()
  }
  await expect(lists.locator('.library-menu-button .library-menu-label')).toHaveText(['App Playlist', 'Favorites', 'Recently opened', 'Without playlist'])
  await expect(menuList(page, 'Without playlist').locator('.library-menu-count')).toHaveText('1')
})

test('Export song as... copies a link that opens the song, and downloads MusicXML', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/play-along/chords')
  await page.getByRole('button', { name: 'Export' }).click()
  const menu = page.locator('#export-playlists')
  await expect(menu.getByRole('button', { name: /Share/ })).toHaveCount(0)
  await menu.getByRole('button', { name: /Export song as/ }).click()
  await menu.getByRole('button', { name: /Piano Practice Companion link/ }).click()
  await expect(menu.getByText('Link copied')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('#tune=')
  // Opened in a fresh browser, the link asks which playlist the song goes into
  const other = await context.browser()!.newPage()
  await other.goto(link)
  const save = other.getByRole('dialog', { name: /Save/ })
  await expect(save.getByRole('textbox', { name: /Name of the new playlist/ })).toHaveValue('Shared with me')
  await save.getByRole('textbox', { name: /Name of the new playlist/ }).fill('From a friend')
  await save.getByRole('button', { name: 'Save' }).click()
  await expect(shownList(other)).toHaveText('From a friend')
  await expect(menuList(other, 'From a friend').locator('.library-menu-count')).toHaveText('1')
  await expect(other.locator('.library-list .tune.active, .library-list [aria-current="true"]').first()).toBeVisible()
  await other.close()
  const download = page.waitForEvent('download')
  await menu.getByRole('button', { name: /^MusicXML/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/\.musicxml$/)
  expect((await import('node:fs')).readFileSync((await file.path())!, 'utf8')).toContain('<score-partwise')
})

test('Export playlist as... downloads the App Playlist as a .zip of MusicXML files', async ({ page }) => {
  await page.goto('/play-along/chords')
  await page.getByRole('button', { name: 'Export' }).click()
  const menu = page.locator('#export-playlists')
  await menu.getByRole('button', { name: /Export playlist as/ }).click()
  await expect(menu.getByRole('combobox', { name: 'Playlist' }).locator('option:checked')).toHaveText(/App Playlist/)
  const download = page.waitForEvent('download', { timeout: 60_000 })
  await menu.getByRole('button', { name: /Archive of MusicXML files/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('app-playlist-musicxml.zip')
  const bytes = (await import('node:fs')).readFileSync((await file.path())!)
  expect(bytes.readUInt32LE(0)).toBe(0x04034b50) // a zip archive
})

test('Export downloads the band as MIDI and as MP3', async ({ page }) => {
  test.setTimeout(240_000)
  const errors = collectErrors(page)
  await page.goto('/play-along/chords')
  await setTempo(page, 300)
  // One chorus, so the audio is short
  const fewer = page.getByRole('button', { name: 'Fewer choruses' })
  while (await fewer.isEnabled()) await fewer.click()
  await page.getByRole('button', { name: 'Export' }).click()
  const menu = page.locator('#export-playlists')
  const midi = page.waitForEvent('download')
  await menu.getByRole('button', { name: /MIDI file/ }).click()
  expect((await midi).suggestedFilename()).toMatch(/ - 300 bpm\.mid$/)
  const mp3 = page.waitForEvent('download', { timeout: 200_000 })
  await menu.getByRole('button', { name: /MP3 audio/ }).click()
  await expect(menu.getByText(/Making the MP3/)).toBeVisible()
  const file = await mp3
  expect(file.suggestedFilename()).toMatch(/ - 300 bpm\.mp3$/)
  const bytes = (await import('node:fs')).readFileSync((await file.path())!)
  expect(bytes.length).toBeGreaterThan(50_000)
  // An MP3 frame header (sync bits 0xFFE)
  expect(bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0).toBe(true)
  expect(errors).toEqual([])
})
