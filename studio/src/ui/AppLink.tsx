// Links between the app's screens, and the app's mark (a watercolour note) shown in top bars and on the menu.

import type { MouseEvent, ReactNode } from 'react'
import { backRoute, navigate, routeUrl, ROUTES, usePath } from '../router'

/**
 * The app's mark: an eighth note over two soft washes of colour, the theme's two colours (the
 * same picture as the favicon and the app icons, scripts/build_app_icons.py).
 */
export function AppMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="4 5 24 23" aria-hidden="true">
      <circle cx="13.3" cy="17.6" r="8" className="app-mark-wash" />
      <circle cx="19.2" cy="13.9" r="6.9" className="app-mark-wash app-mark-wash-2" />
      <path d="M17.6 8v13.3M17.6 8c2.7.8 4.8 2.7 4.8 5.9" className="app-mark-note" />
      <ellipse cx="14.9" cy="21.9" rx="3.2" ry="2.4" className="app-mark-head" />
    </svg>
  )
}

interface AppLinkProps {
  to: string
  className?: string
  label?: string // accessible name when the visible text is not enough
  children: ReactNode
}

/** A link to an app route that changes screen without reloading; modified clicks open a new tab. */
export function AppLink({ to, className, label, children }: AppLinkProps) {
  // Plain clicks stay in the page; Ctrl, Cmd, Shift or middle clicks keep the browser's behaviour
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    navigate(to)
  }
  return (
    <a className={className} href={routeUrl(to)} aria-label={label} onClick={onClick}>
      {children}
    </a>
  )
}

/** The top-bar title of a screen; it leads back to the menu of the screen's area (or to the lesson step it was opened from). */
export function Wordmark({ children }: { children: ReactNode }) {
  const path = usePath()
  const to = backRoute(path, typeof window === 'undefined' ? '' : window.location.search)
  return (
    <AppLink to={to} className="wordmark" label={to === ROUTES.lessons ? 'Back to Lessons' : to.startsWith(ROUTES.lessonStep) ? 'Back to the lesson'
      : to === ROUTES.weakSpots ? 'Back to Practice weak spots' : 'Back to the menu'}>
      <AppMark />
      <span className="wordmark-text">{children}</span>
    </AppLink>
  )
}
