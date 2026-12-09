// Lead sheets served with the app, read-only:
// - leadsheets/catalog.json: the public domain lead sheets shipped with the project (OpenEWLD,
//   Nottingham Music Database), built by `pnpm run leadsheets` (scripts/leadSheetCatalog.ts)
// - leadsheets/lessons.json: the Lessons tab tunes not in the catalog (two study tunes and What
//   Is This Thing Called Love?), built by
//   `pnpm run lesson-songs` (scripts/build-lesson-songs.mjs)
// - leadsheets/bach-parts.json: the parts of Unit 10's Bach pieces its steps learn one at a time,
//   built with lessons.json; read with the licks, by Exercises Sightreading only
// - licks/licks.json: the lick and exercise database, built by `pnpm run licks`
//   (scripts/lickCatalog.ts, docs/LICKS.md); only the screens that use it load it
import type { Tune } from '../music/songs'
import { reportError } from '../errorReports'
import { parseStudioPlaylists } from './playlistExport'

const LEAD_SHEETS = ['leadsheets/catalog.json', 'leadsheets/lessons.json']
// The lick database, and the parts of Unit 10's Bach pieces (exercises, not catalogue songs)
const LICKS = ['licks/licks.json', 'leadsheets/bach-parts.json']
/** Whether a bundled tune is one of the parts of a Bach piece (Exercises Sightreading only). */
export const isBachPart = (id: string) => id.startsWith('bundled:bach-parts.json:')

/** The lead sheets of one bundled file (a path under public/), or none when the build does not have it. */
async function loadFile(path: string): Promise<Tune[]> {
  const file = path.split('/').pop() ?? path
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`)
    // A missing file is served as the app's page (a client-side route) or as a 404
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) return []
    return parseStudioPlaylists(await response.text()).flatMap((list) => list.charts.map((chart) => ({
      id: `bundled:${file}:${list.name}:${chart.title}`,
      chart,
      source: 'bundled' as const,
      playlist: list.name,
      addedAt: 0,
    })))
  } catch (error) {
    reportError(error, `bundled lead sheets ${file}`)
    return []
  }
}

/** All the bundled lead sheets, and the licks and exercises when `licks` is asked for. */
export async function loadBundledLeadSheets(options: { licks?: boolean } = {}): Promise<Tune[]> {
  const files = [...LEAD_SHEETS, ...(options.licks ? LICKS : [])]
  return (await Promise.all(files.map(loadFile))).flat()
}
