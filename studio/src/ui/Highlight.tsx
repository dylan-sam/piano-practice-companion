// The highlighter over the bar that sounds, drawn four times a beat (from OpenStand #229): the app
// says where it should be at the end of the step (followSteps.ts), and the browser moves it there
// smoothly, instead of the whole screen being drawn again sixty times a second.
import { useLayoutEffect, useRef } from 'react'

/** The bar's highlighter, gliding to `progress` (a share of the bar) over `stepTime` seconds. */
export function Highlight({ progress, stepTime }: { progress: number; stepTime: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(Infinity)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (progress < last.current) {
      // A new bar, or the same one again: from its left edge
      el.style.transition = 'none'
      el.style.transform = 'scaleX(0)'
      el.getBoundingClientRect() // the browser takes note of where it starts
    }
    last.current = progress
    el.style.transition = `transform ${stepTime}s linear`
    el.style.transform = `scaleX(${progress})`
  }, [progress, stepTime])

  return <span ref={ref} className="bar-highlight" />
}
