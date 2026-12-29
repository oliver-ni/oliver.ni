// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// Each cell is [scene x, scene y, RGB]. Apply light(rgb, x, y, time)
// when compositing over the room.
import { TV_X } from './light.ts';
import { noteCells, padBars, padTiles, TARGET_Y } from './pad.ts';
import type { Dab, Point } from '../types.ts';

const colours = {
  d: [26,36,74], b: [31,65,146], B: [50,116,225], c: [88,181,255],
  i: [167,225,255], o: [85,255,148],
  h: [53,77,44], g: [89,124,49], l: [139,158,60], y: [188,192,75],
  a: [221,215,116], s: [248,237,162], r: [105,78,45], t: [169,127,74],
  T: [203,161,95], e: [251,182,56], w: [255,246,216], f: [215,206,169],
  k: [27,33,37], m: [81,92,102], M: [136,155,162],
};

function stamp(x: number, y: number, art: string, palette = colours) {
  const cells = [];
  for (const [j,row] of art.trim().split('\n').entries()) {
    for (const [i,key] of [...row].entries()) {
      if (key !== '.') cells.push([x+i, y+j, palette[key]]);
    }
  }
  return cells;
}

// The desk chair, seen from behind, so a cat on its seat is hidden by it. The backrest is [y, left, right], the rest [x, y, w, h].
export const chairBack = [[68,240,253],[70,238,255],[81,240,253],[83,241,252]];
export const chairSeat = [238,82,18,5], chairArms = [236,255], chairStem = [245,85,4,9];
export const chairBase = `
.......nnnKKKnnn.......
....nnnKKKKKKKKKnnn....
..nnKKK..ffK..KKKnnn...
.nKK...ffF.Fff...KKKn..
.KK...fFF...FFf....KK..
.....KK.......KK.......
.....KK.......KK.......`;
const baseRows = chairBase.trim().split('\n');

// The inside edge of the gasket, shared by the cat mask and the blue light.
export const drum = { x: 211, top: 69, bottom: 83, widths: [5,9,11,13,13,15,15,15,15,15,13,13,11,9,5] };
export function inDrum(x: number, y: number) {
  return Math.abs(x - drum.x) < drum.widths[y - drum.top] / 2;
}
export const cycling = [
  [drum.x,67,colours.o],
  ...stamp(drum.x-7,drum.top,`
.....bbbbb
...bbdddddbb
..bdddddddddb
.bdddddddddddb
.bdddddddddddb
bdddddddddddddb
bdddddddddddddb
bdddddddddddddb
BbdddddddddddbB
BbbdddddddddbbB
.BbbdddddddbbB
.BBbbbbbbbbbBB
..cBBBBBBBBBc
...iccBBBcci
.....iiiii`),
];

// Feed one row out of the globe per beat. Different lengths of bends
// keep the three curls from swaying in lockstep.
const beatsPerSecond = 5;
const wisps = [
  { x: 0, y: 64, start: 0, end: 110, height: 16, bends: [0,1,1,1,0,-1,-2,-2,-1,0,1,2,2,1,0,-1,-1] },
  { x: -6, y: 66, start: 3, end: 62, height: 12, bends: [0,-1,-1,0,1,2,2,1,0,-1,-2,-2,-1] },
  { x: 6, y: 66, start: 6, end: 86, height: 13, bends: [0,1,2,2,1,0,-1,-1,-1,0,1] },
];
const moss = [124, 177, 66], lime = [170, 218, 93];
export const odorDuration = Math.max(...wisps.map(w => w.end)) / beatsPerSecond;

export function odor(elapsed: number) {
  const cells: Dab[] = [];
  const beat = Math.floor(elapsed * beatsPerSecond);
  for (const { x, y, start, end, height, bends } of wisps) {
    if (beat < start || beat >= end) continue;
    // Taper one strand at a time, then let its last curl drift free.
    const remaining = end - beat;
    const length = Math.min(beat - start + 1, height, 5 + Math.floor(remaining / 3));
    for (let row = Math.max(0, 5 - remaining); row < length; row++) {
      const phase = (beat - start - row) % bends.length;
      const dx = bends[phase];
      const X = drum.x + x + dx, Y = y - row;
      cells.push([X, Y, row === length - 1 ? lime : moss]);
      const next = bends.at(phase - 1);
      if (row + 1 < length && dx !== next) cells.push([drum.x + x + next, Y, lime]);
    }
  }
  return cells;
}

// Morning light breaks through the leaves behind the feeder.
const feeder = stamp(232,34,`
hgglllyyaaaayylgggllyyagggghhhh
gggllayyysayygghhglyyaallhhggll
lllyyayygayyghgggllaaayyaagglly
llyyaalgglllgghgllyyylllaaayygg
yaayyllhggggghgglyyllgghlllyyyl
aaylgghhgllyyglllylghhhhggllyyg
lylgghgggllyyyayylgggggglllgggh
ggghhhllyyyyyaayygggllyyyalghhg
hhgllyyyaayylllggghhggaayyylggg
gllyyttTTTTTTTTTttttrrghgggyyyl
llyyttTTeweTttTTTTttttrrhggglll
llgttTeeserkweTTttTTttttrhllyyh
ggttTwekswewTkeTtTTTTttttrggghh
gttTTTeTteTtTTTTTttrrrttttrhggl
ttTTttttTTTTTttttttTTTTttttrhgl
rrrtttrrrrttttttttttrrrrrrrrhgg`);

const wings = stamp(247,40,`
....mMM
...MMmmm
..fwMkkmm...kk
..ffwmMMmkkkm
...fffkkkm
....r..r`);

// Head held high, leaning forward, then picking up a seed.
const heads = [
  stamp(245,37,`
..kkk
.kkwkk
kkkwwm
..wffm
..kkww
...kww`),
  stamp(244,39,`
...kkk
..kkwkk
.kkkwwm
kk.wffw
...kkww
....kw`),
  stamp(244,41,`
..kkkmm
.kkwkkm
.kkwwwk
.kkfkkw
.k`),
];

export const bird = heads.map(head => {
  const picture = new Map();
  for (const cell of [...feeder,...wings,...head]) {
    const [x,y] = cell;
    picture.set(y * 288 + x, cell);
  }
  return [...picture.values()];
});

// Powered-down Studio Display. The two reflection bands and dark
// corners follow the same spans as the live glass in light.ts.
export const monitorOff: Dab[] = [];
for (let row = 0; row < 16; row++) {
  const start = Math.round(31 * 0.55 - row * 0.85);
  const corner = [7,5,3,1][Math.min(row,15-row)] ?? 0;
  for (let col = 0; col < 31; col++) {
    const dx = col - start;
    let glass = [27,25,25];
    if (dx >= 0 && dx < 5) glass = [49,48,49];
    if (dx === 7 || dx === 8) glass = [39,38,38];
    if (col < corner || col >= 31-corner) glass = glass.map(v => v-5);
    monitorOff.push([232+col,34+row,glass]);
  }
}

// Full frames, from compressed screen colours to a line and a pinprick.
export const monitorBlink = [14,10,0].map(radius =>
  monitorOff.map(([x,y,glass]): Dab => {
    const dx = Math.abs(x-247);
    if (dx > radius) return [x,y,glass];
    if (y === 42) return [x,y,[255,255,239]];
    if (radius === 14 && y === 41) {
      return [x,y,dx % 5 < 2 ? [255,188,115] : [145,208,230]];
    }
    if (radius === 14 && y === 45) return [x,y,[95,142,159]];
    return [x,y,glass];
  })
);

// The printed shapes light up white. The rest of the panel is one dark hint of its colour.
const redWhite = [255,233,227];
const yellowWhite = [255,247,220];
const blueWhite = [224,241,255];
const steps = [
  { rim:[57,40,43], K:[57,40,43], gap:[57,40,43], p:redWhite, R:redWhite },
  { rim:[52,47,35], K:[52,47,35], gap:[52,47,35], i:yellowWhite, Y:yellowWhite, e:yellowWhite },
  { rim:[36,44,59], K:[36,44,59], gap:[36,44,59], b:blueWhite, v:blueWhite },
];
const barred = new Set(padBars.map(([x, y]) => `${x},${y}`));
// The panel's target on the TV lights up with it.
export const litArrows = padTiles.map(({ deck, row, lane, cells }) => ({
  cells: [
    ...cells.filter(([x, y]: Point) => !barred.has(`${x},${y}`)).map(([x, y, , litInk]) => [x, y, steps[row][litInk]]),
    ...noteCells(deck, lane).map(([x, j]) => [x + TV_X, TARGET_Y + j, [255, 255, 255]]),
  ],
}));
// The panel under each pixel of the pad, bars or not.
const panels = new Map(padTiles.flatMap(({ cells }, i) => cells.map(([x, y]: Point) => [`${x},${y}`, litArrows[i]])));
export const panelAt = (x: number, y: number) => panels.get(`${x},${y}`);

// Three stages of loose filament collecting under the nozzle and a
// final tangle to hold. Each frame replaces the 12 × 9 print chamber.
const printer = {
  K: [63,61,61], S: [187,185,178], T: [199,176,154], M: [188,161,140],
  B: [198,123,75], R: [224,72,20], O: [255,132,32], Y: [255,195,88],
};
export const spaghetti = [
  `
KKKKTTTMKKKK
SSSSTTTMSSSS
KKKKTTTMKKKK
KKKKMMMMKKKK
KKKKKORKKKKK
KKKKKKOKKKKK
KKKOYYRKKKKK
KKKKROOOOKKK
KBBBBBBBBBBK`,
  `
KKKKTTTMKKKK
SSSSTTTMSSSS
KKKKTTTMKKKK
KKKKMMMMKKKK
KKKKKORYYKKK
KKKOOYOKKOKK
KKKOYYRKORKK
KKRKROOOOKKK
KBBBBBBBBBBK`,
  `
KKKKTTTMKKKK
SSSSTTTMSSSS
KYYKTTTMKKKK
OKKOMMMMKKKK
OKKKOORYYKKK
KOYOOYOKKOKK
KKKOYYRKORKK
KORYROOOOKKK
KBBBBBBBBBBK`,
  `
KKKKTTTMKKKK
SSSSTTTMSSSS
KYYKTTTMKKKK
OKKOMMMMKOYK
OKKKOORYYKKO
KOYROKOKKYKO
KKKOYYRKORKK
KORYROKKOYYK
KBBBBBBBBBBK`,
].map(art => stamp(80,64,art,printer));

// Replace the baked emitter with the original orange glass, so the
// shade takes ambient light. Only the two rows inside the rim change ink.
export const lampOff = stamp(121,39,`
.....JJJJJ.....
...JHHHHHJJJ...
..JHAAHHHHJJJ..
.JHAicHHHHHJJj.
.HAiiHHHHHHJJj.
JHAiHHHHHHHJJJj
JHAHHHHHHHHJJJj
JHHHHHHHHHJJJJj
JHHHHHHHHJJJJJj
JJHHHHHJJJJJJJj
.JJJJJJJJJJJjj.
.jJJdddddddJjj.
..jDdddddddDj..`, {
  A:[246,182,117], i:[255,248,229], c:[245,223,192],
  J:[240,102,26], j:[196,72,26], H:[255,143,66],
  D:[129,49,25], d:[76,32,23],
});
