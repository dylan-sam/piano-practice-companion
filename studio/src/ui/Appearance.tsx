// The home screen's Appearance panel: the theme (Jazz, Watercolour, Cartoon or Sober), its light or
// dark mode, its colours (each may be changed, for that theme and mode), and the parts of the game
// shown (coins and missions, streak, achievements, hit effects).

import { Icon } from './Icon'
import { BUILT_IN, changedColours, paletteKey, shownColours, THEME_COLOURS, useTheme, type ThemeColour, type ThemeMode, type ThemeStyle } from './theme'
import { Popover } from './Popover'
import { updateGame, useGame, type GameSettings } from '../game/gameState'

const GAME_PARTS: { key: keyof GameSettings; label: string }[] = [
  { key: 'coins', label: 'Coins, daily missions and my studio' },
  { key: 'streak', label: 'Streak (days in a row)' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'effects', label: 'Hit effects (Perfect, Good) in the games' },
  { key: 'sounds', label: 'Sound effects in the games' },
]

/** The game's checkboxes: each part can be hidden. */
function GameParts() {
  const game = useGame()
  return (
    <fieldset className="appearance-game">
      <legend className="label">Game</legend>
      {GAME_PARTS.map((part) => (
        <label key={part.key} className="appearance-row appearance-check">
          <input type="checkbox" checked={game.settings[part.key]}
            onChange={(e) => updateGame((g) => ({ ...g, settings: { ...g.settings, [part.key]: e.target.checked } }))} />
          <span>{part.label}</span>
        </label>
      ))}
    </fieldset>
  )
}

const THEMES: { id: ThemeStyle; label: string; hint: string }[] = [
  { id: 'jazz', label: 'Jazz', hint: 'A 1950s-60s record sleeve: bold letters, blue, orange and mustard' },
  { id: 'watercolour', label: 'Watercolour', hint: 'A sketchbook: paper, washes of colour, handwriting' },
  { id: 'cartoon', label: 'Cartoon', hint: 'Stickers: thick outlines, bright colours, round shapes' },
  { id: 'sober', label: 'Sober', hint: 'The first design: plain cards, night blue or cream' },
]

/** The Appearance button and its panel: the theme, its light or dark mode, its colours, and the game's parts. */
export function Appearance() {
  const { theme, change } = useTheme()
  const colours = shownColours(theme)
  const changed = changedColours(theme)
  const key = paletteKey(theme.style, theme.mode)

  /** Change one colour of the theme and mode shown (kept for them only). */
  const setColour = (colour: ThemeColour, value: string) =>
    change({ ...theme, colours: { ...theme.colours, [key]: { ...changed, [colour]: value } } })

  return (
    <Popover id="appearance-panel" className="appearance" title="Appearance"
      label={<><Icon name="palette" /> Appearance</>}>
      {() => (
        <div className="appearance-panel">
          <span className="label">Theme</span>
          <div className="appearance-themes" role="radiogroup" aria-label="Theme">
            {THEMES.map((item) => (
              <button key={item.id} role="radio" aria-checked={theme.style === item.id} className={`appearance-theme appearance-theme-${item.id}`}
                onClick={() => change({ ...theme, style: item.id })}>
                <span className="appearance-swatch" aria-hidden="true"
                  style={{ background: swatch(BUILT_IN[item.id][theme.mode], theme.colours[paletteKey(item.id, theme.mode)]) }} />
                <strong>{item.label}</strong>
                <span>{item.hint}</span>
              </button>
            ))}
          </div>
          <span className="label">Mode</span>
          <div className="appearance-modes" role="radiogroup" aria-label="Mode">
            {(['light', 'dark'] as ThemeMode[]).map((mode) => (
              <button key={mode} role="radio" aria-checked={theme.mode === mode} className="chip" onClick={() => change({ ...theme, mode })}>
                {mode === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
          <details className="appearance-custom" open={Object.keys(changed).length > 0}>
            <summary>Colours of {THEMES.find((item) => item.id === theme.style)!.label} in {theme.mode} mode</summary>
            {THEME_COLOURS.map((item) => (
              <label key={item.key} className="appearance-row">
                <span>{item.label}</span>
                <input type="color" value={colours[item.key]} onChange={(e) => setColour(item.key, e.target.value)} />
              </label>
            ))}
            <button className="chip" disabled={!Object.keys(changed).length}
              onClick={() => change({ ...theme, colours: { ...theme.colours, [key]: {} } })}>Back to the theme's colours</button>
          </details>
          <GameParts />
        </div>
      )}
    </Popover>
  )
}

/** A theme's swatch: its background, accent and second accent (with the colours changed). */
const swatch = (palette: Record<ThemeColour, string>, changed: Partial<Record<ThemeColour, string>> = {}) => {
  const c = { ...palette, ...changed }
  return `conic-gradient(${c.desk} 0 50%, ${c.accent} 0 75%, ${c['accent-2']} 0)`
}
