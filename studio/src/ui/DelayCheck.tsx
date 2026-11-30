// The delay check, under the Mixer's Sync: ten clicks through the band's output, a key played on
// each (a MIDI key, the Tap button or Space), and the Sync set from how late the keys come
// (audio/delayCheck.ts).

import { useEffect, useRef, useState } from 'react'
import { CHECK_CLICKS, CHECK_INTERVAL, listenToMidiKeys, MIDI_KEY_EVENT, syncFromKeys, WARM_UP_CLICKS } from '../audio/delayCheck'
import { SYNC_RANGE } from '../audio/useMixer'

type Stage = { kind: 'idle' } | { kind: 'running'; click: number } | { kind: 'done'; sync: number } | { kind: 'failed' }

/** The Delay check button and its result, or the check while it runs. */
export function DelayCheck({ playClicks, onSync }: {
  playClicks: (count: number, interval: number) => Promise<number[]>
  onSync: (ms: number) => void
}) {
  const [stage, setStage] = useState<Stage>({ kind: 'idle' })
  const keys = useRef<number[]>([])
  const running = stage.kind === 'running'

  useEffect(() => {
    if (!running) return
    /** A key played: its time. */
    const add = (time: number) => keys.current.push(time)
    // The screen's own MIDI keyboard, every MIDI keyboard (also on screens that do not use one), and Space
    const onScreenKey = (event: Event) => add((event as CustomEvent<number>).detail)
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      event.preventDefault()
      event.stopImmediatePropagation() // not Play / Pause
      add(event.timeStamp)
    }
    let stop = () => {}
    let left = false
    void listenToMidiKeys(add).then((stopListening) => { if (left) stopListening(); else stop = stopListening })
    window.addEventListener(MIDI_KEY_EVENT, onScreenKey)
    window.addEventListener('keydown', onKey, true) // before the screen's shortcuts
    return () => {
      left = true
      stop()
      window.removeEventListener(MIDI_KEY_EVENT, onScreenKey)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [running])

  /** Play the clicks, follow them, and set the Sync from the keys played. */
  const start = async () => {
    keys.current = []
    setStage({ kind: 'running', click: 0 })
    const heard = await playClicks(CHECK_CLICKS, CHECK_INTERVAL)
    if (!heard.length) return setStage({ kind: 'failed' })
    // Show each click as it is heard, then wait half a beat for a late key
    for (let k = 0; k < heard.length; k++) {
      await new Promise((resolve) => window.setTimeout(resolve, Math.max(0, heard[k] - performance.now())))
      setStage({ kind: 'running', click: k + 1 })
    }
    await new Promise((resolve) => window.setTimeout(resolve, (CHECK_INTERVAL * 1000) / 2))
    const sync = syncFromKeys(heard, keys.current, CHECK_INTERVAL, SYNC_RANGE)
    if (sync === null) return setStage({ kind: 'failed' })
    onSync(sync)
    setStage({ kind: 'done', sync })
  }

  if (stage.kind === 'running') {
    return (
      <div className="delay-check delay-check-running" aria-live="polite">
        <p className="mixer-sync-help">Play a key on your MIDI keyboard on each click (or tap below, or press Space).
          The first {WARM_UP_CLICKS} clicks only help you find the beat.</p>
        <div className="delay-dots" aria-label={`Click ${stage.click} of ${CHECK_CLICKS}`}>
          {Array.from({ length: CHECK_CLICKS }, (_, k) => <span key={k} className={k < stage.click ? 'delay-dot delay-dot-on' : 'delay-dot'} />)}
        </div>
        <button className="delay-tap" onPointerDown={(event) => keys.current.push(event.timeStamp)}>Tap</button>
      </div>
    )
  }
  return (
    <div className="delay-check" aria-live="polite">
      <button className="mute delay-start" onClick={() => void start()}>Delay check</button>
      <span className="mixer-sync-help">
        {stage.kind === 'idle' && `${CHECK_CLICKS} clicks: play a key on each.`}
        {stage.kind === 'done' && (stage.sync === 0
          ? 'Your sound is on time: Sync 0 ms.'
          : `Your sound arrives ${Math.abs(stage.sync)} ms ${stage.sync > 0 ? 'late' : 'early'}: Sync set to ${stage.sync > 0 ? '+' : ''}${stage.sync} ms${Math.abs(stage.sync) === SYNC_RANGE ? ', as far as it goes' : ''}.`)}
        {stage.kind === 'failed' && 'Too few keys came with the clicks: try again, a key on every click.'}
      </span>
    </div>
  )
}
