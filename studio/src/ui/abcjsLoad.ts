// The abcjs engraver (MIT, Paul Rosen and Gregory Dyke), downloaded with the first staff drawn:
// chord charts and menus never fetch it. Shared by the lead sheet and the lesson pages' staves.

export type Abcjs = typeof import('abcjs')
let abcjsLoad: Promise<Abcjs> | null = null
let abcjsLoaded: Abcjs | null = null

/** The engraver, fetched once. */
export const loadAbcjs = (): Promise<Abcjs> => (abcjsLoad ??= import('abcjs').then((module) => (abcjsLoaded = module)))

/** The engraver if it is already here (a sheet can then be drawn at once, in the same frame), else null. */
export const loadedAbcjs = (): Abcjs | null => abcjsLoaded
