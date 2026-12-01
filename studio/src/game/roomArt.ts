// The studio room's pictures, in the game palette (pixels.ts): wallpaper and floor tiles
// (repeated across the room), and the things placed in it. Characters are drawn with stand-in
// keys recoloured by their look: H hair, F skin, T top, P trousers, and I, J, U, Q their shades.

import { sprites } from './pixels'

/** Wallpapers: 8 by 8 tiles. */
export const WALL_TILES = sprites({
  'wall-plain': `
yyyyyyyy
yyyyyyyy
yyyyyyyy
yyyyyyyy
yyyyyyyy
yyyyyyyy
yyyyyyyy
yyyyyyyy`,
  'wall-stripes': `
ttCCttCC
ttCCttCC
ttCCttCC
ttCCttCC
ttCCttCC
ttCCttCC
ttCCttCC
ttCCttCC`,
  'wall-brick': `
rrrrrrro
rrrrrrro
oooooooo
rrrorrrr
rrrorrrr
oooooooo
rrrrrrro
rrrrrrro`,
  'wall-wood': `
unnuunnu
unnuunnu
unnuunnu
unnuunnu
unnuunnu
unNuunnu
unnuunNu
unnuunnu`,
  'wall-night': `
bbbbbbbb
bbbbbwbb
bbbbbbbb
bbbbbbbb
bbwbbbbb
bbbbbbbb
bbbbbbBb
bbbbbbbb`,
  'wall-notes': `
GGGGGGGG
GGwGGGGG
GGwGGGGG
GwwGGGGG
GwwGGkGG
GGGGGkGG
GGGGkkGG
GGGGkkGG`,
  'wall-checks': `
ppppKKKK
ppppKKKK
ppppKKKK
ppppKKKK
KKKKpppp
KKKKpppp
KKKKpppp
KKKKpppp`,
})

/** Floors: 8 by 4 tiles. */
export const FLOOR_TILES = sprites({
  'floor-wood': `
uuuuuuun
uuuuuuun
nnnnnnnn
uuunuuuu`,
  'floor-dark': `
nnnnnnnN
nnnnnnnN
NNNNNNNN
nnnNnnnn`,
  'floor-checker': `
wwwwkkkk
wwwwkkkk
kkkkwwww
kkkkwwww`,
  'floor-carpet': `
BBBBBBBB
BBBcBBBB
BBBBBBBB
BBBBBBcB`,
  'floor-concrete': `
GGGGGGGg
GGGgGGGG
GGGGGGGG
gGGGGgGG`,
})

/** The things placed in the room. */
export const ROOM_ITEMS = sprites({
  'window-day': `
kkkkkkkkkkkkkkkkkkkkkk
kwwwwwwwwwwwwwwwwwwwwk
kwccccccccwwccccccccwk
kwccwwccccwwccccccccwk
kwcwwwwcccwwcccwwcccwk
kwccccccccwwccwwwwccwk
kwccccccccwwccccccccwk
kwwwwwwwwwwwwwwwwwwwwk
kwccccccccwwccccccccwk
kwcccceeeewweeeeccccwk
kwceeeeeeewweeeeeeecwk
kweeeeeeeewweeeeeeeewk
kwwwwwwwwwwwwwwwwwwwwk
kkkkkkkkkkkkkkkkkkkkkk`,
  'window-night': `
kkkkkkkkkkkkkkkkkkkkkk
kGGGGGGGGGGGGGGGGGGGGk
kGbbbbbbbbGGbbbbbbbbGk
kGbwbbbbbbGGbbbbyybbGk
kGbbbbbbbbGGbbbyybbbGk
kGbbbbbbwbGGbbbyybbbGk
kGbbbbbbbbGGbbbbyybbGk
kGGGGGGGGGGGGGGGGGGGGk
kGbbbbbbbbGGbbbbbbbbGk
kGbbbbbbbbGGbwbbbbbbGk
kGbKKbKKbKGGbKbKbKbKGk
kGKKbKKbKKGGbKKKbKKKGk
kGGGGGGGGGGGGGGGGGGGGk
kkkkkkkkkkkkkkkkkkkkkk`,
  'art-sax': `
kkkkkkkkkkkk
kooooooooook
koooooyyoook
kooooyoyoook
koooooyooook
kooooyyooook
koooyyoooook
kooyyooyyook
kooyyoyyyook
koooyyyyoook
kooooooooook
kkkkkkkkkkkk`,
  'art-record': `
kkkkkkkkkkkk
kGGGGGGGGGGk
kGGkkkkkkGGk
kGkkKkkKkkGk
kGkKkrrkKkGk
kGkkkrrkkkGk
kGkKkkkkKkGk
kGGkkkkkkGGk
kGGGGGGGGGGk
kGwwwwwwwwGk
kGGGGGGGGGGk
kkkkkkkkkkkk`,
  'art-staff': `
nnnnnnnnnnnnnn
nwwwwwwwwwwwwn
nwkkkkkkkkkkwn
nwwwwwwkwwwwwn
nwkkkkkkkkkkwn
nwwwwkkkwwwwwn
nwkkkkkkkkkkwn
nwwwwwwwwkwwwn
nwkkkkkkkkkkwn
nwwwwwwwkkwwwn
nnnnnnnnnnnnnn`,
  'art-neon': `
.....CC.....
.....CCCC...
.....C..CC..
.....C...C..
.....C......
..CCCC......
.CCCCC......
.CCCCC......
..CCC.......`,
  'shelf-records': `
.rkBkyktkrkpkBkykt......
.rkBkyktkrkpkBkykt..ee..
.rkBkyktkrkpkBkykt.eeee.
.rkBkyktkrkpkBkykt.nnnn.
NNNNNNNNNNNNNNNNNNNNNNNN
.N....................N.`,
  'shelf-books': `
..r.........B...........
.rrB.ye.t..BBo.p.yy.....
.rrB.ye.tt.BBo.pp.yyy...
.rrB.yettt.BBoopp..yyy..
.rrByyettt.BBoopp...yyy.
NNNNNNNNNNNNNNNNNNNNNNNN
.N....................N.`,
  'lamp-floor': `
..kkkk..
.kyyyyk.
kyyyyyyk
kkkkkkkk
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
...kk...
..kkkk..
.kkkkkk.`,
  'lamp-lava': `
..kkkk..
..kppk..
.kprrpk.
.kpprpk.
.kprppk.
.krrrpk.
.kpprpk.
..kkkk..
.kggggk.
kkkkkkkk`,
  'plant-fern': `
..e....e....
...e..e..e..
.e.ee.ee.e..
..eleelele..
.eelleelee..
e.elelelle.e
.eeeleeeee..
...eleele...
..kkkkkkkk..
..knnnnnnk..
...knnnnk...
...knnnnk...
...kkkkkk...`,
  'plant-cactus': `
.....ee.....
....eeee....
.e..eeee....
.ee.eeee.ee.
.ee.eeee.ee.
.eeeeeee.ee.
..eeeeeeeee.
....eeee....
....eeee....
..kkkkkkkk..
..koooooook.
...kooook...
...kkkkkk...`,
  'seat-sofa': `
...kkkkkkkkkkkkkkkkkkkk...
..krrrrrrrrrrrrrrrrrrrrk..
..krrrrrrrrrrrrrrrrrrrrk..
..krrrrrrrrrrrrrrrrrrrrk..
.kkrrrrrrrrrrrrrrrrrrrrkk.
krrkkkkkkkkkkkkkkkkkkkkrrk
krrkoooooooookooooooookrrk
krrkoooooooookooooooookrrk
krrkkkkkkkkkkkkkkkkkkkkrrk
krrrrrrrrrrrrrrrrrrrrrrrrk
kkkkkkkkkkkkkkkkkkkkkkkkkk
.kN....................Nk.`,
  'seat-armchair': `
..kkkkkkkkkk..
..kBBBBBBBBk..
..kBBBBBBBBk..
.kkBBBBBBBBkk.
kBBkkkkkkkkBBk
kBBkcccccckBBk
kBBkkkkkkkkBBk
kBBBBBBBBBBBBk
kkkkkkkkkkkkkk
.kN........Nk.`,
  'seat-beanbag': `
....kkkkk.....
..kkyyyyykk...
.kyyyyyyyyyk..
kyyyyyyyyyyyk.
kyyoyyyyyyyyyk
kyyyyyyyoyyyyk
.kkyyyyyyyykk.
...kkkkkkkk...`,
  'rug-red': `
.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.
krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk
kryyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyrk
krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk
.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.`,
  'rug-round': `
.........kkkkkkcccccccckkkkkk.........
...kkkccccccccccBBBBBBcccccccccckkk...
.kkccccccBBBBBBBBBBBBBBBBBBBBcccccckk.
kkccccccBBBBBBBBBBBBBBBBBBBBBBcccccckk
.kkccccccBBBBBBBBBBBBBBBBBBBBcccccckk.
...kkkccccccccccBBBBBBcccccccccckkk...
.........kkkkkkcccccccckkkkkk.........`,
  'rug-persian': `
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kppppppppppppppppppppppppppppppppppppppk
kpyrprpyrprpyrprpyrprpyrprpyrprpyrprpypk
kprrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrpk
kpyrprpyrprpyrprpyrprpyrprpyrprpyrprpypk
kppppppppppppppppppppppppppppppppppppppk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk`,
  'keys-starter': `
kkkkkkkkkkkkkkkkkkkkkkkkkkkk
kKKKKKKrKKKyKKKKKKKKKKKKKKKk
kwkwkwwkwkwkwwkwkwwkwkwkwwkk
kwkwkwwkwkwkwwkwkwwkwkwkwwkk
kwwwwwwwwwwwwwwwwwwwwwwwwwwk
kkkkkkkkkkkkkkkkkkkkkkkkkkkk
.....kk..............kk.....
......kk............kk......
.......kk..........kk.......
........kk........kk........
.........kk......kk.........
..........kk....kk..........
.........kk.kkkk.kk.........
........kk........kk........
.......kk..........kk.......
......kkk..........kkk......`,
  'keys-upright': `
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kNNNNNNNNNNNNNNNNNNNNNNNNNNNNk
kNnnnnnnnnnnnnnnnnnnnnnnnnnnNk
kNnnnnnnnnnnnnnnnnnnnnnnnnnnNk
kNnnnnnnnnnwwwwwwnnnnnnnnnnnNk
kNnnnnnnnnnwkkkkwnnnnnnnnnnnNk
kNnnnnnnnnnwwwwwwnnnnnnnnnnnNk
kNnnnnnnnnnnnnnnnnnnnnnnnnnnNk
kNnnnnnnnnnnnnnnnnnnnnnnnnnnNk
kNNNNNNNNNNNNNNNNNNNNNNNNNNNNk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kwkwkwwkwkwkwwkwkwwkwkwkwwkwkk
kwkwkwwkwkwkwwkwkwwkwkwkwwkwkk
kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
.kNnnnnnnnnnnnnnnnnnnnnnnnnNk.
.kNnnnnnnnnnnnnnnnnnnnnnnnnNk.
.kNnnnnnnnnnnnnnnnnnnnnnnnnNk.
.kNnnnnnnnnnnnnnnnnnnnnnnnnNk.
.kNnnnnnnnnnnnnnnnnnnnnnnnnNk.
.kNnnnnnnnnnnnnnnnnnnnnnnnnNk.
.kNnnnnnnnnnnyyyynnnnnnnnnnNk.
.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.`,
  'keys-rhodes': `
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
krrrrrrrrrrrrrrrrrrrrrrrrrrrrk
krrrrrrrGGGGGGGGGGGGGGrrrrrrrk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kwkwkwwkwkwkwwkwkwwkwkwkwwkwkk
kwkwkwwkwkwkwwkwkwwkwkwkwwkwkk
kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
..kk......................kk..
..kk......................kk..
..kk......................kk..
..kk......................kk..
..kk......................kk..
..kk......................kk..
.kkkk....................kkkk.`,
  'keys-grand': `
.................kkkkkkkkkkkkkkkkkkk........
..............kkkkkkkkkkkkkkkkkkkkkkkkkk....
...........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.
.........kkkKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kwkwkwwkwkwkwwkwkwwkwkkKKKKKKKKKKKKKKKKKKKKk
kwkwkwwkwkwkwwkwkwwkwkkKKKKKKKKKKKKKKKKKKKKk
kwwwwwwwwwwwwwwwwwwwwwkKKKKKKKKKKKKKKKKKKKKk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
.kkKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKk.
..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..
...kk.............kk.................kk.....
...kk.............kk.................kk.....
...kk.............kk.................kk.....
...kk.............kk.................kk.....
...kk.............kk.................kk.....
...kk.............kk.................kk.....
..kkkk...........kkkk...............kkkk....`,
  'inst-bass': `
.....kk.....
.....kN.....
....kkNk....
.....kN.....
.....kN.....
.....kN.....
.....kN.....
.....kN.....
.....kN.....
....kkNkk...
...knnNnnk..
..knnnNnnnk.
..knnnNnnnk.
...knnNnnk..
...knnNnnk..
..knnnNnnnk.
.knnnkNknnnk
.knnnnNnnnnk
.knnnnNnnnnk
.knnnnNnnnnk
..knnnNnnnk.
...knnnnnk..
....kkkkk...
......k.....
......k.....`,
  'inst-drums': `
.....kk..............kk.....
....kyyk............kyyk....
.....kk.......kk.....kk.....
.....kk......kGGk....kk.....
.....kk.....kGGGGk...kk.....
.....kk.....kkkkkk...kk.....
..kkkkkkk..kwwwwwwk..kk.....
.kGGGGGGGk.kwrrrrwk..kk.....
.kkkkkkkkk.kwrrrrwk.kkkkkk..
.kwwwwwwwkkkkkkkkkkkkGGGGk..
.kwrrrrrkwwwwwwwwwwwkkkkkk..
.kwrrrrrwrrrrrrrrrrrwkwwwk..
.kwrrrrrwrrrwwwwrrrrwkrrrk..
.kwrrrrrwrrwkkkkwrrrwkrrrk..
.kwwwwwwwrrwkkkkwrrrwkwwwk..
..k...k.wrrrwwwwrrrrw.k..k..
..k...k.wrrrrrrrrrrrw.k..k..
.kk...kk.wwwwwwwwwww.kk..kk.`,
  'inst-sax': `
......kyk.
.....kyk..
.....kyk..
....kyyk..
....kyk...
....kyk...
...kyyk...
...kyk....
..kyyk....
..kyk.....
.kyyk.....
.kyyk.kk..
.kyyykyyk.
..kyyyyk..
...kkkk...
....kk....
....kk....
...k..k...
..k....k..`,
  'inst-amp': `
...........kk...
..........kyk...
.........kyk....
........kyk.....
.......kyk......
......kyk.......
.....kyk........
..kkkkkkkkkkkk..
..kKKKKKKKKKKk..
..kKGGGGGGGGKk..
..kKGgGgGgGGKk..
..kKGGGGGGGGKk..
..kKGgGgGgGGKk..
..kKGGGGGGGGKk..
..kKKKKKKKKKKk..
..kkkkkkkkkkkk..`,
  'inst-vibes': `
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kGGkGGkGGkGGkGGkGGkGGkGGkGGkGk
kGGkGGkGGkGGkGGkGGkGGkGGkGGkGk
kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
kgkgkgkgkgkgkgkgkgkgkgkgkgkgkk
..k........................k..
..k........................k..
..k........................k..
..k........................k..
..k........................k..
.kkk......................kkk.`,
  'pet-cat': `
.k...k......
.kk.kk......
.kkkkk......
.kykyk......
.kkkkk....k.
..kkkkkkk.k.
..kkkkkkkkk.
..kkkkkkkk..
..k.k..k.k..`,
  'pet-dog': `
.nn...........
nNNn..........
nNNnnnn.......
nkNNNNn.......
nnnnnNn....n..
...nnnnnnnnn..
...nnnnnnnnn..
...nnnnnnnn...
...nn.n..n.nn.`,
  // A person, standing: H hair, F skin, T top, P trousers, and their shades I, J, U, Q
  person: `
....kkkk....
..kkHHHHkk..
.kHHHHHHHIk.
.kHIHHHHHHIk
.kHFFFFFFHk.
..FwkFFwkF..
..FFFJFFFF..
..kFFJJFFk..
...kJFFJk...
..kTwFFwTk..
.kTTTwwTTTk.
kTUTTTkTTTUk
kFUTTTTTTUFk
kFkTTTkTTkFk
.k.kkykkk.k.
...kQPPPk...
...kPPkPk...
...kPk.kPk..
..kwwk.kwwk.
..kkkk.kkkk.`,
  // What band members hold, stamped over the person (shop.ts says where)
  'held-bass': `
....kk...
....kN...
...kkNk..
....kN...
....kN...
....kN...
....kN...
...knNk..
..knnNnk.
.knnnNnnk
.knnnNnnk
..knNNnk.
..knnNnk.
.knnnNnnk
knnnkNknn
knnnnNnnn
.knnnNnnk
..knnnnk.
...kkkk..
.....k...`,
  'held-sax': `
...kyk
...kyk
...ky.
..kyk.
..kyk.
.kyyk.
kyyk..
kyyyk.
.kyyk.
..kk..`,
  'held-sticks': `
w..........w
u..........u
.u........u.
..u......u..
............`,
  'held-laptop': `
.kkkkkkk.
.kCCCCCk.
.kCcCcCk.
.kkkkkkk.
kGGGGGGGk
kkkkkkkkk`,
  // Hats worn over the hair
  'hat-beret': `
...kkkkk....
..kppppppk..
...kkkkkk...`,
  'hat-cap': `
...kkkkk....
..kBBBBBBk..
..kkkkkkkkk.`,
  'hat-fedora': `
....kkkk....
...kKKKKk...
.kkkkkkkkkk.`,
  'hat-headphones': `
...kkkkkk...
..k......k..
..kr....rk..`,
})

export type RoomArt = keyof typeof ROOM_ITEMS
