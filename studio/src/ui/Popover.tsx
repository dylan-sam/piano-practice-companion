import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBackClose } from './backButton'
import { asked, OPEN_EVENT } from './openPopover'

interface PopoverProps {
  id: string
  label: ReactNode
  title?: string
  active?: boolean // shows a dot on the button when a setting is on
  className?: string
  openFor?: readonly string[] // other popovers inside this one: asked open (openPopover), this one opens too
  children: (close: () => void) => ReactNode
}

/**
 * A button with a panel that pops up above it; closes on Escape and on a click (a tap) outside, not
 * on a press: a swipe that scrolls a panel makes no click, so it never closes one. A popover inside
 * another one's panel (Practice, Substitutions, Mixer in the Settings panel or the menu) opens in
 * place like a section: a click elsewhere in that panel leaves it open.
 */
export function Popover({ id, label, title, active, className, openFor, children }: PopoverProps) {
  // Asked open before it was drawn (openPopover): open from the start
  const [open, setOpen] = useState(() => asked.has(id))
  const rootRef = useRef<HTMLDivElement>(null)
  useBackClose(open, () => setOpen(false))
  useEffect(() => { asked.delete(id) }, [id]) // (the ask is used up once drawn)

  // Asked open by another part of the screen: this popover, or one inside its panel
  useEffect(() => {
    const onAsk = (event: Event) => {
      const wanted = (event as CustomEvent<string>).detail
      if (wanted === id) { asked.delete(id); setOpen(true) }
      else if (openFor?.includes(wanted)) setOpen(true)
    }
    window.addEventListener(OPEN_EVENT, onAsk)
    return () => window.removeEventListener(OPEN_EVENT, onAsk)
  }, [id, openFor])

  useEffect(() => {
    if (!open) return
    // Close when a click lands outside it (and outside the panel it sits in, if any); only a click
    // of the player's (a download starts with a link clicked by the page, outside every panel)
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted) return
      const root = rootRef.current
      const target = e.target as Node
      if (!root || root.contains(target) || !target.isConnected) return
      const parentPanel = root.parentElement?.closest('.popover-panel')
      if (!parentPanel?.contains(target)) setOpen(false)
    }
    // Close on Escape
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('click', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`popover ${className ?? ''}`}>
      <button
        className={active ? 'band-toggle band-toggle-active' : 'band-toggle'}
        aria-expanded={open}
        aria-controls={id}
        title={title}
        onClick={() => setOpen(!open)}
      >
        {label}
      </button>
      {open && (
        <section id={id} className="popover-panel">
          {children(() => setOpen(false))}
        </section>
      )}
    </div>
  )
}
