import type { ReactNode } from 'react'
import { Popover } from './Popover'
import { useNarrowScreen } from './useNarrowScreen'

/**
 * A screen's top-bar actions: shown in the bar on wide screens, and in a "More" menu on phones,
 * where they do not fit. Panels of actions inside the menu (Display, Export) open in place.
 * `children` can be a function given `close`, for an action that should close the menu (a
 * button opening something over the screen).
 */
export function TopbarMenu({ children, active }: { children: ReactNode | ((close: () => void) => ReactNode); active?: boolean }) {
  const narrow = useNarrowScreen()
  const items = (close: () => void) => (typeof children === 'function' ? children(close) : children)
  if (!narrow) return <>{items(() => {})}</>
  return (
    <Popover id="topbar-menu" className="share topbar-menu" active={active} title="More"
      label={<span aria-label="More">⋯</span>}>
      {(close) => <div className="topbar-menu-items">{items(close)}</div>}
    </Popover>
  )
}
