// Puts recorded instruments in place of the sound bank's own for the band parts heard most: a
// plucked double bass (Acoustic Bass, GM program 32) and the drum kit (GS kits 0 Standard and 32
// Jazz: kick, snare, cross-stick, hi-hat, toms, ride, crash). Every other key of those kits, and
// every other preset, stays as it was. Adapted from OpenStand's scripts/recorded-sounds.mjs
// (AGPL-3.0, https://github.com/canbmaj7/openstand), bass and drums only.
//
// The recordings are public domain (CC0): Meatbass by Karoryfer Samples
// (https://github.com/sfzinstruments/karoryfer.meatbass) and Virtuosity Drums by Versilian Studios
// and Karoryfer Samples (https://github.com/sfzinstruments/virtuosity_drums). Their addresses are
// in scripts/recorded-band.txt. The new sounds are matched in loudness to the old ones, so the
// Mixer's balance does not move (the bass a little below, BASS_LEVEL), and kept as Ogg Vorbis (as
// SF3 keeps its samples).
// Run once, from studio/, with ffmpeg and curl on the path (missing files are downloaded):
//
//   node scripts/add-recorded-band.mjs public/soundfonts/openstand.sf3 /tmp/recband public/soundfonts/openstand.sf3

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { BasicInstrument, BasicSample, BasicSoundBank, SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core'

const [base, DIR, out] = process.argv.slice(2)
const MEASURE_RATE = 44100 // the rate the loudness is measured at
const DRUM_RATE = 44100 // cymbals keep their top
const BASS_RATE = 32000 // the bass needs less
const QUALITY = '3' // Ogg Vorbis quality (0-10)
// The recorded bass is kept this much below the old one's measured level (-3 dB): at the same
// level its full body carries much more in the band, and it covered the piano
const BASS_LEVEL = 0.7

// SF2 generator numbers
const PAN = 17
const RELEASE = 38
const SCALE_TUNING = 56
const CHOKE_GROUP = 57
const ROOT_KEY = 58

/** Seconds as SF2 timecents. */
const timecents = (seconds) => Math.round(1200 * Math.log2(seconds))

// ---- The drum kit: files by velocity layer (soft to hard), each a list of takes that alternate ----

/** The takes of each velocity layer, named prefix_vlN_rrM. */
const layers = (prefix, list, takes = 2) => list.map((vl) => Array.from({ length: takes }, (_, i) => `${prefix}_vl${vl}_rr${i + 1}`))
/** Layers made of single files, named prefix_vlN (two neighbouring layers alternate as takes). */
const singles = (prefix, list) => list.map((pair) => pair.map((vl) => `${prefix}_vl${vl}`))

// Each piece: its keys, its takes, how much of each microphone, how long it rings, pan and choke group
const KIT = [
  { keys: [36], take: layers('kick_snoff', [1, 2, 3, 4]), mics: { kickmic: 1, oh: 0.6, room: 0.35 }, seconds: 0.9 },
  { keys: [38], take: singles('snare_center', [[4, 5], [12, 13], [20, 21], [28, 29], [34, 35]]), mics: { snaremic: 0.8, oh: 0.9, room: 0.4 }, seconds: 0.9 },
  { keys: [40], take: singles('snare_rimshot', [[3, 4], [7, 8], [11, 12]]), mics: { snaremic: 0.8, oh: 0.9, room: 0.4 }, seconds: 0.9 },
  { keys: [37], take: singles('snare_crossstick', [[3, 4], [8, 9], [14, 15]]), mics: { snaremic: 0.6, oh: 1, room: 0.4 }, seconds: 0.5 },
  { keys: [42], take: layers('hh_closed', [1, 2, 3, 4]), mics: { oh: 1, room: 0.3 }, seconds: 0.45, pan: -120, choke: 1 },
  { keys: [44], take: layers('hh_pedal', [1, 2, 3]), mics: { oh: 1, room: 0.3 }, seconds: 0.45, pan: -120, choke: 1 },
  { keys: [46], take: layers('hh_open', [1, 2, 3, 4], 1), mics: { oh: 1, room: 0.3 }, seconds: 2.5, pan: -120, choke: 1 },
  { keys: [51], take: layers('ride_ride', [1, 2, 3]), mics: { oh: 1, room: 0.35 }, seconds: 4, pan: 130 },
  { keys: [53], take: layers('ride_bell', [1, 2, 3], 1), mics: { oh: 1, room: 0.35 }, seconds: 3.5, pan: 130 },
  { keys: [49], take: layers('crash_crash', [1, 2, 3], 1), mics: { oh: 1, room: 0.4 }, seconds: 4.5, pan: -60 },
  { keys: [47, 50], root: 48, take: singles('htom_center', [[4], [9], [14]]), mics: { oh: 1, room: 0.4 }, seconds: 1.6, pan: 60 },
  { keys: [45], take: singles('ltom_center', [[4], [9], [14]]), mics: { oh: 1, room: 0.4 }, seconds: 1.8, pan: 110 },
]

// ---- The bass: every third semitone, three dynamics ----

const BASS_NOTES = { c1: 24, eb1: 27, gb1: 30, a1: 33, c2: 36, eb2: 39, gb2: 42, a2: 45, c3: 48, eb3: 51, gb3: 54, a3: 57, c4: 60 }
const BASS_LAYERS = [1, 2, 3]
const BASS_SECONDS = 3.6

/** Downloads the recordings that are not in the folder yet (never leaving half a file behind). */
function download() {
  mkdirSync(DIR, { recursive: true })
  for (const url of readFileSync('scripts/recorded-band.txt', 'utf8').split('\n').filter(Boolean)) {
    const file = `${DIR}/${url.split('/').pop()}`
    if (existsSync(file)) continue
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', `${file}.part`, url])
    renameSync(`${file}.part`, file)
  }
}

/**
 * Some files mixed to one mono sound at `rate` (each [file, level]), starting at the attack with a
 * millisecond of lead-in, cut to `seconds` and faded out.
 */
function decode(files, seconds, rate) {
  const inputs = files.flatMap(([file]) => ['-i', `${DIR}/${file}`])
  const mix =
    files.map(([, level], i) => `[${i}:a]aformat=sample_rates=${rate}:channel_layouts=mono,volume=${level}[m${i}]`).join(';') +
    `;${files.map((_, i) => `[m${i}]`).join('')}amix=inputs=${files.length}:normalize=0[o]`
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-xerror', ...inputs, '-filter_complex', mix, '-map', '[o]', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
  const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  const peak = all.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  let start = all.findIndex((v) => Math.abs(v) > peak * 0.02)
  start = Math.max(0, start - Math.round(rate * 0.001))
  const data = all.slice(start, start + Math.round(seconds * rate))
  const fade = Math.round(Math.min(0.8, seconds / 3) * rate)
  for (let i = Math.max(0, data.length - fade); i < data.length; i++) data[i] *= ((data.length - i) / fade) ** 2
  return data
}

/** Mono float samples as one Ogg Vorbis stream (ffmpeg reads them from its input). */
function toOgg(data, rate) {
  const input = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  const args = ['-v', 'error', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', QUALITY, '-f', 'ogg', '-']
  return new Uint8Array(execFileSync('ffmpeg', args, { input, maxBuffer: 1 << 28 }))
}

/** The RMS level of `seconds` of a sound from sample `from`. */
function rms(data, rate, from = 0, seconds = 0.3) {
  const end = Math.min(data.length, from + Math.round(seconds * rate))
  let sum = 0
  for (let i = from; i < end; i++) sum += data[i] * data[i]
  return Math.sqrt(sum / Math.max(1, end - from))
}

/** The highest sample of a sound, either way. */
const peakOf = (data) => data.reduce((m, v) => Math.max(m, Math.abs(v)), 0)

// Where the rounding of loud peaks starts, and the most a stored sample reaches: Ogg Vorbis is
// decoded no louder than full scale, so the first milliseconds of a hard stroke are rounded off
// (as tape would) rather than cut flat
const KNEE = 0.8
const FULL = 0.99

/** A sound raised or lowered by a factor, its peaks above the knee rounded off below full scale. */
const scale = (data, gain) =>
  data.map((v) => {
    const x = Math.abs(v * gain)
    return x <= KNEE ? v * gain : Math.sign(v) * (KNEE + (FULL - KNEE) * Math.tanh((x - KNEE) / (FULL - KNEE)))
  })

/** How far a note is from its pitch, in cents, from the period of its steady part (autocorrelation). */
function centsOff(data, key, rate) {
  const f = 440 * 2 ** ((key - 69) / 12)
  const from = Math.round(0.25 * rate)
  const size = Math.round(0.5 * rate)
  const periods = Math.max(1, Math.floor(f * 0.08)) // several periods apart: finer than one
  const centre = (rate / f) * periods
  const at = (lag) => {
    let sum = 0
    for (let i = from; i < from + size; i++) sum += data[i] * data[i + lag]
    return sum
  }
  let best = 0
  let top = -Infinity
  const span = centre * (2 ** (60 / 1200) - 1)
  for (let lag = Math.floor(centre - span); lag <= centre + span; lag++) {
    const v = at(lag)
    if (v > top) [top, best] = [v, lag]
  }
  const [a, b, c] = [at(best - 1), top, at(best + 1)]
  const lag = best + (a - c) / (2 * (a - 2 * b + c))
  return 1200 * Math.log2(centre / lag)
}

/**
 * Splits velocities 1-127 between the layers; inside a layer the takes alternate every few
 * velocities, so the engine's small changes of velocity also change the take (SF2 has no round robin).
 */
function velocityZones(list, bounds) {
  const zones = []
  let low = 1
  list.forEach((takes, i) => {
    const high = i === list.length - 1 ? 127 : bounds[i]
    const step = takes.length > 1 ? 5 : 127
    for (let v = low, n = 0; v <= high; v += step, n++) zones.push({ min: v, max: Math.min(high, v + step - 1), sample: takes[n % takes.length] })
    low = high + 1
  })
  return zones
}

/** Velocity bounds between `n` layers, spread over the middle of the range. */
const evenBounds = (n) => Array.from({ length: n - 1 }, (_, i) => Math.round(40 + ((i + 1) * 80) / n))

/** Adds a sample (with its Ogg Vorbis copy when `compress`) to the bank. */
function addSample(bank, name, data, rate, key, cents, compress) {
  const sample = new BasicSample(name.slice(0, 20), rate, key, Math.round(-cents), 1, 0, data.length - 1)
  sample.setAudioData(data, rate)
  if (compress) sample.setCompressedData(toOgg(data, rate))
  bank.addSamples(sample)
  return sample
}

/** Adds a zone of a sample to an instrument, on a key range and a velocity range, with its generators. */
function zone(instrument, sample, [keyMin, keyMax], { min, max }, generators) {
  const z = instrument.createZone(sample)
  z.keyRange = { min: keyMin, max: keyMax }
  z.velRange = { min, max }
  for (const [type, value] of generators) z.setGenerator(type, value)
}

/** The recorded double bass, each note brought to `gain` times the common level. */
function buildBass(bank, gain, compress) {
  const instrument = new BasicInstrument()
  instrument.name = 'Recorded Bass'
  bank.addInstruments(instrument)
  const notes = Object.entries(BASS_NOTES).sort((a, b) => a[1] - b[1])
  notes.forEach(([name, key], i) => {
    const range = [i === 0 ? 0 : key - 1, i === notes.length - 1 ? 127 : key + 1]
    const list = BASS_LAYERS.map((vl) =>
      // The middle dynamic is played most: two takes of it
      (vl === 2 ? [1, 2] : [1]).map((rr) => {
        const data = decode([[`${name}_vl${vl}_rr${rr}.wav`, 1]], BASS_SECONDS, BASS_RATE)
        // A few notes have a hard pluck and little body: those stay a bit softer rather than jump out
        const level = Math.min((0.09 / rms(data, BASS_RATE)) * gain, (1.2 * gain) / peakOf(data))
        return addSample(bank, `bass ${name} ${vl}${rr}`, scale(data, level), BASS_RATE, key, centsOff(data, key, BASS_RATE), compress)
      }),
    )
    for (const z of velocityZones(list, [66, 100])) zone(instrument, z.sample, range, z, [[RELEASE, timecents(0.12)]])
  })
  return instrument
}

/** The recorded kit, each piece brought to the level `gainFor(its first key)` asks. */
function buildKit(bank, gainFor, compress) {
  const instrument = new BasicInstrument()
  instrument.name = 'Recorded Kit'
  bank.addInstruments(instrument)
  for (const piece of KIT) {
    const list = piece.take.map((takes) =>
      takes.map((take) => {
        const data = decode(Object.entries(piece.mics).map(([mic, level]) => [`${mic}_${take}.flac`, level]), piece.seconds, DRUM_RATE)
        // Layers are brought to one level: velocity decides how loud, the layer only the tone
        const level = (0.1 / rms(data, DRUM_RATE, 0, 0.12)) * gainFor(piece.keys[0])
        return addSample(bank, take, scale(data, level), DRUM_RATE, piece.root ?? piece.keys[0], 0, compress)
      }),
    )
    for (const key of piece.keys) {
      for (const z of velocityZones(list, evenBounds(list.length))) {
        zone(instrument, z.sample, [key, key], z, [
          [RELEASE, timecents(4)], // drums ring out whatever the note length
          ...(piece.pan ? [[PAN, piece.pan]] : []),
          ...(piece.choke ? [[CHOKE_GROUP, piece.choke]] : []),
          ...(piece.root ? [[ROOT_KEY, piece.root]] : [[SCALE_TUNING, 0]]),
        ])
      }
    }
  }
  return instrument
}

/** Keeps a preset's old zones everywhere except on these keys (split around them). */
function silenceKeys(preset, keys) {
  const sorted = [...keys].sort((a, b) => a - b)
  for (const old of [...preset.zones]) {
    const lo = Math.max(0, old.keyRange.min)
    const hi = old.keyRange.max
    const parts = []
    let from = lo
    for (const key of sorted.filter((k) => k >= lo && k <= hi)) {
      if (key > from) parts.push([from, key - 1])
      from = key + 1
    }
    if (from <= hi) parts.push([from, hi])
    if (parts.length === 1 && parts[0][0] === lo && parts[0][1] === hi) continue
    for (const [min, max] of parts) {
      const sounds = old.instrument.zones.some((z) => Math.max(0, z.keyRange.min) <= max && z.keyRange.max >= min)
      if (!sounds) continue
      const part = preset.createZone(old.instrument)
      part.copyFrom(old)
      part.keyRange = { min, max }
    }
    preset.deleteZone(preset.zones.indexOf(old))
  }
}

const isKit = (p) => p.isGMGSDrum && (p.program === 0 || p.program === 32)
const isAcousticBass = (p) => !p.isGMGSDrum && p.bankMSB === 0 && p.bankLSB === 0 && p.program === 32

/** Puts the recorded kit and bass in the bank, at the levels `gains` asks (null: as recorded). */
function install(bank, gains, compress) {
  const kit = buildKit(bank, (key) => gains?.kit[key] ?? 1, compress)
  const keys = KIT.flatMap((p) => p.keys)
  for (const preset of bank.presets.filter(isKit)) {
    silenceKeys(preset, keys)
    preset.createZone(kit)
  }
  const bass = buildBass(bank, gains?.bass ?? 1, compress)
  for (const preset of bank.presets.filter(isAcousticBass)) {
    while (preset.zones.length) preset.deleteZone(0)
    preset.globalZone.generators.length = 0
    preset.createZone(bass)
    preset.name = 'Recorded Bass'
  }
  bank.flush()
}

/** A sound bank read from bytes. */
const fromBytes = (bytes) => SoundBankLoader.fromArrayBuffer(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))

/** How loud the kit's pieces and the bass sound in a bank file (the bass as the mean over its range). */
async function loudness(bytes) {
  const synth = new SpessaSynthProcessor(MEASURE_RATE)
  await synth.ready
  synth.soundBankManager.addSoundBank(fromBytes(bytes), 'main')
  const play = (channel, key, velocity) => {
    const left = new Float32Array(MEASURE_RATE)
    const right = new Float32Array(MEASURE_RATE)
    synth.noteOn(channel, key, velocity)
    for (let i = 0; i < 17640; i += 128) synth.process(left, right, i, Math.min(128, 17640 - i))
    synth.noteOff(channel, key)
    // Let it die away before the next one
    const rest = new Float32Array(MEASURE_RATE * 5)
    for (let i = 0; i < rest.length; i += 128) synth.process(rest, rest, i, Math.min(128, rest.length - i))
    return Math.hypot(rms(left, MEASURE_RATE, 0, 0.35), rms(right, MEASURE_RATE, 0, 0.35))
  }
  synth.programChange(9, 32)
  const kit = {}
  for (const { keys } of KIT) kit[keys[0]] = play(9, keys[0], 90)
  synth.programChange(0, 32)
  const bassKeys = [31, 34, 38, 41, 45, 48]
  const bass = Math.exp(bassKeys.reduce((sum, key) => sum + Math.log(play(0, key, 90)), 0) / bassKeys.length)
  synth.destroy()
  return { kit, bass }
}

// Built a few times, measured each time and brought to the old sounds' loudness. The samples are
// kept as Ogg Vorbis from the first build, so what is measured is what the app plays
await BasicSoundBank.ready
download()
const original = new Uint8Array(readFileSync(base))
const before = await loudness(original)
// Each pass corrects the levels by what the last one missed; a sound held down by full scale (a
// loud pluck or stroke) stays a little softer than the old one
let gains = { bass: 1, kit: Object.fromEntries(Object.keys(before.kit).map((key) => [key, 1])) }
let bytes = original
let check = before
for (let pass = 0; pass < 3; pass++) {
  const bank = fromBytes(original)
  install(bank, gains, true)
  bytes = new Uint8Array(bank.writeSF2())
  check = await loudness(bytes)
  gains = { bass: (gains.bass * before.bass * BASS_LEVEL) / check.bass, kit: Object.fromEntries(Object.keys(before.kit).map((key) => [key, (gains.kit[key] * before.kit[key]) / check.kit[key]])) }
}
writeFileSync(out, bytes)
console.log(`${out}: ${(original.length / 1e6).toFixed(2)} MB -> ${(bytes.length / 1e6).toFixed(2)} MB`)
console.log(`bass ${before.bass.toFixed(4)} -> ${check.bass.toFixed(4)} (aimed at ${(before.bass * BASS_LEVEL).toFixed(4)})`, Object.keys(before.kit).map((k) => `${k}: ${before.kit[k].toFixed(3)} -> ${check.kit[k].toFixed(3)}`).join(', '))
