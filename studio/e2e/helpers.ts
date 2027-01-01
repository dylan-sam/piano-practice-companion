// Shared steps of the browser tests.

import { expect, type Page } from '@playwright/test'

/** Collect the page's errors (uncaught exceptions and console errors), to check none happened. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`) })
  return errors
}

/** Whether the page is wider than the window (a horizontal scroll bar on a phone). */
export const overflows = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)

/**
 * The controls no scrolling can bring into view, as "label in .class": walking up from each
 * button, link or field, a parent that hides its overflow (and does not scroll) while the control,
 * or the scroll area holding it, lies below that parent's bottom edge.
 */
export const cutOff = (page: Page) => page.evaluate(() => {
  const out: string[] = []
  const pageHides = [document.documentElement, document.body].some((node) => /(hidden|clip)/.test(getComputedStyle(node).overflowY))
  for (const control of document.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [role="button"], [role="radio"], [role="tab"]')) {
    if (control.closest('[aria-hidden="true"], [inert]') || getComputedStyle(control).visibility === 'hidden') continue
    let rect = control.getBoundingClientRect()
    if (rect.width < 4 || rect.height < 4) continue
    let culprit = ''
    for (let node = control.parentElement; node && node !== document.documentElement && !culprit; node = node.parentElement) {
      const style = getComputedStyle(node)
      const box = node.getBoundingClientRect()
      if (/(auto|scroll)/.test(style.overflowY)) rect = box // reachable by scrolling it: now it must show
      else if (/(hidden|clip)/.test(style.overflowY) && box.height > 0 && rect.top >= box.bottom - 2) culprit = node.className || node.tagName
    }
    if (!culprit && pageHides && rect.top >= innerHeight - 2) culprit = 'the page'
    if (culprit) out.push(`${(control.getAttribute('aria-label') || control.textContent || control.tagName).trim().slice(0, 30)} in .${String(culprit).split(' ')[0]}`)
  }
  return out
})

/**
 * A fake MIDI keyboard, set up before the page loads: Web MIDI with one input, "Test keys". With
 * `pluggedIn: false` the keyboard is missing until plugInMidiKeyboard, as one plugged in later.
 */
export async function fakeMidiKeyboard(page: Page, { pluggedIn = true } = {}): Promise<void> {
  await page.addInitScript((pluggedIn) => {
    type Listener = (event: { data: Uint8Array }) => void
    const listeners = new Set<Listener>()
    const stateListeners = new Set<() => void>()
    const input = {
      name: 'Test keys', state: 'connected',
      addEventListener: (_type: string, listener: Listener) => listeners.add(listener),
      removeEventListener: (_type: string, listener: Listener) => listeners.delete(listener),
    }
    const inputs = new Map(pluggedIn ? [['1', input]] : [])
    const access = {
      inputs,
      addEventListener: (_type: string, listener: () => void) => stateListeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => stateListeners.delete(listener),
    }
    Object.assign(window, {
      testMidi: (bytes: number[]) => listeners.forEach((listener) => listener({ data: new Uint8Array(bytes) })),
      testPlugIn: () => { inputs.set('1', input); stateListeners.forEach((listener) => listener()) },
    })
    Object.assign(navigator, { requestMIDIAccess: async () => access })
  }, pluggedIn)
}

type TestMidi = { testMidi: (bytes: number[]) => void; testPlugIn: () => void }

/** Press (on) or release keys of the fake MIDI keyboard together. */
export const midiKeys = (page: Page, on: boolean, notes: number[]) => page.evaluate(([on, notes]) => {
  for (const note of notes as number[]) (window as unknown as TestMidi).testMidi([on ? 0x90 : 0x80, note, on ? 90 : 0])
}, [on, notes] as const)

/** Press a key of the fake MIDI keyboard, hold it a moment and release it. */
export async function tapMidiKey(page: Page, note: number, holdMs = 100): Promise<void> {
  await midiKeys(page, true, [note])
  await page.waitForTimeout(holdMs)
  await midiKeys(page, false, [note])
}

/** Plug in the fake MIDI keyboard set up with `pluggedIn: false`. */
export const plugInMidiKeyboard = (page: Page) => page.evaluate(() => (window as unknown as TestMidi).testPlugIn())

/** The text of the bottom bar's readout ("Bar 3 of 12", "Count-in"...), with plain spaces. */
export const readout = async (page: Page) => (await page.locator('.readout').innerText()).replace(/ /g, ' ')

/** The bar number shown in the readout, or null (count-in, stopped). */
export async function barNumber(page: Page): Promise<number | null> {
  const match = /Bar (\d+)/.exec(await readout(page))
  return match ? Number(match[1]) : null
}

/** Wait until the readout shows a bar being played. */
export async function waitForBar(page: Page): Promise<number> {
  await expect.poll(() => barNumber(page), { timeout: 60_000 }).not.toBeNull()
  return (await barNumber(page))!
}

/** Set the tempo slider of the bottom bar (React listens to the input event). */
export async function setTempo(page: Page, bpm: number): Promise<void> {
  await page.locator('.control-tempo input[type=range]').evaluate((input: HTMLInputElement, value) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    set.call(input, String(value))
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, bpm)
}

/** Press Play (in the bottom bar) once the sounds are loaded. */
export async function play(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Play', exact: true })
  await expect(button).toBeEnabled({ timeout: 60_000 })
  await button.click()
}

/** The library menu, unfolded first where a narrower screen folds it. */
export async function libraryMenu(page: Page) {
  const toggle = page.locator('.library-menu-toggle')
  if (await toggle.isVisible() && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  return page.locator('.library-menu')
}

/** Make a playlist with the library menu's +: it is then shown. */
export async function makePlaylist(page: Page, name: string): Promise<void> {
  const menu = await libraryMenu(page)
  await menu.getByRole('button', { name: 'New playlist' }).click()
  await menu.getByRole('textbox', { name: 'New playlist name' }).fill(name)
  await menu.getByRole('button', { name: 'Create' }).click()
}

/** A list of the library menu, by its exact name. */
export const menuList = (page: Page, name: string) =>
  page.locator('.library-menu-button').filter({ has: page.locator('.library-menu-label').getByText(name, { exact: true }) })

/** The name of the list the library shows. */
export const shownList = (page: Page) => page.locator('.library-menu-button[aria-current="true"] .library-menu-label')
