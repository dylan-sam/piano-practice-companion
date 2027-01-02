// The colours of the falling notes: a clean dark stage, bright rounded notes and an ivory
// keyboard, with a palette for each theme of the app (ui/theme.ts sets data-style on the page):
// the right hand in a warm colour, the left in a cool one, a hit in green. The stage stays dark in
// light mode too, so the notes always stand out. Read again when the theme changes.

import { useEffect, useRef } from 'react'
import type { ThemeStyle } from '../../ui/theme'

/** The colours a frame is drawn with, as canvas colours. */
export interface StageColors {
  stage: string // the background the notes fall on
  lane: string // the lanes at each C and the bars' lines, faint
  white: string // the white keys
  whiteShade: string // the foot of a white key, a little darker
  black: string // the black keys
  blackShine: string // the top edge of a black key, a little lighter
  right: string // the right hand's notes
  left: string // the left hand's notes
  hit: string // a note played right
  missed: string // a note gone by without being played
  wrong: string // a key played wrong
  line: string // the hit line above the keyboard
  label: string // the note names on the notes
  keyLabel: string // the C names on the keyboard
  text: string // the grades and the combo over the stage
  font: string // the app's font
}

type Palette = Pick<StageColors, 'stage' | 'lane' | 'right' | 'left' | 'hit' | 'line'>

/** Each theme's stage: night blue with amber and violet, as in the first design, then the others' colours. */
const PALETTES: Record<ThemeStyle, Palette> = {
  sober: { stage: '#15162a', lane: '#24264a', right: '#f2b544', left: '#a78bfa', hit: '#5ee0a0', line: '#a78bfa' },
  jazz: { stage: '#111a33', lane: '#1f2b4d', right: '#f5b942', left: '#5fb4ff', hit: '#5ee0a0', line: '#f05a28' },
  watercolour: { stage: '#1e2230', lane: '#2d3245', right: '#eb9a74', left: '#89b6d9', hit: '#9fd08c', line: '#eb9a74' },
  cartoon: { stage: '#1b1740', lane: '#2b2660', right: '#ffd23f', left: '#ff7aa2', hit: '#4fe3c1', line: '#ff7aa2' },
}

/** The stage's colours for the page's theme (the first design when the theme is unknown). */
export function readStageColors(root: HTMLElement = document.documentElement): StageColors {
  const palette = PALETTES[root.dataset.style as ThemeStyle] ?? PALETTES.sober
  const font = getComputedStyle(root).getPropertyValue('--sans').trim() || 'system-ui, sans-serif'
  return {
    ...palette,
    white: '#f6f2e9',
    whiteShade: '#dcd5c6',
    black: '#1a1b22',
    blackShine: '#3a3c48',
    missed: '#4b4e6b',
    wrong: '#ff6b6b',
    label: palette.stage,
    keyLabel: '#5f5a50',
    text: '#ffffff',
    font,
  }
}

/** The stage's colours, kept in a ref and read again when the theme or the mode changes. */
export function useStageColors() {
  const colors = useRef<StageColors | null>(null)
  useEffect(() => {
    const read = () => { colors.current = readStageColors() }
    read()
    // ui/theme.ts changes the page's attributes (style, mode)
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-style', 'data-mode'] })
    return () => observer.disconnect()
  }, [])
  return colors
}
