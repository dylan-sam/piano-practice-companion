// Chord symbols inside plain text (lesson titles and texts, exercise names), written as a reader
// expects them rather than in the app's short notation: C^7 is Cmaj7, C-7 is C−7, Ch7 is Cø7,
// Co7 is C°7, b9 is ♭9, Bb is B♭, #11 is ♯11.

/** A text with its chord symbols and accidentals written for reading. */
export function prettyChordText(text: string): string {
  return text
    .replace(/Locrian #2/g, 'Locrian ♮2')
    .replace(/([A-G][b#]?)-\^7/g, '$1−maj7')
    .replace(/([A-G][b#]?)\^7/g, '$1maj7')
    .replace(/([A-G][b#]?)h7/g, '$1ø7')
    .replace(/([A-G][b#]?)-(\d)/g, '$1−$2')
    .replace(/([A-G][b#]?|[IV]+)o7/g, '$1°7')
    .replace(/([A-G])b(?![a-ln-z])/g, '$1♭') // a flat root, also before maj7 or m7 (Ebmaj7, Bbm7)
    .replace(/([A-G])#/g, '$1♯')
    .replace(/(\d|\b)b(?=1[13]|[35679]\b|[35679][^\d])/g, '$1♭')
    .replace(/\bb(?=[IV])/g, '♭')
    .replace(/#(?=[IV\d])/g, '♯')
}

/**
 * A chord symbol in chord notation written as plain text the way the sheets draw it (ChordSymbol):
 * △ for a major 7th (no 7 after it), − for minor (m with `minor` 'm'), ø7, °, + for augmented,
 * and ♭ / ♯ for accidentals. For text drawn without the chart glyphs (the games' canvases).
 *
 *   F^7 -> F△    Bb-7 -> B♭−7    Bh7 -> Bø7    Eo -> E°    C7b9/E -> C7♭9/E    F-^7 -> F−△7
 */
export function symbolText(symbol: string, minor: '-' | 'm' = '-'): string {
  const match = /^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/.exec(symbol)
  if (!match) return symbol
  const [, root, suffix, bass] = match
  const signs = (text: string) => text.replace(/b/g, '♭').replace(/#/g, '♯')
  const minorSign = minor === 'm' ? 'm' : '−'
  const quality = suffix
    .replace(/^-\^/, `${minorSign}△`)
    .replace(/^\^7?/, '△')
    .replace(/^-/, minorSign)
    .replace(/^h/, 'ø')
    .replace(/^o/, '°')
  return `${signs(root)}${quality.replace(/[b#](?=\d)/g, (sign) => signs(sign))}${bass ? `/${signs(bass)}` : ''}`
}
