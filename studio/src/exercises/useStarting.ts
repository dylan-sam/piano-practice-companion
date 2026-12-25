// Whether the band is starting: its sheet is on the stand, but the player has not begun yet (the
// first Play of a screen can take a moment on a slow device). The source buttons count that time
// as playing, so Pick a song pressed then opens the list over the line instead of leaving it,
// which would have the band start a line no longer on screen.
import { useCallback, useState } from 'react'

/** `starting` is true while a `whileStarting(...)` start is under way. */
export function useStarting() {
  const [count, setCount] = useState(0)

  /** Waits for a start, `starting` being true meanwhile. */
  const whileStarting = useCallback(async <T>(start: Promise<T>): Promise<T> => {
    setCount((n) => n + 1)
    try {
      return await start
    } finally {
      setCount((n) => n - 1)
    }
  }, [])

  return { starting: count > 0, whileStarting }
}
