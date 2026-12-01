// The Runner's pictures, in the game palette (pixels.ts): the runner (the person of the studio
// room, in the look chosen for "You", with four frames of running and a stumble), the chord gates
// (a closed crate, its pieces when broken open), the ground (grass on dirt) and the skyline far behind.

import { sprite, sprites, type Sprite } from '../pixels'
import { ROOM_ITEMS } from '../roomArt'

// The runner's top half: the studio's person down to the belt (roomArt.ts)
const TOP_ROWS = 15
const TOP = ROOM_ITEMS.person.rows.slice(0, TOP_ROWS).join('\n')

// Four frames of legs (P trousers, k shoes), then a stumble
const LEGS = [`
...kPPPPk...
..kPPkkPPk..
.kPPk..kPPk.
kPPk....kPPk
kkk......kkk`, `
...kPPPPk...
...kPPkPk...
...kPkkPk...
...kPk.kPk..
..kkk..kkk..`, `
...kPPPPk...
....kPPk....
....kPPk....
....kPPk....
....kkkk....`, `
...kPPPPk...
...kPkPPk...
...kPkkPk...
..kPk.kPk...
..kkk..kkk..`]

/** The runner's frames: four of running, a fifth tripping. */
export const RUNNER_FRAMES: Sprite[] = LEGS.map((legs) => sprite(`${TOP}${legs}`))

/** The runner tripping: leaning forward, arms out. */
export const RUNNER_TRIP = sprite(`
......HHHH..
.....HHHHHH.
.....HFFFFH.
.....FkFFkF.
....FFFFFF..
..F.TTTTT.F.
..FTTTTTTTF.
...TTTTTTT..
...TTTTTT...
...PPPPPP...
..PP....PP..
.PP......PP.
kk........kk`)

export const RUNNER_ART = sprites({
  gate: `
kkkkkkkkkkkk
knnnnnnnnnnk
knuuuuuuuunk
knuNuuuuNunk
knuuNuuNuunk
knuuuNNuuunk
knuuuNNuuunk
knuuNuuNuunk
knuNuuuuNunk
knuuuuuuuunk
knnnnnnnnnnk
kkkkkkkkkkkk`,
  splinter: `
.n..u.......
..u....n..u.
n....u......
...n.....u..
.u.....n....`,
  ground: `
eeeeeeee
leeleeel
nnnnnnnn
nNnnnnNn
nnnnNnnn
NnnnnnnN
nnnNnnnn
nnnnnnnn`,
  dirt: `
nnnnnnnn
nNnnnnNn
nnnnNnnn
NnnnnnnN
nnnNnnnn
nnnnnnnn
nnNnnnnN
nnnnnnnn`,
  skyline: `
................................kkkk................
..........kkkk..................kKKk.....kkk.......
..........kKKk.......kkkkk......kKyk.....kKk.......
..kkk.....kKyk.......kKKKk......kKKk.....kKk...kkkk
..kKk.....kKKk.......kKyKk......kKKk.....kKk...kKKk
..kKk..kkkkKKkkkk....kKKKk..kkkkkKKkkk...kKkkkkkKyk
..kKk..kKKKKKKKKk....kKKKk..kKKKKKKKKk...kKKKKKKKKk
kkkKkkkkKyKKKyKKkkkkkkKKKkkkkKyKKKyKKkkkkkKKKKyKKKk
KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK`,
  coin: `
.yyy.
yoooy
yoyoy
yoooy
.yyy.`,
})
