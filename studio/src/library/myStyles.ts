// Styles made in the Pattern Creator and saved by the user, kept in this browser. Every screen's
// style menu offers them (savedStyleChoices), and getStyle finds them (findSavedStyles, set when
// the app starts).

import { findSavedStylesWith } from '../styles'
import { labId, normalizeLab, styleFromLab, type LabStyle } from '../styles/lab'
import type { StyleDefinition } from '../styles/types'

const KEY = 'openstand:my-styles'

// The id of a saved style
export const myStyleId = (lab: LabStyle) => `my:${labId(lab)}`

// Load the saved styles (none when storage is empty or unreadable)
export function loadMyStyles(): LabStyle[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown[]
    return saved.map(normalizeLab).filter((s): s is LabStyle => s !== null)
  } catch {
    return []
  }
}

// Save the styles and return them
function store(styles: LabStyle[]): LabStyle[] {
  localStorage.setItem(KEY, JSON.stringify(styles))
  return styles
}

// A style with the same name replaces the saved one
export function saveMyStyle(styles: LabStyle[], lab: LabStyle): LabStyle[] {
  const id = myStyleId(lab)
  return store([...styles.filter((s) => myStyleId(s) !== id), lab].sort((a, b) => a.name.localeCompare(b.name)))
}

// Remove a saved style
export function removeMyStyle(styles: LabStyle[], id: string): LabStyle[] {
  return store(styles.filter((s) => myStyleId(s) !== id))
}

// The saved styles read last, and the text they were read from (read again only when it changes)
let cached: { text: string | null; styles: LabStyle[] } = { text: null, styles: [] }

/** The saved styles, read again only when they changed. */
function savedStyles(): LabStyle[] {
  const text = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)
  if (text !== cached.text) cached = { text, styles: loadMyStyles() }
  return cached.styles
}

/** A saved style as the band plays it, by its id ("my:..."). */
function savedStyle(id: string): StyleDefinition | undefined {
  if (!id.startsWith('my:')) return undefined
  const saved = savedStyles().find((style) => myStyleId(style) === id)
  return saved ? { ...styleFromLab(saved), id } : undefined
}

/** The saved styles as the style menus list them. */
export function savedStyleChoices(): { id: string; name: string }[] {
  return savedStyles().map((style) => ({ id: myStyleId(style), name: style.name }))
}

/** Let getStyle find the saved styles (called once, when the app starts). */
export function findSavedStyles(): void {
  findSavedStylesWith(savedStyle)
}
