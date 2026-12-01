// The studio room screen: the room as a pixel-art picture, and its shop below, by category.
// Buying places a thing at once; a thing owned can be put away or placed again for free. Band
// members can be dressed (hair, skin, top, trousers). Coins come from practice only.

import { useState } from 'react'
import { ROUTES } from '../router'
import { AppLink } from '../ui/AppLink'
import { MAX_FREEZES, updateGame, useGame } from './gameState'
import { PixelArt } from './PixelArt'
import { FLOOR_TILES, WALL_TILES } from './roomArt'
import { itemArt, LOOK_PARTS, nextLook, roomPicture, roomSize, slotCount, type LookPart } from './roomLayout'
import { blank, stamp, type Sprite } from './pixels'
import { buy, buyFreeze, CATEGORIES, FREE_FOR_TESTING, freezePrice, isPlaced, owns, place, priceOf, putAway, SHOP, type ShopCategory, type ShopItem } from './shop'
import { UI_ART } from './uiArt'
import './game.css'

const LOOK_NAMES: Record<LookPart, string> = { hair: 'Hair', skin: 'Skin', top: 'Top', trousers: 'Trousers' }

/** A swatch for a wallpaper, a floor or a room size: a small square of it. */
function swatch(item: ShopItem): Sprite | undefined {
  const tile = WALL_TILES[item.id as keyof typeof WALL_TILES] ?? FLOOR_TILES[item.id as keyof typeof FLOOR_TILES]
  if (!tile) return undefined
  let out = blank(16, 16)
  for (let y = 0; y < 16; y += tile.h) for (let x = 0; x < 16; x += tile.w) out = stamp(out, tile, x, y)
  return out
}

/** One thing of the shop: its picture, name, and what can be done with it. */
function ShopCard({ item, onLook }: { item: ShopItem; onLook: (id: string) => void }) {
  const game = useGame()
  const owned = owns(game, item)
  const placed = isPlaced(game, item.id)
  const slots = slotCount(roomSize(game), item.category)
  const art = item.category === 'size' ? UI_ART.room : swatch(item) ?? itemArt(game, item.id)
  const fixed = item.category === 'size' || item.category === 'wallpaper' || item.category === 'floor'
  /** Place an item owned, or put it away. */
  const toggle = () => updateGame((g) => (placed ? putAway(g, item.id) : place(g, item, slots)))
  return (
    <li className={`shop-card pixel-panel${placed ? ' placed' : ''}`}>
      {art && <PixelArt art={art} className="shop-art" />}
      <strong>{item.name}</strong>
      {!owned ? (
        <button className="pixel-button" disabled={game.coins < priceOf(item) || (slots === 0 && !fixed)} onClick={() => buy(item, slots)}
          title={slots === 0 && !fixed ? 'A bigger room has a place for this' : undefined}>
          {FREE_FOR_TESTING ? <>Free <s>{item.price}</s></> : <><PixelArt art={UI_ART.coin} className="game-icon-small" />{item.price}</>}
        </button>
      ) : placed && fixed ? <span className="shop-state">In your room</span> : (
        <button className="chip" onClick={toggle} disabled={!placed && slots === 0}>{placed ? 'Put away' : 'Place'}</button>
      )}
      {owned && item.category === 'band' && <button className="chip" onClick={() => onLook(item.id)}>Dress</button>}
    </li>
  )
}

/** The look editor of one band member. */
function LookEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const game = useGame()
  const item = SHOP.find((i) => i.id === id)
  const art = itemArt(game, id)
  return (
    <div className="look-editor pixel-panel" role="group" aria-label={`Dress ${item?.name}`}>
      {art && <PixelArt art={art} className="look-art" />}
      <div className="look-buttons">
        {LOOK_PARTS.map((part) => (
          <button key={part} className="pixel-button" onClick={() => updateGame((g) => ({ ...g, room: { ...g.room, [`look:${id}`]: nextLook(g, id, part) } }))}>
            {LOOK_NAMES[part]}
          </button>
        ))}
        <button className="chip" onClick={onClose}>Done</button>
      </div>
    </div>
  )
}

/** The studio room screen. */
export function StudioRoom() {
  const game = useGame()
  const [category, setCategory] = useState<ShopCategory>('keys')
  const [dressing, setDressing] = useState<string | null>(null)
  const items = SHOP.filter((item) => item.category === category)
  return (
    <div className="home game-page studio-page">
      <header className="home-header">
        <AppLink to={ROUTES.home} className="home-back" label="Back to the main menu">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
          Main menu
        </AppLink>
        <h1 className="pixel-font">My studio</h1>
        <p>Practise to earn coins, then make this room yours. Nothing here costs real money.
          {FREE_FOR_TESTING && ' For now everything is free, to try it all out.'}</p>
      </header>

      <div className="studio-room pixel-panel">
        <PixelArt art={roomPicture(game)} className="studio-picture" label="Your studio room" />
      </div>

      <div className="studio-bar">
        <span className="game-counter"><PixelArt art={UI_ART.coin} className="game-icon" /><strong>{game.coins}</strong><span>coins</span></span>
        <button className="pixel-button" onClick={buyFreeze} disabled={game.freezes >= MAX_FREEZES || game.coins < freezePrice()}
          title="A streak freeze keeps your streak over a missed day">
          <PixelArt art={UI_ART.freeze} className="game-icon-small" />Streak freeze ({game.freezes}/{MAX_FREEZES}) · <PixelArt art={UI_ART.coin} className="game-icon-small" />{freezePrice()}
        </button>
      </div>

      {dressing && <LookEditor id={dressing} onClose={() => setDressing(null)} />}

      <div className="shop-tabs" role="tablist" aria-label="Shop">
        {CATEGORIES.map((c) => (
          <button key={c.id} role="tab" aria-selected={category === c.id} className="chip" onClick={() => setCategory(c.id)}>{c.name}</button>
        ))}
      </div>
      <ul className="shop-grid" role="tabpanel">
        {items.map((item) => <ShopCard key={item.id} item={item} onLook={setDressing} />)}
      </ul>
    </div>
  )
}
