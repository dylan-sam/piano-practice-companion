// A forgiving search of the song lists: the words in any order, accents and apostrophes ignored,
// a small typo forgiven, and a score that puts the most likely song first.

/** A text as the search reads it: lower case, no accents, no apostrophes, words split on anything else. */
export function searchWords(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’‘`´]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/**
 * How many single edits (a letter added, removed, changed, or two letters swapped) turn one word
 * into the other, stopping past `limit`.
 *
 *   ('summertime', 'sumertime') -> 1      ('stella', 'stela') -> 1      ('moon', 'mood') -> 1
 */
export function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let before = Array.from({ length: b.length + 1 }, (_, j) => j)
  let previous: number[] = before
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2] + 1)
      row.push(value)
      best = Math.min(best, value)
    }
    if (best > limit) return limit + 1
    before = previous
    previous = row
  }
  return previous[b.length]
}

// How many typos a word of the search may have: none under 4 letters, then one, two from 8
const typosAllowed = (word: string) => (word.length < 4 ? 0 : word.length < 8 ? 1 : 2)

/** How well one word of the search matches the words of a text (0: not at all). */
function wordScore(word: string, words: readonly string[], last: boolean): number {
  let best = 0
  const typos = typosAllowed(word)
  for (const other of words) {
    if (other === word) return 3
    // The word being typed may be the start of a word ("summ" of Summertime)
    if (other.startsWith(word)) best = Math.max(best, last ? 2.5 : 2)
    else if (word.length >= 3 && other.includes(word)) best = Math.max(best, 1.5)
    else if (typos && editDistance(word, other, typos) <= typos) best = Math.max(best, 1)
    else if (typos && last && other.length > word.length && editDistance(word, other.slice(0, word.length), 1) <= 1) best = Math.max(best, 0.8)
  }
  return best
}

/**
 * How well a search matches a text: 0 when one of its words is not found (even with a typo),
 * more for exact words than for the starts of words or typos, and more again when the text starts
 * with the search or is the search.
 *
 *   ('jobim wave', 'Wave (Antonio Carlos Jobim)') > 0      ('dont get around', "Don't Get Around Much Anymore") > 0
 */
export function searchScore(query: string, text: string): number {
  const wanted = searchWords(query)
  if (!wanted.length) return 1
  const words = searchWords(text)
  let score = 0
  for (const [i, word] of wanted.entries()) {
    const found = wordScore(word, words, i === wanted.length - 1)
    if (!found) return 0
    score += found
  }
  const joined = words.join(' ')
  const asked = wanted.join(' ')
  if (joined === asked) score += 6
  else if (joined.startsWith(asked)) score += 3
  // A shorter text holding the same words is the likelier one
  return score + 1 / (1 + words.length)
}
