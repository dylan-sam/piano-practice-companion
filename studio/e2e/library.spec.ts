// The song list: the library menu (the App Playlist, Favorites, Recently opened, and the person's
// own playlists made, renamed, filled and deleted there), the categories of the exercises, and the
// Licks filter of Lick Sightreading (check boxes, like the Progressions filter).

import { expect, test, type Page } from '@playwright/test'
import { makePlaylist, menuList, shownList } from './helpers'

/** Open a check filter's panel and check (or uncheck) the boxes named. */
async function check(page: Page, filter: RegExp, names: string[]) {
  const button = page.getByRole('button', { name: filter })
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
  for (const name of names) await page.getByRole('checkbox', { name, exact: true }).click()
}

/** The number of songs listed, as the search box says ("Search 1487 songs"). */
async function songCount(page: Page): Promise<number> {
  const placeholder = await page.getByRole('searchbox', { name: 'Search songs' }).getAttribute('placeholder')
  return Number(/Search (\d+)/.exec(placeholder ?? '')?.[1] ?? NaN)
}

test('the library menu shows the App Playlist, Favorites, Recently opened and the playlists made', async ({ page }) => {
  await page.goto('/play-along/lead-sheets')
  // The study tunes, the OpenEWLD lead sheets and the Nottingham folk tunes, in one list by title
  await expect.poll(() => songCount(page)).toBe(1487)
  await expect(shownList(page)).toHaveText('App Playlist')
  await expect(menuList(page, 'App Playlist').locator('.library-menu-count')).toHaveText('1,487')
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('Blue Moon')
  await expect(page.locator('.library-list .tune-title').first()).toHaveText(/Blue Moon/)
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('')

  // Make a playlist with +: it is shown, empty
  await page.locator('.library-list .tune').first().click()
  const opened = await page.locator('.library-list .tune-title').first().innerText()
  await makePlaylist(page, 'Jazz')
  const menu = page.locator('.library-menu')
  await expect(shownList(page)).toHaveText('Jazz')
  await expect.poll(() => songCount(page)).toBe(0)
  await expect(page.getByText('This playlist is empty.')).toBeVisible()
  // Renamed with its pencil (Escape leaves the name as it was); the App Playlist has no pencil
  await expect(menu.getByRole('button', { name: /^Rename App Playlist/ })).toHaveCount(0)
  await menu.getByRole('button', { name: 'Rename Jazz' }).click()
  await menu.getByRole('textbox', { name: 'New name for Jazz' }).fill('Swing')
  await menu.getByRole('textbox', { name: 'New name for Jazz' }).press('Escape')
  await expect(shownList(page)).toHaveText('Jazz')
  await menu.getByRole('button', { name: 'Rename Jazz' }).click()
  await menu.getByRole('textbox', { name: 'New name for Jazz' }).fill('Bebop')
  await menu.getByRole('textbox', { name: 'New name for Jazz' }).press('Enter')
  await expect(shownList(page)).toHaveText('Bebop')
  await menu.getByRole('button', { name: 'Rename Bebop' }).click()
  await menu.getByRole('textbox', { name: 'New name for Bebop' }).fill('Jazz')
  await menu.getByRole('button', { name: 'OK' }).click()
  await expect(shownList(page)).toHaveText('Jazz')
  // The open song put in it with Edit Song > Manage playlists
  await page.getByRole('button', { name: 'Edit Song' }).click()
  await page.getByRole('button', { name: 'Manage playlists' }).click()
  const box = page.getByRole('dialog', { name: /Playlists of/ }).getByRole('checkbox', { name: /in Jazz/ })
  await box.click()
  await expect(box).toBeChecked()
  await page.getByRole('dialog', { name: /Playlists of/ }).getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(menuList(page, 'Jazz').locator('.library-menu-count')).toHaveText('1')
  await expect.poll(() => songCount(page)).toBe(1)
  // Taken out again: a shipped song is not deleted, only taken out
  await page.locator('.library-list .tune-remove:not(.tune-star)').click()
  await expect.poll(() => songCount(page)).toBe(0)
  // A song dragged from the App Playlist onto the playlist is added to it
  await menuList(page, 'App Playlist').click()
  await page.locator('.library-list .tune').nth(1).dragTo(menuList(page, 'Jazz'))
  await expect(menuList(page, 'Jazz').locator('.library-menu-count')).toHaveText('1')

  // The star puts a song in Favorites, and takes it out
  const second = await page.locator('.library-list .tune-title').nth(1).innerText()
  await page.locator('.library-list .tune-star').nth(1).click()
  await expect(page.locator('.library-list .tune-star').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await menuList(page, 'Favorites').click()
  await expect(page.locator('.library-list .tune-title')).toHaveText([second])
  await page.locator('.library-list .tune-star').click()
  await expect(page.getByText('No favorites yet.')).toBeVisible()
  // Recently opened has the song opened first
  await menuList(page, 'Recently opened').click()
  await expect(page.locator('.library-list .tune-title').first()).toHaveText(opened)

  // Deleted, keeping the songs: back to the App Playlist
  await menuList(page, 'Jazz').click()
  await menu.getByRole('button', { name: 'Delete Jazz' }).click()
  await menu.getByRole('button', { name: 'none of its songs' }).click()
  await expect(menuList(page, 'Jazz')).toHaveCount(0)
  await expect(shownList(page)).toHaveText('App Playlist')
  await expect.poll(() => songCount(page)).toBe(1487)

  // A song of the app deleted for good (Edit Song, two presses) is hidden; the main menu recovers it
  await page.getByRole('button', { name: 'Edit Song' }).click()
  await page.getByRole('button', { name: 'Delete song' }).click()
  await page.getByRole('button', { name: 'Delete it for good?' }).click()
  await expect.poll(() => songCount(page)).toBe(1486)
  await page.goto('/')
  await page.getByRole('button', { name: 'Restore all default songs' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Recovered 1 song.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Restore all default songs' })).toBeDisabled()
  await page.goto('/play-along/lead-sheets')
  await expect.poll(() => songCount(page)).toBe(1487)
})

// On a narrower screen the menu folds above the songs, behind a button naming the list shown
test('the library menu folds on a narrower screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/play-along/lead-sheets')
  const toggle = page.getByRole('button', { name: 'Lists: App Playlist' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(menuList(page, 'Favorites')).toBeHidden()
  await toggle.click()
  await menuList(page, 'Recently opened').click()
  await expect(page.getByRole('button', { name: 'Lists: Recently opened' })).toBeVisible()
})

test('exercises and licks are listed by category, in their order', async ({ page }) => {
  await page.goto('/sightreading/exercises')
  await check(page, /^Categories/, ['Licks: Arpeggios'])
  const titles = await page.locator('.library-list .tune-title').allInnerTexts()
  expect(titles[0]).toBe('Arpeggio 1-3-5-7, scale down to the 9')
  expect(titles.slice(1).every((title) => /arpeggio/i.test(title))).toBe(true)
  await expect(page.locator('.library-menu')).toHaveCount(0)
})

test('the ChoCo charts are searched with the shipped songs', async ({ page }) => {
  await page.goto('/play-along/chords')
  await expect(page.getByRole('heading', { name: /ChoCo chord charts/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Progressions/ })).toBeVisible()
})

test('the progressions are found in the shipped lead sheets, any of them by default', async ({ page }) => {
  await page.goto('/sightreading/lead-sheets')
  await expect.poll(() => songCount(page)).toBe(1487)
  await check(page, /^Progressions/, ['vi – ii – V – I'])
  await expect(page.getByRole('button', { name: 'Any of them' })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => songCount(page)).toBeLessThan(1487)
  await expect.poll(() => songCount(page)).toBeGreaterThan(10)
})

test('the Licks filter offers only the checked lick playlists', async ({ page }) => {
  await page.goto('/sightreading/licks')
  const lick = page.getByRole('combobox', { name: 'Lick', exact: true })
  await expect(lick.locator('option').first()).toBeAttached({ timeout: 30_000 })
  await check(page, /^Licks/, ['Blues'])
  await expect(lick.locator('optgroup')).toHaveCount(1)
  await expect(lick.locator('optgroup')).toHaveAttribute('label', 'Blues')
  await expect(lick).toHaveValue(await lick.locator('option').first().getAttribute('value') ?? '')
  // Random lick stays among the checked playlist's licks; each lick shows its level
  const offered = await lick.locator('option').evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value))
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Random lick' }).click()
    expect(offered).toContain(await lick.inputValue())
  }
  await expect(lick.locator('option').first()).toHaveText(/^\u25cf+ /)
})

test('Sort by puts the easiest or the hardest songs first, each with its difficulty', async ({ page }) => {
  await page.goto('/sightreading/lead-sheets')
  await expect.poll(() => songCount(page)).toBe(1487)
  const levels = () => page.locator('.library-list .tune-level').allInnerTexts().then((texts) => texts.map((text) => Number(text.replace('Lvl: ', ''))))
  await expect(page.locator('.library-list .tune-level').first()).toHaveText(/^Lvl: \d+$/)
  await expect(page.locator('.library-list .tune-level').first()).toHaveAttribute('title', /^Difficulty \d+ of 100, \w+: mostly /)
  const sort = page.getByRole('combobox', { name: 'Sort by' })
  await sort.selectOption('easy')
  const easy = await levels()
  expect(easy.slice(0, 50)).toEqual([...easy.slice(0, 50)].sort((a, b) => a - b))
  await sort.selectOption('hard')
  const hard = await levels()
  expect(hard.slice(0, 50)).toEqual([...hard.slice(0, 50)].sort((a, b) => b - a))
  expect(hard[0]).toBeGreaterThan(easy[0])
  await expect.poll(() => songCount(page)).toBe(1487) // sorting filters nothing out
})

test('a song saved while the library is still loading stays in the list', async ({ page }) => {
  // The library's lead sheets held back: the new song is saved before the list has loaded
  await page.route('**/leadsheets/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 6000))
    await route.continue()
  })
  await page.goto('/play-along/chords')
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('button', { name: 'Save new song' }).click()
  await page.getByRole('dialog', { name: /Save/ }).getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'Manage playlists' }).click()
  await page.getByRole('dialog', { name: /Playlists of/ }).getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  // Once the library has loaded, the new song is still counted in its playlist
  await expect(page.locator('.readout')).not.toContainText('Loading', { timeout: 30_000 })
  await page.waitForTimeout(7000)
  await expect(shownList(page)).toHaveText('My songs')
  await expect(menuList(page, 'My songs').locator('.library-menu-count')).toHaveText('1')
})

// The search forgives: words in any order, no apostrophes, a typo; the likeliest song first. An
// empty box shows the searches made last. Search by reads the composers, the styles or the chords
// (typed freely, in any key), with the Progressions and Sort by still applied
test('the search forgives, remembers, and searches by composer, style or chords', async ({ page }) => {
  await page.goto('/play-along/lead-sheets')
  await expect.poll(() => songCount(page)).toBe(1487)
  const box = page.getByRole('searchbox', { name: 'Search songs' })
  const titles = page.locator('.library-list .tune-title')
  await box.fill('moon blue')
  await expect(titles.first()).toHaveText('Blue Moon')
  await box.fill('blue mooon')
  await expect(titles.first()).toHaveText('Blue Moon')
  await box.fill('aint we got')
  await expect(titles.first()).toHaveText("Ain't We Got Fun?")
  await box.press('Enter')
  // Empty and focused, the box offers the last searches again
  await box.fill('')
  await box.focus()
  await page.getByRole('group', { name: 'Recent searches' }).getByRole('button', { name: 'aint we got' }).click()
  await expect(box).toHaveValue('aint we got')

  // By composer
  const searchBy = page.getByRole('combobox', { name: 'Search by' })
  await searchBy.selectOption('composer')
  await box.fill('gershwin')
  await expect.poll(() => songCount(page)).toBeGreaterThan(0)
  for (const meta of await page.locator('.library-list .tune-meta').allInnerTexts()) expect(meta).toMatch(/Gershwin/)

  // By chords: read as symbols, with the number found; a word that is no chord is marked
  await searchBy.selectOption('chords')
  await box.fill('')
  await box.blur() // focused and empty, the box shows the recent searches instead of the examples
  await expect(page.locator('.song-search-chords .song-search-chip')).toHaveCount(6)
  await box.fill('iii VI ii V I x')
  await expect(page.locator('.song-search-chord')).toHaveText(['iii', 'VI', 'ii', 'V', 'I', 'x?'])
  const found = await titles.count()
  expect(found).toBeGreaterThan(0)
  await expect(page.locator('.song-search-chords')).toContainText(`${found} songs found.`)
  // The same songs hardest first, and fewer with a progression chosen too
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption('hard')
  await expect.poll(() => titles.count()).toBe(found)
  await check(page, /^Progressions/, ['vi – ii – V – I'])
  await expect.poll(() => titles.count()).toBeLessThan(found)
  await expect.poll(() => titles.count()).toBeGreaterThan(0)
})

// On a wide screen the arrow reduces the library menu to a bar of icons at the side
test('the library menu reduces to a bar of icons', async ({ page }) => {
  await page.goto('/play-along/lead-sheets')
  await page.getByRole('button', { name: 'Reduce the lists' }).click()
  await expect(page.locator('.library-menu-count').first()).toBeHidden()
  await menuList(page, 'Recently opened').click()
  await expect(shownList(page)).toHaveText('Recently opened')
  await page.reload()
  await page.getByRole('button', { name: 'Show the lists' }).click()
  await expect(page.locator('.library-menu-count').first()).toBeVisible()
})
