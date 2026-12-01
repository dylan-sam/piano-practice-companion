// The studio room as one picture: its size, where each category's things stand (slots), and the
// room drawn from what is placed: wallpaper and floor tiles, wall things, floor things, then the
// rug and whoever stands in front. Band members wear the look chosen for them.

import { blank, recolor, stamp, type Sprite } from './pixels'
import { FLOOR_TILES, ROOM_ITEMS, WALL_TILES, type RoomArt } from './roomArt'
import type { GameState } from './gameState'
import { placedItems, shopItem, type ShopCategory } from './shop'

export type RoomSize = 'size-small' | 'size-medium' | 'size-large'

/** Where a thing stands: its centre, and its top (wall things) or bottom (floor things). */
interface Slot {
  category: ShopCategory
  x: number
  top?: number
  bottom?: number
}

const HEIGHT = 72
const WALL = 46 // rows of wall; the skirting board, then the floor below

// Slots by room size, in drawing order (back to front)
const SLOTS: Record<RoomSize, { width: number; slots: Slot[] }> = {
  'size-small': {
    width: 112,
    slots: [
      { category: 'window', x: 28, top: 7 }, { category: 'art', x: 76, top: 8 }, { category: 'shelf', x: 76, top: 27 },
      { category: 'lamp', x: 6, bottom: 62 }, { category: 'plant', x: 104, bottom: 63 }, { category: 'seat', x: 86, bottom: 63 },
      { category: 'instrument', x: 20, bottom: 63 }, { category: 'keys', x: 52, bottom: 62 },
      { category: 'rug', x: 56, bottom: 71 }, { category: 'band', x: 38, bottom: 71 }, { category: 'band', x: 70, bottom: 71 },
      { category: 'pet', x: 96, bottom: 71 },
    ],
  },
  'size-medium': {
    width: 144,
    slots: [
      { category: 'window', x: 30, top: 7 }, { category: 'art', x: 72, top: 8 }, { category: 'art', x: 118, top: 8 },
      { category: 'shelf', x: 118, top: 27 },
      { category: 'lamp', x: 6, bottom: 62 }, { category: 'plant', x: 137, bottom: 63 }, { category: 'seat', x: 116, bottom: 63 },
      { category: 'instrument', x: 20, bottom: 63 }, { category: 'instrument', x: 92, bottom: 63 }, { category: 'keys', x: 54, bottom: 62 },
      { category: 'rug', x: 70, bottom: 71 }, { category: 'band', x: 36, bottom: 71 }, { category: 'band', x: 72, bottom: 71 },
      { category: 'band', x: 104, bottom: 71 }, { category: 'pet', x: 128, bottom: 71 },
    ],
  },
  'size-large': {
    width: 176,
    slots: [
      { category: 'window', x: 30, top: 7 }, { category: 'window', x: 146, top: 7 }, { category: 'art', x: 74, top: 8 },
      { category: 'art', x: 104, top: 8 }, { category: 'shelf', x: 89, top: 27 },
      { category: 'lamp', x: 6, bottom: 62 }, { category: 'lamp', x: 170, bottom: 62 }, { category: 'plant', x: 157, bottom: 63 },
      { category: 'plant', x: 120, bottom: 63 }, { category: 'seat', x: 138, bottom: 63 },
      { category: 'instrument', x: 20, bottom: 63 }, { category: 'instrument', x: 96, bottom: 63 }, { category: 'instrument', x: 112, bottom: 63 },
      { category: 'keys', x: 56, bottom: 62 },
      { category: 'rug', x: 86, bottom: 71 }, { category: 'band', x: 36, bottom: 71 }, { category: 'band', x: 74, bottom: 71 },
      { category: 'band', x: 104, bottom: 71 }, { category: 'band', x: 134, bottom: 71 }, { category: 'pet', x: 160, bottom: 71 },
    ],
  },
}

/** The room size placed now. */
export function roomSize(game: GameState): RoomSize {
  const size = placedItems(game)['size:0']
  return size in SLOTS ? (size as RoomSize) : 'size-small'
}

/** How many things of a category the room has room for. */
export function slotCount(size: RoomSize, category: ShopCategory): number {
  if (category === 'size' || category === 'wallpaper' || category === 'floor') return 1
  return SLOTS[size].slots.filter((slot) => slot.category === category).length
}

// A band member's look: hair, skin, top and trousers, as palette keys
export const LOOK_PARTS = ['hair', 'skin', 'top', 'trousers'] as const
export type LookPart = typeof LOOK_PARTS[number]
export const LOOK_CHOICES: Record<LookPart, string[]> = {
  hair: ['N', 'k', 'n', 'y', 'o', 'G', 'r', 'p'],
  skin: ['s', 'S', 'd'],
  top: ['B', 'r', 'e', 't', 'p', 'y', 'w', 'K', 'o'],
  trousers: ['K', 'b', 'N', 'g', 'k'],
}
const DEFAULT_LOOKS: Record<string, string> = {
  'char-you': 'N,s,B,K', 'char-bass': 'k,d,r,b', 'char-drums': 'o,s,e,K', 'char-sax': 'G,S,r,N', 'char-producer': 'p,S,t,k',
}

// The shade of each palette colour, for the shaded parts of a person (hair, skin, top, trousers)
const SHADE: Record<string, string> = {
  y: 'o', o: 'r', r: 'p', l: 'e', e: 't', c: 'B', B: 'b', C: 'c', w: 'G', G: 'g', g: 'K', K: 'k', n: 'N', N: 'k',
  u: 'n', s: 'S', S: 'd', d: 'N', p: 'k', t: 'b', b: 'k', k: 'K',
}

/** The palette keys a look puts on a person's stand-in keys (H F T P and their shades I J U Q). */
export function dressKeys(look: Record<LookPart, string>): Record<string, string> {
  return {
    H: look.hair, I: SHADE[look.hair], F: look.skin, J: SHADE[look.skin], T: look.top, U: SHADE[look.top],
    P: look.trousers, Q: SHADE[look.trousers],
  }
}

/** A band member's look, as {part: palette key}. */
export function lookOf(game: GameState, id: string): Record<LookPart, string> {
  const keys = (game.room[`look:${id}`] || DEFAULT_LOOKS[id] || DEFAULT_LOOKS['char-you']).split(',')
  return Object.fromEntries(LOOK_PARTS.map((part, i) => [part, LOOK_CHOICES[part].includes(keys[i]) ? keys[i] : LOOK_CHOICES[part][0]])) as Record<LookPart, string>
}

/** A band member's look with one part changed to its next choice. */
export function nextLook(game: GameState, id: string, part: LookPart): string {
  const look = lookOf(game, id)
  const choices = LOOK_CHOICES[part]
  look[part] = choices[(choices.indexOf(look[part]) + 1) % choices.length]
  return LOOK_PARTS.map((p) => look[p]).join(',')
}

/** A band member's picture: the person in their look, with their hat and what they hold. */
export function personArt(game: GameState, id: string): Sprite {
  const item = shopItem(id)
  let person = recolor(ROOM_ITEMS.person, dressKeys(lookOf(game, id)))
  if (item?.hat) person = stamp(person, ROOM_ITEMS[item.hat as RoomArt], 0, 0)
  const held = item?.holds && ROOM_ITEMS[item.holds.art as RoomArt]
  if (!held || !item.holds) return person
  const width = Math.max(person.w, item.holds.x + held.w)
  return stamp(stamp(blank(width, person.h), person, 0, 0), held, item.holds.x, item.holds.y)
}

/** The picture of a thing in the room (band members in their look). */
export function itemArt(game: GameState, id: string): Sprite | undefined {
  if (shopItem(id)?.category === 'band') return personArt(game, id)
  return ROOM_ITEMS[id as RoomArt]
}

/** A tile repeated over a band of rows of a picture (what spills below is drawn over next). */
function tiled(base: Sprite, tile: Sprite, top: number, height: number): Sprite {
  let out = base
  for (let y = top; y < top + height; y += tile.h) {
    for (let x = 0; x < base.w; x += tile.w) out = stamp(out, tile, x, y)
  }
  return out
}

/** The whole room, drawn from what is placed. */
export function roomPicture(game: GameState): Sprite {
  const size = roomSize(game)
  const { width, slots } = SLOTS[size]
  const room = placedItems(game)
  let picture = blank(width, HEIGHT, 'k')
  picture = tiled(picture, WALL_TILES[room['wallpaper:0'] as keyof typeof WALL_TILES] ?? WALL_TILES['wall-plain'], 0, WALL)
  picture = stamp(picture, blank(width, 2, 'N'), 0, WALL)
  picture = tiled(picture, FLOOR_TILES[room['floor:0'] as keyof typeof FLOOR_TILES] ?? FLOOR_TILES['floor-wood'], WALL + 2, HEIGHT - WALL - 2)
  const used: Partial<Record<ShopCategory, number>> = {}
  for (const slot of slots) {
    const index = used[slot.category] ?? 0
    used[slot.category] = index + 1
    const id = room[`${slot.category}:${index}`]
    const art = id ? itemArt(game, id) : undefined
    if (!art) continue
    const x = Math.round(slot.x - art.w / 2)
    const y = slot.top ?? (slot.bottom ?? HEIGHT) - art.h
    picture = stamp(picture, art, x, y)
  }
  return picture
}
