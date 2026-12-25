import { describe, expect, test } from 'vitest'
import {
  BUILT_IN, customVariables, DEFAULT_THEME, fromOldSettings, isThemeSettings, luminance, mix, paletteKey, readableOn,
  shownColours, THEME_STYLES,
} from '../src/ui/theme'

describe('themes', () => {
  test('Jazz in dark mode is the default; stored settings are checked', () => {
    expect(DEFAULT_THEME).toEqual({ style: 'jazz', mode: 'dark', colours: {} })
    expect(THEME_STYLES).toEqual(['jazz', 'watercolour', 'cartoon', 'sober'])
    expect(isThemeSettings({ style: 'watercolour', mode: 'light', colours: { 'watercolour-light': { accent: '#123456' } } })).toBe(true)
    expect(isThemeSettings({ style: 'cartoon', mode: 'light', colours: { 'cartoon-light': { accent: 'red' } } })).toBe(false)
    expect(isThemeSettings({ style: 'neon', mode: 'dark', colours: {} })).toBe(false)
    expect(isThemeSettings({ style: 'jazz', mode: 'dim', colours: {} })).toBe(false)
    expect(isThemeSettings({ id: 'dark', base: 'dark', colours: {} })).toBe(false)
  })

  test('every theme has a light and a dark palette with readable text', () => {
    for (const style of THEME_STYLES) {
      for (const mode of ['light', 'dark'] as const) {
        const p = BUILT_IN[style][mode]
        const [ink, paper] = [luminance(p.ink), luminance(p.paper)]
        // WCAG contrast ratio of the text on its page: at least 7 to 1
        expect((Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05)).toBeGreaterThan(7)
        expect(mode === 'light' ? paper > ink : paper < ink).toBe(true)
      }
    }
  })

  test('colours mixed, and a text colour that reads on a background', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(luminance('#ffffff')).toBeCloseTo(1)
    expect(readableOn('#ffd166')).toBe('#14161f')
    expect(readableOn('#1f2230')).toBe('#ffffff')
  })

  test("nothing changed: no inline colours, the theme's own stylesheet shows", () => {
    expect(customVariables(DEFAULT_THEME)).toEqual({})
    expect(shownColours({ style: 'cartoon', mode: 'light', colours: {} })).toEqual(BUILT_IN.cartoon.light)
  })

  test('colours changed are kept per theme and mode, the others worked out from them', () => {
    const settings = { style: 'watercolour' as const, mode: 'light' as const, colours: {
      [paletteKey('watercolour', 'light')]: { accent: '#222222', paper: '#ffffff', ink: '#000000' },
      [paletteKey('jazz', 'dark')]: { accent: '#00ff00' },
    } }
    const vars = customVariables(settings)
    expect(vars['--accent']).toBe('#222222')
    expect(vars['--on-accent']).toBe('#ffffff')
    expect(vars['--desk']).toBe(BUILT_IN.watercolour.light.desk)
    expect(vars['--muted']).toBe(mix('#000000', '#ffffff', 0.6))
    expect(vars['--highlighter-blend']).toBe('multiply')
    // The same settings in Watercolour's dark mode: nothing changed there
    expect(customVariables({ ...settings, mode: 'dark' })).toEqual({})
    expect(customVariables({ ...settings, style: 'jazz', mode: 'dark' })['--accent']).toBe('#00ff00')
  })

  test('settings from before the themes: custom colours become Sober, the rest Jazz in the same mode', () => {
    expect(fromOldSettings({ id: 'light', base: 'light', colours: {} })).toEqual({ style: 'jazz', mode: 'light', colours: {} })
    expect(fromOldSettings({ id: 'custom', base: 'dark', colours: { accent: '#123456' } }))
      .toEqual({ style: 'sober', mode: 'dark', colours: { 'sober-dark': { accent: '#123456' } } })
    expect(fromOldSettings(null)).toBeNull()
    expect(fromOldSettings({ id: 'neon' })).toBeNull()
  })
})
