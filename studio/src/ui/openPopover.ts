// Opening a popover from elsewhere on the screen (the MIDI keyboard menu's Delay check opens the
// Mixer). Kept apart from Popover.tsx, which exports components only.

/** The window event that asks a popover open (detail: its id). */
export const OPEN_EVENT = 'eartraining:open-popover'

/** Popovers asked open and not open yet (inside a panel not drawn yet). */
export const asked = new Set<string>()

/**
 * Open a popover from elsewhere: the panel it sits in opens too (the Settings sheet on a narrow
 * screen), and it opens as soon as it is drawn.
 */
export function openPopover(id: string): void {
  asked.add(id)
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }))
}
