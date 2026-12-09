// The instrument the band's melody is played on, chosen in the Mixer (the Melody strip's menu):
// saxophone (the default), piano, violin, guitar or flute. The choice is kept in the browser and
// applies on every screen with a melody: the arrangement writes its program (so audio and MIDI
// exports have it too), and the player locks it on the melody channel (Player.setProgram).

import { loadJson, saveJson } from '../library/storage'

export type MelodyInstrument = 'sax' | 'piano' | 'violin' | 'guitar' | 'flute'

/** The instruments offered, in the menu's order: their names and General MIDI programs (all in the app's sound bank). */
export const MELODY_INSTRUMENTS: { id: MelodyInstrument; name: string; program: number }[] = [
  { id: 'sax', name: 'Saxophone', program: 65 },
  { id: 'piano', name: 'Piano', program: 0 },
  { id: 'violin', name: 'Violin', program: 40 },
  { id: 'guitar', name: 'Guitar', program: 26 },
  { id: 'flute', name: 'Flute', program: 73 },
]

const KEY = 'eartraining:melody-instrument'

/** Whether a stored value is one of the instruments. */
const isInstrument = (value: unknown): boolean => MELODY_INSTRUMENTS.some((item) => item.id === value)

/** The instrument chosen (the saxophone until another is chosen). */
export const melodyInstrument = (): MelodyInstrument => loadJson<MelodyInstrument>(KEY, 'sax', isInstrument)

/** Keep a new choice of instrument. */
export const saveMelodyInstrument = (id: MelodyInstrument): void => saveJson(KEY, id)

/** The General MIDI program of an instrument (the chosen one unless given). */
export const melodyInstrumentProgram = (id: MelodyInstrument = melodyInstrument()): number =>
  (MELODY_INSTRUMENTS.find((item) => item.id === id) ?? MELODY_INSTRUMENTS[0]).program
