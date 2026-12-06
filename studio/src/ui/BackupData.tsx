// The main menu's backup buttons, beside Delete all my data: Back up my data saves everything the
// app keeps on this device to one file; Restore a backup reads such a file, says what it holds and
// asks before replacing all the data on this device with it (library/backup.ts).

import { useRef, useState } from 'react'
import { backupFileName, makeBackup, readBackup, restoreBackup, type Backup } from '../library/backup'
import { downloadBlob } from './useTrackDownload'
import { reportError } from '../errorReports'

/** The two buttons, then the question before a restore (or what was wrong with the file). */
export function BackupData() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [chosen, setChosen] = useState<Backup | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  /** Save everything to a file. */
  const save = async () => {
    setMessage('')
    try {
      const backup = await makeBackup()
      downloadBlob(new Blob([JSON.stringify(backup)], { type: 'application/json' }), backupFileName(backup))
    } catch (cause) {
      reportError(cause, 'back up data')
      setMessage('The backup could not be made.')
    }
  }

  /** Read the file chosen, then ask (or say what is wrong with it). */
  const read = async (file: File | undefined) => {
    if (!file) return
    setMessage('')
    try {
      setChosen(readBackup(await file.text()))
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause))
    }
    if (fileRef.current) fileRef.current.value = '' // the same file can be chosen again
  }

  /** Replace the data with the backup's, then load the app again. */
  const restore = async () => {
    if (!chosen) return
    setBusy(true)
    try {
      await restoreBackup(chosen)
      window.location.reload()
    } catch (cause) {
      reportError(cause, 'restore backup')
      setMessage('The backup could not be restored: your data was not changed.')
      setBusy(false)
      setChosen(null)
    }
  }

  return <>
    <button className="chip" onClick={() => void save()}>Back up my data</button>
    <button className="chip" onClick={() => fileRef.current?.click()}>Restore a backup</button>
    <input ref={fileRef} type="file" accept=".json,application/json" hidden aria-label="Backup file"
      onChange={(e) => void read(e.target.files?.[0])} />
    {message && <p className="backup-message" role="status">{message}</p>}
    {chosen && (
      <div className="delete-data-confirm" role="alertdialog" aria-labelledby="restore-title" aria-describedby="restore-text">
        <strong id="restore-title">Restore this backup?</strong>
        <p id="restore-text">
          The backup of {new Date(chosen.made).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })} holds{' '}
          {chosen.tunes.length} saved {chosen.tunes.length === 1 ? 'song' : 'songs'} and {chosen.playlists.length}{' '}
          {chosen.playlists.length === 1 ? 'playlist' : 'playlists'}, with its settings and progress. It replaces all your data on
          this device: what is not in the backup is lost.
        </p>
        <div className="delete-data-actions">
          <button className="button" onClick={() => void restore()} disabled={busy}>{busy ? 'Restoring...' : 'Yes, restore it'}</button>
          <button className="chip" onClick={() => setChosen(null)} disabled={busy} autoFocus>Cancel</button>
        </div>
      </div>
    )}
  </>
}
