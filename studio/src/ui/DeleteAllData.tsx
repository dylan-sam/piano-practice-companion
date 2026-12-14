// The main menu's Delete all my data button asks once more before clearing app data (resetData.ts).

import { useState } from 'react'
import { deleteAllData } from '../library/resetData'
import { reportError } from '../errorReports'

/** Show a brief confirmation before deleting the app's stored data. */
export function DeleteAllData() {
  const [asking, setAsking] = useState(false)
  const [deleting, setDeleting] = useState(false)

  /** Delete, then load the app again, as on a first visit. */
  const confirm = async () => {
    setDeleting(true)
    try {
      await deleteAllData()
    } catch (cause) {
      reportError(cause, 'delete all data')
    }
    window.location.reload()
  }

  if (!asking) {
    return <button className="chip delete-data" onClick={() => setAsking(true)}>Delete all my data</button>
  }
  return (
    <div className="delete-data-confirm" role="alertdialog" aria-labelledby="delete-data-title">
      <strong id="delete-data-title">Are you sure?</strong>
      <div className="delete-data-actions">
        <button className="button delete-data-yes" onClick={() => void confirm()} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Yes, delete everything'}
        </button>
        <button className="chip" onClick={() => setAsking(false)} disabled={deleting} autoFocus>Cancel</button>
      </div>
    </div>
  )
}
