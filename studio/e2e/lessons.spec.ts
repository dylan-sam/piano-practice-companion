// The Lessons tab: a step's Start button opens its page (the theory, what to do, why), whose
// "Understood, start" opens its screen set up for the step; back leads to the page again.
// Progress is kept on this device. Free Improvisation writes out the keys played (a fake MIDI keyboard).
// A Baroque prelude step (Unit 11) shows its voices on a grand staff and judges its chords.

import { expect, test } from '@playwright/test'
import { collectErrors, fakeMidiKeyboard, midiKeys, overflows, tapMidiKey } from './helpers'

test('changing only the lesson step query opens the new step', async ({ page }) => {
  await page.goto('/lessons/step?id=w1-avalon1')
  await expect(page.getByRole('heading', { level: 1, name: 'Avalon, stage 1, bass' })).toBeVisible()
  await page.evaluate(() => {
    history.pushState(null, '', '/lessons/step?id=w2-avalon2')
    window.dispatchEvent(new Event('eartraining:navigate'))
  })
  await expect(page.getByRole('heading', { level: 1, name: 'Avalon, stage 2, chords' })).toBeVisible()
  await page.goto('/lessons/step?id=w1-hands1')
  await expect(page.getByRole('heading', { name: 'In this unit' })).toBeVisible()
  await page.goto('/lessons/step?id=sub1-record')
  await expect(page.getByRole('heading', { name: 'Unit recap' })).toBeVisible()
})

test('a lesson step opens Lead Sheet Sightreading with its song and left-hand stage', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/lessons')
  await expect(page.getByRole('heading', { name: 'Jazz piano in 61 weeks' })).toBeVisible()
  // Units start closed; a unit shows one week at a time
  await expect(page.locator('details.lesson-unit[open]')).toHaveCount(0)
  await page.getByText('Unit 1. Time, chords and the first song').click()
  await expect(page.getByText(/Start here:.*steady pulse/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What to remember' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Week 1' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('tab', { name: 'Week 2' }).click()
  await expect(page.locator('#w2-avalon2')).toBeVisible()
  await expect(page.locator('#w1-avalon1')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Week 1' }).click()
  const step = page.locator('#w1-avalon1')
  await step.getByRole('button', { name: 'Mark done' }).click()
  await expect(step.getByRole('button', { name: 'Done' })).toBeVisible()
  await page.reload()
  await expect(page.locator('#w1-avalon1').getByRole('button', { name: 'Done' })).toBeVisible()

  await page.locator('#w1-avalon1').getByRole('button', { name: 'Start' }).click()
  // The step's page: what to do, the theory with its staff, the references
  await expect(page).toHaveURL(/\/lessons\/step\?id=w1-avalon1/)
  await expect(page.getByRole('heading', { level: 1, name: 'Avalon, stage 1, bass' })).toBeVisible()
  // The song's first bars at this stage: the melody over the left hand, with the count
  await expect(page.getByRole('heading', { name: 'The first bars of Avalon, as you play them' })).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.theory-staff svg').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'References' })).toBeVisible()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page).toHaveURL(/\/sightreading\/lead-sheets\?song=Avalon/)
  // Back once: the step's page
  await expect(page.locator('.readout')).toContainText('Avalon', { timeout: 60_000 })
  await page.goBack()
  await expect(page).toHaveURL(/\/lessons\/step\?id=w1-avalon1/)
  await page.goForward()
  await expect(page.locator('.lead-sheet, .readout').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.readout')).toContainText('Avalon')
  await page.getByRole('button', { name: /Scoring/ }).click()
  await expect(page.getByLabel('Check')).toHaveValue('both')
  await expect(page.getByLabel('Left hand')).toHaveValue('bass')
  await expect(page).toHaveURL(/step=w1-avalon1&goal=90/)
  // The screen's title leads back to the step's page, not to the Sightreading menu; the page's to
  // the Lessons tab, with the step shown
  await expect(page.locator('.wordmark')).toHaveAttribute('aria-label', 'Back to the lesson')
  await page.locator('.wordmark').click()
  await expect(page).toHaveURL(/\/lessons\/step\?id=w1-avalon1/)
  await page.locator('.wordmark').click()
  await expect(page).toHaveURL(/\/lessons$/)
  await expect(page.locator('#w1-avalon1')).toBeVisible()

  // The lesson's checking was for that visit only
  await page.goto('/sightreading/lead-sheets')
  await page.locator('.library-list .tune-title').first().click()
  await page.getByRole('button', { name: /Scoring/ }).click()
  await expect(page.getByLabel('Check')).toHaveValue('melody')
  expect(errors).toEqual([])
})

test('Free Improvisation writes out and colours the keys played', async ({ page }) => {
  await fakeMidiKeyboard(page)
  await page.goto('/improvisation/free?song=Avalon&bpm=120')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(() => page.locator('.readout').innerText(), { timeout: 60_000 }).toMatch(/Bar/)
  for (const note of [64, 66, 67, 61]) {
    await tapMidiKey(page, note, 250)
  }
  await expect.poll(() => page.locator('[class*="tone-note-"], .abcjs-note').count()).toBeGreaterThan(0)
  await expect(page.getByRole('status', { name: 'Note colours' })).toContainText('chord tones')
  // Avalon's scale ideas, under the sheet, for the part playing (or all of them)
  const ideas = page.getByRole('region', { name: 'Scale ideas for this song' })
  await expect(ideas).toBeVisible()
  await expect(ideas).not.toContainText('Now:')
  await ideas.getByRole('button', { name: 'Show all' }).click()
  await expect(ideas).toContainText('B (bars 18 to 25)')
  // Tapping a bar opens the chord helper, with the chord's scale first
  await page.locator('.lead-score .abcjs-staff').first().click()
  const helper = page.getByRole('complementary', { name: 'Chord helper' })
  await expect(helper).toBeVisible()
  await expect(helper.getByText('First choice')).toBeVisible()
  await helper.getByRole('button', { name: 'Close the chord helper' }).click()
  await expect(helper).toHaveCount(0)
})

test('Delete all my data asks once more, then forgets everything', async ({ page }) => {
  await page.goto('/lessons')
  await page.getByText('Unit 1. Time, chords and the first song').click()
  await page.locator('#w1-hands1').getByRole('button', { name: 'Mark done' }).click()
  await page.evaluate(() => {
    localStorage.setItem('other-site', 'kept')
    // Coins earned before: the home screen holds them in memory when the data is deleted
    const game = JSON.parse(localStorage.getItem('eartraining:game') ?? '{}')
    localStorage.setItem('eartraining:game', JSON.stringify({ ...game, coins: 50, earned: 50 }))
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Delete all my data' }).click()
  await expect(page.getByRole('alertdialog', { name: 'Are you sure?' })).toBeVisible()
  await expect(page.getByRole('alertdialog')).not.toContainText('deleted forever')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('eartraining:lessons:progress'))).not.toBeNull()

  await page.getByRole('button', { name: 'Delete all my data' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await page.waitForLoadState('load')
  await expect(page.getByRole('button', { name: 'Delete all my data' })).toBeVisible()
  // As on a first visit: the home screen may start a fresh game (today's missions, no coins),
  // and nothing from before comes back, not even what the page still held when it was deleted
  const kept = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('eartraining')))
  expect(kept.filter((key) => key !== 'eartraining:game')).toEqual([])
  const game = await page.evaluate(() => JSON.parse(localStorage.getItem('eartraining:game') ?? '{"earned":0,"days":{}}'))
  expect([game.earned, Object.keys(game.days)]).toEqual([0, []])
  expect(await page.evaluate(() => localStorage.getItem('other-site'))).toBe('kept')
})

test('a substitution week: the song opens with the band playing the substitute, drawn in blue', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/lessons')
  await page.getByText('Unit 1. Time, chords and the first song').click()
  await page.getByRole('tab', { name: 'Week 5' }).click()
  await page.locator('#sub1-avalon3').getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('heading', { name: 'Adding the ii before a long V7' })).toBeVisible()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page).toHaveURL(/subs=addII/)
  await expect(page.locator('text.lead-chord-sub').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('text.lead-chord-sub').first()).toHaveText(/G/)
  // The screen's Substitutions menu shows the lesson's substitution ticked
  await page.getByRole('button', { name: 'Substitutions' }).click()
  await expect(page.getByRole('checkbox', { name: /Add the ii before a long V7/ })).toBeChecked()
  await page.keyboard.press('Escape')
  // Free Improvisation: the same, with its own menu
  await page.goto('/lessons')
  // The unit opened above stays open
  await page.getByRole('tab', { name: 'Week 5' }).click()
  await page.locator('#sub1-improvise-avalon').getByRole('button', { name: 'Start' }).click()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page).toHaveURL(/improvisation.*subs=addII/)
  await expect(page.locator('.lead-chord-sub, .chord-sub').first()).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Substitutions' }).click()
  await expect(page.getByRole('checkbox', { name: /Add the ii before a long V7/ })).toBeChecked()
  expect(errors).toEqual([])
})

test('an intro and ending step opens the song with bars added before and after the head', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/lessons')
  await page.getByText('Unit 1. Time, chords and the first song').click()
  await page.getByRole('tab', { name: 'Week 4' }).click()
  await page.locator('#w4-intro-avalon').getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.lesson-what')).toContainText('Intro, 4 bars')
  await expect(page.getByRole('heading', { name: 'Intros and endings' })).toBeVisible()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page).toHaveURL(/frame=avalon/)
  await expect(page.locator('.lead-score').getByText('Intro')).toBeVisible({ timeout: 30_000 })
  expect(errors).toEqual([])
})

test('a lick step opens Lick Sightreading on its own lick, whatever lick was chosen before', async ({ page }) => {
  // A lick chosen on an earlier visit is kept for the screen, not for the lesson
  await page.goto('/sightreading/licks')
  const lick = page.getByRole('combobox', { name: 'Lick', exact: true })
  await expect(lick.locator('option').first()).toBeAttached({ timeout: 30_000 })
  await lick.selectOption(await lick.locator('option', { hasText: 'Blue third' }).first().getAttribute('value') ?? '')
  await page.goto('/lessons/step?id=w28-licks')
  await expect(page.getByRole('heading', { level: 1, name: /Scale lines licks: The Lick/ })).toBeVisible()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(lick.locator('option:checked')).toHaveText(/ The Lick$/, { timeout: 60_000 })
})

// Back up my data saves everything to a file; Restore a backup says what the file holds and, once
// confirmed, puts it all back (here after Delete all my data): a playlist, lesson progress, coins
test('a backup brings everything back after Delete all my data', async ({ page }) => {
  await page.goto('/play-along/lead-sheets')
  await page.locator('.library-list .tune').first().click()
  await page.getByRole('button', { name: 'Playlists', exact: true }).click()
  await page.getByRole('textbox', { name: 'New playlist name' }).fill('Kept in the backup')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('button', { name: 'Kept in the backup', exact: true })).toBeVisible()
  await page.goto('/lessons')
  await page.getByText('Unit 1. Time, chords and the first song').click()
  await page.locator('#w1-hands1').getByRole('button', { name: 'Mark done' }).click()

  await page.goto('/')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back up my data' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^piano-practice-companion-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const path = (await file.path())!

  await page.getByRole('button', { name: 'Delete all my data' }).click()
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Yes, delete everything' }).click()])
  await expect(page.getByRole('button', { name: 'Restore a backup' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('eartraining:lessons:progress'))).toBeNull()

  // A file that is not a backup changes nothing
  await page.getByLabel('Backup file').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') })
  await expect(page.getByRole('status').filter({ hasText: 'not a Piano Practice Companion backup' })).toBeVisible()

  await page.getByLabel('Backup file').setInputFiles(path)
  await expect(page.getByRole('alertdialog')).toContainText('1 playlist')
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Yes, restore it' }).click()])
  await expect(page.getByRole('button', { name: 'Restore a backup' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('eartraining:lessons:progress'))).toContain('w1-hands1')
  await page.goto('/play-along/lead-sheets')
  await expect(page.getByRole('combobox', { name: 'Playlist' }).locator('option', { hasText: 'Kept in the backup' })).toHaveCount(1)
})

test('a step page: the theory first, in the key of the step, then what to do as a list with its picture', async ({ page }) => {
  const errors = collectErrors(page)
  // Study Blues is in F: the triads of the theory are written there, and follow the key menu
  await page.goto('/lessons/step?id=w5-improvise-studyBlues')
  const theory = page.getByRole('heading', { name: 'The theory' })
  const todo = page.getByRole('heading', { name: 'What to do' })
  await expect(theory).toBeVisible()
  await expect(page.getByText('Shown in F, the key of this step.')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.theory-card').filter({ hasText: 'Triads' })).toContainText('(F A C)')
  expect((await theory.boundingBox())!.y).toBeLessThan((await todo.boundingBox())!.y)
  await page.getByRole('combobox', { name: 'Key' }).selectOption({ label: 'C' })
  await expect(page.locator('.theory-card').filter({ hasText: 'Triads' })).toContainText('(C E G)')
  await expect(page.getByText('Shown in C. This step is played in F.')).toBeVisible()
  // What to do: numbered actions, the advice on improvising under them
  expect(await page.locator('ol.lesson-what li').count()).toBeGreaterThan(2)
  await expect(page.locator('.lesson-tip').filter({ hasText: 'Improvising over a song' })).toBeVisible()

  // A rhythm exercise: the rhythm on a staff right under the list
  await page.goto('/lessons/step?id=w1-hands3')
  await expect(page.locator('.lesson-panel .lesson-picture').getByRole('heading', { name: 'The rhythm to play' })).toBeVisible()
  await expect(page.locator('.lesson-picture .theory-staff svg')).toBeVisible({ timeout: 30_000 })

  // A song at stage 2: no theory to show, only the picture of what to do
  await page.goto('/lessons/step?id=w2-avalon2')
  await expect(page.getByRole('heading', { name: 'What to do' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The first bars of Avalon, as you play them' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'The theory' })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a recording step keeps a take, and a later step compares with it', async ({ page }) => {
  const errors = collectErrors(page)
  // A song stage says what to try when stuck
  await page.goto('/lessons/step?id=w1-avalon1')
  await expect(page.getByRole('heading', { name: 'If you get stuck' })).toBeVisible()
  await expect(page.getByText('I lose the pulse.')).toBeVisible()
  // No take yet: the step says how to make one; the comparison names the step with none kept
  await page.goto('/lessons/step?id=w10-record')
  await expect(page.getByRole('heading', { name: 'Your recording' })).toBeVisible()
  await expect(page.getByText(/No take yet/)).toBeVisible()
  await expect(page.getByText('Week 5, Record Avalon')).toBeVisible()
  await expect(page.getByText('No recording kept for this step yet.')).toBeVisible()
  // A take of the song, as the Rec button keeps them (opened once the app has made its database)
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('ear-training-studio')
    open.onsuccess = () => {
      const put = open.result.transaction('recordings', 'readwrite').objectStore('recordings')
        .put({ id: 'take-1', name: 'Tin Roof Blues, take 1', song: 'Tin Roof Blues', screen: 'Lead Sheet Sightreading', createdAt: Date.now(), seconds: 95, take: { segments: [] } })
      put.onsuccess = () => { open.result.close(); resolve() }
      put.onerror = () => reject(put.error)
    }
    open.onerror = () => reject(open.error)
  }))
  await page.reload()
  await page.getByRole('radio', { name: 'Keep Tin Roof Blues, take 1' }).check()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Keep Tin Roof Blues, take 1' })).toBeChecked()
  // The minor blues compares with it, and opens the Avalon step that has none kept
  await page.goto('/lessons/step?id=mblues4-record')
  await expect(page.getByRole('heading', { name: 'Compare with' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Recordings to compare with' })).toContainText('Tin Roof Blues, take 1')
  await page.goto('/lessons/step?id=w10-record')
  await page.getByRole('button', { name: 'Open that step' }).click()
  await expect(page).toHaveURL(/id=sub1-record/)
  await expect(page.getByRole('heading', { level: 1, name: 'Record Avalon' })).toBeVisible()
  expect(errors).toEqual([])
})

test('a Baroque prelude step: its voices on a grand staff, then the opener judged chord by chord', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  await fakeMidiKeyboard(page)
  await page.addInitScript(() => localStorage.setItem('eartraining:wait-mode', 'true'))
  await page.goto('/lessons/step?id=baroque1-hands1')
  await expect(page.getByRole('heading', { level: 1, name: 'Opener in C major: block chords' })).toBeVisible()
  await expect(page.getByText('Unit 11 · Week 51')).toBeVisible()
  // The theory: the opener on a grand staff, its chords with their numerals, the book it comes from
  await expect(page.getByRole('heading', { name: "Bach's opener: a ii-V-I over the tonic" })).toBeVisible()
  await expect(page.locator('.theory-staff svg').first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(/Pianist's Guide to Historic Improvisation/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page).toHaveURL(/\/sightreading\/exercises\?exercise=prelude/)
  await expect(page.locator('.readout')).toContainText('Opener in C major: block chords', { timeout: 60_000 })
  await page.getByRole('button', { name: /Scoring/ }).click()
  await expect(page.getByLabel('Check')).toHaveValue('chords')
  await expect(page.getByRole('combobox', { name: /^Left hand/ })).toHaveValue('chord')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const score = page.getByRole('status', { name: 'Score' })
  await expect(score).toContainText('Waiting for you', { timeout: 60_000 })
  /** Play a chord in a bar, once the band waits for it: the bass and the right hand's three notes together, held a moment. */
  const chord = async (bar: number, notes: number[]) => {
    await expect(page.locator('.readout')).toContainText(`Bar\u00a0${bar}\u00a0of`, { timeout: 30_000 })
    await expect(score).toContainText('Waiting for you', { timeout: 30_000 })
    await midiKeys(page, true, notes)
    await page.waitForTimeout(150)
    await midiKeys(page, false, notes)
  }
  await chord(1, [48, 67, 72, 76]) // C: C3 under G4 C5 E5
  await expect(score).toContainText('1 chords played')
  await chord(2, [48, 69, 74, 77]) // D−7/C: C3 under A4 D5 F5
  await expect(score).toContainText('2 chords played')
  // G7/B wants B in the bass: with C under it the chord is not made, and the band waits
  await chord(3, [48, 67, 74, 77])
  await page.waitForTimeout(500)
  await expect(score).toContainText('2 chords played')
  await chord(3, [47, 67, 74, 77])
  await expect(score).toContainText('3 chords played')
  expect(errors).toEqual([])
})

test('the Baroque steps fit a phone held upright', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/lessons/step?id=baroque5-prelude1')
  await expect(page.getByRole('heading', { name: 'The plan of a prelude' })).toBeVisible()
  await expect(page.locator('.theory-staff svg').first()).toBeVisible({ timeout: 30_000 })
  expect(await overflows(page)).toBe(false)
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page.locator('.readout')).toContainText("Whole prelude in C major: Bach's figure", { timeout: 60_000 })
  expect(await overflows(page)).toBe(false)
})

test('a journey to a neighbouring key: its path on the step page, its chords on the screen', async ({ page }) => {
  await page.goto('/lessons/step?id=baroque7-hands1')
  await expect(page.getByRole('heading', { level: 1, name: 'From A minor to E minor by the march in fifths: block chords' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'To a neighbouring key, by the march in fifths' })).toBeVisible()
  await expect(page.locator('.theory-staff svg').first()).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page.locator('.readout')).toContainText('From A minor to E minor', { timeout: 60_000 })
  // The march in the chords of E minor, spelled in it
  await expect(page.locator('.lead-score')).toContainText('F♯ø7', { timeout: 30_000 })
})

test('two voices: the upper voice read and judged, then two voices of your own in Free Improvisation', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = collectErrors(page)
  await fakeMidiKeyboard(page)
  await page.addInitScript(() => localStorage.setItem('eartraining:wait-mode', 'true'))
  await page.goto('/lessons/step?id=baroque10-hands1')
  await expect(page.getByRole('heading', { name: 'Two voices: a 3rd turned into a 6th' })).toBeVisible()
  await expect(page.locator('.theory-staff svg').first()).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page.locator('.readout')).toContainText('ii-V-I in D minor', { timeout: 60_000 })
  await page.getByRole('button', { name: /Scoring/ }).click()
  await expect(page.getByLabel('Check')).toHaveValue('both')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const score = page.getByRole('status', { name: 'Score' })
  await expect(score).toContainText('Waiting for you', { timeout: 60_000 })
  // D− in D minor: D3 in the bass, the 3rd D5 F5 (F5 the upper voice written)
  await midiKeys(page, true, [50, 74, 77])
  await page.waitForTimeout(150)
  await midiKeys(page, false, [50, 74, 77])
  await expect(score).toContainText('1 right')

  await page.goto('/lessons/step?id=baroque10-improvise')
  await expect(page.getByRole('heading', { name: 'Improvising two voices' })).toBeVisible()
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page).toHaveURL(/\/improvisation\/free\?exercise=prelude/)
  await expect(page.locator('.readout')).toContainText('ii-V-I in D minor', { timeout: 60_000 })
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(() => page.locator('.readout').innerText(), { timeout: 60_000 }).toMatch(/Bar/)
  for (const note of [77, 76, 74]) await tapMidiKey(page, note, 250)
  await expect.poll(() => page.locator('[class*="tone-note-"], .abcjs-note').count()).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

// Unit 11's song steps are Bach's own pieces: the first four bars of the Prelude in C major (a
// part: an exercise, not a catalogue song) open in Exercises Sightreading with the Baroque band
test('a Unit 11 song step opens a real Bach piece', async ({ page }) => {
  await page.goto('/lessons/step?id=baroque1-bach1')
  await page.getByRole('button', { name: 'Understood, start' }).click()
  await expect(page.locator('.readout')).toContainText('Prelude in C major, BWV 846 (bars 1–4)', { timeout: 60_000 })
  await expect(page).toHaveURL(/sightreading\/exercises/)
  await expect(page.locator('.lead-sheet')).toContainText('(Baroque)')
  await expect(page.locator('.abcjs-note:not(.lead-preview)')).toHaveCount(48) // 4 bars of 12 (played twice: the next time's first bar is previewed)
  const settings = page.getByRole('button', { name: 'Settings' })
  if (await settings.isVisible()) await settings.click()
  await expect(page.getByRole('combobox', { name: /^Style/ })).toHaveValue('baroque')
})
