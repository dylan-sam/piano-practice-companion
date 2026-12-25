// Pattern Creator and Edit Song on the sightreaders and Free Improvisation: each opens the song on
// the stand in a player (the Lead Sheet Player for a lead sheet, the Chord Player otherwise), in
// its Pattern Creator or its editor, with a button there to come back here with the song (as
// edited) and the style chosen (a style saved in the Pattern Creator: router.ts playerFor).

import type { Tune } from '../music/songs'
import { navigate, playerFor, usePath } from '../router'
import { TopbarMenu } from '../ui/TopbarMenu'

/** The two buttons, for the song on the stand (none: not shown). `lead`: open it in the Lead Sheet Player. */
export function SongTools({ tune, lead }: { tune: Tune | null; lead: boolean }) {
  const path = usePath()
  if (!tune) return null
  return (
    <TopbarMenu>
      <button className="topbar-button" title="Make your own style in the player. Edit the drums, bass and chords and hear them, then come back with it"
        onClick={() => navigate(playerFor(lead, tune.id, 'lab', path))}>
        Pattern Creator
      </button>
      <button className="topbar-button" title="Edit this song's chart in the player, then come back with it"
        onClick={() => navigate(playerFor(lead, tune.id, 'edit', path))}>
        Edit Song
      </button>
    </TopbarMenu>
  )
}
