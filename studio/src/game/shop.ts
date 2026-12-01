// The studio shop: everything that can be bought with coins for the studio room, by category,
// and buying, placing and putting away. A few things come free so the room is never empty. The
// room's look (roomLayout.ts) is drawn from what is placed.

import { addCoins, gameState, MAX_FREEZES, showToast, updateGame, type GameState } from './gameState'
import { checkGame } from './gameCheck'

export type ShopCategory = 'size' | 'wallpaper' | 'floor' | 'window' | 'art' | 'shelf' | 'lamp' | 'plant' | 'seat' | 'rug' |
  'keys' | 'instrument' | 'pet' | 'band'

export interface ShopItem {
  id: string // also the name of its picture (roomArt.ts) for things placed in the room
  name: string
  category: ShopCategory
  price: number // 0: given with the room
  hat?: string // a band member's hat (roomArt.ts)
  holds?: { art: string; x: number; y: number } // what a band member holds (roomArt.ts), and where over the person
}

export const CATEGORIES: { id: ShopCategory; name: string }[] = [
  { id: 'size', name: 'Room' }, { id: 'wallpaper', name: 'Wallpaper' }, { id: 'floor', name: 'Floor' },
  { id: 'keys', name: 'Keyboards' }, { id: 'instrument', name: 'Instruments' }, { id: 'band', name: 'Band' },
  { id: 'window', name: 'Windows' }, { id: 'art', name: 'Wall art' }, { id: 'shelf', name: 'Shelves' },
  { id: 'seat', name: 'Seats' }, { id: 'rug', name: 'Rugs' }, { id: 'lamp', name: 'Lamps' },
  { id: 'plant', name: 'Plants' }, { id: 'pet', name: 'Pets' },
]

export const SHOP: ShopItem[] = [
  { id: 'size-small', name: 'Small room', category: 'size', price: 0 },
  { id: 'size-medium', name: 'Bigger room', category: 'size', price: 300 },
  { id: 'size-large', name: 'Big room', category: 'size', price: 800 },
  { id: 'wall-plain', name: 'Cream', category: 'wallpaper', price: 0 },
  { id: 'wall-stripes', name: 'Teal stripes', category: 'wallpaper', price: 60 },
  { id: 'wall-checks', name: 'Plum checks', category: 'wallpaper', price: 70 },
  { id: 'wall-notes', name: 'Music notes', category: 'wallpaper', price: 80 },
  { id: 'wall-brick', name: 'Red brick', category: 'wallpaper', price: 90 },
  { id: 'wall-wood', name: 'Wood panels', category: 'wallpaper', price: 90 },
  { id: 'wall-night', name: 'Night sky', category: 'wallpaper', price: 120 },
  { id: 'floor-wood', name: 'Light wood', category: 'floor', price: 0 },
  { id: 'floor-concrete', name: 'Concrete', category: 'floor', price: 50 },
  { id: 'floor-dark', name: 'Dark wood', category: 'floor', price: 60 },
  { id: 'floor-carpet', name: 'Blue carpet', category: 'floor', price: 70 },
  { id: 'floor-checker', name: 'Checkerboard', category: 'floor', price: 80 },
  { id: 'keys-starter', name: 'Keyboard on a stand', category: 'keys', price: 0 },
  { id: 'keys-upright', name: 'Upright piano', category: 'keys', price: 250 },
  { id: 'keys-rhodes', name: 'Electric piano', category: 'keys', price: 400 },
  { id: 'keys-grand', name: 'Grand piano', category: 'keys', price: 900 },
  { id: 'inst-amp', name: 'Guitar and amp', category: 'instrument', price: 200 },
  { id: 'inst-sax', name: 'Saxophone', category: 'instrument', price: 250 },
  { id: 'inst-bass', name: 'Double bass', category: 'instrument', price: 300 },
  { id: 'inst-vibes', name: 'Vibraphone', category: 'instrument', price: 350 },
  { id: 'inst-drums', name: 'Drum kit', category: 'instrument', price: 450 },
  { id: 'char-you', name: 'You', category: 'band', price: 0 },
  { id: 'char-bass', name: 'Bassist', category: 'band', price: 200, hat: 'hat-beret', holds: { art: 'held-bass', x: 9, y: 0 } },
  { id: 'char-drums', name: 'Drummer', category: 'band', price: 200, hat: 'hat-cap', holds: { art: 'held-sticks', x: 0, y: 7 } },
  { id: 'char-sax', name: 'Sax player', category: 'band', price: 200, hat: 'hat-fedora', holds: { art: 'held-sax', x: 4, y: 8 } },
  { id: 'char-producer', name: 'Producer', category: 'band', price: 200, hat: 'hat-headphones', holds: { art: 'held-laptop', x: 2, y: 11 } },
  { id: 'window-day', name: 'Sunny window', category: 'window', price: 100 },
  { id: 'window-night', name: 'Night window', category: 'window', price: 120 },
  { id: 'art-sax', name: 'Sax poster', category: 'art', price: 40 },
  { id: 'art-record', name: 'Gold record', category: 'art', price: 40 },
  { id: 'art-staff', name: 'Framed score', category: 'art', price: 50 },
  { id: 'art-neon', name: 'Neon note', category: 'art', price: 90 },
  { id: 'shelf-books', name: 'Book shelf', category: 'shelf', price: 60 },
  { id: 'shelf-records', name: 'Record shelf', category: 'shelf', price: 80 },
  { id: 'seat-beanbag', name: 'Beanbag', category: 'seat', price: 50 },
  { id: 'seat-armchair', name: 'Armchair', category: 'seat', price: 90 },
  { id: 'seat-sofa', name: 'Sofa', category: 'seat', price: 150 },
  { id: 'rug-red', name: 'Red rug', category: 'rug', price: 50 },
  { id: 'rug-round', name: 'Round rug', category: 'rug', price: 70 },
  { id: 'rug-persian', name: 'Patterned rug', category: 'rug', price: 120 },
  { id: 'lamp-floor', name: 'Floor lamp', category: 'lamp', price: 40 },
  { id: 'lamp-lava', name: 'Lava lamp', category: 'lamp', price: 60 },
  { id: 'plant-fern', name: 'Fern', category: 'plant', price: 30 },
  { id: 'plant-cactus', name: 'Cactus', category: 'plant', price: 30 },
  { id: 'pet-cat', name: 'Cat', category: 'pet', price: 150 },
  { id: 'pet-dog', name: 'Dog', category: 'pet', price: 150 },
]

export const FREEZE_PRICE = 40

// While the studio is being tried out, everything in the shop is free (streak freezes too):
// set to false to bring the prices back
export const FREE_FOR_TESTING = false

/** What an item costs now (nothing while the shop is free for testing). */
export const priceOf = (item: Pick<ShopItem, 'price'>): number => (FREE_FOR_TESTING ? 0 : item.price)

/** What a streak freeze costs now. */
export const freezePrice = (): number => (FREE_FOR_TESTING ? 0 : FREEZE_PRICE)

/** An item by id. */
export const shopItem = (id: string): ShopItem | undefined => SHOP.find((item) => item.id === id)

/** Whether an item is owned (free ones always are). */
export const owns = (game: GameState, item: ShopItem): boolean => item.price === 0 || game.owned.includes(item.id)

/** The starter room: what is placed before anything is bought. */
export const STARTER_ROOM: Record<string, string> = {
  'size:0': 'size-small', 'wallpaper:0': 'wall-plain', 'floor:0': 'floor-wood', 'keys:0': 'keys-starter', 'band:0': 'char-you',
}

/** What is placed where: the starter room under the person's own choices ('' = left empty). */
export function placedItems(game: GameState): Record<string, string> {
  return { ...STARTER_ROOM, ...game.room }
}

/** The slots of a category placed now, from the room (keys like "art:0", "art:1"). */
const slotsOf = (room: Record<string, string>, category: ShopCategory) =>
  Object.keys(room).filter((slot) => slot.startsWith(`${category}:`))

/** Whether an item is placed in the room. */
export const isPlaced = (game: GameState, id: string): boolean => Object.values(placedItems(game)).includes(id)

/**
 * Place an item in its category's first free slot (of `slots` there are in the room), or in
 * place of the first one when all are taken; the room's size, wallpaper and floor have one.
 */
export function place(game: GameState, item: ShopItem, slots: number): GameState {
  const room = placedItems(game)
  const free = Array.from({ length: slots }, (_, i) => `${item.category}:${i}`).find((slot) => !room[slot])
  return { ...game, room: { ...game.room, [free ?? `${item.category}:0`]: item.id } }
}

/** Take an item out of the room (its slot left empty); the room's size, walls and floor stay. */
export function putAway(game: GameState, id: string): GameState {
  const room = placedItems(game)
  const slot = Object.keys(room).find((key) => room[key] === id)
  if (!slot || /^(size|wallpaper|floor):/.test(slot)) return game
  return { ...game, room: { ...game.room, [slot]: '' } }
}

/** Buy an item (when there are enough coins) and place it; returns whether it was bought. */
export function buy(item: ShopItem, slots: number): boolean {
  const game = gameState()
  const price = priceOf(item)
  if (owns(game, item) || game.coins < price) return false
  updateGame((current) => place({ ...addCoins(current, -price), earned: current.earned, owned: [...current.owned, item.id] }, item, slots))
  showToast({ title: `${item.name} bought`, detail: 'It is in your studio now' })
  checkGame()
  return true
}

/** Buy a streak freeze (up to the most that can be held); returns whether it was bought. */
export function buyFreeze(): boolean {
  const game = gameState()
  const price = freezePrice()
  if (game.freezes >= MAX_FREEZES || game.coins < price) return false
  updateGame((current) => ({ ...addCoins(current, -price), earned: current.earned, freezes: current.freezes + 1 }))
  showToast({ title: 'Streak freeze bought', detail: 'A missed day will not break your streak' })
  return true
}

/** The slots used now of a category, for tests and the shop's labels. */
export const placedCount = (game: GameState, category: ShopCategory): number =>
  slotsOf(placedItems(game), category).filter((slot) => placedItems(game)[slot]).length
