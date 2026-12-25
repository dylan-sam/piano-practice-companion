// Chord and Lead Sheet Sightreading: the strip of mistakes per bar over the sheet, and what the model of skills learns

import { expect, test } from '@playwright/test'
import { barNumber, fakeMidiKeyboard, midiKeys, play, setTempo, tapMidiKey } from './helpers'

// The mistakes per bar: chords left unplayed turn their bars red in the strip over the sheet, its
// button loops the hardest bars, and Display > Mistakes per bar hides it
test('the mistake strip shows the bars missed and loops the hardest ones', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  const strip = page.getByRole('group', { name: 'Mistakes per bar' })
  await expect(strip).toContainText('none yet')
  await setTempo(page, 300)
  await play(page)
  const loop = strip.getByRole('button', { name: /Loop the hardest bars/ })
  await expect(loop).toBeVisible({ timeout: 30_000 })
  await expect(strip.locator('.mistake-cell[data-missed="true"]').first()).toBeVisible()
  const bars = /\(bars? ([\d–]+)\)/.exec((await loop.textContent()) ?? '')![1]
  await loop.click()
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await expect(page.locator('.practice-loop')).toContainText(bars.replace('–', '-').split('-')[0])
  await page.keyboard.press('Escape')
  // Hidden from the Display menu
  await page.getByRole('button', { name: 'Display' }).click()
  await page.getByRole('button', { name: /Mistakes per bar On/ }).click()
  await expect(strip).toHaveCount(0)
})

// Lead Sheet Sightreading counts what Scoring checks: here the melody, its notes left unplayed
test('Lead Sheet Sightreading counts the melody notes missed in the strip', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/lead-sheets')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  const strip = page.getByRole('group', { name: 'Mistakes per bar' })
  await expect(strip).toContainText('none yet', { timeout: 60_000 })
  await setTempo(page, 300)
  await play(page)
  await expect(strip.getByRole('button', { name: /Loop the hardest bars/ })).toBeVisible({ timeout: 40_000 })
  // The notes missed taught the model of skills (game/skills.ts)
  const learned = await page.evaluate(() => JSON.parse(localStorage.getItem('eartraining:skill-model') ?? 'null'))
  expect(learned.weights['n:always'][1]).toBeGreaterThan(0)
})

// Lick Sightreading has the strip too over a song, not on an infinite line
test('Lick Sightreading shows the mistakes per bar over a song', async ({ page }) => {
  await page.goto('/sightreading/licks')
  await page.locator('.library-list .tune-title').first().click({ timeout: 30_000 })
  await expect(page.getByRole('group', { name: 'Mistakes per bar' })).toContainText('none yet', { timeout: 60_000 })
  await page.getByRole('button', { name: 'Infinite progressions' }).click()
  await expect(page.getByRole('group', { name: 'Mistakes per bar' })).toHaveCount(0)
})

// Random song in Lead Sheet Sightreading can train a progression: a lead sheet holding it
test('Lead Sheet Sightreading draws a random song holding the progression chosen', async ({ page }) => {
  await page.goto('/sightreading/lead-sheets')
  await page.getByRole('button', { name: 'Random song' }).click()
  const train = page.getByRole('combobox', { name: 'Train a progression (optional)' })
  await expect(train.locator('option').nth(1)).toBeAttached({ timeout: 60_000 })
  const iiVI = await train.locator('option', { hasText: /^ii – V – I \(/ }).getAttribute('value')
  await train.selectOption(iiVI!)
  await page.getByRole('button', { name: 'Choose random song' }).click()
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
})

// Practice > Adapt the tempo: a chorus with nothing played right ends 5% slower (300 -> 285 bpm)
test('Adapt the tempo slows the band down after a chorus played badly', async ({ page }) => {
  test.setTimeout(150_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  await setTempo(page, 300)
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByRole('checkbox', { name: /After each chorus, 5% faster/ }).check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'More choruses' }).click() // a second chorus to reach
  await play(page)
  const tempo = page.locator('.control-tempo input[type=range]')
  await expect(tempo).toHaveValue('300')
  await expect(tempo).toHaveValue('285', { timeout: 60_000 })
})

// Play from the beginning while the band is well into the song: the notes missed before turn back
// to black, and the clock of the song replaced does not mark the new play-through's notes missed
test('Play from the beginning clears the notes missed', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/lead-sheets')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  await setTempo(page, 300)
  await play(page)
  const missed = page.locator('.lead-note-missed')
  await expect.poll(() => barNumber(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(6)
  expect(await missed.count()).toBeGreaterThan(3)
  await page.getByRole('button', { name: 'Play from the beginning' }).click()
  await page.waitForTimeout(400)
  expect(await missed.count()).toBeLessThanOrEqual(2)
})

// With a chorus to come (here the key goes up a fourth each chorus) the first bar of the next
// chorus is written faded after the last bar, in its key; a single chorus has none
test('the next chorus\'s first bar is previewed after the last bar', async ({ page }) => {
  await page.goto('/sightreading/exercises?song=Mixolydian scale over C7')
  await expect(page.locator('.abcjs-note').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.lead-preview')).toHaveCount(0)
  const settings = page.getByRole('button', { name: 'Settings' })
  if (await settings.isVisible()) await settings.click()
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByRole('combobox').filter({ has: page.locator('option', { hasText: 'Stay in the written key' }) })
    .selectOption({ label: 'Up a fourth each chorus (all 12 keys)' })
  await expect(page.locator('.lead-preview.abcjs-note').first()).toBeVisible()
  await expect(page.locator('.lead-preview.abcjs-key-signature')).toHaveCount(1)
})

// Free Improvisation over a lesson song with a scale map: Lesson scales only is on, can be
// turned off, and the choice is kept; a song with no suggestions has no such check
test('Free Improvisation offers Lesson scales only where scales are suggested', async ({ page }) => {
  await page.goto('/improvisation/free?song=Avalon')
  const check = page.getByRole('checkbox', { name: /Lesson scales only/ })
  await expect(check).toBeChecked({ timeout: 60_000 })
  await check.uncheck()
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /Lesson scales only/ })).not.toBeChecked({ timeout: 60_000 })
  await page.goto('/improvisation/free?song=A Foggy Day')
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('checkbox', { name: /Lesson scales only/ })).toHaveCount(0)
})

// Free Improvisation's Practice: a song loops its bars, goes round the keys and speeds up; an
// infinite line only speeds up, sheet to sheet
test('Free Improvisation has a Practice menu, without loop or keys on an infinite line', async ({ page }) => {
  await page.goto('/improvisation/free?song=Avalon')
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Practice' }).click()
  const panel = page.locator('.practice-panel')
  await expect(panel.getByRole('button', { name: 'Choose bars' })).toBeVisible()
  await expect(panel.locator('.practice-row', { hasText: 'Keys' })).toBeVisible()
  await expect(panel.getByText('bpm each chorus')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Infinite progressions' }).click()
  await page.getByRole('button', { name: 'New infinite line' }).click({ timeout: 60_000 })
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Practice' }).click()
  await expect(panel.getByText('bpm each new sheet')).toBeVisible()
  await expect(panel.locator('.practice-row', { hasText: 'Keys' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Choose bars' })).toHaveCount(0)
})

// Free Improvisation writes the keys as they are played: the bars of a line keep their width
// while notes are written into them
test('Free Improvisation keeps the bar widths while notes are written', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/improvisation/free?song=Avalon')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  const barLines = () => page.locator('.abcjs-staff-wrapper').first().locator('.abcjs-bar')
    .evaluateAll((bars) => bars.map((bar) => Math.round(bar.getBoundingClientRect().left)))
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  const before = await barLines()
  await setTempo(page, 200)
  await play(page)
  await expect.poll(() => barNumber(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(1)
  for (const note of [60, 62, 64, 65, 67, 69, 71, 72, 74, 76]) await tapMidiKey(page, note, 60)
  await expect(page.locator('.tone-note-chord, .tone-note-color, .tone-note-approach, .tone-note-outside').first()).toBeVisible()
  const after = await barLines()
  expect(after.length).toBe(before.length)
  after.forEach((x, i) => expect(Math.abs(x - before[i]), `bar line ${i + 1}`).toBeLessThanOrEqual(3))
})

// Only the right hand's melody is written: a bass played low down by the left hand is not
test('Free Improvisation writes the melody, not the left hand\'s bass', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/improvisation/free?song=Avalon')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  await setTempo(page, 160)
  await play(page)
  await expect.poll(() => barNumber(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(1)
  const written = () => page.locator('.tone-note-chord, .tone-note-color, .tone-note-approach, .tone-note-outside').count()
  for (const bass of [38, 31, 36]) await tapMidiKey(page, bass, 200) // the left hand: D2, G1, C2
  await page.waitForTimeout(500)
  expect(await written()).toBe(0)
  for (const melody of [74, 76, 77]) await tapMidiKey(page, melody, 200) // the right hand
  await expect.poll(written).toBeGreaterThanOrEqual(3) // a note across a bar line is drawn in two tied pieces
})

// The chord chart of the Chord Player previews the next chorus's first bar too (Display > Next
// chorus preview, on by default)
test('the Chord Player previews the next chorus\'s first bar', async ({ page }) => {
  await page.goto('/play-along/chords')
  await expect(page.locator('.bar').first()).toBeVisible({ timeout: 60_000 })
  // Several choruses by default: the next one's first bar is shown after the last
  await expect(page.locator('.bar-preview')).toHaveCount(1)
  const settings = page.getByRole('button', { name: 'Settings' })
  if (await settings.isVisible()) await settings.click()
  await page.getByRole('button', { name: /^Display/ }).click()
  await page.getByRole('button', { name: /Next chorus preview On/ }).click()
  await expect(page.locator('.bar-preview')).toHaveCount(0)
})

// A key written on the sheet redraws it: the colours of the notes already written never flash off
// for a frame (watched on every animation frame)
test('Free Improvisation keeps the notes coloured while new ones are written', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/improvisation/free?song=Avalon')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await expect(page.locator('.abcjs-staff').first()).toBeVisible({ timeout: 60_000 })
  await setTempo(page, 160)
  await play(page)
  await expect.poll(() => barNumber(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(1)
  await page.evaluate(() => {
    const w = window as unknown as { uncoloured: number }
    w.uncoloured = 0
    const look = () => {
      const notes = [...document.querySelectorAll('.lead-sheet .abcjs-note')]
      const bare = notes.filter((note) => ![...note.classList].some((name) => name.startsWith('tone-note-'))).length
      w.uncoloured = Math.max(w.uncoloured, bare)
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  })
  for (const note of [60, 64, 67, 72, 71, 69, 67, 65, 64, 62]) await tapMidiKey(page, note, 80)
  await expect(page.locator('.tone-note-chord, .tone-note-color').first()).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { uncoloured: number }).uncoloured)).toBe(0)
})

test('Chord Sightreading teaches the model what is hard and what was played instead (game/skills.ts)', async ({ page }) => {
  test.setTimeout(120_000)
  await fakeMidiKeyboard(page)
  await page.goto('/sightreading/chords')
  await page.getByRole('button', { name: /Connect/ }).first().click()
  await expect(page.getByRole('button', { name: 'Test keys' })).toBeVisible()
  await page.locator('.library-list .tune-title').first().click()
  await setTempo(page, 300)
  await play(page)
  // The same C major seventh pressed again and again, whatever the chord: wrong on most of them
  const model = () => page.evaluate(() => JSON.parse(localStorage.getItem('eartraining:skill-model') ?? 'null'))
  for (let i = 0; i < 40 && !((await model())?.seen >= 6); i++) {
    await midiKeys(page, true, [60, 64, 67, 71])
    await page.waitForTimeout(150)
    await midiKeys(page, false, [60, 64, 67, 71])
    await page.waitForTimeout(150)
  }
  const learned = await model()
  expect(learned.seen).toBeGreaterThanOrEqual(6)
  expect(learned.weights['c:always'][1]).toBeGreaterThanOrEqual(6)
  // Missed chords were compared with the keys held for them
  expect(Object.values(learned.slips as Record<string, [number, number]>).some(([count]) => count > 0)).toBe(true)
})
