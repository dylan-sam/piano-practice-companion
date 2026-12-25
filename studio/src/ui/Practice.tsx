import type { Chart } from '../music/chart'
import { newRandomKeySeed } from '../engine/keyOrder'
import { changesKeys, KEY_STEPS, RANDOM_KEYS, type PracticeSettings } from '../music/practice'
import { practiceSections } from '../music/form'
import { Popover } from './Popover'
import { useWaitMode } from '../exercises/waitMode'
import { READ_AHEAD, useReadAhead, type ReadAhead } from '../exercises/readAhead'

// Label of a loop's bar range
const barRange = ([a, b]: [number, number]) => (a === b ? `Bar ${a + 1}` : `Bars ${a + 1}–${b + 1}`)

interface PracticeProps {
  chart: Chart
  settings: PracticeSettings
  onChange: (next: PracticeSettings) => void
  onPickLoop: () => void
  waits?: 'with' | 'only' // the screen judges a MIDI keyboard: wait mode is offered (alone, on an endless line)
  endless?: boolean // an endless line that is not judged (Free Improvisation): only Speed up, a sheet at a time
}

// The Practice panel: loop, going round the keys, tempo ramp, and wait mode and adaptive tempo on the
// screens that judge. On an endless line that is not judged, only the tempo ramp, from sheet to sheet
export function Practice({ chart, settings, onChange, onPickLoop, waits, endless }: PracticeProps) {
  const [wait, setWait] = useWaitMode()
  const [ahead, setAhead] = useReadAhead()
  const offersWait = !!waits && wait
  const reads = waits === 'with' // the screens that draw the music (not the endless line of chord cards)
  const active = endless ? settings.ramp !== 0 : (waits !== 'only' && (settings.loop !== null || changesKeys(settings) || settings.ramp !== 0 || (!!waits && !!settings.adaptive))) ||
    offersWait || (reads && ahead !== 'off')
  const marks = practiceSections(chart) // the song's sections, each once (music/form.ts)
  const looped = marks.find((s) => settings.loop?.[0] === s.from && settings.loop?.[1] === s.to)

  return (
    <Popover
      id="practice"
      className="practice"
      active={active}
      label={
        <>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 6a5 5 0 0 1 9-2M13 10a5 5 0 0 1-9 2" />
            <path d="M12.5 1.5v3h-3M3.5 14.5v-3h3" />
          </svg>
          Practice
        </>
      }
    >
      {(close) => (
        <div className="practice-panel">
          {waits && <label className="practice-row practice-wait">
            <span className="label">Wait for me</span>
            <span className="check">
              <input type="checkbox" checked={wait} onChange={(e) => setWait(e.target.checked)} />
              The band stops at each note or chord until you play it on your keyboard
            </span>
          </label>}
          {reads && <label className="practice-row">
            <span className="label">Read ahead</span>
            <select className="select" aria-label="Read ahead" value={ahead} onChange={(e) => setAhead(e.target.value as ReadAhead)}>
              {READ_AHEAD.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
            <span className="practice-unit">A card covers the music you have reached, up to the next beat, two beats, the bar line or the next bar line, so your eyes must stay ahead of your hands</span>
          </label>}
          {waits !== 'only' && <>
          {!endless && <div className="practice-row">
            <span className="label">Loop</span>
            <div className="practice-loop">
              {settings.loop ? (
                <>
                  <span className="practice-value">{barRange(settings.loop)}</span>
                  <button className="chip" onClick={() => onChange({ ...settings, loop: null })}>
                    Clear
                  </button>
                </>
              ) : (
                <span className="practice-value practice-off">Whole tune</span>
              )}
              <button
                className="chip"
                onClick={() => {
                  close()
                  onPickLoop()
                }}
              >
                Choose bars
              </button>
              {marks.length > 1 && (
                <select className="select practice-section" aria-label="Section" value={looped ? String(looped.from) : ''}
                  onChange={(e) => {
                    const section = marks.find((s) => String(s.from) === e.target.value)
                    onChange({ ...settings, loop: section ? [section.from, section.to] : null })
                  }}>
                  <option value="">{looped ? 'Whole tune' : 'Choose a section'}</option>
                  {marks.map((s) => <option key={s.from} value={String(s.from)}>{`${s.name}: ${barRange([s.from, s.to]).toLowerCase()}`}</option>)}
                </select>
              )}
            </div>
          </div>}

          {!endless && <label className="practice-row">
            <span className="label">Keys</span>
            <select
              className="select"
              value={settings.randomKeys ? RANDOM_KEYS : String(settings.keyStep)}
              onChange={(e) => onChange(e.target.value === RANDOM_KEYS
                ? { ...settings, keyStep: 0, randomKeys: { seed: newRandomKeySeed() } } // a new order each time
                : { ...settings, keyStep: Number(e.target.value), randomKeys: undefined })}
            >
              {KEY_STEPS.map((k) => (
                <option key={k.step} value={String(k.step)}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>}

          <div className="practice-row">
            <span className="label" id="ramp-label">
              Speed up
            </span>
            <div className="stepper" role="group" aria-labelledby="ramp-label">
              <button aria-label="Less" disabled={settings.ramp <= 0} onClick={() => onChange({ ...settings, ramp: settings.ramp - 2 })}>
                −
              </button>
              <output className="stepper-value">+{settings.ramp}</output>
              <button aria-label="More" disabled={settings.ramp >= 20} onClick={() => onChange({ ...settings, ramp: settings.ramp + 2 })}>
                +
              </button>
              <span className="practice-unit">{endless ? 'bpm each new sheet' : 'bpm each chorus'}</span>
            </div>
          </div>
          {waits && <label className="practice-row">
            <span className="label">Adapt the tempo</span>
            <span className="check">
              <input type="checkbox" checked={!!settings.adaptive} onChange={(e) => onChange({ ...settings, adaptive: e.target.checked })} />
              After each chorus, 5% faster when you played 92% of it right or more, 5% slower under 70%
            </span>
          </label>}
          </>}
        </div>
      )}
    </Popover>
  )
}
