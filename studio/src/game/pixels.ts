// The pixel art shared by every game element (badges, the studio room, the games): one palette
// and one way to write a picture. A sprite is a list of rows, one character per pixel: a palette
// key, or '.' for a transparent pixel. The palette is Sweetie 16 by GrafxKid (free to use), with
// browns and skin tones added for wood, furniture and the band.

/** The palette: a key per colour. */
export const PALETTE: Record<string, string> = {
  'k': '#1a1c2c', // outline, near black
  'p': '#5d275d', // plum
  'r': '#b13e53', // red
  'o': '#ef7d57', // orange
  'y': '#ffcd75', // yellow
  'l': '#a7f070', // light green
  'e': '#38b764', // green
  't': '#257179', // teal
  'b': '#29366f', // dark blue
  'B': '#3b5dc9', // blue
  'c': '#41a6f6', // sky blue
  'C': '#73eff7', // cyan
  'w': '#f4f4f4', // white
  'G': '#94b0c2', // light grey
  'g': '#566c86', // grey
  'K': '#333c57', // dark slate
  'n': '#8b5a3c', // brown
  'N': '#5a3a2a', // dark brown
  'u': '#c48a5a', // light wood
  's': '#f2c6a0', // light skin
  'S': '#c98b62', // medium skin
  'd': '#7a4a32', // dark skin
}

/** A picture: its rows of palette keys ('.' is transparent). */
export interface Sprite {
  w: number
  h: number
  rows: string[]
}

/** A sprite from a template string: blank first and last lines dropped, rows padded to one width. */
export function sprite(text: string): Sprite {
  const rows = text.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n')
  const w = Math.max(...rows.map((r) => r.length))
  return { w, h: rows.length, rows: rows.map((r) => r.padEnd(w, '.')) }
}

/** Sprites from an object of template strings, by name. */
export function sprites<K extends string>(texts: Record<K, string>): Record<K, Sprite> {
  return Object.fromEntries(Object.entries<string>(texts).map(([name, text]) => [name, sprite(text)])) as Record<K, Sprite>
}

/** A sprite with some palette keys swapped for others (a recoloured item or character). */
export function recolor(source: Sprite, swaps: Record<string, string>): Sprite {
  return { ...source, rows: source.rows.map((row) => [...row].map((c) => swaps[c] ?? c).join('')) }
}

/** A sprite flipped left to right. */
export function mirror(source: Sprite): Sprite {
  return { ...source, rows: source.rows.map((row) => [...row].reverse().join('')) }
}

/** One horizontal run of same-coloured pixels: where it starts, its length and its colour. */
export interface PixelRun {
  x: number
  y: number
  length: number
  color: string
}

/** The runs of a sprite, row by row (few shapes to draw, so pictures stay light). */
export function pixelRuns(source: Sprite): PixelRun[] {
  const runs: PixelRun[] = []
  source.rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const key = row[x]
      let end = x + 1
      while (end < row.length && row[end] === key) end++
      const color = PALETTE[key]
      if (color) runs.push({ x, y, length: end - x, color })
      x = end
    }
  })
  return runs
}

/** A sprite stamped onto another at (x, y), transparent pixels letting the bottom one show. */
export function stamp(base: Sprite, top: Sprite, x: number, y: number): Sprite {
  const rows = base.rows.map((row, j) => {
    const line = top.rows[j - y]
    if (!line) return row
    return [...row].map((c, i) => {
      const t = line[i - x]
      return t && t !== '.' ? t : c
    }).join('')
  })
  return { ...base, rows }
}

/** A blank sprite of a size, filled with one key ('.' by default). */
export function blank(w: number, h: number, key = '.'): Sprite {
  return { w, h, rows: Array.from({ length: h }, () => key.repeat(w)) }
}

// Sprites drawn on canvases (the games), kept once drawn
const drawn = new WeakMap<Sprite, HTMLCanvasElement>()

/** A canvas holding a sprite at one pixel per pixel, to draw scaled with smoothing off. */
export function spriteCanvas(source: Sprite): HTMLCanvasElement {
  const kept = drawn.get(source)
  if (kept) return kept
  const canvas = document.createElement('canvas')
  canvas.width = source.w
  canvas.height = source.h
  const context = canvas.getContext('2d')
  if (context) {
    for (const run of pixelRuns(source)) {
      context.fillStyle = run.color
      context.fillRect(run.x, run.y, run.length, 1)
    }
  }
  drawn.set(source, canvas)
  return canvas
}

/** Draw a sprite on a canvas at (x, y), each pixel `scale` canvas pixels wide. */
export function drawSprite(context: CanvasRenderingContext2D, source: Sprite, x: number, y: number, scale: number): void {
  context.imageSmoothingEnabled = false
  context.drawImage(spriteCanvas(source), Math.round(x), Math.round(y), source.w * scale, source.h * scale)
}
