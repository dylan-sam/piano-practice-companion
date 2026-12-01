// The achievements' pictures: a round medal (bronze, silver or gold) with a 10 by 10 picture in
// the middle, all in the game palette (pixels.ts).

import { recolor, sprite, sprites, stamp, type Sprite } from './pixels'

export type BadgeTier = 'bronze' | 'silver' | 'gold'

// F = the rim, H = the inside, h = its shine
const MEDAL = sprite(`
.....kkkkkk.....
...kkFFFFFFkk...
..kFFhhHHHHFFk..
.kFhhHHHHHHHHFk.
.kFhHHHHHHHHHFk.
kFhHHHHHHHHHHHFk
kFhHHHHHHHHHHHFk
kFHHHHHHHHHHHHFk
kFHHHHHHHHHHHHFk
kFHHHHHHHHHHHHFk
kFHHHHHHHHHHHHFk
.kFHHHHHHHHHHFk.
.kFHHHHHHHHHHFk.
..kFFHHHHHHFFk..
...kkFFFFFFkk...
.....kkkkkk.....
`)

const TIER_COLORS: Record<BadgeTier, Record<string, string>> = {
  bronze: { F: 'o', H: 'N', h: 'n' },
  silver: { F: 'G', H: 'K', h: 'g' },
  gold: { F: 'y', H: 'p', h: 'r' },
}

/** The pictures inside the medals, 10 by 10. */
export const BADGE_ICONS = sprites({
  note: `
.....yyy..
.....yyyy.
.....y..yy
.....y...y
.....y....
..yyyy....
.yyyyy....
.yyyyy....
..yyy.....
..........`,
  clock: `
...wwww...
..w....w..
.w...k..w.
w....k...w
w....kk..w
w........w
.w......w.
..w....w..
...wwww...
..........`,
  flame: `
....o.....
...oo.....
...ooo..o.
..oooo.oo.
..ooyooooo
.ooyyyoooo
.oyyyyyoo.
.oyywyyyo.
..oyyyyo..
...oooo...`,
  book: `
..........
.wwww.wwww
.wGGw.wGGw
.wwww.wwww
.wGGw.wGGw
.wwww.wwww
.wwwwkwwww
..cccccccc
..........
..........`,
  eye: `
..........
...wwww...
..w....w..
.w..cc..w.
w..ckkc..w
w..ckkc..w
.w..cc..w.
..w....w..
...wwww...
..........`,
  ear: `
...oooo...
..o....o..
.o..oo..o.
.o.o..o.o.
.o....o.o.
.o...o..o.
..o..o.o..
.....o.o..
...o..o...
....oo....`,
  sax: `
......yy..
.....y.y..
.....y....
....yy....
....y.....
...yy.....
..yy......
.yy..yy...
.yy.yyy...
..yyyy....`,
  keys: `
..........
wkwkwwkwkw
wkwkwwkwkw
wkwkwwkwkw
wwwwwwwwww
wwwwwwwwww
wwwwwwwwww
kkkkkkkkkk
..........
..........`,
  chord: `
.....yy...
GGGGyyyyGG
.....yy...
....yy....
GGGyyyyGGG
....yy....
.....yy...
GGGGyyyyGG
.....yy...
..........`,
  drum: `
..........
.k......k.
..k....k..
..wwwwww..
.wGGGGGGw.
.wrrrrrrw.
.wrwrrwrw.
.wrrrrrrw.
..wwwwww..
..........`,
  check: `
..........
.........l
........ll
.......ll.
l.....ll..
ll...ll...
.ll.ll....
..lll.....
...l......
..........`,
  star: `
....yy....
....yy....
...yyyy...
yyyyyyyyyy
.yyyyyyyy.
..yyyyyy..
..yyyyyy..
.yyy..yyy.
.yy....yy.
..........`,
  coin: `
...yyyy...
..yooooy..
.yoyyyyoy.
.yoyooyoy.
.yoyooyoy.
.yoyooyoy.
.yoyyyyoy.
..yooooy..
...yyyy...
..........`,
  house: `
....rr....
...rrrr...
..rrrrrr..
.rrrrrrrr.
rrrrrrrrrr
.uuuuuuuu.
.ucuuuucu.
.uuunnuuu.
.uuunnuuu.
..........`,
  band: `
....nn....
....n.....
....n.....
...unnu...
..uuuuuu..
..uuNNuu..
...uuuu...
..uuuuuu..
..uuNNuu..
...uuuu...`,
  alien: `
..........
..l....l..
...l..l...
..llllll..
.ll.ll.ll.
llllllllll
l.llllll.l
l.l....l.l
...ll.ll..
..........`,
  runner: `
.....ww...
.....ww...
...ccc....
..c.cc.w..
.w..cc....
....bb....
...b..b...
..b....b..
.b......w.
..........`,
  rain: `
.c....c...
.c....c..c
.c..c.c..c
....c....c
.c..c.c...
.c....c.c.
......c.c.
wkwkwwkwkw
wkwkwwkwkw
wwwwwwwwww`,
  crown: `
..........
y...yy...y
yy..yy..yy
yyyyyyyyyy
yyryyyyryy
yyyyyyyyyy
.yyyyyyyy.
..........
..........
..........`,
  target: `
...rrrr...
..rwwwwr..
.rwrrrrwr.
rwrwwwwrwr
rwrwrrwrwr
rwrwrrwrwr
rwrwwwwrwr
.rwrrrrwr.
..rwwwwr..
...rrrr...`,
  shield: `
.cccccccc.
.cwwwwwwc.
.cwccccwc.
.cwcwwcwc.
.cwcwwcwc.
.cwccccwc.
..cwwwwc..
...cwwc...
....cc....
..........`,
})

export type BadgeIcon = keyof typeof BADGE_ICONS

const made = new Map<string, Sprite>()

/** A medal: its tier's colours with a picture in the middle (greyed out while locked). */
export function badgeArt(icon: BadgeIcon, tier: BadgeTier, locked = false): Sprite {
  const id = `${icon} ${tier} ${locked}`
  const kept = made.get(id)
  if (kept) return kept
  let art = stamp(recolor(MEDAL, TIER_COLORS[tier]), BADGE_ICONS[icon], 3, 3)
  if (locked) art = recolor(art, LOCKED)
  made.set(id, art)
  return art
}

// A locked medal: every colour turned to a grey of about its lightness
const LOCKED: Record<string, string> = {
  p: 'K', r: 'g', o: 'g', y: 'G', l: 'G', e: 'g', t: 'K', b: 'K', B: 'g', c: 'G', C: 'G',
  w: 'G', n: 'K', N: 'K', u: 'g', s: 'G', S: 'g', d: 'K',
}
