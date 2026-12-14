// A name being edited in its row (a playlist, a recorded take): Enter or OK keeps it, Escape or
// Cancel leaves it as it was; an empty name is not kept.

import { useState } from 'react'

/** The field, with OK and Cancel. `onRename` keeps the new name, then `onDone` closes the field. */
export function RenameField({ name: current, onRename, onDone }: { name: string; onRename: (name: string) => Promise<unknown>; onDone: () => void }) {
  const [name, setName] = useState(current)
  return (
    <form className="playlist-rename" onSubmit={(e) => { e.preventDefault(); void onRename(name).then(onDone) }}>
      <input className="library-search" value={name} autoFocus aria-label={`New name for ${current}`}
        onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onDone() } }} />
      <button className="button" type="submit" disabled={!name.trim()}>OK</button>
      <button className="button" type="button" onClick={onDone}>Cancel</button>
    </form>
  )
}
