// Reading a standard MIDI file back into timed events (a recorded take's band, recordingExport.ts):
// every channel and system-exclusive event of every track, at its time in seconds by the file's
// tempo changes, and its time signatures. Meta events other than tempo and meter are left out.

/** An event of the file: when (seconds), and its bytes as a MIDI file writes them (running status undone). */
export interface TimedEvent { seconds: number; bytes: number[] }

/** The events of a file, in time order, and its time signatures (raw meta events with their time). */
export interface ReadMidi { events: TimedEvent[]; meters: TimedEvent[] }

/** A variable-length number at `at`: its value and where the next byte is. */
function varLen(data: Uint8Array, at: number): [number, number] {
  let value = 0
  let i = at
  for (;;) {
    const byte = data[i++]
    value = (value << 7) | (byte & 0x7f)
    if (!(byte & 0x80) || i - at >= 4) return [value, i]
  }
}

/** Bytes a channel message carries after its status. */
const dataLength = (status: number) => ((status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 1 : 2)

/** Read a MIDI file (formats 0 and 1, ticks per quarter note). */
export function readMidi(data: Uint8Array): ReadMidi {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  if (String.fromCharCode(...data.slice(0, 4)) !== 'MThd') throw new Error('Not a MIDI file')
  const division = view.getUint16(12)
  const raw: { tick: number; bytes: number[]; tempo?: number; meter?: boolean }[] = []
  let at = 8 + view.getUint32(4)
  while (at + 8 <= data.length) {
    const length = view.getUint32(at + 4)
    const end = at + 8 + length
    if (String.fromCharCode(...data.slice(at, at + 4)) === 'MTrk') {
      let i = at + 8
      let tick = 0
      let status = 0
      while (i < end) {
        let delta
        ;[delta, i] = varLen(data, i)
        tick += delta
        let byte = data[i]
        if (byte & 0x80) i++
        else byte = status // running status
        if (byte === 0xff) {
          const type = data[i++]
          let size
          ;[size, i] = varLen(data, i)
          const body = Array.from(data.slice(i, i + size))
          i += size
          if (type === 0x51) raw.push({ tick, bytes: [], tempo: (body[0] << 16) | (body[1] << 8) | body[2] })
          if (type === 0x58) raw.push({ tick, bytes: [0xff, 0x58, size, ...body], meter: true })
          if (type === 0x2f) break
        } else if (byte === 0xf0 || byte === 0xf7) {
          const start = i
          let size
          ;[size, i] = varLen(data, i)
          raw.push({ tick, bytes: [byte, ...Array.from(data.slice(start, i + size))] })
          i += size
        } else {
          status = byte
          const count = dataLength(byte)
          raw.push({ tick, bytes: [byte, ...Array.from(data.slice(i, i + count))] })
          i += count
        }
      }
    }
    at = end
  }
  // Ticks to seconds through the tempo changes (120 BPM until the first)
  raw.sort((a, b) => a.tick - b.tick)
  let tempo = 500_000
  let lastTick = 0
  let seconds = 0
  const events: TimedEvent[] = []
  const meters: TimedEvent[] = []
  for (const event of raw) {
    seconds += ((event.tick - lastTick) / division) * (tempo / 1_000_000)
    lastTick = event.tick
    if (event.tempo !== undefined) tempo = event.tempo
    else if (event.meter) meters.push({ seconds, bytes: event.bytes })
    else events.push({ seconds, bytes: event.bytes })
  }
  return { events, meters }
}
