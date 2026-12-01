// How fast a game's enemies come, chosen before a game (Survival, Interval & Chord Invaders).

/** How fast the enemies of a game come: slow, normal or fast (Survival, Invaders). */
export type GameSpeed = 'slow' | 'normal' | 'fast'
export const GAME_SPEEDS: { id: GameSpeed; text: string; factor: number }[] = [
  { id: 'slow', text: 'Slow', factor: 0.6 }, { id: 'normal', text: 'Normal', factor: 1 }, { id: 'fast', text: 'Fast', factor: 1.4 },
]
/** The factor of a game speed (normal for none). */
export const speedFactor = (speed: GameSpeed | undefined): number => GAME_SPEEDS.find((s) => s.id === speed)?.factor ?? 1
