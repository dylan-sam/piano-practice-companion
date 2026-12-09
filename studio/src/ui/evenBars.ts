// Even bar widths on an engraved sheet. abcjs spaces notes by how many there are (a bar of eighth
// notes is drawn much wider than a bar holding one whole note), which makes the time hard to
// read. After abcjs has drawn a sheet, the bars of each staff line are given (nearly) the same
// width: the symbols of a bar move with it and keep their order, its beams, ties, slurs and
// brackets stretch with it. A crowded bar is not squeezed below MIN_SCALE of its drawn width.

/** How much a bar may be narrowed (its notes would touch below this). */
export const MIN_SCALE = 0.7

/** Symbols drawn across notes: they are stretched with the bar instead of moved. */
const SPANNING = ['abcjs-beam-elem', 'abcjs-slur', 'abcjs-tie', 'abcjs-triplet', 'abcjs-ending']

/** A stretch of a staff line given a new width: from `start` to `end` in the drawing, to `to` onwards. */
interface Region { start: number; end: number; to: number; width: number }

/**
 * The widths for bars drawn `natural` wide, adding up to the same total: all the same, except a
 * crowded bar keeps at least MIN_SCALE of its width (the others share what is left).
 */
export function evenWidths(natural: number[], minScale = MIN_SCALE): number[] {
  const total = natural.reduce((sum, width) => sum + width, 0)
  if (!natural.length || total <= 0) return natural
  // The common width k with sum(max(minScale * n, k)) = total, found by halving
  let low = 0
  let high = total
  for (let step = 0; step < 40; step++) {
    const k = (low + high) / 2
    const sum = natural.reduce((s, n) => s + Math.max(minScale * n, k), 0)
    if (sum > total) high = k
    else low = k
  }
  return natural.map((n) => Math.max(minScale * n, low))
}

/** Where a drawing x lands once the regions are given their new widths. */
export function mapX(regions: Region[], x: number): number {
  if (!regions.length || x <= regions[0].start) return x
  for (let index = 0; index < regions.length; index++) {
    const region = regions[index]
    if (x <= region.end) return region.to + (x - region.start) * (region.width / Math.max(region.end - region.start, 1e-6))
    const next = regions[index + 1]
    // Between two regions (a bar line): moved with the end of the region before
    if (!next || x < next.start) return x + region.to + region.width - region.end
  }
  return x
}

/** The x a symbol is placed by: its note head (or first drawn path), not its chord symbol or accidental. */
function anchorBox(element: SVGGraphicsElement): DOMRect {
  const head = element.querySelector<SVGGraphicsElement>('.abcjs-notehead') ?? element.querySelector<SVGGraphicsElement>('path')
  return (head ?? element).getBBox()
}

/** Give the bars of each staff line of an abcjs drawing the same width (see the top of the file). */
export function evenBars(svg: SVGSVGElement | null, minScale = MIN_SCALE): void {
  if (!svg) return
  for (const wrapper of svg.querySelectorAll<SVGGElement>('.abcjs-staff-wrapper')) evenLine(wrapper, minScale)
}

/** Even out the bars of one staff line (its elements are the children of `wrapper`). */
function evenLine(wrapper: SVGGElement, minScale: number): void {
  const kids = [...wrapper.children].filter((kid): kid is SVGGraphicsElement => kid instanceof SVGGraphicsElement)
  const staff = kids.find((kid) => kid.classList.contains('abcjs-staff'))
  if (!staff) return
  const staffBox = staff.getBBox()
  const notes = kids.filter((kid) => kid.classList.contains('abcjs-note') || kid.classList.contains('abcjs-rest'))
  if (!notes.length) return
  const firstNote = Math.min(...notes.map((note) => anchorBox(note).x))
  // The clef, key and time signature opening the line stay where they are (a change of key or
  // time later in the line moves with its bar)
  const opening = kids.filter((kid) => kid.classList.contains('abcjs-staff-extra') && kid.getBBox().x < firstNote)
  const symbols = kids.filter((kid) => kid !== staff && !opening.includes(kid))
  const start = opening.length ? Math.max(...opening.map((kid) => { const box = kid.getBBox(); return box.x + box.width })) : staffBox.x
  const lineEnd = staffBox.x + staffBox.width
  const bars = symbols.filter((kid) => kid.classList.contains('abcjs-bar')).map((kid) => kid.getBBox())
    .filter((box) => box.x > start).sort((a, b) => a.x - b.x)
  // The bars: from the line's start (or a bar line) to the next bar line (or the line's end)
  const spans: Array<[number, number]> = []
  let from = start
  for (const bar of bars) {
    if (bar.x - from > 1) spans.push([from, bar.x])
    from = bar.x + bar.width
  }
  if (lineEnd - from > 1 && notes.some((note) => anchorBox(note).x > from)) spans.push([from, lineEnd])
  if (spans.length < 2) return
  const widths = evenWidths(spans.map(([a, b]) => b - a), minScale)
  const regions: Region[] = []
  let shift = 0
  spans.forEach(([a, b], index) => {
    regions.push({ start: a, end: b, to: a + shift, width: widths[index] })
    shift += widths[index] - (b - a)
  })
  for (const kid of symbols) {
    const box = kid.getBBox()
    if (SPANNING.some((name) => kid.classList.contains(name))) {
      const left = mapX(regions, box.x)
      const right = mapX(regions, box.x + box.width)
      const scale = box.width > 0 ? (right - left) / box.width : 1
      kid.setAttribute('transform', `matrix(${scale} 0 0 1 ${left - scale * box.x} 0)`)
    } else {
      const anchor = kid.classList.contains('abcjs-bar') ? box.x + box.width / 2 : anchorBox(kid).x
      const dx = mapX(regions, anchor) - anchor
      if (Math.abs(dx) > 0.01) kid.setAttribute('transform', `translate(${dx} 0)`)
    }
  }
}
