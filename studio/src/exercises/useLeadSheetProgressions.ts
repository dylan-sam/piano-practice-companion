// The catalog's progressions (ii-V-I, I-IV-V...) found in the lead sheets of a reading screen, for
// its Random song: "Train a progression" offers those that at least one lead sheet holds, with how
// many, and a random song can be drawn among the lead sheets holding the one chosen
// (progressionMatch.ts reads them as the song list's filter does).

import { useEffect, useMemo, useState } from 'react'
import { listProgressions } from '../library/catalog'
import { chartProgressions, patternFromLabel } from '../library/progressionMatch'
import type { CatalogProgression } from '../library/scoreSearch'
import type { Tune } from '../music/songs'

/**
 * The progressions held by `tunes` (counted in lead sheets, in the catalog's order) and the ids of
 * those each tune holds; nothing is loaded or worked out until `on` (the Random song tab is open).
 */
export function useLeadSheetProgressions(tunes: readonly Tune[], on: boolean): { choices: CatalogProgression[]; holds: (tune: Tune, id: string) => boolean } {
  const [catalog, setCatalog] = useState<CatalogProgression[]>([])
  const wanted = on && !catalog.length
  useEffect(() => {
    if (!wanted) return
    const controller = new AbortController()
    // Without the catalog, Random song still draws among all the lead sheets
    void listProgressions(controller.signal).then(setCatalog).catch(() => undefined)
    return () => controller.abort()
  }, [wanted])
  const found = useMemo(() => {
    if (!on || !catalog.length) return new Map<string, Set<string>>()
    const patterns = catalog.flatMap((item) => patternFromLabel(item.id, item.label) ?? [])
    return new Map(tunes.map((tune) => [tune.id, chartProgressions(tune.chart, patterns)]))
  }, [on, catalog, tunes])
  const choices = useMemo(() => catalog.flatMap((item) => {
    const count = [...found.values()].filter((ids) => ids.has(item.id)).length
    return count ? [{ ...item, unique_song_count: count }] : []
  }), [catalog, found])
  return { choices, holds: (tune, id) => !!found.get(tune.id)?.has(id) }
}
