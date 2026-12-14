// Replaces the Grand Piano (program 0) of the app's sound bank (public/soundfonts/openstand.sf3)
// with the Salamander Grand Piano, a Yamaha C5 recorded by Alexander Holm (CC BY 3.0). The
// samples are the 30 notes of the Tone.js "salamander" set (A0 to C8, every minor third), made
// mono at 32 kHz, cut to 9 seconds with a 2-second fade and compressed as Ogg Vorbis (as SF3
// keeps its samples). The old samples stay for the Bright Grand Piano (program 1), and the new
// piano is matched in loudness to the old one, so the Mixer's balance does not move.
// Run once, from studio/, with ffmpeg on the path:
//
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/Tonejs/audio.git /tmp/tonejs-audio
//   (cd /tmp/tonejs-audio && git sparse-checkout set salamander)
//   node scripts/add-salamander-piano.mjs public/soundfonts/openstand.sf3 /tmp/tonejs-audio/salamander public/soundfonts/openstand.sf3
//
// Salamander Grand Piano: https://archive.org/details/SalamanderGrandPianoV3 (CC BY 3.0)
// Tone.js audio: https://github.com/Tonejs/audio

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BasicInstrument, BasicSample, BasicSoundBank, SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core'

const RATE = 32000
const SECONDS = 9 // kept of each note (the high ones die away sooner anyway)
const FADE = 2 // seconds of fade at the end
const RELEASE = -1200 // release of the volume envelope in timecents (0.5 s)
const NAMES = ['C', 'Ds', 'Fs', 'A'] // the sampled notes in each octave (every minor third)
const [base, folder, out] = process.argv.slice(2)

/** A sound bank read from bytes. */
const fromBytes = (bytes) => SoundBankLoader.fromArrayBuffer(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))

/** The MIDI notes of the sample set and their file names (A0 = 21 ... C8 = 108). */
function sampledNotes() {
  const notes = []
  for (let midi = 21; midi <= 108; midi += 3) {
    const octave = Math.floor(midi / 12) - 1
    notes.push({ midi, file: `${NAMES[(midi % 12) / 3]}${octave}.ogg` })
  }
  return notes
}

/**
 * A file run through ffmpeg (mono, 32 kHz, raised by `gain` dB, cut and faded): its samples as
 * floats and as Ogg Vorbis.
 */
function convert(path, gain) {
  const filter = `volume=${gain}dB,afade=t=out:st=${SECONDS - FADE}:d=${FADE}`
  const common = ['-v', 'error', '-i', path, '-t', String(SECONDS), '-af', filter, '-ar', String(RATE), '-ac', '1']
  const raw = execFileSync('ffmpeg', [...common, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
  const ogg = execFileSync('ffmpeg', [...common, '-c:a', 'libvorbis', '-q:a', '4', '-f', 'ogg', '-'], { maxBuffer: 1 << 28 })
  return { data: new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), ogg: new Uint8Array(ogg) }
}

/**
 * The loudness (RMS over half a second) of middle C played by a preset of a bank file, at
 * velocity 100. The bank is read afresh, as the synthesizer frees it when it is destroyed.
 */
async function loudness(bytes, program) {
  const bank = fromBytes(bytes)
  const synth = new SpessaSynthProcessor(44100)
  await synth.ready
  synth.soundBankManager.addSoundBank(bank, 'main')
  synth.programChange(0, program)
  synth.noteOn(0, 60, 100)
  const left = new Float32Array(22050)
  const right = new Float32Array(22050)
  for (let at = 0; at < left.length; at += 128) synth.process(left, right, at, Math.min(128, left.length - at))
  let sum = 0
  for (let i = 0; i < left.length; i++) sum += left[i] * left[i] + right[i] * right[i]
  synth.destroy()
  return Math.sqrt(sum / (2 * left.length))
}

/**
 * The bank file with the Grand Piano replaced by the Salamander samples raised by `gain` dB (the
 * Tone.js set is recorded softly, about 8 dB below full scale at its loudest).
 */
function build(original, gain) {
  const bank = fromBytes(original)
  const preset = bank.presets.find((p) => p.program === 0 && p.bankMSB === 0 && p.bankLSB === 0 && !p.isGMGSDrum)
  if (!preset) throw new Error('No Grand Piano (program 0) in the bank')
  const instrument = new BasicInstrument()
  instrument.name = 'Salamander Grand'
  const notes = sampledNotes()
  notes.forEach(({ midi, file }, index) => {
    const { data, ogg } = convert(join(folder, file), gain)
    const sample = new BasicSample(`Salamander ${file.replace('.ogg', '')}`, RATE, midi, 0, 1, 0, data.length - 1)
    sample.setAudioData(data, RATE)
    sample.setCompressedData(ogg)
    bank.addSamples(sample)
    const zone = instrument.createZone(sample)
    zone.keyRange = { min: index === 0 ? 0 : midi - 1, max: index === notes.length - 1 ? 127 : midi + 1 }
  })
  instrument.globalZone.setGenerator(38, RELEASE) // releaseVolEnv
  bank.addInstruments(instrument)
  for (let i = preset.zones.length - 1; i >= 0; i--) preset.deleteZone(i)
  preset.createZone(instrument)
  preset.name = 'Salamander Grand'
  bank.flush()
  return new Uint8Array(bank.writeSF2())
}

// Built once to measure, then again raised to the old piano's loudness
await BasicSoundBank.ready
const original = new Uint8Array(readFileSync(base))
const before = await loudness(original, 0)
const gain = Math.round(200 * Math.log10(before / await loudness(build(original, 0), 0))) / 10
const bytes = build(original, gain)
writeFileSync(out, bytes)
console.log(`${out}: Salamander Grand, raised ${gain} dB; loudness ${before.toFixed(4)} -> ${(await loudness(bytes, 0)).toFixed(4)}`)
