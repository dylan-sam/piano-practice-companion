// Adds the Violin (program 40) and Flute (program 73) of GeneralUser GS to the app's sound bank
// (public/soundfonts/openstand.sf3), their samples compressed as Ogg Vorbis, for the Mixer's
// melody instruments (src/audio/melodyInstrument.ts). Run once, from studio/:
//
//   npm i --no-save wasm-media-encoders
//   node scripts/add-melody-instruments.mjs public/soundfonts/openstand.sf3 GeneralUser-GS.sf2 public/soundfonts/openstand.sf3
//
// GeneralUser GS (S. Christian Collins, its licence in public/soundfonts/GeneralUser-GS-LICENSE.txt):
// https://github.com/mrbumpy409/GeneralUser-GS

import { readFileSync, writeFileSync } from 'node:fs'
import { SoundBankLoader } from 'spessasynth_core'
import { createOggEncoder } from 'wasm-media-encoders'

const PROGRAMS = [40, 73] // Violin, Flute
const [base, extra, out] = process.argv.slice(2)

/** A sound bank read from a file. */
function load(path) {
  const bytes = readFileSync(path)
  return SoundBankLoader.fromArrayBuffer(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
}

/** A mono sample encoded as one Ogg Vorbis stream, as SF3 keeps its samples. */
async function encode(data, sampleRate) {
  const encoder = await createOggEncoder()
  encoder.configure({ channels: 1, sampleRate, vbrQuality: 4 })
  const parts = [encoder.encode([data]).slice(), encoder.finalize().slice()]
  const total = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) { total.set(part, at); at += part.length }
  return total
}

const bank = load(base)
const source = load(extra)
const before = new Set(bank.samples)
for (const preset of source.presets) {
  if ((preset.bankMSB ?? 0) === 0 && (preset.bankLSB ?? 0) === 0 && PROGRAMS.includes(preset.program) && !preset.isGMGSDrum) bank.clonePreset(preset)
}
for (const sample of bank.samples) {
  if (!before.has(sample) && !sample.isCompressed) sample.setCompressedData(await encode(sample.getAudioData(), sample.sampleRate))
}
bank.flush()
writeFileSync(out, new Uint8Array(bank.writeSF2()))
console.log(`${out}: ${bank.presets.filter((preset) => PROGRAMS.includes(preset.program)).map((preset) => preset.name).join(', ')} added`)
