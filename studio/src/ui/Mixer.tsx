import { useEffect, useRef, useState } from 'react'
import { STRIPS, SYNC_RANGE, type Strip } from '../audio/useMixer'
import { Popover } from './Popover'
import { DelayCheck } from './DelayCheck'
import { MELODY_INSTRUMENTS, type MelodyInstrument } from '../audio/melodyInstrument'

interface MixerProps {
  labels: Record<Strip, string>
  volumes: Record<Strip, number>
  muted: Record<Strip, boolean>
  defaults?: Record<Strip, boolean> // the screen's own mutes: the Mixer button is lit when they are changed
  onVolume: (strip: Strip, volume: number) => void
  onMute: (strip: Strip) => void
  master: number
  masterMuted: boolean
  onMaster: (volume: number) => void
  onMasterMute: () => void
  sync: number // the output's extra delay in milliseconds (Bluetooth speakers or headphones)
  onSync: (ms: number) => void
  playClicks?: (count: number, interval: number) => Promise<number[]> // the delay check's clicks
  level: () => { peak: number; rms: number } // output level in dBFS
  melodyInstrument?: MelodyInstrument // the instrument the melody is played on
  onMelodyInstrument?: (id: MelodyInstrument) => void // choose another (the Melody strip's name is a menu)
}

/**
 * The name over the Melody strip, drawn as a button: it opens the menu of the melody's
 * instruments, the one chosen ticked. It is the browser's own menu (a select laid over the name),
 * so it opens whole wherever the mixer is, even in a scrolling panel, and as the system's picker
 * on a phone.
 */
function MelodyMenu({ label, instrument, onChoose }: { label: string; instrument: MelodyInstrument; onChoose: (id: MelodyInstrument) => void }) {
  return (
    <label className="label melody-menu">
      <span className="melody-menu-name">{label} <span aria-hidden="true">▾</span></span>
      <select aria-label={`${label} instrument`} value={instrument} onChange={(event) => onChoose(event.target.value as MelodyInstrument)}>
        {MELODY_INSTRUMENTS.map((item) => <option key={item.id} value={item.id}>{item.id === instrument ? `✓ ${item.name}` : item.name}</option>)}
      </select>
    </label>
  )
}

/**
 * Mix the band's parts and your MIDI keyboard (the same strips on every screen, some muted at first
 * by the screen), the master volume and the Sync. The melody's instrument is chosen from its name.
 */
export function Mixer({ labels, volumes, muted, defaults, onVolume, onMute, master, masterMuted, onMaster, onMasterMute,
  sync, onSync, playClicks, level, melodyInstrument, onMelodyInstrument }: MixerProps) {
  return (
    <Popover
      id="mixer"
      className="band"
      active={STRIPS.some((strip) => muted[strip] !== (defaults?.[strip] ?? false)) || masterMuted || sync !== 0}
      label={
        <>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 2v12M8 2v12M13 2v12" />
            <path d="M1.5 10h3M6.5 5h3M11.5 8h3" strokeWidth="2.4" />
          </svg>
          Mixer
        </>
      }
    >
      {() => (
        <div className="mixer" aria-label="Mixer">
          {STRIPS.map((part) => (
            <div key={part} className={`strip${muted[part] ? ' strip-muted' : ''}`}>
              {part === 'melody' && melodyInstrument && onMelodyInstrument
                ? <MelodyMenu label={labels[part]} instrument={melodyInstrument} onChoose={onMelodyInstrument} />
                : <span className="label">{labels[part]}</span>}
              <input
                className="fader"
                type="range"
                min={0}
                max={127}
                value={volumes[part]}
                aria-label={`${labels[part]} volume`}
                onChange={(e) => onVolume(part, Number(e.target.value))}
              />
              <span className="strip-value">{volumes[part]}</span>
              <button className="mute" aria-pressed={muted[part]} onClick={() => onMute(part)}>
                Mute
              </button>
            </div>
          ))}
          <span className="mixer-divider" aria-hidden="true" />
          <div className={`strip strip-master${masterMuted ? ' strip-muted' : ''}`}>
            <span className="label">Master</span>
            <div className="master-controls">
              <input
                className="fader"
                type="range"
                min={0}
                max={127}
                value={master}
                aria-label="Master volume"
                onChange={(e) => onMaster(Number(e.target.value))}
              />
              <Meter level={level} />
            </div>
            <span className="strip-value">{master}</span>
            <button className="mute" aria-pressed={masterMuted} onClick={onMasterMute}>
              Mute
            </button>
          </div>
          {/* Speakers or headphones that are late (Bluetooth): the highlight and the judging wait for them */}
          <div className="mixer-sync">
            <div className="mixer-sync-row">
              <label className="label" htmlFor="mixer-sync">Sync</label>
              <SyncField sync={sync} onSync={onSync} />
              <button className="mute" disabled={sync === 0} onClick={() => onSync(0)}>Reset</button>
            </div>
            <p className="mixer-sync-help">If the band sounds late through Bluetooth speakers or headphones, write how late
              ({-SYNC_RANGE} to +{SYNC_RANGE} ms){playClicks ? ', or let Delay check measure it' : ''}: the highlight and the
              judging of your notes then wait for what you hear.</p>
            {playClicks && <DelayCheck playClicks={playClicks} onSync={onSync} />}
          </div>
        </div>
      )}
    </Popover>
  )
}

/**
 * The Sync in milliseconds, written in a box: what is typed is kept while it is being written
 * ("-", "-1"), set as soon as it is a number within the range, and put right when the box is left.
 */
function SyncField({ sync, onSync }: { sync: number; onSync: (ms: number) => void }) {
  const [draft, setDraft] = useState(String(sync))
  const [editing, setEditing] = useState(false)
  const shown = editing ? draft : String(sync)
  /** Keep what is typed, and set the Sync when it is a whole number within the range. */
  const change = (text: string) => {
    setDraft(text)
    const value = Number(text)
    if (text.trim() !== '' && Number.isInteger(value) && Math.abs(value) <= SYNC_RANGE) onSync(value)
  }
  /** Leaving the box: a number out of range is brought into it, anything else goes back to the Sync. */
  const leave = () => {
    setEditing(false)
    const value = Math.round(Number(draft))
    if (draft.trim() !== '' && Number.isFinite(value)) onSync(Math.max(-SYNC_RANGE, Math.min(SYNC_RANGE, value)))
  }
  return (
    <span className="sync-field">
      <input id="mixer-sync" type="number" inputMode="numeric" min={-SYNC_RANGE} max={SYNC_RANGE} step={10} value={shown}
        onFocus={() => { setDraft(String(sync)); setEditing(true) }} onChange={(e) => change(e.target.value)} onBlur={leave}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
      <span className="sync-unit">ms</span>
    </span>
  )
}

const FLOOR = -48 // dBFS at the bottom of the meter
// A level in decibels as the share of a level meter it fills (0% at FLOOR, 100% at 0 dBFS)
const toShare = (db: number) => `${Math.max(0, Math.min(1, (db - FLOOR) / -FLOOR)) * 100}%`

// Output level: the bar is the average level, the line the recent peak (held, then falling).
// It turns red when the peak comes within 1 dB of full scale.
function Meter({ level }: { level: MixerProps['level'] }) {
  const bar = useRef<HTMLSpanElement>(null)
  const peak = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    let held = -100
    let heldAt = 0
    // Update the level meters and their held peak on each animation frame
    const tick = (now: number) => {
      const { peak: p, rms } = level()
      if (p >= held) {
        held = p
        heldAt = now
      } else if (now - heldAt > 800) {
        held = Math.max(p, held - 0.4) // after a moment the peak line falls back
      }
      // The stylesheet lays them out upright or on their side (--level, --peak: shares of the meter)
      if (bar.current) bar.current.style.setProperty('--level', toShare(rms))
      if (peak.current) {
        peak.current.style.setProperty('--peak', toShare(held))
        peak.current.dataset.hot = String(held > -1)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [level])

  return (
    <span className="meter" role="img" aria-label="Output level">
      <span className="meter-bar" ref={bar} />
      <span className="meter-peak" ref={peak} />
    </span>
  )
}
