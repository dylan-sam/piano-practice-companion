// Survival's pictures, in the game palette (pixels.ts): a look per kind of enemy, so they are
// told apart at a glance (chord bats, scale ghosts, interval slimes, each with two frames), the
// boss bat, and the XP gems.

import { sprites } from '../pixels'

export const SURVIVAL_ART = sprites({
  bat1: `
k..............k
kk............kk
krk...kkkk...krk
krrk.krrrrk.krrk
krrrkryrryrkrrrk
.krrrrrrrrrrrkk.
..kkrrrrrrrrkk..
....krrrrrk.....
.....kr..rk.....
......k..k......`,
  bat2: `
................
......kkkk......
.....krrrrk.....
..kkkryrryrkkk..
.krrrrrrrrrrrk..
krrrrrrrrrrrrrk.
krrrkrrrrrkrrrk.
krrk.kr..rk.krrk
krk...k..k...krk
kk............kk`,
  ghost1: `
....kkkkkk....
...kwwwwwwk...
..kwwwwwwwwk..
.kwwkkwwkkwwk.
.kwwkcwwkcwwk.
.kwwwwwwwwwwk.
.kwwwwkkwwwwk.
.kwwwwwwwwwwk.
.kwwwwwwwwwwk.
.kwkwwkwwkwwk.
.kk.kk.kk.kkk.`,
  ghost2: `
....kkkkkk....
...kwwwwwwk...
..kwwwwwwwwk..
.kwwkkwwkkwwk.
.kwwkcwwkcwwk.
.kwwwwwwwwwwk.
.kwwwwkkwwwwk.
.kwwwwwwwwwwk.
.kwwwwwwwwwwk.
.kwwkwwkwwkwk.
.kkk.kk.kk.kk.`,
  slime1: `
................
......kkkk......
....kkllllkk....
...klllllllllk..
..klllwllllllk..
..kllkllllkllk..
.kllllllllllllk.
.kllllleelllllk.
kllllllllllllllk
kkkkkkkkkkkkkkkk`,
  slime2: `
.....kkkkkk.....
...kkllllllkk...
..kllwllllllk...
..kllkllllkllk..
.kllllllllllllk.
.klllllleellllk.
kllllllllllllllk
kllllllllllllllk
kllllllllllllllk
kkkkkkkkkkkkkkkk`,
  gem: `
..kk..
.kCCk.
kCwCck
kCCcck
.kcck.
..kk..`,
  bigGem: `
...kk...
..kyyk..
.kywyok.
kyyyyook
kyyyoook
.kyoook.
..kook..
...kk...`,
})
