// The app's look, kept on this device: a theme (Jazz, the default: a 1950s-60s record sleeve;
// Watercolour: a sketchbook; Cartoon: stickers; Sober: the first design), each in a light and a dark
// mode, and colours a person may change for each theme and mode. index.css holds Sober's two
// palettes (the root, and [data-mode="light"]); themes.css the others ([data-style] on the root:
// their palettes, fonts, shapes and decorations). Colours changed by the person are set inline on
// the root, with the shades the app needs worked out from them (secondary text, lines, controls...).

import { useCallback, useState } from 'react'
import { loadJson, saveJson } from '../library/storage'

export type ThemeMode = 'dark' | 'light'
export type ThemeStyle = 'jazz' | 'watercolour' | 'cartoon' | 'sober'
export const THEME_STYLES: ThemeStyle[] = ['jazz', 'watercolour', 'cartoon', 'sober']

/** The colours a person can choose, by the CSS variable they set. */
export const THEME_COLOURS = [
  { key: 'desk', label: 'Background' },
  { key: 'paper', label: 'Sheet and panels' },
  { key: 'ink', label: 'Text' },
  { key: 'accent', label: 'Accent' },
  { key: 'accent-2', label: 'Second accent' },
  { key: 'highlighter', label: 'Highlighter (the bar playing)' },
  { key: 'sub-color', label: 'Substituted chords' },
] as const
export type ThemeColour = (typeof THEME_COLOURS)[number]['key']
type Palette = Record<ThemeColour, string>

/** Each theme's colours in each mode (the same as index.css and themes.css), the start of a person's own. */
export const BUILT_IN: Record<ThemeStyle, Record<ThemeMode, Palette>> = {
  jazz: {
    light: { desk: '#efe7d6', paper: '#fffaf0', ink: '#151515', accent: '#f05a28', 'accent-2': '#1d3b8b', highlighter: '#e8b026', 'sub-color': '#1d3b8b' },
    dark: { desk: '#0f1730', paper: '#1a2547', ink: '#efe7d6', accent: '#f05a28', 'accent-2': '#e8b026', highlighter: '#7a5d14', 'sub-color': '#8fb0ff' },
  },
  watercolour: {
    light: { desk: '#f6efe2', paper: '#fffcf4', ink: '#3a352d', accent: '#c4572f', 'accent-2': '#2f5d7c', highlighter: '#ffd166', 'sub-color': '#2f6fb0' },
    dark: { desk: '#1c1d21', paper: '#26272c', ink: '#f1ece2', accent: '#e8875f', 'accent-2': '#7fb3d5', highlighter: '#6b5424', 'sub-color': '#8fb8e8' },
  },
  cartoon: {
    light: { desk: '#fff6e5', paper: '#ffffff', ink: '#111111', accent: '#2bb3a3', 'accent-2': '#ff7aa2', highlighter: '#ffb627', 'sub-color': '#6a55e8' },
    dark: { desk: '#1c1a2b', paper: '#2a2740', ink: '#fff6e5', accent: '#2bb3a3', 'accent-2': '#ff7aa2', highlighter: '#806020', 'sub-color': '#a99bff' },
  },
  sober: {
    dark: { desk: '#14161f', paper: '#1f2230', ink: '#f3ead8', accent: '#f2b544', 'accent-2': '#5ec2b7', highlighter: '#7a6230', 'sub-color': '#6fb0ff' },
    light: { desk: '#fff4e8', paper: '#ffffff', ink: '#2b2135', accent: '#ff7a59', 'accent-2': '#16a394', highlighter: '#ffd166', 'sub-color': '#1f6fd1' },
  },
}

/** The colours changed by the person, for one theme and mode ("jazz-dark"...). */
type Changed = Partial<Record<ThemeColour, string>>

export interface ThemeSettings {
  style: ThemeStyle
  mode: ThemeMode
  colours: Partial<Record<string, Changed>> // by `${style}-${mode}`
}

const KEY = 'eartraining:appearance'
const OLD_KEY = 'eartraining:theme' // before the themes: Dark mode, Light mode or custom colours on one of them
export const DEFAULT_THEME: ThemeSettings = { style: 'jazz', mode: 'dark', colours: {} }
const HEX = /^#[0-9a-f]{6}$/i

/** Whether some changed colours are valid. */
const isChanged = (value: unknown): value is Changed =>
  !!value && typeof value === 'object' &&
  Object.entries(value).every(([key, colour]) => THEME_COLOURS.some((c) => c.key === key) && typeof colour === 'string' && HEX.test(colour))

/** Whether a stored value is theme settings. */
export function isThemeSettings(value: unknown): value is ThemeSettings {
  const v = value as Partial<ThemeSettings> | null
  return !!v && THEME_STYLES.includes(v.style as ThemeStyle) && (v.mode === 'dark' || v.mode === 'light') &&
    !!v.colours && typeof v.colours === 'object' && Object.values(v.colours).every(isChanged)
}

/** The key of a theme and mode's colours. */
export const paletteKey = (style: ThemeStyle, mode: ThemeMode) => `${style}-${mode}`

/** The colours changed for the theme and mode shown. */
export const changedColours = (settings: ThemeSettings): Changed => settings.colours[paletteKey(settings.style, settings.mode)] ?? {}

/** The colours shown: the theme's own in its mode, with those the person changed. */
export const shownColours = (settings: ThemeSettings): Palette => ({ ...BUILT_IN[settings.style][settings.mode], ...changedColours(settings) })

/** A #rrggbb colour as red, green and blue (0 to 255). */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Two colours mixed: `share` of the first (0 to 1). */
export function mix(a: string, b: string, share: number): string {
  const [x, y] = [rgb(a), rgb(b)]
  return `#${x.map((c, i) => Math.round(c * share + y[i] * (1 - share)).toString(16).padStart(2, '0')).join('')}`
}

/** A colour's relative luminance (0 black to 1 white, WCAG). */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The text colour that reads on a background: near black or near white. */
export const readableOn = (hex: string) => (luminance(hex) > 0.4 ? '#14161f' : '#ffffff')

/**
 * The CSS variables of colours changed by the person: the colours shown, and the shades worked
 * out from them. Nothing when nothing was changed (the theme's own shades, from the stylesheet).
 */
export function customVariables(settings: ThemeSettings): Record<string, string> {
  if (!Object.keys(changedColours(settings)).length) return {}
  const c = shownColours(settings)
  return {
    '--desk': c.desk,
    '--paper': c.paper,
    '--paper-edge': mix(c.ink, c.paper, 0.14),
    '--ink': c.ink,
    '--ink-2': mix(c.ink, c.paper, 0.82),
    '--muted': mix(c.ink, c.paper, 0.6),
    '--line': mix(c.ink, c.paper, 0.18),
    '--control': mix(c.ink, c.paper, 0.06),
    '--on-ink': c.paper,
    '--accent': c.accent,
    '--accent-2': c['accent-2'],
    '--on-accent': readableOn(c.accent),
    '--note-playing': c.accent,
    '--highlighter': c.highlighter,
    '--highlighter-blend': settings.mode === 'light' ? 'multiply' : 'normal',
    '--sub-color': c['sub-color'],
  }
}

/** The variables set inline, so other settings can take them away. */
const CUSTOM_VARIABLES = Object.keys(customVariables({ ...DEFAULT_THEME, colours: { 'jazz-dark': { ink: '#000000' } } }))

/** Show a theme: the root's theme and mode, the colours changed, and the browser's bar colour. */
export function applyTheme(settings: ThemeSettings, root: HTMLElement = document.documentElement): void {
  root.dataset.style = settings.style
  root.dataset.mode = settings.mode
  for (const name of CUSTOM_VARIABLES) root.style.removeProperty(name)
  for (const [name, value] of Object.entries(customVariables(settings))) root.style.setProperty(name, value)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', shownColours(settings).desk)
}

/**
 * The settings from before the themes: their mode, and custom colours kept as Sober's (the first
 * design, which they were made on); without custom colours, Jazz in the same mode.
 */
export function fromOldSettings(old: unknown): ThemeSettings | null {
  const v = old as { id?: string; base?: string; colours?: unknown } | null
  if (!v || (v.id !== 'dark' && v.id !== 'light' && v.id !== 'custom')) return null
  if (v.id !== 'custom') return { ...DEFAULT_THEME, mode: v.id }
  const mode: ThemeMode = v.base === 'light' ? 'light' : 'dark'
  return { style: 'sober', mode, colours: isChanged(v.colours) ? { [paletteKey('sober', mode)]: v.colours } : {} }
}

/** The theme kept on this device (Jazz in dark mode when none). */
export function storedTheme(): ThemeSettings {
  const stored = loadJson<ThemeSettings | null>(KEY, null, isThemeSettings)
  return stored ?? fromOldSettings(loadJson<unknown>(OLD_KEY, null, () => true)) ?? DEFAULT_THEME
}

/** The theme, and a way to change it (shown at once and kept). */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeSettings>(storedTheme)
  /** Show and keep a theme. */
  const change = useCallback((next: ThemeSettings) => {
    setTheme(next)
    saveJson(KEY, next)
    applyTheme(next)
  }, [])
  return { theme, change }
}
