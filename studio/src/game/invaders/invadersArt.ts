// The pictures of Interval & Chord Invaders, in the game palette (pixels.ts): three kinds of
// invaders shaped like notes (a whole note, a quarter note and an eighth note, each with two
// frames of a march), the player's cannon, a shield block and the explosion.

import { sprites } from '../pixels'

export const INVADER_ART = sprites({
  whole1: `
...llllll...
.llllllllll.
lll.kllk.lll
llllllllllll
lll.llll.lll
.llllllllll.
..l......l..
.l........l.`,
  whole2: `
...llllll...
.llllllllll.
lll.kllk.lll
llllllllllll
lll.llll.lll
.llllllllll.
..l......l..
...l....l...`,
  quarter1: `
.........C..
.........C..
.........C..
...CCCCCCC..
..CCkCCkCC..
..CCCCCCCC..
...CCCCCC...
..C.C..C.C..`,
  quarter2: `
.........C..
.........C..
.........C..
...CCCCCCC..
..CCkCCkCC..
..CCCCCCCC..
...CCCCCC...
.C..C..C..C.`,
  eighth1: `
.......yy...
.......y.yy.
.......y...y
...yyyyy....
..yykyyky...
..yyyyyyy...
...yyyyy....
..y.y..y.y..`,
  eighth2: `
.......yy...
.......y.yy.
.......y..y.
...yyyyy....
..yykyyky...
..yyyyyyy...
...yyyyy....
.y..y..y..y.`,
  cannon: `
......ww......
.....wwww.....
.....wwww.....
.cccccccccccc.
cccccccccccccc
cccccccccccccc
cccccccccccccc`,
  shield: `
..eeeeeeee..
.eeeeeeeeee.
eeeeeeeeeeee
eeeeeeeeeeee
eeee....eeee
eee......eee`,
  boom: `
..y...o..y..
...y..o.y...
.o..y...y.o.
....ywwy....
yoo.wwww.ooy
....ywwy....
.o.y....y.o.
...y.o..y...
..y..o...y..`,
  heart: `
.rr.rr.
rrrrrrr
rrrrrrr
.rrrrr.
..rrr..
...r...`,
})
