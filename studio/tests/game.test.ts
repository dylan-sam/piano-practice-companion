// The game: missions, streak freezes and bonuses, achievements, the shop and the room picture
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { addPracticeTime, dayKey, loadPracticeLog, type PracticeLog } from '../src/library/practiceLog'
import { ACHIEVEMENTS, achievementProgress } from '../src/game/achievements'
import { badgeArt, BADGE_ICONS } from '../src/game/badgeArt'
import { achievementStats, checkGame, collectGift, recordGame, swapMission, DAILY_GIFT } from '../src/game/gameCheck'
import { addCoins, gameState, newGame, reloadGame, updateGame } from '../src/game/gameState'
import { MISSIONS, missionsOf, swapFor } from '../src/game/missions'
import { mirror, pixelRuns, recolor, sprite, stamp } from '../src/game/pixels'
import { ROOM_ITEMS } from '../src/game/roomArt'
import { personArt, roomPicture, slotCount } from '../src/game/roomLayout'
import { buy, buyFreeze, FREE_FOR_TESTING, isPlaced, priceOf, putAway, SHOP, shopItem } from '../src/game/shop'
import { gameStreak, rewardStreak, spendFreezes } from '../src/game/streak'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } })
  reloadGame()
})
afterEach(() => store.clear())

const DAY = 86_400_000
const today = new Date('2026-12-10T15:00:00')
const daysAgo = (n: number) => dayKey(new Date(today.getTime() - n * DAY))

/** A log with a minute or more of practice on the days given (days ago). */
function logOf(...back: number[]): PracticeLog {
  return Object.fromEntries(back.map((n) => [daysAgo(n), { seconds: { ear: 120 }, right: {}, judged: {} }]))
}

describe('pixels', () => {
  test('sprites are padded to one width and drawn as runs', () => {
    const art = sprite('\nkk.\nk\n')
    expect(art).toEqual({ w: 3, h: 2, rows: ['kk.', 'k..'] })
    expect(pixelRuns(art)).toEqual([{ x: 0, y: 0, length: 2, color: '#1a1c2c' }, { x: 0, y: 1, length: 1, color: '#1a1c2c' }])
    expect(mirror(art).rows).toEqual(['.kk', '..k'])
    expect(recolor(art, { k: 'w' }).rows[0]).toBe('ww.')
    expect(stamp(art, sprite('w'), 2, 1).rows).toEqual(['kk.', 'k.w'])
  })

  test('every picture uses palette keys only (band members once dressed)', () => {
    const keys = /^[.kproyletbBcCwGgKnNusSd]*$/
    for (const icon of Object.keys(BADGE_ICONS) as (keyof typeof BADGE_ICONS)[]) {
      for (const tier of ['bronze', 'silver', 'gold'] as const) expect(badgeArt(icon, tier).rows.join('')).toMatch(keys)
    }
    for (const [name, art] of Object.entries(ROOM_ITEMS)) {
      if (name !== 'person') expect(art.rows.join(''), name).toMatch(keys)
    }
    expect(personArt(newGame(), 'char-sax').rows.join('')).toMatch(keys)
  })
})

describe('missions', () => {
  test('a day has one mission of each kind, the same all day', () => {
    const ids = missionsOf('2026-12-10')
    expect(ids).toHaveLength(3)
    expect(ids.map((id) => MISSIONS.find((m) => m.id === id)!.kind)).toEqual(['time', 'answers', 'variety'])
    expect(missionsOf('2026-12-10')).toEqual(ids)
    expect(ids).not.toContain(swapFor(ids[0], ids, '2026-12-10'))
  })

  test('a mission done is rewarded once, and all three give a bonus', () => {
    checkGame(today)
    updateGame((g) => ({ ...g, missions: { ...g.missions, ids: ['minutes10', 'right30', 'step'] } }))
    addPracticeTime('ear', 600, today)
    checkGame(today)
    expect(gameState().missions.done).toEqual(['minutes10'])
    const coins = gameState().coins
    checkGame(today)
    expect(gameState().coins).toBe(coins)
    const log = loadPracticeLog()
    log[dayKey(today)].right = { ear: 30 }
    store.set('eartraining:practice-log', JSON.stringify(log))
    recordGame('lessonStep', 1, today)
    expect(gameState().missions.done).toEqual(['minutes10', 'right30', 'step'])
    expect(gameState().totals.mission).toBe(3)
  })

  test('one mission can be swapped a day, not one done', () => {
    checkGame(today)
    const [first, second] = gameState().missions.ids
    swapMission(first, today)
    expect(gameState().missions.ids[0]).not.toBe(first)
    swapMission(second, today)
    expect(gameState().missions.ids[1]).toBe(second)
  })

  test('the daily gift comes once a day', () => {
    collectGift(today)
    collectGift(today)
    expect(gameState().coins).toBe(DAILY_GIFT)
  })
})

describe('the streak', () => {
  test('a freeze keeps a missed day, when one is held', () => {
    const log = logOf(3, 2) // yesterday missed
    const { game, used } = spendFreezes(newGame(), log, today)
    expect(used).toBe(1)
    expect(game.freezes).toBe(0)
    expect(gameStreak(game, log, today).current).toBe(3)
    // Without a freeze the run is broken
    expect(spendFreezes({ ...newGame(), freezes: 0 }, log, today).used).toBe(0)
  })

  test('more days missed than freezes held are not frozen', () => {
    expect(spendFreezes(newGame(), logOf(4, 3), today).used).toBe(0)
  })

  test('bonuses and a freeze are given once per run', () => {
    const log = logOf(0, 1, 2, 3, 4, 5, 6)
    const first = rewardStreak({ ...newGame(), freezes: 0 }, log, today)
    expect(first.given).toEqual([[3, 20], [7, 50]])
    expect(first.freezes).toBe(1)
    expect(first.game.coins).toBe(70)
    const again = rewardStreak(first.game, log, today)
    expect(again.given).toEqual([])
    expect(again.game.freezes).toBe(1)
  })
})

describe('achievements', () => {
  test('progress is measured from practice, and unlocking gives coins', () => {
    const stats = achievementStats(newGame(), logOf(0, 1, 2), 0, today)
    const streak3 = ACHIEVEMENTS.find((a) => a.id === 'streak3')!
    expect(achievementProgress(streak3, stats, {})).toBe(1)
    store.set('eartraining:practice-log', JSON.stringify(logOf(0, 1, 2)))
    checkGame(today)
    expect(gameState().achievements['streak3']).toBe(dayKey(today))
    expect(gameState().achievements['first-notes']).toBeTruthy()
    expect(gameState().coins).toBeGreaterThan(0)
  })

  test('every achievement has a reachable goal', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    for (const a of ACHIEVEMENTS) expect(a.goal, a.id).toBeGreaterThan(0)
  })
})

describe('the studio shop', () => {
  test('buying spends coins, keeps earned coins and places the thing', () => {
    updateGame((g) => addCoins(g, 300))
    const sofa = shopItem('seat-sofa')!
    expect(buy(sofa, 1)).toBe(true)
    expect(gameState().coins).toBe(300 - priceOf(sofa))
    expect(gameState().earned).toBe(300)
    expect(isPlaced(gameState(), 'seat-sofa')).toBe(true)
    expect(buy(sofa, 1)).toBe(false)
    updateGame((g) => putAway(g, 'seat-sofa'))
    expect(isPlaced(gameState(), 'seat-sofa')).toBe(false)
  })

  test('not enough coins buys nothing (unless the shop is free for testing); freezes stop at three', () => {
    expect(buy(shopItem('keys-grand')!, 1)).toBe(FREE_FOR_TESTING)
    updateGame((g) => addCoins(g, 1000))
    expect(buyFreeze()).toBe(true)
    expect(buyFreeze()).toBe(true)
    expect(buyFreeze()).toBe(false)
    expect(gameState().freezes).toBe(3)
  })

  test('every item has a picture, and the room is drawn at each size', () => {
    for (const item of SHOP.filter((i) => !['size', 'wallpaper', 'floor', 'band'].includes(i.category))) {
      expect(ROOM_ITEMS[item.id as keyof typeof ROOM_ITEMS], item.id).toBeTruthy()
    }
    for (const size of ['size-small', 'size-medium', 'size-large'] as const) {
      const room = roomPicture({ ...newGame(), room: { 'size:0': size } })
      expect(room.h).toBe(72)
      expect(room.rows.every((row) => row.length === room.w)).toBe(true)
      expect(slotCount(size, 'band')).toBeGreaterThanOrEqual(2)
    }
  })
})
