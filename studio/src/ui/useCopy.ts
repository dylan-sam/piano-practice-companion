// Copying a text to the clipboard, with a short-lived word on how it went for the button that did it.

import { useCallback, useState } from 'react'

/** Whether the last copy worked: shown on the button for two seconds, then back to idle. */
export type CopyState = 'idle' | 'copied' | 'failed'

const SHOWN_MS = 2200 // how long "copied" or "failed" stays on the button

/** The state of the last copy and how to copy a text (made when asked, as links can take a moment). */
export function useCopy(): [CopyState, (text: () => Promise<string> | string) => Promise<void>] {
  const [state, setState] = useState<CopyState>('idle')
  const copy = useCallback(async (text: () => Promise<string> | string) => {
    try {
      await navigator.clipboard.writeText(await text())
      setState('copied')
    } catch {
      setState('failed')
    }
    window.setTimeout(() => setState('idle'), SHOWN_MS)
  }, [])
  return [state, copy]
}
