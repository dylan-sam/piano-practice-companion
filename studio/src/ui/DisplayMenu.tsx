import { Popover } from './Popover'
import { SHEET_SCALES, setDisplay, stepSheetScale, useDisplay, useDisplayChanged } from './display'
import { updateGame, useGame } from '../game/gameState'

/**
 * The falling-notes options of a melody sightreader: the reader (sheet or falling notes, offered
 * when every note to play is known: `unavailable` says why not otherwise), and the hit effects.
 */
export interface FallingChoice {
  unavailable?: string
}

/**
 * The game readers' switches: the falling notes (`falling`, the melody sightreaders) or the
 * Runner (`runner`, Chord Sightreading), and the hit effects (the game's setting, also in Appearance).
 */
function GameOptions({ falling, runner }: { falling?: FallingChoice; runner?: boolean }) {
  const display = useDisplay()
  const game = useGame()
  const on = !!falling && display.fallingNotes && !falling.unavailable
  return (
    <>
      {falling && <button className="share-option" aria-pressed={on} disabled={!!falling.unavailable}
        onClick={() => setDisplay({ fallingNotes: !display.fallingNotes })}>
        <span className="share-name">Falling notes {on ? 'On' : 'Off'}</span>
        <span className="share-desc">{falling.unavailable ??
          'Notes fall onto a keyboard instead of the sheet: play each one as it lands. On a phone, hold it sideways.'}</span>
      </button>}
      {runner && <button className="share-option" aria-pressed={display.runner} onClick={() => setDisplay({ runner: !display.runner })}>
        <span className="share-name">Runner {display.runner ? 'On' : 'Off'}</span>
        <span className="share-desc">A game instead of the chart: run through the song and play each chord to break its crate before you reach it. On a phone, hold it sideways.</span>
      </button>}
      <button className="share-option" aria-pressed={game.settings.effects}
        onClick={() => updateGame((g) => ({ ...g, settings: { ...g.settings, effects: !g.settings.effects } }))}>
        <span className="share-name">Hit effects {game.settings.effects ? 'On' : 'Off'}</span>
        <span className="share-desc">Perfect and Good, and a burst of pixels, on each note you hit in the falling notes and the games.</span>
      </button>
    </>
  )
}

/**
 * The chart display options: the sheet size, Roman numerals, how minor is written, % for a repeated
 * bar, the sheet auto-scroller and the next chorus preview. `roman` is false where numerals would give
 * an answer away (Name the progression); `autoScroll` (with the next chorus preview) is shown where a
 * whole sheet is read (player and sightreader).
 */
export function DisplayOptions({ roman = true, autoScroll = false, falling, runner, mistakes = false }: {
  roman?: boolean; autoScroll?: boolean; falling?: FallingChoice; runner?: boolean
  mistakes?: boolean // the mistakes per bar strip is offered (Chord, Lead Sheet, Exercises and Lick Sightreading)
}) {
  const display = useDisplay()
  return (
    <>
      <div className="share-option display-size">
        <span className="share-name" id="sheet-size-label">Sheet size</span>
        <div className="stepper" role="group" aria-labelledby="sheet-size-label">
          <button aria-label="Smaller sheet" disabled={display.sheetScale <= SHEET_SCALES[0]}
            onClick={() => setDisplay({ sheetScale: stepSheetScale(display.sheetScale, -1) })}>A−</button>
          <output className="stepper-value">{display.sheetScale}%</output>
          <button aria-label="Larger sheet" disabled={display.sheetScale >= SHEET_SCALES.at(-1)!}
            onClick={() => setDisplay({ sheetScale: stepSheetScale(display.sheetScale, 1) })}>A+</button>
        </div>
        <span className="share-desc">Draw the chords and the music smaller, to see more of a song, or larger, to read from further away.</span>
      </div>
      {roman && (
        <button className="share-option" aria-pressed={display.roman} onClick={() => setDisplay({ roman: !display.roman })}>
          <span className="share-name">Roman numerals {display.roman ? 'On' : 'Off'}</span>
          <span className="share-desc">Chords as degrees of the key in force (II−7 V7 IΔ7). The band still plays in the chosen key.</span>
        </button>
      )}
      <button className="share-option" aria-pressed={display.minor === 'm'}
        onClick={() => setDisplay({ minor: display.minor === 'm' ? '-' : 'm' })}>
        <span className="share-name">Minor written {display.minor === 'm' ? 'Cm' : 'C−'}</span>
        <span className="share-desc">Switch between a dash (C−7) and m (Cm7).</span>
      </button>
      <button className="share-option" aria-pressed={display.repeatSign} onClick={() => setDisplay({ repeatSign: !display.repeatSign })}>
        <span className="share-name">Repeat sign {display.repeatSign ? 'On' : 'Off'}</span>
        <span className="share-desc">Draw a bar with the same chords as the bar before as %.</span>
      </button>
      {autoScroll && (
        <button className="share-option" aria-pressed={display.autoScroll} onClick={() => setDisplay({ autoScroll: !display.autoScroll })}>
          <span className="share-name">Sheet auto-scroller {display.autoScroll ? 'On' : 'Off'}</span>
          <span className="share-desc">While playing, scroll a long sheet so the highlighted bar stays near the middle of the screen.</span>
        </button>
      )}
      {autoScroll && (
        <button className="share-option" aria-pressed={display.nextChorus} onClick={() => setDisplay({ nextChorus: !display.nextChorus })}>
          <span className="share-name">Next chorus preview {display.nextChorus ? 'On' : 'Off'}</span>
          <span className="share-desc">With more choruses to come, the first bar of the next one is shown faded after the last bar, in its key.</span>
        </button>
      )}
      {mistakes && (
        <button className="share-option" aria-pressed={display.mistakeStrip} onClick={() => setDisplay({ mistakeStrip: !display.mistakeStrip })}>
          <span className="share-name">Mistakes per bar {display.mistakeStrip ? 'On' : 'Off'}</span>
          <span className="share-desc">A strip over the sheet shows the bars you miss most, with a button to loop them.</span>
        </button>
      )}
      {(falling || runner) && <GameOptions falling={falling} runner={runner} />}
    </>
  )
}

/**
 * The Display button of a sheet-reading screen's top bar (player, sightreader), with the display
 * options; `autoScroll` is false where no sheet is read (the sightreader's infinite line);
 * `falling` adds the falling notes and hit effects (the melody sightreaders), `runner` the Runner
 * and hit effects (Chord Sightreading), `mistakes` the mistakes per bar strip.
 */
export function DisplayMenu({ roman = true, autoScroll = true, falling, runner, mistakes = false }: {
  roman?: boolean; autoScroll?: boolean; falling?: FallingChoice; runner?: boolean; mistakes?: boolean
}) {
  const changed = useDisplayChanged(roman, autoScroll)
  return (
    <Popover id="chart-display" className="share" label="Display" title="Choose how chord charts are drawn" active={changed}>
      {() => (
        <div className="share-panel">
          <DisplayOptions roman={roman} autoScroll={autoScroll} falling={falling} runner={runner} mistakes={mistakes} />
        </div>
      )}
    </Popover>
  )
}
