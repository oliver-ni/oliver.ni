// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// Stamps face right except when turning. Layers are placed relative to the landing point:
// x is measured to the right, height counts rows up from the ground (feet = 1).
import type { Point } from '../types.ts';

export const WIDTH = 57, HEIGHT = 42, CENTRE = 28;

/** A coat's colours, by the letter each is drawn with. */
export type Coat = Record<string, number[]>;
/** One pixel of a drawing: across, down, and the letter of the coat colour there. */
export type Cell = [x: number, y: number, key: string];
export type Drawing = Cell[];
/** Every pose's drawings, in order. */
/** The frames of every pose, by name. The names come from the table `makePoses` returns. */
export type PoseName = keyof ReturnType<typeof makePoses>;
export type Poses = Record<PoseName, Drawing[]>;

export const coats: Record<'tabby' | 'gray', Coat> = {
  tabby: {
    h: [168,135,99], b: [112,86,69], u: [78,56,43], x: [39,31,29],
    z: [153,116,81], t: [179,140,96], m: [223,186,140],
    s: [200,176,152], w: [255,249,233], c: [218,201,180], a: [194,140,117],
    n: [84,48,48], e: [32,24,23], p: [219,125,121],
  },
  gray: {
    h: [137,135,145], b: [94,91,100], u: [73,71,84], x: [94,91,100],
    z: [255,249,233], t: [255,249,233], m: [255,249,233],
    s: [183,174,170], w: [255,249,233], c: [220,213,206], a: [140,123,134],
    n: [230,117,126], e: [30,26,33], p: [219,125,121], Y: [222,170,66],
  },
};

function compose(...layers: any[][]) {
  const pixels = new Map();
  for (const [left, height, art] of layers) {
    for (const [j, row] of art.trim().split('\n').entries()) {
      for (const [i, key] of [...row].entries()) {
        if (key === '.') continue;
        const x = CENTRE + left + i;
        const y = HEIGHT - height + j;
        pixels.set(y * WIDTH + x, [x, y, key]);
      }
    }
  }
  return [...pixels.values()];
}

const crown = `
..b.......b
..hb.....bu
..habbxbbau
.hhaaxbxabu
.hbbxbxbzzb
hhbbbbbzbbbu`;
const eyes = `
.bbbebzzbebu
hbbbeezzzeebu`;
const shut = `
.bbbbbzzbbbu
hbbeeezzeeebu`;
const muzzle = `
.uxbbmmnmmub
.hubtmmmmmtt`;
const whiteMuzzle = `
.ubbbwwnwwub
.hubwwuubwww`;

// The tail tip moves independently of the haunch, even on the smallest flick.
const seatedTail = [
  [-16,5,`
xx
xxx
.xbhxxbb
..bbxxbhxxbu
....uubuxxubu`],
  [-18,8,`
xx
xx
.xb
.bh
..xx
...xxbhb
....ubbhxxbbbu
......uubuxxubu`],
];
const graySeatedTail = [
  [-18,5,`
u
bb
.bbh
..bbbhhbb
....uuubbbb`],
  [-20,8,`
u
bb
.bb
.bbh
..bbh
...bbhh
....bbbhhbb
......uuubbbb`],
];

const seat = [-10,12,`
........bhbbttttt
.......hhbbtttttt
.....hhhxutcwwwwct
....hhbbbxbcwwwwt
...hhbbxxbbxcwwxt
..hbbxbbbxbbxxxt
.hbbbbxxbbbbtttt
.hbxbbbbbbbbtxbx
hbbxxbbbbbbx.uhu
bbbbbbbbccwb.bxx
uuubbbxxcwwb.ubb
..uuuuuucwww.bwww`];
const graySeat = [-10,12,`
........bhbbttttt
.......hhbbtttttt
.....hhhbuwwwwwwww
....hhbbbbwwwwwww
...hhbbbbbbwwwwww
..hbbbbbbbbbwwww
.hbbbbbbbbbbcwww
.hbbbbbbbbbbwwww
hbbbbbbbbbbw.cbw
bbbbbbbbccwb.cww
uuubbbbcwwww.cww
..uuuucwwwww.wwbw`];

const back = [-10,12,`
...hhbbbxbbxbbxbbbb
.hhbbxbbxbbxbbxbbbbbbt
hhbbbxbbxbbbbbbbbbbtttt
hbxbbbxbbbbbxxbbbbttttt
bbxxbbbbbxxbbbbbbbbtttt
bbbbbxbbbbbuuuuuubbttt
.ubbbbbbuuu.....ubbbbu`];
const levelTail = [-21,11,`
...........hhb
xx........hbb
xx......xxbbu
.xx...bhxxbu
.xbhxxbbuu
..bbxxuu`];
const grayLevelTail = [-25,11,`
...............hhb
.............hhbb
...........hhbbbu
u........hhbbbu
bbbhhhhhbbbu
.bbbbbbbu`];
const raisedTail = [-21,12,`
xx
xx.........hhb
.xx.......hbb
.xb.....xxbbu
..bhxxbhxxbu
...bxxbbuu`];
const grayRaisedTail = [-25,11,`
...............hhb
u............hhbb
bb.........hhbbbu
.bbhhhhhhhhbbbu
..bbbbbbbbu`];

// Each phase is [toe x from CENTRE, toe height, left edge of leg, leg stamp].
// The seven contacts cover twelve pixels. On the return, the wrist and
// hock fold until the toes are three pixels clear of the floor.
const hind = [
  [0,1,-7,`
bbbbbb
.bbxbb
..bxxb
...bbb
....bww
.....ww`],
  [-2,1,-8,`
bbbbbb
.bbxbb
..bxxb
...bbb
....bw
....ww`],
  [-4,1,-8,`
bbbbbb
.bbxbb
..bxxb
...bb
...bw
...ww`],
  [-6,1,-9,`
.bbbbb
.bbxbb
..bxxb
..bbb
..bw
..ww`],
  [-8,1,-9,`
.bbbbb
.bbxbb
.bxxb
.bb
.bw
ww`],
  [-10,1,-11,`
...bbbbbb
...bbxbb
..bxxbb
..bbb
.bbw
ww`],
  [-12,1,-13,`
....bbbbbb
....bxxbb
...bbxbb
..bbb
.bbw
ww`],
  [-11,2,-12,`
...bbbbbb
..bbxxbb
..bxxbb
.bbb
ww`],
  [-8,3,-10,`
..bbbbbb
.bxxbb
.bxbb
.ww`],
  [-5,4,-9,`
.bbbbbb
.bxbbb
..bww`],
  [-2,3,-8,`
bbbbbb
.bxxbb
..bbb
...bww`],
  [0,2,-7,`
bbbbbb
.bxxbb
..bbb
...bbw
.....ww`],
];
const fore = [
  [13,1,6,`
bbb
.bxb
..bxx
...bb
....bb
.....bb`],
  [11,1,6,`
bbb
.bxb
..bxx
..bb
...bb
....bb`],
  [9,1,6,`
bbb
.bxb
.bxx
..bb
..bb
..bb`],
  [7,1,6,`
bbb
bxb
bxx
bb
bb
bb`],
  [5,1,4,`
..bbb
..bxb
.bxx
.bb
.bb
bb`],
  [3,1,2,`
....bbb
...bxb
...bxx
..bb
.bb
bb`],
  [1,1,0,`
......bbb
.....bxb
....bxx
...bb
..bb
.bb`],
  [2,2,1,`
.....bbb
....bxb
...bxx
..bb
.bb`],
  [4,3,3,`
...bbb
..bxb
.bxx
.bb`],
  [7,4,5,`
.bbb
bxb
.bxx`],
  [10,3,6,`
bbb
.bxb
..bxx
...bb`],
  [12,2,6,`
bbb
.bxb
..bxx
...bb
....bb`],
];

// Left legs are the shadowed pair. This is both the drawing order in
// time and the source for the public contact data, including wraparound.
const gait = hind.map((leftHind, i) => ({
  leftHind,
  leftFore: fore[(i + 9) % 12],
  rightHind: hind[(i + 6) % 12],
  rightFore: fore[(i + 3) % 12],
}));

// Toe centres in scene pixels relative to CENTRE, before facing is applied.
export const paws = contacts(gait);

// For the two faster-changing silhouettes each limb is drawn in scanlines.
// Toe x and height come first, then the centre of each row from the
// shoulder or hip to the ankle. The paw itself is always three cells.
const gallop = [
  // Gathered suspension. Both hind feet pass the folded front pair.
  { leftHind: [1,3,-5,-4,-3,-2,-1,0], rightHind: [-2,2,-6,-5,-4,-4,-4,-3,-3],
    leftFore: [4,4,5,4,3,3,3], rightFore: [2,5,6,5,4,3] },
  { leftHind: [-4,1,-6,-5,-4,-5,-5,-5,-5], rightHind: [0,3,-6,-5,-4,-3,-2,-1],
    leftFore: [6,5,4,4,5], rightFore: [2,4,6,5,4,3] },
  { leftHind: [-10,1,-6,-6,-7,-8,-9,-10,-10], rightHind: [-5,1,-6,-5,-4,-5,-6,-6,-6],
    leftFore: [10,6,5,6,7,9], rightFore: [5,4,6,5,4,4,4] },
  { leftHind: [-15,4,-7,-8,-10,-12,-14], rightHind: [-11,1,-6,-7,-8,-8,-9,-10,-11,-11],
    leftFore: [13,4,6,7,8,9,11,12], rightFore: [9,3,6,5,5,6,7,8] },
  // Extended suspension. Keep the forearms below the chin.
  { leftHind: [-18,6,-8,-10,-12,-14,-16,-18], rightHind: [-15,4,-7,-8,-9,-11,-13,-14,-15],
    leftFore: [19,5,7,8,9,11,13,16,18], rightFore: [15,3,6,6,7,8,9,11,13,14] },
  { leftHind: [-14,7,-7,-8,-10,-12,-14], rightHind: [-17,5,-8,-9,-11,-13,-15,-17],
    leftFore: [11,1,6,7,8,9,10,10,11,11], rightFore: [15,3,6,8,10,12,14,15] },
  { leftHind: [-6,5,-6,-7,-8,-8,-7], rightHind: [-11,4,-6,-7,-8,-10,-12,-12],
    leftFore: [5,1,5,5,5,5,4,4], rightFore: [10,1,6,7,8,9,9,9] },
  { leftHind: [-1,4,-6,-5,-4,-3,-3,-2], rightHind: [-6,3,-6,-6,-6,-7,-8,-8,-7],
    leftFore: [0,3,5,4,3,2,1], rightFore: [4,1,6,6,5,5,4,4,4] },
];

const creepHind = [
  [-4,1,-6,-5,-5,-5], [-5,1,-6,-6,-6,-6], [-6,1,-6,-6,-7,-7],
  [-7,1,-6,-7,-8,-8], [-8,1,-7,-8,-9,-9], [-9,2,-7,-8,-9],
  [-7,3,-7,-7], [-5,2,-6,-5,-5],
];
const creepFore = [
  [10,1,7,8,9,9], [9,1,7,8,8,8], [8,1,7,7,7,7],
  [7,1,7,6,6,6], [6,1,6,5,5,5], [5,2,6,5,4],
  [7,3,6,6], [9,2,7,7,8],
];
const creep = creepHind.map((leftHind, i) => ({
  leftHind, leftFore: creepFore[(i+6)%8],
  rightHind: creepHind[(i+4)%8], rightFore: creepFore[(i+2)%8],
}));

function contacts(steps: any[]) {
  return steps.map((step): { [s: string]: unknown; }|ArrayLike<unknown> => Object.fromEntries(
    Object.entries(step).map(([leg, [x, height]]) => [leg, { x, planted: height === 1 }])
  ));
}
export const runPaws = contacts(gallop);
export const stalkPaws = contacts(creep);

function limb([x, height, ...rows]: [number,number,...number[]], fore: boolean, far: boolean, gray: any) {
  const coat = far ? 'u' : 'b';
  const white = far ? 'c' : 'w';
  const toes = fore && !gray ? coat + white + white : white.repeat(3);
  const layers = rows.map((centre, i) => {
    const ankle = i >= rows.length - (rows.length >= 5 ? 2 : 1);
    let ink = coat;
    if (!fore && ankle) ink = white;
    if (fore && gray && i !== 1) ink = white;
    const stripe = !far && i === 1 ? 'x' : ink;
    return [centre-1, height + rows.length-i, ink + stripe + ink];
  });
  return [...layers, [x-1,height,toes]];
}

function shift([x, h, art]: any[], dx: number, dh: number) {
  return [x+dx, h+dh, art];
}

function legLayers([x, height, left, art]: any, graySock: any, far: any, toes: string) {
  if (graySock) art = art.replace(/[bx]/g, (key: string) => key === 'b' ? 'w' : 'b');
  if (far) {
    art = art.replace(/[bxw]/g, (key: string) => key === 'w' ? 'c' : 'u');
    toes = toes.replaceAll('w','c').replaceAll('b','u');
  }
  return [[left,7,art], [x-1,height,toes]];
}

function mirror(cells: any[]) {
  return cells.map(([x, y, key]) => [2 * CENTRE - x, y, key]);
}

// Store the stamps for the supporting legs separately. On an oblique
// route the rounded displacement can differ by a pixel from the cycle.
// Move just those stamps to keep the toes on their original floor cells.
const gaitLayers = new WeakMap();
function walkingFrame(legs: any[], draw: { (h: any,f: any,farH: any,farF: any): any[]; (hind: any,fore: any,farH: any,farF: any): any[]; (h: any,f: any,back: any,front: any): any[]; (h: any,f: any,back: any,front: any): any[]; (h: any,f: any,back: any,front: any): any[]; (h: any,f: any,back: any,front: any): any[]; (h: any,f: any,farH: any,farF: any): any[]; (h: any,f: any,farH: any,farF: any): any[]; (h: any,f: any,farH: any,farF: any): any[]; (h: any,f: any,farH: any,farF: any): any[]; (arg0: any): any; }) {
  const cells = draw(...legs.map((leg): { layers: any; } => leg.layers));
  gaitLayers.set(cells, { legs, draw });
  return cells;
}

// `lean` is how many rows down the drawing goes per column. A paw on the floor stays put as the leaning body passes over it.
const leaning = (lean: number, x: number) => Math.round(lean * (x - CENTRE));
export function plantStep(cells: Drawing, cx: number, cy: number, facing: number, previous: { feet: ([x: number, y: number] | null)[] } | null, lean = 0) {
  const { legs, draw } = gaitLayers.get(cells);
  const drop = (x: number) => leaning(lean, x + CENTRE);
  const feet = legs.map(({ x, height, plant }, i: number) =>
    plant ? previous?.feet[i] ?? [cx + x * facing, cy + 1 - height + drop(x)] : null);
  const layers = legs.map(({ layers, x, height }, i: number) => {
    if (!feet[i]) return layers;
    const [px, py] = feet[i];
    const dx = (px - cx) * facing - x, dh = cy + 1 + drop(x + dx) - py - height;
    return dx || dh ? layers.map((layer): [any,any,any] => shift(layer, dx, dh)) : layers;
  });
  const upright = layers.every((layer: any, i: number) => layer === legs[i].layers) ? cells : draw(...layers);
  const normal = lean ? upright.map(([x, y, key]) => [x, y + leaning(lean, x), key]) : upright;
  return { cells, feet, normal, wide: colourEyes(normal) };
}

const nods = new WeakMap();
export const nodded = (cells: Drawing): Drawing => nods.get(cells) ?? cells;

function makePoses(gray: boolean) {
  // Recolour only the occupied pixels so the collar never changes
  // the outline, contacts, or coverage of the head and shoulder.
  const faces = new Map();
  function frame(...layers: any[][]) {
    const cells = compose(...layers);
    if (!gray) return cells;
    const skull = layers.find(([, , art]) => faces.has(art));
    if (!skull) return cells;
    const [left, height, art] = skull;
    const {front, sleeping} = faces.get(art);
    for (const cell of cells) {
      const x = cell[0] - CENTRE - left;
      const row = cell[1] - HEIGHT + height;
      if (row < 4 || row > 11) continue;
      if (!front) {
        const edge = [-1,-2,-3,-3,-2,-1,0,1][row-4];
        if (x >= edge && x <= 1) cell[2] = x === edge ? 'c' : 'w';
        if (x === edge-1 && row >= 7 && row < 10) cell[2] = 'b';
      }
      if (x < 2 || x > 12 || row > 9) continue;
      const dx = Math.abs(x - (front ? 6 : 7));
      if (row < 8) {
        let ink = dx === 0 && row >= 5 ? 'w' : 'b';
        if (row === 7 && dx <= 1) ink = 'w';
        if (row === 7 && (dx === 2 || dx === 3)) ink = 'e';
        if (row === 6 && dx === 3 && !sleeping) ink = 'e';
        cell[2] = ink;
      } else if (dx === 0) {
        cell[2] = row === 8 ? 'n' : 'w';
      } else {
        cell[2] = 'w';
      }
    }
    return cells;
  }
  const chin = gray ? whiteMuzzle : muzzle;
  const face = crown + eyes + chin;
  const closed = crown + shut + chin;
  faces.set(face,{});
  faces.set(closed,{sleeping: true});
  // Move the ears, face and chin as one stamp. Repaint the layers underneath
  // so a dip can uncover the shoulder without dragging the back or paws along.
  function pettable(...layers: any[][]) {
    const rest = frame(...layers);
    const head = layers.find(([, , art]) => art === face || art === closed);
    const under = layers.filter(layer => layer !== head);
    const forward = head[1] === 12 ? 0 : 1;
    nods.set(rest, frame(...under, shift(head,forward,-1)));
    return rest;
  }
  const bib = gray ? `
wwwwwwww
.cwwww` : `
cwwwwc
.xxb`;
  const tail = gray ? graySeatedTail : seatedTail;
  const body = gray ? graySeat : seat;
  const restTip = gray ? [-19,6,`
u
bb
.bbh
..bbhh
....bbbhhhb
.....uuubbbb`] : [-17,6,`
xx
xx
.xbb
..bhxxbb
...uxxbhxxbu
.....uubuxxubu`];
  const flick = gray ? [-19,7,`
u
bb
.bb
.bbh
..bbhh
...bbbhhbb
.....uuubbbb`] : [-17,7,`
xx
xx
.xb
.bhh
..xxhbb
...ubbxbhxxbu
.....uubuxxubu`];
  const sit = [tail[0], restTip, tail[1], flick].map(t => pettable(t, body, [-4,20,face]));
  const blink = [pettable(tail[0], body, [-4,20,closed])];
  const low = gray ? grayLevelTail : levelTail;
  const high = gray ? grayRaisedTail : raisedTail;
  const droop = gray ? [-25,11,`
...............hhb
.............hhbb
............hbbu
..........hbbu
u.......hbbbu
bbbhhhhhbbu
.bbbbbbu`] : [-21,11,`
...........hhb
..........hbb
.........xbbu
xx.....hxxbu
xx...bbhxu
.bhxxbbu
..bxxu`];
  const sweep = gray ? [-24,13,`
u
bb
.bbh..........hhb
..bbhh......hhbb
....bbhhhhhhbbu
......ubbbbbu`] : [-20,14,`
xx
xx
.bh
.bx.......hhb
..xx....hhbb
..bhxxbhxbu
...bxxbbuu`];
  const throat = [gray ? 6 : 8,8,bib];
  const head = [4,18,face];
  const sock = gray ? 'www' : 'bww';
  const forelegs = gray ? [4,6,`
.cwwww
.cwwbw
.cwbww
.cwbww
.cw.ww
cccwww`] : [4,6,`
.ubbxb
.ubbxx
.ubbxb
.ub.bb
.ub.bb
ucwbww`];
  const hindlegs = [-9,6,`
ubbbbbb
ubbbxxb
ubbbbb
uc.bww
cc.ww
cccwww`];
  const quiet = [back, hindlegs, forelegs];
  // From the rump up to the crook, one scanline at a time. The
  // thicker root stays tucked behind the haunch as the tail swings.
  const tailRows = gray
    ? ['ubb','bbb','hbb','hb','hb','bb','hb','hb','bb','bb','hb','hb','bb','bb','hb','hb','bb']
    : ['ubb','hbb','bxx','xx','hb','hb','bx','xx','hb','hb','bx','xx','hb','hb'];
  const tailTip = gray ? `
.b
bb
hb` : `
.x
xx
xx`;
  function raised(root = -9, bend = -12, tip = -12) {
    const rows = tailRows.map((ink, i) => {
      const t = Math.min(i / 6, 1);
      const lag = Math.max(0, (i - 6) / (tailRows.length - 7));
      const x = Math.round(root + (bend - root) * Math.sin((t * Math.PI) / 2) - Math.sin(lag * Math.PI) * 0.9 + (tip + 1 - bend) * lag ** 2);
      return [x, 10+i, ink];
    });
    return [...rows, [tip + 1, 12+tailRows.length, tailTip]];
  }

  const standing = frame(...raised(), ...quiet, head, throat);
  const stand = [standing];

  // Both half-stride stops line up with stand. The tip follows the
  // lower tail two frames later, including across the loop boundary.
  const sway = [0,1,1,1,0,0,0,-1,-1,-1,0,0];
  const walk = gait.map((step, i) => {
    const plume = raised(-9, -12+sway[i], -12+sway.at(i-2));
    const leg = (path: (string|number)[]|[any,any,any,any], front: boolean, far: boolean) => ({
      layers: legLayers(path, front && gray, far, front ? sock : 'www'),
      x: path[0], height: path[1], plant: path[1] === 1,
    });
    const legs = [leg(step.rightHind,false,false), leg(step.rightFore,true,false),
      leg(step.leftHind,false,true), leg(step.leftFore,true,true)];
    return walkingFrame(legs, (h: any,f: any,farH: any,farF: any) => frame(...plume,...farH,...farF,back,...h,...f,head,throat));
  });

  const forward = `
.b.........b
.hb.......bu
.habbbxbbbau
.haaxbxbxaau
hbbbxbzbxbbbu
hbbbbbzbbbbbu
bbbbezzzebbbb
.bbeezzzeebu
.ubbmmnmmubu
..uttmmmttu`;
  faces.set(forward,{front: true});
  // The feet pivot in pairs. Plant the near forepaw at -2 while the
  // hind legs still support the old heading, then bring the hips across.
  const transfer = [-10,13,`
....hhbbxbxbbbb
..hhbbxxbbxbbbbbb
.hhbxbbbxbbxxbbbbbb
hbbxbbbbbbxbbbbxbbb
hbbbbxxbbbbbxbbbbbb
bbbxxbbbbuxbbbbbbbt
ubbbbbbbuu.bbbtttt
.ubbbuub....btttt`];
  const stepFore = gray ? `
cww
cwb
cbw
cww
www` : `
ubb
bxh
bxb
ubb
bww`;
  const fore = (x: number, lift = 0) => [x-1,5+lift,stepFore];
  const farHind = [-9,6,`
ubbb
ubbb
ubb
uc
cc
ccc`];
  const lowFoot = [-6,5,`
bbb
bbb
bww
.ww
www`];
  // Mirror the face separately so the gaze leads the shoulders.
  function lookingLeft(layers: (string|number)[][], x: number, h: number) {
    const cells = frame(...layers);
    const keys = new Map(cells.map(cell => [cell[1]*WIDTH+cell[0],cell]));
    for (const cell of mirror(frame([-x, h, face], [3-x,h-10,bib]))) {
      keys.set(cell[1]*WIDTH+cell[0],cell);
    }
    return [...keys.values()];
  }
  function flipLayer([x,h,art]) {
    const lines = art.trim().split("\n");
    const w = Math.max(...lines.map((line): string|any[] => line.length));
    return [1-x-w, h, lines.map((line): string => [...line.padEnd(w,".")].reverse().join("")).join("\n")];
  }
  const shoulder = gray ? `
..cwwwww
.cwwwwwb
cwwwwbbb
cwwwbbbb
.cwbbbb` : `
..cwwwwc
.cwwwwct
hbxbbxbb
hbbxxbbb
.bxbbbb`;
  const sitTurn = [
    sit[0],
    frame(tail[0], body, [-4,21,forward], [-1,11,bib]),
    frame(tail[0], body, [-4,12,shoulder], [-6,21,forward], [-3,11,bib]),
    lookingLeft([tail[0], body, [-5,12,shoulder]], 5,21),
    lookingLeft([tail[0], body, [-6,12,shoulder]], 3,20),
  ];
  const squat = [-10,13,`
......hhhbbbbb
....hhbbxxbbbbbtt
..hhbbxxbbbbbtttt
.hhbbxxbbbbbttttt
.hbbxxbbbbbbttttt
hbbbbbbbbxxbbtttu
hbbbxxbbxxbbbbbu
bbbxxbbbbbbbubbbbu
ubxbbbbbbbbbbbbtu
.ubbbbbbbbuuubbu
..ubbbbbwc
...ccbbwwww
....ccc`];
  const folding = gray ? [2,7,`
...cwwww
...wwcbw
...bw.ww
...ww.ww
..ww..ww
..ww.ccc
..www`] : [2,7,`
...bbbbb
...bxxub
...bb.ub
...bx.ub
..bb..ub
..bb.ucw
..bww`];
  // On the way down the tail opens out before it settles on the floor.
  const settling = gray ? [-23,18,`
.uuh
ubbb
..bb
...bb
....bb
....hbb
.....hbb
......hbbbhh
........bbbbhh
..........ubbbbh
.............ubb`] : [-21,17,`
.xx
xxx
..bh
..bx
...xx
....bhh
.....bxxbh
......uxxbhh
........ubxxbb
...........ubb`];
  const sitdown = [standing, frame(settling, squat, folding, [0,18,face], [3,8,bib]), sit[0]];

  // Forelegs are drawn from the shoulder outwards. The same patches
  // travel down the wrist even when the legs point above the head.
  const arms = (x: number, h: number, art: string) => [x, h, gray ? art.replace(/[bxu]/g, (key: string) =>
    ({ b: 'w', x: 'b', u: 'c' })[key]) : art];
  const ready = frame(...raised(), ...quiet, [4,19,face], [throat[0],9,bib]);
  const compressed = [-11,10,`
...hhbbbxbbbb
.hhbxxbbbxbbxbhhbb
hbbxbbbbbxbbbbbxbbbt
hbbxbbxxbbbbxxbbbbbtt
bbbxbbbbbbxxbbbbbbbttt
bbbbxxbbbbbbbbbbbbbtt
ubbxbbbbbuuuuubbbbbb
.ubbbbbu.....ubbbbu
..cc.ww......ub..bb
..cccwww`];
  const loadedFeet = gray ? [2,5,`
..cwwwww
.cwwwbw
.cwwbw
..cw.ww
..cccwww`] : [2,5,`
..ubbbbb
.ubbxxb
.ubbxb
..ub.bb
..ucwbww`];
  // Halfway between the streaming tail and the upright one.
  const slant = gray ? [-22,23,`
uu
bb
.bb
.bbb
..bb
...bb
...bhb
....bhb
.....bhb
......bhb
.......bhhh
.........bhhh
..........bbbb
............ubb`] : [-20,21,`
xx
xx
.bx
.bhb
..bhb
...xxx
....bxx
.....bhb
......bhhb
.......bxxx
.........bxx
..........bbb`];
  const load = frame(shift(high,-1,-2), compressed,
    loadedFeet, [4,15,face], [7,5,bib]);
  // In the narrow rooms the next jump off the box doubles back.
  // Tuck the tail behind the hips and turn while still compressed.
  const lowPivot = frame(shift(low,4,-3), compressed, loadedFeet,
    [-4,15,forward], [-1,5,bib]);
  const rebound = [lowPivot, mirror(lowPivot)];

  // The shoulder rolls up and forward, with the wrists still folded
  // and the rear toes on the same six pixels as in the crouch.
  const thrust = [-10,15,`
..........hhbbbbbb
........hhbbxxbbbbt
......hhbxxbbbbbbttt
....hhbbxbbbbbxxbbtt
..hhbxxbbbbxxbbbbbb
.hhbxbbxxbbbbbbbbb
hbbxbbbbbbuubbbbb
hbxbbxxbbu..ubbb
bbbxbbbbu
ubbbbbbu
.ubbbbu
.uc.bbw
.cc.ww
.cc.ww
.cccwww`];
  const push = frame(shift(high,0,-2), thrust, arms(2,12,`
ubbbbbb
ubbbbbxb
.ubbbxxb
.ubb.bbb
..ubb.bbb
..ucc.bbbw
.......bww`), [4,20,face], [7,10,bib]);

  const trailing = gray ? [-17,13,`
.........hbb
........hbb
........bb
.......bb
......bb
.....bb
....bb
...bb
..bb
.bb
ub
u`] : [-16,13,`
........hbb
.......hbb
......bxb
......xx
.....bb
....bh
...xx
..xx
.bh
xx
xx`];
  const upright = [-8,26,`
..........hhbb
........hhbxbbt
.......hbxxbbbtt
......hhbbbbbttt
......hbbxbbbbtt
.....hbbxxbbbbu
.....hbxbbbbbb
....hbbbbxxbbu
....hbbxxbbbu
...hbbbxbbbbu
...hbxbbbbbbu
..hbbxxbbbbu
..hbxbbbbbbu
.hbbbbbxbbbu
.hbbxxbbbbu
hbbbxbbbbu
bbbbbbbbbu
ubbbxbbbu
.ubbbbbb
.ub..bb
.u...bw
uc..ww
cc..ww
sc.ww
...ww
..sww`];
  const soar = frame(trailing, upright, arms(4,24,`
......usc
.....ubc
....uxb..bw
...ubb..bww
..ubb..bxb
.bbbb.bb
.bbbxxb
..bbbb`), [-2,32,face], [2,22,bib]);

  const longBack = [-9,22,`
...........hhbbb
.........hhbxxbbb
........hbxbbxbbtt
.......hhbbxbbbbtt
......hbbbxxbbbbb
.....hbbxxbbbbbb
....hbxbbbbbbu
...hbbbbxxbbu
..hbxxbbbbbu
.hbxbbbbbbu
hbbbbbxxbu
hbbxxbbbb
bbxbbbbbu
bbbbbbbu
ubbbbbb
.ubbbbu
..ub.bb
..uc.bw
..cc.ww
..cs.ww
.....ww
....sww`];
  const extend = frame(trailing, longBack, arms(4,24,`
..........ucc
........ubbb
......ubbx...ww
....ubbxb..bbww
..ubbbbb.bxxb
.bbbbxbbbbbb
.bbbbxxbbb
.bbbbbbb`), [0,29,face], [4,19,bib]);

  // Toes hook over the rim while the hind legs fold underneath it.
  const hook = [-10,17,`
..........hhbbbbb
........hhbxxbbbbt
......hhbbxbbbxbttt
....hhbbxxbbbbbbtttt
...hbbxbbbbbbbbbttt
..hbbbbbxxbbbbbu
.hbbxxbbbbbbbuu
hbbbxbbbbbbuu
hbxbbbbbbu
bbbbbbbbb
bbbbxxbbbu
ubbbbbbbbu
.ubbbbbbu
..ubbbbu
....uc.bww
....cc..ww
....ccc.www`];
  const catchRim = frame([low[0],low[1]-2,low[2]], hook, arms(4,14,`
bbbxbb
bbbxbb
bxbbxb
bb..bb
bb..bb
bwwbww`), [2,23,face], [6,13,bib]);

  // In the air a cat is compact: the hind legs fold up under the belly and the forelegs reach only as far as the landing.
  const climbing = [-9,17,`
..........hhbbbb
........hhbxxbbbt
......hhbbxbbbxbt
....hhbbxxbbbbbbt
...hbbxbbbbbxxbb
..hbbbbbxxbbbbbu
.hbbxxbbbbbbbbu
hbbbxbbbxbbbbu
hbxbbbbbxxbbu
bbbbxxbbbbbu
bbbbxbbbbbu
ubbbbbbxbbu
.ubbbbxxbu`];
  const tucked = [-8,7,`
.ubbbbbb
.ubxbbbbb
..ubbbbbbb
...ucc.ww
....ccwww`];
  const midair = frame(shift(low,0,1), [-11,12,`
.hhhbb
hhbbbu
.bbbbu
..ubbb`], climbing, tucked, arms(3,14,`
ubbbbbbb
ubbbxxbb
.ubbbxbb
..ubb.bbb
...ubb.bbb
...ucc.bbbw
........bww`), [4,23,face], [7,13,bib]);
  const levelHind = [-9,11,`
.ubbbbbb
ubbbxxbb
.ubbbbbb
..uccww
...cwww`];
  const reachDown = frame(shift(low,0,3), shift(back,0,4), levelHind, arms(4,11,`
.ubbbbb
.ubbbxb
.ub.bxb
.ub.bbb
.uc.bb
ucc.bb
...bww`), [4,21,face], [7,11,bib]);
  const landHind = [-9,7,`
.ubbbbbb
ubbbxxbb
.ubbbbb
.uc.bww
.cc.ww
cccwww`];
  const land = frame(shift(low,0,1), shift(back,0,1), landHind, forelegs, [4,17,face], [7,7,bib]);
  const settle = frame(slant, ...quiet, head, throat);
  const leap = [ready, load, push, midair, reachDown, land, settle, standing];

  const downFace = `
.b.......b
.hb.....bu
.habbxbbau
.haaxbxabbu
hbbxbxbzzbu
hbbbbbbzbbbu
.bbbebzzbebu
.ubbeezzzeebu
..ubbmmnmmub
...ubtmmmmtt`;
  faces.set(downFace,{});
  const lookDown = frame(slant, ...quiet, [5,14,downFace], [8,4,bib]);
  // Pivot over the rear toes. The front pair hangs four pixels below
  // the rim before the rear pair lets go.
  const edge = [-10,16,`
...hhbbbb
.hhbxbbxxbb
hbbxbxbbbbbbb
hbbbxbbxxbbbbbb
bbxxbbbbbxbbbxbb
bbbbbbbuubbbxxbbbbb
ubbbbbu...ubbbbbbbbt
ubbbbu.....ubbbbbbbtt
.ubbbu.......ubbbbbbtt
.uc.bw........ubbbbu
.cc.ww
.cccwww`];
  const hang = frame(shift(slant,0,4), edge, arms(4,10,`
ubbbbb
ubbbbb
.ubbbxb
.ub.bxb
.ub.bb
.ub.bb
.ub.bb
.ub.bb
.uc.bb
uccbww`), [6,16,downFace], [9,6,bib]);

  const flag = gray ? [-19,35,`
.uu
..bb
...bb
....bb
.....bb
.....bb
......bb
......bb
.......bb
.......bb
........bb
.........bb
..........bbb`] : [-18,34,`
xxx
.xx
..bh
...bh
....xx
....xx
.....bb
.....bh
......xx
......xx
.......bb
........bbb`];
  // With the shoulders low the far sock follows the hip, below
  // the tail. The wrists stay on the line of the landing.
  const dive = [-10,21,`
...hhbbb
.hhbbxxbbb
hbbxxbbbbb
hbxbbbbxxbb
bbbbxxbbbbbb
bbbbbbbxbbbbb
ubbbbuubbbxxbb
.ubbu..ubbxbbbb
..bw....ubbbbbbb
..ww.....ubbbbxbtt
..sww.....ubbxbbttt
...........ubbbbttt
............ubbbbu`];
  const tip = frame(shift(flag,0,-5), [-12,18,`
...ubb
..ubb
.ubb
.ub
cc
cc
ccc`], dive, arms(4,12,`
bbbbbb
ubbbxb
ub.bxb
ux.bbb
ub..bb
ub..bb
.ub.bb
.ub.bb
.ub.bb
.uc.bb
.cc.bb
cccbww`), [5,17,downFace], [8,7,bib]);

  const falling = [-9,26,`
...hhbbb
..hbbxxbb
.hbbxxbbbb
hbbxbbbbbb
bbbbbbbxxb
bbbbxxbbbb
ubxbbbbbbb
ubbbbbbxbbb
.ubbuubxxbb
.bb...ubxbb
......ubbbbb
.......ubbxxb
.......ubbbbbt
........ubbbbtt
.........ubbbtt
..........ubbbt`];
  const trailingFoot = [-12,22,`
...ubb
..ubb
.ubb
.ub
${gray ? 'cc\ncc\nccc' : 'uc\nsc\nscc'}`];
  const hangingFoot = [-8,16,gray ? `
bw
ww
ww
sww` : `
ub
us
sc
ssc`];
  const fall = frame(shift(flag,1,0), trailingFoot, falling, hangingFoot, arms(2,14,`
bbbbbb
bbbxxbb
ubbbxbb
ub.bbbb
.ux..bbb
.ub..bbb
.ub...bb
..ub..bb
..ub..bb
...ub.bb
...ub.bb
...uc.bb
...cc.bb
..cccbww`), [4,18,downFace], [7,8,bib]);

  const angled = [-10,20,`
...hhbbbb
.hhhbxbbxbb
hbbxxbbbbbbb
hbbxbbxxbbbbb
bbbxbbbbxxbbbb
bbbbxxbbbbbxbbb
ubbbbbuuubbxxbbbt
.bbbbu...ubbxbbbbt
..bbw.....ubbbbbbtt
...ww......ubbbbbtt
...sww......ubbbbu`];
  const touch = frame(shift(flag,0,-6), [-12,16,`
...ubb
..ubb
.ubb
.ub
.cc
.cc
.ccc`], angled, arms(4,12,`
bbbbbb
bbbxbb
bbbbxb
ub..bb
ub..bb
ux..bb
ub..bb
ub..bx
ub..bb
ub..bb
ub..bb
ucwbww`), [4,16,face], [7,6,bib]);
  const absorb = frame(shift(slant,-1,-3), compressed, loadedFeet,
    [4,13,closed], [7,3,bib]);
  const drop = [lookDown, hang, tip, fall, touch, absorb, settle, standing];
  const up = [extend], down = [touch];
  // Keep one leg planted while the near paw rises.
  const haunch = body[2].trim().split('\n').map((row: number, y: number) =>
    y < 8 ? row : row.slice(0, 11)).join('\n');
  const support = gray ? [2,5,`
.ww
.cw
.bw
.ww
.wwbw`] : [2,5,`
.ub
.xx
.bh
.bb
.bww`];

  // Turn towards the paw, keeping the far foreleg and haunches from sit.
  const dipping = gray ? `
.b
.hb......b
.habbb..bu
.haabbbbbu
wbbbbbbbbbu
wwbbbbbbwwb
wwbbbbbbbwwb
cwwbbbeeewwb
.cwwwwwwwwwn
..cwwwwwwwh` : `
.b
.hb......b
.habxb..bu
.haaxbxbau
hbbxbxbbxbu
hhbbxbxbzzb
hbbxbbbbbzzu
.bbbbeeetzzu
..uxxbbmmmtn
...ubbtmmmt`;
  const profile = gray ? `
.wbbbbbbbbbu
wwbbbbbbwwbu
wbbbbbbbwwbb
.wwbbeeewwwb
..cwwwwwwwn
...cwwwwwh` : `
.hbbxbxbbxbu
hhbbbxbbzzbu
hbbxbxbbzzbu
.bbbeeezzzbu
..uxbbmmmtn
...ubtmmmt`;
  const tilted = `
..b
..hb......b
..habxb..bu
.hhaaxbxabu` + profile;
  const folded = `
..b
..hb
..habxbbbu
.hhaaxbbbbbu` + profile;

  // Fold the elbow into the bib. The paw stays in one place for the
  // whole lick, so the nose and tongue do the work.
  const lifting = arms(3,8,`
..hc
.hbbwwc
hbbcwww
.ubuhc`);
  const wrist = arms(3,9,`
....hww
..hhwwws
.hbbcwwh
hbxbbsh
.uhhh`);
  // Keep the grey crook of Heap's wrist visible against her white cheek.
  const byCheek = gray ? [3,13,`
.....cw
....hwww
....bwwc
....hccu
...hbbu
..hbbcu
.cwwcu
.cwwc`] : arms(3,13,`
....cww
....cww
....cwb
....ubb
...ubb
..ubb
.bbb
.bbu`);
  const overEar = gray ? [3,16,`
..cw
.hwww
.bwwc
..hccu
...hbu
...hbu
...hcu
..cwu
.cwwu
.cwc`] : arms(3,16,`
.cww
.cwwb
.cwbb
..ubb
...ubb
...ubb
...ubb
..ubb
.bbb
.bbu`);
  const downCheek = gray ? [3,12,`
....cw
...hwww
...bwwc
...hccu
..hbcu
.cwwu
.cwc`] : arms(3,12,`
...cww
...cww
...cwb
...ubb
..ubb
.bbb
.bbu`);

  const groom = [
    sit[0],
    frame(tail[0], body, [-3,19,tilted], lifting),
    frame(tail[0], body, [-3,19,dipping], wrist),
    frame(tail[0], body, [-3,17,dipping], wrist, [6,8,`
pp
.p`]),
    frame(tail[0], body, [-3,18,dipping], wrist, [6,9,'pp']),
    frame(tail[0], body, [-4,19,tilted], byCheek),
    frame(tail[0], body, [-4,17,folded], overEar),
    frame(tail[0], body, [-4,18,tilted], downCheek),
  ];

  // The back lifts by one row on the inhale. The nose and folded paws rest
  // on the same two pixels of bedding throughout the breathing cycle.
  const curlBack = `
....hhbbxbxbb
..hhbxxbbxbbbb
.hbbxxbbxbbbbbu
hbbbbbxbbbbbbuu
hbxbbbbbxxbbbu
bbxxbbxxxbbbu
bbbbbbbbbbbu
.ubbbbbbuu
..uuuuuuuuu`;
  const wrapped = gray ? [-11,6,`
b
bu
bbu
.bbbbbh
..ubbbbbbbuu
....uuuuuuu`] : [-11,6,`
b
bx
xxb
.bbhxx
..ubxxbhbxxx
....uububxx`];
  const toes = gray ? 'cwwbw.ww' : 'bwww.bww';
  const pillow = gray ? 'cwwwwww' : 'cwwwxx';
  const highTail = gray ? [-17,21,`
b
bb
bb
hb
bb
.bb
.bbu
..bb
...bb
....bb
.....bbb
......ubb`] : [-16,20,`
x
xx
xx
bh
bx
.xx
.bbh
..bxx
...xhb
....bbbu
.....ubu`];
  const arch = [-10,14,`
...hhbbbb
..hhbxxbbbbb
.hbbxxbbbxbbbbb
hbbxbbbbbxbbbxbbbh
hbbbbxxxbbbbbxbbbbb
bbxxbbbbbbbbbbbxxbbb
bbbbbbuuuuuubbbbbbbbt
.bbbbu.....uubbbbbbtt
.ubbu........ubbbbbb
..............ubbb`];
  const bow = [-10,15,`
..hhbbb
.hhbxxbb
hbbxxbbbbb
hbxbbbbxbbbb
hbbbxbbxxbbbbb
bbxxbbbbbbxxbbbhh
bbbbbbbbbbbbxxbbbbb
.bbbbbbbuubbbxbbbbbb
.ubbbbu...ubbbbbbbbb
...........ubbbbbbbtt
............ubbbbbttt
..............ubbbttt
...............ubbbt`];
  const sleep = [0,1,2,1].map((rise, i) => {
    const top = rise === 1 ? '......hhbb' : '....hhbbxbxbb';
    return pettable([-11,rise === 2 ? 11 : 10,curlBack], [-6,3,'uuuuu'],
      [-11,11, rise === 0 ? '.' : top], wrapped, [-2,12,closed],
      [1,2,pillow], [0,1,toes], [-9,5,i === 3 ? 'bb' : '.']);
  });
  const tuck = [-11,12,`
....hhbbbxbbbb
..hhbbxxbbbxbbbt
.hbxbbxbbbbbbbttt
hbbbxbbbbbtxxxbttt
hbbxxbbbbbtttbbttt
bbbbbbbxbbxbbbbbtu
bbxxbbbbbbbbbubbb
ubbbbxbbbxbbubbb
.ubbxbbbbbu.cbb
..ubbxbbbu..cww
...uubbbcc..cwww
....uuuuccww`];
  const curledTip = gray ? [-14,6,`
uu
ub
.bb
..bbbb
...ubbbbbbbb
.....uuuuuu`] : [-13,6,`
xx
xx
.bbh
..bxxbh
...ubxxbbxx
.....ububxx`];
  const curl = [
    sit[0],
    pettable(tail[0], body, [-3,18,closed], [1,8,bib]),
    pettable(tuck, curledTip, [-2,15,closed], [2,5,bib], [1,2,pillow], [0,1,toes]),
    sleep[0],
  ];

  // One foot stays down as the other slides forward, then the chest
  // sinks between the paws. Draw the chin last, just clear of the toes.
  const reaching = arms(4,6,`
ubbbbb
ubbbbbb
.ubb.bxxb
..ub..bbbbbb
..ub....bbbww
..ucc`);
  // The nearer elbow is tucked under the chin. Stagger the toes so
  // both paws show even with the chest all the way down.
  const outstretched = arms(3,6,`
ubbbbbbb
ubbbbbbbbbb
.ubbxxbbbbbbbbbb
..ubbbxxbbbbbbbbbcw
...ubbbbbbcccuubbww
.....uuucccc..ubwww`);
  const stretch = [
    standing,
    frame(highTail, arch, hindlegs, reaching, [6,5,bib], [3,15,closed]),
    frame(shift(sweep,0,1), bow, hindlegs, [6,4,bib], outstretched, [4,13,closed]),
    frame(shift(highTail,-1,-1), arch, hindlegs, reaching, [7,5,bib], [4,15,closed]),
    standing,
  ];

  // In suspension the feet tuck under the ribs. Keep the withers
  // and rump at the same height even as the body gets shorter.
  const gathered = [-9,14,`
..hhhbbxbbxbbbbb
.hhbbxxbbxbbxbbbt
.hbbbxbbbbbbbbbbtt
hbbxbbbbbxxbbbbbbtt
hbbbxxbbbbbxxbbbbtt
bbxxbbbbbbbbbbbbbtt
bbbbbuuuuuuubbbbbt
.ubbbu......ubbbb`];
  const longSpine = [-12,15,`
...hhbbbxbbxbb
.hhbbxbbxbbxbbxbbbbbbbb
hhbbbxbbxbbbbbbbbbxbbbbbtt
hbxbbbxbbbbbxxbbbbbbbbbbtt
bbxxbbbbbxxbbbbbbbbbbbbbtt
bbbbbxbbbbbuuuuuuuuubbbttt
.ubbbbbbuuu........ubbbbu`];
  const stream = gray ? [-28,16,`
uuhh
.bbbbbhhh
....ubbbbbhhh
........ubbbbhhh
...........ubbbbbhh
..............ubbbbbb`] : [-25,16,`
xxx
xxbxxbh
..bxxbhxxbh
......bxxbhxxb
..........bxxbhh
.............ubbbb`];
  function stride(step: { leftHind: any; rightHind: any; leftFore: any; rightFore: any; }, spine: any[], plume: any[], skull: (string|number)[]|[any,any], ...shadows: (any[]|undefined)[]) {
    const [x, h] = skull;
    const leg = (path: number[]|[any,any,...any[]], front: boolean, far: boolean) => ({
      layers: limb(path,front,far,gray), x: path[0], height: path[1], plant: path[1] === 1,
    });
    const legs = [leg(step.rightHind,false,false), leg(step.rightFore,true,false),
      leg(step.leftHind,false,true), leg(step.leftFore,true,true)];
    return walkingFrame(legs, (hind: any,fore: any,farH: any,farF: any) => frame(plume,...farH,...farF,
      spine,...hind,...fore,skull,[x + (gray ? 2 : 4),h-10,bib],...shadows));
  }
  const run = [
    stride(gallop[0],gathered,shift(stream,2,2),[3,18,face]),
    stride(gallop[1],shift(gathered,0,-1),shift(stream,2,1),[3,17,face]),
    stride(gallop[2],back,shift(stream,1,0),[4,16,face]),
    stride(gallop[3],shift(back,0,1),shift(stream,1,1),[5,17,face],arms(8,6,'uuuuuu')),
    stride(gallop[4],longSpine,shift(stream,0,2),[6,18,face],arms(10,7,'uuuuuu')),
    stride(gallop[5],shift(longSpine,0,-1),shift(stream,0,1),[6,17,face]),
    stride(gallop[6],back,shift(stream,1,0),[5,16,face]),
    stride(gallop[7],shift(gathered,0,-1),shift(stream,2,1),[4,17,face]),
  ];

  const lowSpine = [-11,10,`
...hhbbbxbbxbbxbbbb
.hhbbxbbxbbxbbxbbbbbbbt
hhbbbxbbxbbbbbbbbbbbbbtt
hbxbbbxbbbbbxxbbbbbbbbbtt
bbxxbbbbbxxbbbbbbbbbbbtt
bbbbbxbbbbbuuuuubbbbbttt
.ubbbbbbuuuuuuuuubbbbu`];
  const stalk = creep.map((step,i) => {
    const plume = [low,low,high,sweep,high,low,droop,droop][i];
    return stride(step, shift(lowSpine,0,1), shift(plume,-1,-1), [5,14,face]);
  });

  // Rock the hips around the stationary feet, keeping the nose on target.
  const crouch = (hips: (string|number)[], plume: any[]) => frame(plume, compressed, hips,
    loadedFeet, [4,13,face], [7,3,bib]);
  const wiggle = [
    crouch([-10,11,'..hhbbbx'],shift(droop,-1,-3)),
    crouch([-12,12,`
...hhbb
.hhbxxbbb
hbbxxbbbb
bbxbbbb
.bbb`],shift(sweep,-2,-2)),
    crouch([-10,11,'.hhbbxbxb'],shift(high,-1,-3)),
    crouch([-9,12,`
....hhbb
..hhbbxbbb
.hbxxbbbbb
hbbbxbb`],shift(low,0,-3)),
  ];
  const spring = frame(shift(high,0,1), shift(back,1,1), [-9,8,`
..hbbbxbb
.bbbxxbb
.bxbbbbb
.ubbbbu
.ubbbu
.c.bb
cc.ww
cccwww`], arms(4,8,`
ubbbxbb
.ubbbxbb
..ubb.xx
...ub.bbb
....cc.bww`), [5,16,face], [8,6,bib]);
  const bound = stride({
    leftHind: [-8,5,-7,-8,-9,-10,-9], rightHind: [-3,4,-6,-7,-7,-6,-5,-4],
    leftFore: [14,5,6,7,8,10,12,13], rightFore: [11,4,6,6,6,7,9,10],
  }, shift(back,0,3), shift(stream,1,2), [5,18,face], arms(9,7,'uuuuu'));
  const reach = stride({
    leftHind: [-7,5,-7,-8,-9,-9,-8], rightHind: [-4,4,-6,-7,-7,-6,-5,-5],
    leftFore: [10,4,6,7,8,9,9,10], rightFore: [7,3,6,6,5,5,5,6,6],
  }, shift(back,0,2), shift(stream,1,1), [5,17,downFace], arms(8,6,'uuuu'));
  const pounce = [wiggle[0], spring, bound, reach, absorb, settle, standing];

  const neck = [5,12,`
.hhbbbt
hbbxbbtt
bbxbbtttt
bbbbttttt
.bbbtttt
..ubttt`];
  // Turn the muzzle into profile for contact. Tuck Heap's pink nose
  // into the last white column so it stays visible against the rug.
  const nose = gray ? `
..b.....b
..hb...bu
..habbbaub
.hhabbbbbb
hbbbbbbbwb
hbbbbbebwbb
hbbwbbeewwe
.cwwwwwwwww
..wwwwwwwwn
...cwwwwwwc` : `
..b.....b
..hb...bu
..habxbauu
.hhaaxbxab
hbbxbxbzzb
hbbbbbezbbb
hbbbxbeezze
.uxbbtmmmmm
..ubbtmmmmmn
...ubttmmm`;
  const scent = (x: number, h: number) => frame(...raised(-9,-13,-12), ...quiet,
    shift(neck,x-5,h-17), [x,h,nose], [x+2,h-10,bib]);
  const sniff = [standing, scent(5,17), scent(6,16), scent(5,17), standing];

  const cheek = `
...b.......b
...hb....bbu
..habbxbbbau
..haaxbxabbu
.hbbxbxbzzbu
hhbbbbbbzbbbu
.bbbbbbzzbbbu
hbbeeezzeeebu
.uxbbmmnmmub
..ubtmmmmmtt`;
  faces.set(cheek,{sleeping: true});
  const rub = [
    standing,
    frame(...raised(-9,-13,-12), ...quiet, neck, [6,17,closed], [8,7,bib]),
    frame(...raised(-9,-13,-14), ...quiet, shift(neck,1,2), [8,20,cheek], [9,10,bib]),
    frame(...raised(-9,-12,-13), ...quiet, shift(neck,1,1), [6,19,closed], [8,9,bib]),
    standing,
  ];

  const seated = [tail[0], [-10,12,haunch], support];
  const bat = [
    sit[0],
    frame(...seated, [-4,21,face], [0,11,bib], arms(0,9,`
.bbbb
.bbxbb
..bbxbb..www
...bbbbbbbww
....ubbbbu`)),
    frame(...seated, [-4,21,face], [0,11,bib], arms(0,17,`
..............ww
.............www
............bxbu
...........bxbu
.........bbbbu
........bbbu
......bbbbu
....bbbxbu
.bbbbxbu
.bbbbu
..uu`)),
    frame(...seated, [-4,20,face], [1,10,gray ? bib : 'cwwwwc\n.cwwc'], arms(3,8,`
.bbbb
.bbbbb
..uxbbbww
...ubbwww
.....ucc`)),
    sit[0],
  ];

  // The long trunk rises from the same pair of planted rear socks.
  const rearUp = [-10,21,`
........hhbbbxbb
.......hbbxxbbbtt
......hbbxbbbbttt
.....hbbxbbbbbttt
.....hbbbbbxbbttt
....hbbxxbbbbttt
....hbbbbxbbttt
...hbbbxbbbttu
...hbbxxbbbbu
..hbbbxbbbbu
.hbbbxbbbbbu
.hbbbbbxxbu
hbbxxbbbbbu
hbbbbxxbbbu
bbbbbbbbbu
.bubbxxbbu
..ubbbbbu
..ub.bbb
..cc.ww
.cc..ww
.cccwww`];
  const scratch = [
    standing,
    frame(shift(droop,0,-3), rearUp, [0,27,face], [3,17,bib],
      arms(2,23,`
............cww
...........ucww
..........ubu
.........ubu
........ubu.www
.......ubb.bxww
.....ubbb.bbb
....ubbb.bxb
..ubbbb.bbb
.bbbbbbbb
..ubbbb`)),
    frame(shift(low,0,-3), rearUp, [1,25,face], [4,15,bib],
      arms(2,19,`
............cww
..........ubcww
........ubbb
......ubbbb
...ubbbb
..ubbbb......ww
.bbbbbxxbbbbwww
..ubbbbbbbuu`)),
    standing,
  ];
  const look = [
    sit[0],
    frame(tail[0], body, [-5,22,forward], [-1,12,bib]),
    sit[0],
  ];

  // Fold the forelegs in turn. The collar drops one row with the head
  // at each step, while the heel and the bottom of the bib stay put.
  const bend = [-10,12,`
.......hhbbbt
......hhbbbbbtt
....hhhxxbbxbbtt
...hhbbxxbbxbtttt
..hhbbxxbbbxbbttt
.hhbxxbbbbbbubttt
.hbbxbbbbbbxbbttt
hbbxbbbhbbbxbbttt
hbbxbbbbbbubbbttt
bbbbbbbbbubbbbtt
.uuubbbuuccbbbt
..uuuuuucccc`];
  // The breathing motion comes from the whole curve of the back.
  // Hold the belly and the tail against the same row of the perch.
  const loafBack = (rise = 0) => [-9,11+rise,(rise ? `
.....hhhbbb
...hhbbxxbbbb
..hhbbxxbbbbbtt` : `
....hhbbbbb
..hhbbxxbbbbbtt`) + `
.hhbbxxbbbbbbbtt
.hbbxxbbbbbbttttt
hbbbbbbbbbubttttt
hbbbbxxbbubbbtttt
bbbxxbbbbubbbtttt
ubxbbbbbbuubbtttt
.ubbbbbbuuccbbtt
..ubbbbuuuccccc
...uuuuuucccc`];
  const fold = gray ? `
cwwwwwww
cwwwwww
cwwwcww
bwwbcww
bwwb.cw
cwwc.cww
cwww.ccw` : `
bcwwwct
xbccctt
bbxbtbb
bxbbubu
bbbu.ub
uccc.ucw
cwww.ccw`;
  const loafPaws = gray ? `
bwwwwwwwww
bcwwwwwww
ubcwwwwcc
ubcccccuwc
uccwwwuwww
.cwwwcuccc` : `
xbccwwwwct
bxxbwwwct
bbbhcccbt
ubcccbbuwc
uccwwwuwww
.cwwwcuccc`;
  // Leave a line of shadow above the tail as it wraps over the feet.
  const wrap = [
    [-16,4,`
xx
xxbhxxb
.ubxxbhxxb
...uuubxxuu`],
    [-13,4,`
.hbbu
bhxxbbbu
bxxbbhhh
.uuuuuuu`],
    [-11,5,`
.hh
hbbu
bbhhuuu
.bxxbbhh
..uuxxxx`],
    [-10,5,`
.hh
hbbu
bbhhuuuuu
.bxxbhhxxb
..uuxbbxxx`],
    [-10,5,gray ? `
.hu
hbhuu
bbbhhhhhuuu
.uuubbbbbhhu
....uuuuuuu` : `
.hh
hbbu
bbhhuuuuuuu
.bxxbhhxxbbx
..uuxbbxxuxx`],
  ].map(([x,h,art]) => [x,h,gray ? art.replaceAll('x','b') : art]);
  const loafing = [0,1].map(rise => pettable(loafBack(rise),
    [0,6,loafPaws], [0,15,face], wrap[4]));
  const loaf = [
    sit[0],
    pettable(bend, [0,9,gray ? 'cwwwwww\n.cwwwww' : 'bcwwwwc\n.bxxbbb'], [0,7,fold], [-3,19,face], wrap[0]),
    pettable(loafBack(1), [1,8,gray ? 'cwwwwww' : 'bcwwwwc'], [1,7,fold], [-2,18,face], wrap[1]),
    pettable(loafBack(1), [1,7,fold], [-1,17,face], wrap[2]),
    pettable(loafBack(), [0,6,loafPaws], [0,16,face], wrap[3]),
    loafing[0],
  ];

  // Rest on one hip with the front paws and cheek on the rug.
  const flank = [-12,8,`
...hhbbbxbbxbbbhhbb
.hhbbxbbxbbxbbxbbbbbbbt
hbbxxbbbbbbbbbbbxxbbbttt
hbbbbbbxxbbbbbxxbbbttttt
bbxxbbbbbbbbuubbbttttttt
bbbbxxbbbuubbbtttttttt
.ubbbbbbbbbbtttttttt
..uuuuuubbbuuuuuuuu`];
  const relaxedFeet = [-9,4,`
.hbbxbbbb
.bbbxxbbwww
..ubbbwwww
....uuwww`];
  const floorTail = gray ? [-27,5,`
..............hhh
............hhbbu
u........hhbbbu
bbbhhhhhhbbbu
.uuuuuuuuu`] : [-23,5,`
..........hhb
xx.......hbbu
xx......xxbu
.bbhxxbhxxu
..ubxxbbu`];
  const lying = [floorTail,shift(droop,-1,-4),shift(high,-1,-5),shift(low,-1,-5)]
    .map(plume => frame(plume, flank, relaxedFeet,
      arms(3,3,`
ubbbbbxbuuucc
.bbbxbbbbbwww
...uuubbbwwww`), [5,12,closed], [8,2,bib]));
  const lie = [
    standing,
    frame(shift(settling,0,-2),compressed,loadedFeet,[4,14,face],[7,4,bib]),
    frame(shift(droop,0,-4),shift(lowSpine,0,-1),relaxedFeet,
      arms(3,4,`
ubbbbbb
.bbxbbbb
..ubbxbbbbbww
...uuubbbbwww`),[5,13,closed],[8,3,bib]),
    lying[0],
  ];

  // On the right cushion the arm is six rows higher than the seat. Put
  // one wrist across it and let the cheek settle onto the wrist.
  const onArm = arms(4,8,`
ubbbxxbbbbbbb
.ubbbbbbbxbww
..uubbu..ucww
....uu....cww
...........cc`);
  const hip = [-11,9,`
...hhbbbxbbxbbbhhbb
.hhbbxxbbxbbxbbbbbbbb
hbbxxbbbbbbbbbbxxbbbt
hbbbbbxxbbbbbbxxbbbtt
bbxxbbbbbbbbuubbbtttt
bbbbxxbbbuubbbtttttt
.ubbbbbbbbbbttttttt
..uuuuuubbbuuuuuuuu
.....uuuuuuuuuu`];
  const longLeg = arms(0,4,`
...ubbbxxb
.ubbbbbbbb
ubbbxxbbwww
.uuubbbwwww`);
  // The tail drops towards the viewer, across the seat piping. The
  // last few rows sway independently, without shifting the hips.
  const drape = [-11,7,`
.hb
hbb
bb
xx
bx
hb
hb
xx
.bx
.bb`];
  const tips = [`
..hb
..bx
...xxbhbbxx
.....uubbxx`, `
..hb
..bx
...xx
....bhbbxx
......uuxx`, `
..hb
..bx
...xx
....bhbb
.....bbxx
.......xx`];
  const sofaLying = [0,1,2,1].map(swing => {
    const layers = [hip, relaxedFeet, longLeg, drape, [-11,-3,tips[swing]], [6,8,bib], onArm];
    const rest = frame(...layers, [4,16,closed]);
    nods.set(rest, frame(...layers, [3,16,closed]));
    return rest;
  });
  const lowerTail = [-11,17,`
.....xxx
...xbhxx
..xxb
.bxx
.hb
bb
bx
xx
bh
bb
.bb`];
  const seatTail = [-11,9,`
..hhb
.hbb
hbb
bx
xx
bh
bb
.xx
..xx
...hhbbbxx
.....uuuxx`];
  const sofaLie = [
    standing,
    frame(...raised(-9,-11,-9), back, hindlegs,
      arms(4,7,`
.ubbxxbb
.ubbxww
.ub.bww
.ub..c
.ub
.ub
ucw`), [4,19,face], throat),
    frame(lowerTail, compressed, loadedFeet, [5,9,bib], onArm, [4,18,face]),
    frame(hip, relaxedFeet, longLeg, seatTail, [6,8,bib], onArm, [4,17,closed]),
    sofaLying[0],
  ];

  // Pull the head in a little before bowing toward the plush. The back
  // feet stay planted as the forepaws reach the cushion seam.
  const poised = frame(...raised(), ...quiet, shift(head,-3,0), shift(throat,-3,0));
  const bendDown = frame(...raised(-9,-11,-10), arch, hindlegs,
    arms(3,6,`
ubbbbb
ubbbxx
.ubbbbbb
..ub.bbb
..ub..bww
..ucc.www`), [3,7,bib], [-1,17,closed]);
  const crouchedBack = [-10,15,`
..hhbbb
.hhbxxbb
hbbxxbbbbb
hbxbbbbxbbbb
hbbbxbbxxbbbbb
bbxxbbbbbbxxbbbh
bbbbbbbbbbbbxxbbb
.bbbbbbbuubbbxbbb
.ubbbbu...ubbbbbb
...........ubbbbb
............ubbb`];
  const sofaStretch = [
    poised, bendDown,
    frame(...raised(-9,-10,-9), crouchedBack, hindlegs,
      [0,6,bib], arms(0,5,`
ubbbbbbbbbcc
ubbbbbbbbuccc
.ubuuuuuub
..ubxxbbbbwww
...uuuubbbwwc`), [-4,15,closed]),
    bendDown, poised,
  ];

  function yawning(height: number, mouth: string) {
    const head = frame(tail[0], body, [-4,height,closed], [-1,height-10,bib]);
    const jaw = compose([1,height-9,mouth]);
    const picture = new Map();
    for (const cell of [...head, ...jaw]) picture.set(cell[1]*WIDTH+cell[0],cell);
    return [...picture.values()];
  }
  const yawn = [
    sit[0],
    yawning(21,`
.eee
..p`),
    yawning(23,`
.eee
eeeee
eeeee
epppe
.ppp
..w`),
    yawning(21,`
.eee
.epe
.ppp`),
    sit[0],
  ];

  // Seen from behind at the desk. A slim grey nape splits the white ruff.
  // Sweep the tabby bands round each flank at different heights.
  const rump = [-7,13,`
.....hbbbbu
....hhbbbbu
...hhbbbxbbu
..hhbbbbxxbu
..hbbbbbbxxbu
.hbbbxxbbbxxu
.hbxxxbbbbbxu
.hxxbbbbbxbbbu
hxbbbbbbxxbbbbu
hbbbbxxxxbbbbxu
bbbxxxbbbbbxxxu
.ubbbbbbbbxxbu
..uubbbbbbbuu`];
  const ruff = [-5,14,gray ? `
..chbbbbc
..chbbbbc
.cwhbbbbwc
cwwhbbbbwwc
.cwbbbbbwc` : `
..hhbbbu
..hbbbbbu
.hbbbxbbbu
hbbxxxbbbbu
.bxxbbbbbu`];
  const ears = [-6,21,`
.b.........b
.hb.......bu
.hhb.....bbu
.hhhbxbxbbbu
hhbbxxbxxbbbu
hbbbxbbbxxbbu
hbbxbbbbbxbbu
.hbbbbbbbbbu
..hbbbbbbbu
...uubbbuu`];
  const tilt = [-7,22,`
.b
.hb........b
.hhb......bu
.hhhb..bbbbu
.hhhbbxxbbbu
hhbbbxbxbbbu
hbbbxbbbxbbbu
.hbbbbxbbbbbu
..hbbxbbxbbu
...hbbbbbbu
....ubbbuu`];
  const behind = [shift(tail[0],3,0),rump,ruff];

  // The inside forepaw reaches across first. The other one carries
  // the weight at +8 until the crossing foot comes down at -3.
  const quarter = [-9,13,`
...hhbbbxbbxbb
.hhbbxxbbxbxbbbb
hhbxbbbxxbbbbbxbbu
hbbxxbbbbbxxbbbbbu
bbbxxbbbxbbbxbbbbu
bbbbbxxbbbbbbbbbu
ubbbbbbuubbbbbbu
.ubbbu...ubbbu`];
  const angledBack = [-8,13,`
....hhbbxbbxb
..hhbbxxbbxbbbu
.hbbxbxbbbbbbbu
hbbxxbbbbxxbbbu
hbbbbbbbxxbbbbu
bbxxbbbbbbbbbu
ubbbbbbubbbbu
.ubbbu..ubbu`];
  const narrow = [-6,13,`
...hhbbxxbb
.hhbbxxbbbu
.hbxxbbxbbbu
hbbbbxbbbbbu
hbbxxbbbxxbu
bbbxxbbbbbbu
ubbbbbbbbbu
.ubbbubbbu`];

  // Each pair is drawn from the hip or shoulder down to the toes.
  // In the rear view the hind legs pass in front of the forelegs.
  const pivotHind = [
    [hindlegs],
    [hindlegs],
    [farHind, shift(lowFoot,0,1)],
    [shift(farHind,3,1), shift(lowFoot,7,3)],
    [shift(farHind,5,0), shift(lowFoot,8,0)],
  ];
  function turningLeg(path: number[]|[any,any,...any[]], far: boolean) {
    const layers = limb(path, true, far, gray);
    if (!gray) {
      const [x, foot] = path;
      layers.push([x-1, foot+1, far ? 'ucc\ncccs' : 'bcw\nwwwc']);
    }
    return layers;
  }
  const pivotFore = [
    [...limb([4,2,5,5,4,4,4],true,true,gray), fore(8)],
    [...turningLeg([1,3,3,2,2,1], true), ...turningLeg([8,1,6,7,7,8,8,8,8], false)],
    [...turningLeg([-3,1,0,-1,-2,-3,-3,-3,-3], true), ...turningLeg([6,3,4,5,6,6,6], false)],
    [fore(-3),fore(3)],
    [fore(-3),fore(3)],
  ];
  // A sliver of cheek and one eye remain in view at the edge of the turn.
  const turnProfile = `
..b......b
..hb....bu
..hhbbxxbu
.hhhbxxbba
.hbxxbbbbb
hbbbbxbbbbb
hbbbxbbbbeb
.bbbbxbbbeem
..ubbbbttmmm
...ubbbtttt`;
  // The crown slips behind the shoulders. The back tapers from
  // thirteen pixels at the hips to the nape.
  const receding = [-5,20,`
.b.......b
.hb.....bu
.hhb...bbu
hhbbxxbbbbu
ubbxbxbxbbu
.ubxbbbxuu
..ubbbbbu
...ubbbu`];
  const shoulders = [-5,15,`
...hhbbu
..hbbxbbu
..hbxxbbbu
.hxxxbbxbbu
.hbbbbbxxbu
.hbbbbbbxxu
..bbbbbbbu`];
  const oblique = [-8,15,`
..........hhbxbu
........hhbbxxbbu
.....hhbxbbxxbbbbu
..hhbbbxxbbxbbbxbu
.hbbbbxxbbxxbbxxbu
hbbbbbxbbxxbbbxbbu
hbbbbxbbbxbbbxbbu
.bbbbbbuuuubbbbu
..ubbbbu`];
  const nearHip = [-9,12,`
...hhbxbbu
..hbbxxbbbu
.hbxxxbbbxu
hbxxbbbbxxu
hbbbbbbxxu
bbbbxxxxu
.bxxxbbu
..ubbu`];
  const croup = [-6,12,`
...hhbbbbu
..hhbbxxbbb
.hbbbbbxxbbu
.hbbxxbbxxbu
hbxxxbbbbbxxu
hxxbbbbbbbbbu
.bbbbuubbbbu
..ubu...ubu`];
  const hock = [-6,7,`
hbbbb
hbxxb
.bbbbu
.ubbb
..bbw
..cww
..www`];
  const rearStand = [hock, flipLayer(hock)];

  // The front paws step two pixels deeper into the room. The hind
  // pair land one at a time at -3 and +3 as the haunches swing round.
  const liftedHock = [-1,7,`
hbbbu
hbxbu
.bbb
.cww
.www`];
  const awayBody = [
    (x: number) => [...pivotFore[0],back,hindlegs,[x-5,18,turnProfile]],
    (x: number) => [
      ...turningLeg([1,3,3,2,2,1,1], true), ...turningLeg([8,1,6,7,7,8,8,8,8], false),
      shift(ears,x,-2),oblique,nearHip,farHind,shift(lowFoot,1,1),
    ],
    (x: number) => [
      ...turningLeg([0,3,1,1,0,0,0], true), ...turningLeg([6,3,5,5,6,6,6], true),
      shift(receding,x+1,0),shift(oblique,-1,0),shift(nearHip,1,0),farHind,shift(lowFoot,2,0),
    ],
    (x: number) => [
      ...limb([5,3,4,4,4,5,5,5,5],true,true,gray),
      shift(receding,x,0),shift(shoulders,1,0),shift(croup,-1,0),liftedHock,hock,
    ],
    () => [fore(-3,2),fore(3,2),receding,shoulders,croup,...rearStand],
  ];

  // Shadow the underside of the tail over the similarly coloured back.
  const tailBase = [-2,14,gray ? `
hbu
hbu
.hbu
.hbu
.hbbu
.hbbu
..uu` : `
hbu
hxu
.xxu
.hbu
.hbu
.hxxu
..uu`];
  const torsos = [back, quarter, angledBack, narrow, narrow];
  const breast = gray ? `
.cwwwwwwc
cwwwwwwww
.cwwwwww
..cwwww` : `
.bttttttb
bbcwwwwcb
.bbxbbxb
..bxxbb`;
  const collars = [
    [5,8,bib], [2,8,bib], [0,8,bib], [-4,9,breast], [-4,9,breast],
  ];
  // Head offset in the direction of travel, then the root, bend and
  // tip of the tail in screen space. The head crosses ahead of the hips.
  const pivot = [
    [8,-9,-12,-12], [6,-8,-11,-12], [4,-7,-9,-10], [2,-5,-9,-11],
    [0,-2,-2,-4],
    [3,3,7,9], [5,4,8,9], [7,7,9,6], [9,8,11,9],
  ];
  // On the way out the tail lingers over the spine for one beat.
  const rearPivot = [
    ...pivot.slice(0,3), [3,-4,-7,-8], [0,-1,-1,-2], [3,1,2,0], [5,4,4,3], ...pivot.slice(7),
  ];
  const tailRoots = [
    [shift(tailBase,-2,0),[-6,14,'hhb\n.hb']],
    [tailBase],
    [shift(tailBase,-2,0)],
  ];
  // In the head-on view the tail bends away, visible beside the hip.
  const passingTail = [-11,17,gray ? `
.b
bb
hb
hb
.bb
.bbb
..hbb
...hbbb
....ubbb` : `
.x
xx
xx
hb
.bh
.bxx
..bxx
...hbbb
....ubbb`];
  // Low arc under the lamp. Curl the tip back towards the haunch
  // as she pivots on the plush, then let it stream out behind her.
  const plushTail = [-14,18,gray ? `
..bhh
.hbbbu
hbb.bb
hb
bb
bb
.bb
.bhb
..bhhbb
...ubbbb` : `
..xxx
.bxxx
hb.xx
hb
xx
xx
.bb
.bhb
..bxxbb
...ubbbb`];
  const plushHop = [
    frame(plushTail, ...quiet, [2,18,face], [5,8,bib]),
    frame(plushTail, compressed, loadedFeet, [4,15,face], [7,5,bib]),
    frame(plushTail, shift(back,0,1), hindlegs, arms(4,8,`
ubbbxbb
.ubbbxbb
..ubb.xx
...ub.bbb
....cc.bww`), [4,17,face], [7,7,bib]),
    frame(plushTail, shift(back,0,2), shift(levelHind,0,-2), arms(4,10,`
.ubbbb
.ubbbxb
.ub.bxb
.ub.bbb
.uc.bb
ucc.bww`), [4,17,face], [7,7,bib]),
    frame(shift(plushTail,0,-1), shift(back,0,1), landHind, forelegs, [2,17,face], [5,7,bib]),
  ];
  function turning(away: boolean, low = false) {
    const start = low ? plushHop[0] : standing;
    const drawings = [start];
    const path = away ? rearPivot : pivot;
    for (const [i,[x,root,bend,tip]] of path.entries()) {
      const step = Math.min(i,path.length-1-i);
      const left = i > step;
      let plume = raised(root,bend,tip);
      if (!away && step === 3) {
        // The plume dips behind the hips and comes up on the far side.
        plume = [...plume.slice(0,6), ...plume.slice(11).map(layer => shift(layer,0,-5))];
      }
      if (!away && step === 4) plume = [passingTail];
      const layers = low && step < 4 ? [shift(plushTail, 9 - Math.abs(root), 0)]
        : left ? plume.map(flipLayer) : plume;
      let drawing;
      if (away) {
        const body = awayBody[step](x);
        // At the three rear angles the tail rises over the near hip.
        const base = tailRoots[i-3];
        const tail = base ? [...base,...layers.filter(([,h]) => h > 14)] : layers;
        drawing = step === 0 ? frame(...tail,...body) : frame(...body,...tail);
      } else {
        const view = [x-6,18,left && x >= 5 ? face : forward];
        drawing = frame(...layers,...pivotHind[step],torsos[step],...pivotFore[step],collars[step],view);
      }
      drawings.push(left ? mirror(drawing) : drawing);
    }
    drawings.push(mirror(start));
    return drawings;
  }
  const turnFront = turning(false);
  const turnBack = turning(true);

  // The legs pass in pairs, with the near pair two beats apart. Seen
  // head-on, the paws disappear behind one another through mid-stride.
  // A diagonal covers three columns for every two rows.
  function travelling(away: boolean, diagonal: boolean) {
    const roll = [0,1,1,0,0,-1,-1,0];
    const bob = [0,0,1,1,0,0,1,1];
    const travel = [2,1,-1,-2,-2,-1,1,2];
    const lift = away ? [4,3,2,1,2,4,5,5] : [1,2,3,4,5,5,4,2];
    return roll.map((hips,i) => {
      const neck = -hips;
      const rise = bob[i], dip = bob[(i+2)%8];
      const foot = (front: boolean, far: boolean, phase: number) => {
        const nearEnd = front !== away;
        const side = far ? -1 : 1;
        const centre = diagonal ? (front ? 5 : -5) + (away ? 1 : -1) * side : side * 3;
        const plant = phase < 4;
        const across = diagonal ? travel[phase] : 0;
        const x = centre + across;
        const height = Math.min(7, lift[phase] + (nearEnd ? 0 : 2) + (diagonal && far ? 1 : 0));
        const joint = centre + (front ? neck : hips);
        const bend = diagonal ? (front ? -1 : 1) : side;
        const knee = joint + (plant ? 0 : bend);
        const ankle = x + (plant ? 0 : bend);
        const path = [joint,joint,knee,knee,Math.round((knee+ankle)/2),ankle,x,x];
        const rows = path.slice(0, 9-height);
        rows[rows.length-1] = x;
        const layers = limb([x,height,...rows],front,diagonal ? far : !nearEnd,gray);
        return { layers, x, height, plant };
      };
      const hind = foot(false,false,i), fore = foot(true,false,(i+6)%8);
      const farHind = foot(false,true,(i+4)%8), farFore = foot(true,true,(i+2)%8);
      const legs = [hind,fore,farHind,farFore];
      const tail = diagonal
        ? raised(-7+hips,-11+hips,-13+roll.at(i-2))
        : away ? raised(-1+hips,-3+hips,-5+roll.at(i-2)) : raised(-3+hips,-8+hips,-9+roll.at(i-2));
      if (diagonal && away) {
        return walkingFrame(legs, (h: any,f: any,back: any,front: any) => frame(...back,...front,...f,
          shift(receding,6+neck,dip),shift(oblique,0,dip),shift(nearHip,0,rise),...h,...tail));
      }
      if (diagonal) {
        return walkingFrame(legs, (h: any,f: any,back: any,front: any) => frame(...tail,...back,...front,
          shift(angledBack,0,rise),shift(nearHip,0,rise),...h,...f,[2+neck,9+dip,breast],[neck,18+dip,face]));
      }
      const spine = [shift(shoulders,neck,dip),shift(croup,hips,rise)];
      if (away) {
        return walkingFrame(legs, (h: any,f: any,back: any,front: any) => frame(...f,...front,
          shift(receding,neck,dip),...spine,...h,...back,shift(tailBase,hips,0),...tail.slice(4)));
      }
      return walkingFrame(legs, (h: any,f: any,back: any,front: any) => frame(...tail,...h,...back,...spine,...f,...front,
        [-4+neck,9+dip,breast],[-6+neck,18+dip,forward]));
    });
  }

  // Two suspensions, gathered and stretched. In the diagonal gallop
  // the spine opens to the right while the tail streams out to the left.
  const boundingBack = [-11,17,`
...........hhbbxbu
........hhbbxxbbbbu
.....hhbbxxxbbbxbu
..hhhbbxxbbbbxxbbbu
.hhbbxxxbbbxxbbbbbu
hbbxxxbbbbbbbbbbu
hbbxbbbbxxbbbu
.bbbbbbxxbu
..ubbbbbu`];
  const boundingChest = [-10,15,`
..hhbxbbxxbu
.hhbbxxbbxxbbbu
hhbbxxbbbbxxbbbbu
hbbxxbbbbbbxxbbbbu
hbbbbxxbbbbbbbxxbbu
.bbbbbbxxbbbbbbbbu
..ubbbbbbuuuubbbbu
....uuu......ubbu`];
  const flyingTail = [-17,16,gray ? `
bb
hbbb
..hbbb
....hbbb
......hbbb
........hbbb
..........hbbb` : `
xx
hxxb
..hbbx
....xxbh
......hbbx
........xxbh
..........hbbb`];
  function bounding(away: boolean, diagonal: boolean) {
    return [0,1,2,3,4,5].map(i => {
      const arch = [1,0,-1,2,0,-1][i];
      const stretch = [0,0,1,2,1,0][i];
      const frontX = diagonal ? 4 + stretch : 0;
      const rearX = diagonal ? -4 - stretch : 0;
      function paw(front: boolean, far: boolean) {
        const phase = front ? (i+3)%6 : i;
        const plant = phase === 1 || phase === 2;
        const reach = front ? [4,2,-1,-3,-2,0] : [2,1,-2,-5,-4,0];
        const side = far ? -1 : 1;
        const root = (front ? frontX : rearX) + (diagonal ? (away ? 1 : -1) : 3) * side;
        const x = root + (diagonal ? reach[phase] : (plant ? 0 : -side));
        const lift = away ? [5,3,1,3,5,6] : [4,1,3,6,5,4];
        const height = Math.min(7, lift[phase] + (front === away ? 2 : 0) + (diagonal && far ? 1 : 0));
        const joint = root + (diagonal ? (front ? -1 : 1) : side);
        const knee = Math.round((joint+x)/2);
        const rows = [joint,joint,root,root,knee,knee,x,x,x,x,x,x].slice(0, 12-height);
        rows[rows.length-1] = x;
        return { x, height, plant, layers: limb([x,height,...rows],front,diagonal ? far : front === away,gray) };
      }
      const legs = [paw(false,false),paw(true,false),paw(false,true),paw(true,true)];
      const tail = shift(flyingTail, rearX+1, [2,1,0,-1,0,1][i]);
      if (diagonal) {
        const body = shift(away ? boundingBack : boundingChest,0,arch);
        const hip = shift(nearHip,rearX+5,arch);
        if (away) {
          return walkingFrame(legs, (h: any[],f: any,farH: any,farF: any) => frame(...farH,...farF,...f,
            shift(receding,frontX+1,arch),body,hip,...h.filter(([,height]) => height < 8),tail));
        }
        return walkingFrame(legs, (h: any[],f: any,farH: any,farF: any) => frame(tail,...farH,...farF,body,hip,...h.filter(([,height]) => height < 8),...f,
          [frontX-3,8+arch,breast],[frontX-4,17+arch,face]));
      }
      const spine = [shift(shoulders,0,arch),shift(croup,0,arch)];
      if (away) {
        return walkingFrame(legs, (h: any,f: any,farH: any,farF: any) => frame(...f,...farF,
          shift(receding,0,arch+stretch),...spine,...h,...farH,shift(tail,2,0)));
      }
      return walkingFrame(legs, (h: any,f: any,farH: any,farF: any) => frame(shift(tail,3,3),...h,...farH,...spine,...f,...farF,
        [-4,8+arch,breast],[-6,17+arch,forward]));
    });
  }

  function depthPoses() {
    // Looking into the room. The near hip leads the wiggle, but the two
    // white heels stay put until the spring. Positive x is towards the mark.
    const sight = [-3,22,`
.b........b
.hb......bu
.hhbbxxbbaau
hhbbxxbxbabu
hbbxxbbbxbbu
.bbxbbbbbbu
..hbbbbbbbu
...ubbbbuu`];
    const haunches = [-7,9,`
....hhbbbbb
..hhbbbxxbbbu
.hhbbxxbbbbxxu
hbbxxbbbbxxbbbu
hbxbbxxxxbbbbbu
hbbbbbbbbbxxbbu
.bxxbbuubbbbbu
..bbbu...ubbu`];
    const heels = [-5,4,`
hbbbu..ubbbb
.bbw...wbb
.cww...wwc
.www...www`];
    // Bands follow the tail as it unrolls behind her.
    const plume = (x: number,h: number,art: string) => [x,h,gray ? art.replaceAll('x','b') : art];
    const sweep = plume(-14,14,`
.x
xx
.hb
..hb
...xx
....xxb
.....hbb
......hxxb
........hbbb
..........ubu`);
    const streamer = plume(-12,12,`
.........hbb
........hxxu
.......hxxu
......hbbu
.....hbb
....hxx
...hxx
..hbbu
..hb
.xx
xx
x`);
    const coil = (hip: number,tip: number) => frame(shift(sight,1,-5), shift(shoulders,3,-3),
      shift(haunches,hip,0), heels, shift(sweep,tip,0));
    const lookAway = frame(shift(shoulders,2,1), sight, croup, ...rearStand,
      ...raised(-3,-8,-9));
    const load = coil(0,0);
    const spine = [-5,21,`
.........hhbbbu
.......hhbbxxbbu
......hhbxxbbbbu
.....hhxxbbbbxbu
....hhxbbbbxxbbu
...hhbbbxxxbbbu
..hhbxxxbbbbbbu
..hxxbbbbxxbbu
.hbbbbbxxbbbbu
.hbbxxxbbbxbu
hbbxxbbbxbbbu
hbxbbbxbbbbu
hbbbxbbbbbu
.bxbbbbxbu
..bu..ubu`];
    const thrust = [-5,10,`
hbbbu..ubbbb
hbxxu..ubxxb
.hbbu..ubbb
.ubbu..ubbb
.ubb...ubb
.bxb...bxb
.ubb...ubb
.bbw...bbw
.cww...cww
.www...www`];
    const folded = [-5,9,`
hbbbu..ubbbbu
hbxxbu.ubxxbu
.hbbbu.ubbbbu
..ubbb..ubbb
...bbw...bbw
...cww...cww
...www...www`];
    const toes = (x: number,h: number) => arms(x-1,h+4,`
ubb
bxb
ubb
bcw
www`);
    const elbow = (x: number,h: number) => arms(x-1,h+5,`
.ubb
.bbx
.ubx
ubb
bcw
www`);
    const extend = frame(shift(sight,3,6), spine, thrust, shift(sweep,1,1));
    const flying = frame(shift(sight,4,7), toes(11,15), spine, thrust, streamer);
    const reaching = frame(shift(sight,4,5), toes(11,12), elbow(1,12), spine, folded, streamer);
    const catchSeat = frame(shift(sight,3,4), toes(10,12), elbow(0,12),
      shift(spine,-1,-1), shift(hock,0,1), shift(flipLayer(hock),0,2), streamer);
    const climb = frame(shift(sight,2,1), toes(7,7), elbow(-3,7),
      shift(shoulders,3,2), croup, hock, shift(flipLayer(hock),0,2),
      shift(streamer,0,1));
    const tuckedTail = plume(-6,11,`
.hb
.xx
..xx
..hbb
...hbb
...ubbu
..uxxu
..xxu
.hbu
hbu
xx`);
    const swingIn = frame(shift(ears,3,-2), shift(shoulders,2,-2),
      fore(6), fore(-4), shift(haunches,1,1), shift(folded,0,-1), tuckedTail);
    const stepIn = frame(shift(ears,1,-1), shoulders, croup,
      shift(hock,0,1), flipLayer(hock), shift(passingTail,2,1));
    const jumpAway = [lookAway,load,coil(-1,-1),load,extend,flying,reaching,
      catchSeat,climb,swingIn,stepIn,turnBack[5]];

    // A cushion-height hop. Keep the ankles bent and shorten the back
    // so she can set her toes on the piping with very little clearance.
    const spring = frame(shift(sight,0,1), shift(shoulders,1,2),
      shift(croup,0,2), ...rearStand, shift(sweep,2,2));
    const skim = frame(shift(ears,1,1), shift(shoulders,1,1),
      toes(-5,7), toes(4,7), shift(croup,0,2), folded, shift(streamer,2,2));
    const grip = frame(shift(ears,0,1), shoulders, toes(-5,6),
      croup, ...rearStand, toes(3,6), shift(streamer,2,2));
    const gather = frame(ears, shoulders, shift(haunches,0,1),
      toes(-5,1), toes(3,1), shift(sweep,1,1));
    const riseOntoBack = frame(ears, shoulders, croup, ...rearStand, ...raised(-3,-7,-8));
    const hopAway = [lookAway,coil(0,2),spring,skim,grip,gather,riseOntoBack,turnBack[5]];

    // Coming towards us, keep the full face ahead of the bib. The wrists
    // pass below the edge before the rear toes release it.
    const chest = (x: number,h: number) => [[x-4,h-9,breast], [x-6,h,forward]];
    const peekOver = frame(passingTail, croup, ...rearStand, shift(shoulders,1,-2),
      fore(-2,1), fore(4,1), ...chest(2,16));
    const leanOver = frame(shift(passingTail,1,4), shift(croup,0,3),
      shift(hock,0,5), shift(flipLayer(hock),0,5), shift(shoulders,2,-1),
      elbow(0,1), elbow(8,1), ...chest(4,15));
    const release = frame(...raised(-4,-8,-10), shift(croup,0,7),
      shift(hock,0,9), shift(flipLayer(hock),0,9), shift(shoulders,2,0),
      elbow(1,1), elbow(9,1), ...chest(5,16));
    const dive = frame(...raised(-5,-8,-10).map(layer => shift(layer,0,6)),
      shift(croup,-2,9), shift(folded,-2,8), shift(shoulders,0,2),
      elbow(-1,1), elbow(7,1), ...chest(3,16));
    const land = frame(...raised(-4,-7,-9).map(layer => shift(layer,0,4)),
      shift(croup,-2,6), shift(folded,-2,5), shoulders,
      elbow(-2,1), elbow(4,1), ...chest(1,16));
    const absorb = frame(...raised(-4,-8,-10), shift(croup,-1,2),
      shift(folded,-1,1), shift(shoulders,0,-1),
      toes(-3,1), toes(3,1), ...chest(0,14));
    const straighten = frame(shift(passingTail,0,2), croup, ...rearStand,
      fore(-3), fore(3), ...chest(0,16));
    const jumpToward = [turnFront[5],peekOver,leanOver,release,dive,land,
      absorb,straighten,turnFront[5]];
    const skip = frame(shift(passingTail,0,5), shift(croup,-1,4),
      shift(folded,-1,3), shoulders, toes(-3,1), toes(3,1), ...chest(0,15));
    const hopToward = [turnFront[5],peekOver,leanOver,skip,absorb,straighten,turnFront[5]];
    return { jumpAway, jumpToward, hopAway, hopToward };
  }

  // Lower the hips and sweep the tail to the side for the monitor.
  const fallingTail = gray ? [-16,14,`
b
bb
.bb
.bbu
..bb
...bb
....bb
.....bbb
......hbbb
........ubb`] : [-15,13,`
x
xx
.bh
.xx
..bx
...bb
....xx
.....hbb
......ubbu`];

  // Keep the low head and rounded hips of the last part of the sit.
  // The tip lags behind the root, then comes to rest along the desk.
  const settlingTail = gray ? [-17,9,`
b
bb
.bb
.bbb
..hbbb
....hbbbb
......ubbbbb
........uuu`] : [-16,8,`
xx
xx
.bh
..bbxx
...uxxbhb
......ubxxb
........uxu`];
  const deskTail = gray ? [-18,3,`
bh
bbhhhhhhbbbbbb
.uuuuubbbbbbbbb`] : [-17,3,`
xx
xxbhxxbhxxbhbb
.uxbxxbbxxbbubu`];

  // Only the top of the back follows the shoulder. The two haunches
  // and the tail keep their weight in the same place on the desk.
  const deskLean = [-7,13,`
......hbbbbu
.....hhbbbbu
....hhbbbxbbu
...hhbbbbxxbu
..hhbbbbbbxxbu
..hbbbxxbbbxxu
.hbxxxbbbbbxu
.hxxbbbbbxbbbu
hxbbbbbbxxbbbbu
hbbbbxxxxbbbbxu
bbbxxxbbbbbxxxu
.ubbbbbbbbxxbu
..uubbbbbbbuu`];
  const deskRuff = [-5,14,gray ? `
..chbbbbc
..chbbbbc
.cwhbbbbwc
cwwhbbbbwwc
hcwbbbbbbcu` : `
..hhbbbu
..hbbbbbu
.hbbbxbbbu
hbbxxxbbbbu
hbxxbbbbbbu`];
  // The raised shoulder hides the near side of Heap's white ruff.
  const reachingRuff = gray ? [-5,14,`
..chbbbb
..chbbbb
.cwhbbbbbb
cwwhbbbbbb
.cwbbbbbb`] : deskRuff;
  const desk = (head: any[], arm: any[], lean = 0) => frame(
    deskTail, lean ? deskLean : rump, shift(reachingRuff,lean,0), head, arm,
  );
  const watching = [-7,22,`
.b
.hb.........b
.hhb.......bu
.hhhb..bbbbbu
hhbbbbxbbxbbu
hbbbbxxbxxbbu
.hbbbxbbxbbbu
..hbxbbbbbbbu
...hbbbbbbbu
....uubbbuu`];
  const watch = [ears, watching, shift(ears,0,1), flipLayer(watching)]
    .map(head => frame(deskTail, rump, deskRuff, head));

  const sitBack = [
    turnBack[Math.floor(turnBack.length / 2)],
    frame(ears, shoulders, shift(rump,0,2), ...rearStand,
      ...raised(-3,-8,-9).map(layer => shift(layer,0,-3))),
    frame(ears, shift(ruff,0,-1), shift(rump,0,1), ...rearStand,
      shift(highTail,4,-2)),
    frame(rump, deskRuff, ears, fallingTail),
    frame(settlingTail, rump, deskRuff, ears),
    watch[0],
  ];

  // Draw the fold of the shoulder into the back. The white of the
  // sock starts on the inside of the wrist, just below the toes.
  // Keep the tap at (12,15) and the slap at (15,17).
  const lowered = [2,14,`
....hcw
...hcwww
...hsccu
..hbbbu
.bbxbbbu
.bbbbbu
..bbbu`];
  const lift = [2,16,`
......ww
.....cwww
....hsccu
...hhbbu
...bbxbu
..bxbbbu
.bbbbbu
..bbbu`];
  const tap = [3,18,`
.........cw
........cwww
.......hcwww
......hbsww
.....hbbxu
..hhbbxbu
..hbbbbbu
.bbxbbbu
.bbbbbu
..bbu`];
  const pawUp = [
    watch[0],
    desk(ears, lift, 1),
    desk(shift(ears,1,1), tap, 1),
    desk(ears, lowered),
  ];

  const cocked = [2,15,`
.....cw
....cwww
...hsccu
..hhbbbu
.bbbxxbu
.bbbbbu
..bbbu`];
  const windUp = [2,17,`
....cw
...cwww
....cwww
...hhscu
..hhbbbu
..hbxxbu
.bbbbbu
..bbbu`];
  const swipe = [3,22,`
........cw
.......cwww
.......cwww
.......sccu
......hhbu
......hbbu
......hbbu
....hhbxu
...hhbxbu
..hhbbbu
..bxbbbu
.bbbbbu
..bbu`];
  const flatPaw = [4,20,`
..........w.w
.........cwww
.........wwww
........hcwww
.......hsccu
......hbbxu
....hhbxxu
...hbbbbbu
..bxbbbbu
.bbbbbbu
..bbbbu`];
  const slidingPaw = [3,14,`
........cw
......hcwww
...hhbsccww
..hbbxxbbu
.bbbbbbbu
..bbbuu
...bu`];
  const deskReach = [
    watch[0],
    desk(ears, cocked),
    desk(shift(ears,-1,0), windUp),
    desk(shift(ears,1,1), swipe, 1),
    desk(shift(ears,2,0), flatPaw, 2),
    desk(shift(ears,1,-1), slidingPaw, 1),
    desk(ears, shift(lowered,-1,-2)),
  ];

  // Heights here count up from the same floor throughout the climb.
  // The lip is 27 rows above the toes. Bend the knees and elbows around
  // fixed contacts rather than translating a whole pose between them.
  const curlTip = gray ? 'uu' : 'xx';
  const followTail = [-9,10,`
.......hbu
.......bbu
......hbb
......xxb
.....hbb
....hbb
...bxx
..bbb
${curlTip}bb
${curlTip}`];

  const climbingHips = [-6,12,`
...hhbbbbb
..hhbbxbbbu
.hbbbbxxbbbu
.hbbxbbxxbbu
hbbxxbbbbxxbu
hxxxbbbbbbbxu
hbbbbbxxbbbbu
hbbbbxxbbbxxu
bbxxxxbbbxxbu
.xxbbbbbxxbu
.ubbbbbbbbbu
..uubbbbuu`];

  // Taper a folded leg down to a white sock. The inside edge darkens
  // where the knee folds against the flank.
  function rearLeg(side: number, hip: number, foot: number) {
    const layers = [];
    for (let h = foot + 2; h <= hip + 3; h++) {
      const knee = Math.min(h - foot - 2, hip + 3 - h);
      let ink = h === hip ? 'hxxbu' : 'hbbbu';
      if (knee < 3) ink = knee < 1 ? 'ubb' : 'hbbb';
      const leg = [-5 - Math.min(knee, 1), h, ink];
      layers.push(side < 0 ? leg : flipLayer(leg));
    }
    // A heel lifting past the hip turns its pad toward us.
    const toes = foot < hip ? 'cww\nwww' : 'cwc\nwsw';
    layers.push([side * 4 - 1, foot + 1, toes]);
    return layers;
  }

  // Three points guide a two-pixel tail around the near hip. The bend
  // travels down first, leaving the tip trailing behind the feet.
  function trail(root: number, bx: number, bh?: number, tx?: number, th?: number) {
    const layers = [];
    let distance = 0;
    function stroke(x: number, h: number, endX: number, endH: number) {
      const steps = Math.max(Math.abs(endX - x), Math.abs(endH - h));
      for (let i = 0; i < steps; i++, distance++) {
        const dx = Math.round(x + (endX - x) * i / steps);
        const dh = Math.round(h + (endH - h) * i / steps);
        const ink = !gray && distance % 5 < 2 ? 'xx' : 'hb';
        layers.push([dx,dh,ink + '\n' + ink]);
      }
    }
    stroke(-1, root, bx, bh);
    stroke(bx, bh, tx, th);
    layers.push([tx,th,curlTip + '\n' + curlTip]);
    return layers;
  }

  // The same broken streaks splay out over the hips as she climbs.
  const haunches = [-7,8,`
...hhbbbxbbu
..hhbxxbxxbbu
.hbxxxbbbxxbbu
hbxxbbbbbbbxxbu
hxbbbbbxxbbbbbu
hbbbbxxxbbbbxxu
.bbxxxbbbbxxxu
..uubbbbbbbuu`];
  // The hind paws walk from the foreground to the base of the globe.
  // Once the front paws catch the lip at 28, the shoulders can tip
  // forward without lifting the heels.
  const mantle = [-6,12,`
......hhhbbb
....hhbbxxbbbu
..hhbbbxxbbbbu
.hhbbxxbbbbxbbu
hhbbxxbbbbxxbbu
hbbxbbbbbxxbbu
hbbbbbbxxxbbbu
hbbbbxxxbbbbu
bbxxxbbbbbbu
.bbbbbbbuu
..ubbbbu`];
  const rimPaw = gray ? `
..cw
.cww
.hcw
hccu
bbu` : `
..cw
.cww
.hbb
hbbu
bbu`;
  const rimGrip = [[4,29,rimPaw],[-7,29,`
cw
cww
hbb
.bbu`]];
  function hindStep(x: number, hip: number, left: number, right: number) {
    return [...rearLeg(-1,hip,left), ...rearLeg(1,hip,right)]
      .map(layer => shift(layer,x,0));
  }
  function approach(x: number, hip: number, left: number, right: number, head: any[], paws: any[][], tail: number[]) {
    return frame(
      shift(mantle,x+2,hip-1), shift(ruff,head[0]+6,head[1]-21),
      ...paws, head, shift(haunches,x,hip-1),
      ...hindStep(x,hip,left,right),
      ...trail(hip+5,...tail).map(layer => shift(layer,x,0)));
  }
  const tuckedFeet = [-5,29,`
cww.....wwc
www.....www`];
  // The drum and the floor have different origins. Reuse the exact
  // inside drawings at both joins, before rimLift re-anchors them.
  const atLip = (drawing): any[] => drawing.map(([x,y,key]) => [x,y-27,key]);
  const insideRump = frame(shift(climbingHips,0,1), ...trail(6,-3,4,-1,2));
  const enter = [
    standing,
    frame(...raised(), ...quiet, shift(tilt,9,-3)),
    turnBack[2],
    // Alternate the hocks on the two short steps away from us.
    approach(-3, 5, 1, 4, shift(ears,4,-1), [fore(5,4),fore(1,2)], [-8,16,-10,25]),
    approach(-4, 7, 3, 6, shift(ears,3,1), [fore(5,7),fore(0,5)], [-8,18,-10,26]),
    approach(-4,10, 8, 6, shift(ears,2,4), [fore(5,11),fore(0,8)], [-9,19,-13,25]),
    approach(-4,13,11, 9, shift(ears,2,7), [fore(4,15)], [-9,19,-15,24]),
    approach(-4,16,11,14, shift(ears,2,10), [shift(rimGrip[0],0,-3)], [-9,19,-16,21]),
    approach(-4,19,14,16, shift(ears,1,13), rimGrip, [-9,20,-16,19]),
    // Sniff over the edge, then sit back against both planted feet.
    approach(-4,20,15,16, shift(ears,0,15), rimGrip, [-9,19,-16,16]),
    approach(-4,20,15,16, shift(tilt,0,13), rimGrip, [-9,19,-16,16]),
    approach(-4,19,15,16, shift(ears,0,14), rimGrip, [-9,18,-15,16]),
    approach(-4,17,15,16, shift(ears,0,12), rimGrip, [-9,18,-14,16]),
    // Extend, spring clear, fold the feet under and draw in the tail.
    approach(-3,21,15,16, shift(ears,0,15), rimGrip, [-9,19,-14,16]),
    approach(-2,25,18,19, shift(ears,0,18), rimGrip, [-9,22,-14,16]),
    approach(-1,28,23,24, shift(ears,0,19), [], [-9,25,-13,18]),
    frame(shift(climbingHips,0,27), [-5,28,'cww.....wwc\nwsw.....wsw'], ...trail(32,-8,26,-10,20)),
    frame(shift(climbingHips,0,28), tuckedFeet, ...trail(33,-7,27,-8,22)),
    frame(shift(climbingHips,0,28), [3,29,'wwc\nwww'], ...trail(33,-5,28,-6,24)),
    frame(shift(climbingHips,0,28), ...trail(33,-4,29,-5,26)),
    atLip(insideRump),
  ];

  // Use the same eyes as the front turn, with a closed pair for the blink.
  const shutFront = forward.replace('bbbbezzzebbbb','bbbbbzzzbbbbb');
  faces.set(shutFront,{front: true, sleeping: true});
  const bibFront = [-4,6,gray ? `
bwwwwwwwb
bcwwwwwcb
bcwwwwwcb
.bwwwwwb
..cwwwc
...cwc` : `
bztttttzb
btccwcctb
bbwwwwwbb
bxbcwcbxb
bbxxbxxbb
bbbbbbbbb`];
  // Only her face and front paws show, with the dark of the drum around them.
  const pawsFront = [-3,3,gray ? `
ucwwwcu
.ww.ww` : `
ubttbbu
.ww.ww`];
  const peek = [forward, shutFront].map(view =>
    frame(pawsFront,[-6,13,view]));
  // Spread Stack's paws across the wider part of the circular opening.
  const restingPaws = [-5,3,`
ucc.....ccu
.ww.....ww`];
  const peeking = gray ? peek : [forward, shutFront].map(view =>
    frame(restingPaws,[-6,13,view]));
  // Roll one shoulder past the other inside the opening. The face
  // comes round the near flank while the tail slips out of sight.
  const tuckedHip = [-6,12,`
....hhbbb
..hhbbxxbb
.hhbbxxbbbbu
.hbbxxbbbxbbu
hbbbbbbxxbbbu
hbbbbxxxbbbbu
bbbxxbbbbbbu
ubbxbbbbxxbu
.ubbbbxxbbu
..ubbbbbu
....uuu`];
  const shoulderTurn = [-7,13,`
...hhbb
..hhbbxb
.hhbbxxbu
hbbxxbbbu
hbxbbbbbu
hbbbbxxbu
bbbxxbbbu
ubbxbbbu
.ubbbbu
..ubbu
...uu`];
  const turningHead = [-3,13,gray ? `
...b
...hb....b
..hhb...bu
.hbbbbbbbu
.hbbbbbbbu
hbbbbbbwwb
hbbbbbewwb
.bbbbbeewn
..bcwwwww
...cwwww` : `
...b
...hb....b
..hhb...bu
.hbbxxbbau
.hbxxbbzbu
hbbbbbxzzb
hbbxbbebzb
.bxxbbeemn
..ubttmmm
...ubttt`];
  const turnIn = [
    insideRump,
    frame(tuckedHip,shift(followTail,6,0)),
    frame(shift(ears,1,-8),shift(tuckedHip,-1,0),shift(followTail,7,1)),
    frame(shift(ears,2,-8),shoulderTurn,shift(followTail,6,0)),
    frame(shoulderTurn,turningHead),
    frame(shift(shoulderTurn,1,-1),[-5,12,face]),
    frame(pawsFront,[-5,12,forward]),
    peeking[0],
  ];

  function downPaw(side: number, shoulder: number, foot: number) {
    const leg = [];
    for (let h = foot + 2; h <= shoulder; h++) {
      const ink = gray ? 'hcw' : h < foot + 4 ? 'ubb' : 'bxb';
      const bend = Math.min(1, shoulder-h, h-foot-2);
      leg.push([side*(3+bend)-1,h,ink]);
    }
    leg.push([side*3-1,foot+1,'cww\nwww']);
    return leg;
  }
  // Reach down past the step one paw at a time. The hips clear the
  // rim as soon as the first paw takes weight on the floor below.
  const apron = [-6,10,`
...hhbbbb
..hhbxxbbbu
.hbbxxbbbxbbu
hbbxxbbbbbxbu
hbbbbbbbbbbbu
hbbbbbbbbbbbu
bbbbxbbbbbxbu
.bbxbbbbxxbu
..bbbbbbbbu
...ubbbbbu`];
  function dismount(x: number, hip: number, crown: number, left: number, right: number, near: number, far: number, tail = []) {
    const shoulder = crown - 7;
    return frame(
      ...tail, shift(climbingHips,x,hip-1),
      ...hindStep(x,hip,left,right),
      shift(apron,x+2,hip-1), shift(bibFront,1,shoulder-7),
      ...downPaw(-1,shoulder,near), ...downPaw(1,shoulder,far),
      [-5,crown,forward]);
  }
  // Unfold into the same three-quarter view as the walking turn.
  function strideOut(left: number, right: number, near: number, far: number, x: number, crown: number, tail: number[]) {
    const hip = crown - 12;
    return frame(
      ...trail(hip+5,...tail).map(layer => shift(layer,-4,0)),
      ...hindStep(-4,hip,left,right),
      shift(quarter,x-4,crown-18),
      ...downPaw(-1,crown-9,near).map(layer => shift(layer,x,0)),
      ...downPaw(1,crown-9,far).map(layer => shift(layer,x,0)),
      [x-3,crown-10,bib], [x-6,crown,forward]);
  }
  const leave = [
    atLip(peeking[0]),
    frame([-4,30,'cww...wwc\nwww...www\n.ww...ww'], [-6,40,forward]),
    frame(shift(bibFront,0,24), [-5,29,'cww.....wwc\nwww.....www'], [-5,39,forward]),
    frame(shift(apron,0,29), ...downPaw(-1,30,25), ...downPaw(1,30,28), [-5,37,forward]),
    frame(shift(apron,-1,28), ...downPaw(-1,28,22), ...downPaw(1,28,26), [-5,35,forward]),
    dismount(-2,28,33,28,28,19,23),
    dismount(-3,28,31,28,28,16,20),
    dismount(-3,27,30,27,28,15,17),
    dismount(-3,25,29,25,27,15,16,trail(31,-5,35,-6,38)),
    dismount(-3,21,29,21,24,15,16,trail(28,-6,34,-7,38)),
    dismount(-4,18,28,16,19,15,16,trail(24,-7,31,-9,37)),
    dismount(-4,17,27,13,15,15,13,trail(21,-8,29,-10,36)),
    // Absorb the landing and step back into the foreground.
    dismount(-4,16,26,12,13,13,10,trail(20,-9,28,-10,35)),
    strideOut(12, 10, 8,10, 2, 25, [-5,26,-7,34]),
    strideOut( 8, 10, 8, 5, 3, 23, [-6,25,-7,32]),
    strideOut( 8,  6, 3, 5, 4, 21, [-6,24,-7,30]),
    strideOut( 4,  6, 3, 1, 5, 19, [-7,22,-8,29]),
    strideOut( 2,  1, 1, 2, 5, 18, [-7,21,-8,27]),
    frame(...raised(-8,-11,-12), transfer, hindlegs, fore(3), fore(8,2), [0,18,forward], [3,8,bib]),
    frame(...raised(-9,-12,-12), ...quiet, [2,18,forward], [5,8,bib]),
    standing,
  ];

  // Hold the last frame to peer over a lip 17 pixels above the floor, counting the contact row.
  const rising = [-10,17,`
...........hhbbbbb
.........hhbbxxbbbbt
.......hhbxxbbbbxbbtt
.....hhbbxbbbbxbbbbtt
...hhbbbxbbbxxbbbbbtt
..hhbbxxbbbbbbbbbbtt
.hhbbxbbbbbuuubbbbt
.hbbxbbbbbu...ubbb
hbbbbbxxbu
hbbbbbbbu
ubbbbxbu
.ubbbbu`];
  const foldedFeet = arms(3,14,`
...ubbb
..ubbbbb
.ubbbubbb
.ubb...ubb
.ubbu...ubww
..ubcc..ucww
...ccc`);
  const ledgeFeet = arms(3,20,`
ubbbbu.....cc
ubbbbxuuuuuccc
.bbbbxxbbbbwww
..ubbbbuuucccs
.uuu
uu`);
  const leaning = [-10,21,rearUp[2].trim().split('\n').slice(0,15).join('\n')];
  const upward = gray ? `
.b......b
.hb....bu
.hhhbbbbb
hhbbbbbbbu
hbbbbbbbbbu
hbbbbbbbeww
hbbbbbbbeewn
cwbbbbbwwww
.cwwwwwwww
..cwwwwc` : `
.b......b
.hb....bu
.hahbxbau
hhabxxbxbu
hbbbxbbzzbu
hbbbbbbbezz
hbbbxbbbeemn
.ubbbbtmmmm
..ubbbtttt
...ubtcc`;
  const raisedChest = [0,23,`
..hhhbbt
.hhbbbtt
hbbbtttt
bbbttttt`];
  const peer = [
    standing,
    frame(shift(sweep,1,1), rising, hindlegs, [3,24,face], [6,14,bib], foldedFeet),
    frame(shift(droop,0,-3), leaning, hindlegs, raisedChest, [0,30,upward], ledgeFeet),
    frame(shift(low,0,-3), leaning, hindlegs, shift(raisedChest,1,0),
      [2,31,upward], ledgeFeet),
  ];

  // Rise on the same hind feet as peer, but with no ledge to lean on.
  // Both coats reach a tip 14 cells ahead and 24 above the floor.
  const hooks = arms(2,19,`
.bbbb
.bbxbbbbbb
.ubbbbxbbb
..ubbbubww
...uxbb.cc
....uww
.....cc`);
  const atLeaf = (x: number, h: number, muzzle: string, paw = hooks) => frame(
    shift(low,0,-3), leaning, hindlegs, shift(raisedChest,2,0),
    [x+1,h,muzzle], [x+3,h-10,bib], shift(paw,1,0),
  );
  const readyLeaf = atLeaf(0,30,upward);
  const scentLeaf = atLeaf(2,31,upward);
  const leafSniff = [standing, peer[1], readyLeaf, atLeaf(1,31,upward), scentLeaf, readyLeaf];

  // The open jaw straddles the tip. Leave one cell clear at the lip
  // so the green shows through as the eyes squeeze shut on the pull.
  const bite = gray ? `
.b......b
.hb....bu
.hhhbbbbb
hhbbbbbbbu
hbbbbbbbbbu
hbbbbbbbeww
hbbbbbbbeewn
cwbbbbbwwwu
.cwwwwwwwppw
..cwwwwcwww` : `
.b......b
.hb....bu
.hahbxbau
hhabxxbxbu
hbbbxbbzzbu
hbbbbbbbezz
hbbbxbbbeemn
.ubbbbtmmmu
..ubbtmmmppw
...ubtcctmm`;
  const grip = gray ? `
.b......b
.hb....bu
.hhhbbbbb
hhbbbbbbbu
hbbbbbbbbbu
hbbbbbbbwww
hbbbbbeeeewn
cwbbbbbwwww
.cwwwwwwwwww
..cwwwwcww` : `
.b......b
.hb....bu
.hahbxbau
hhabxxbxbu
hbbbxbbzzbu
hbbbbbbbzzz
hbbbxbeeeemn
.ubbbbtmmmm
..ubbtmmmmmm
...ubtcctt`;
  // At grip use whole, then pull, then settle as the jaw releases.
  const leafTug = [
    readyLeaf, atLeaf(2,32,bite), atLeaf(2,32,grip),
    atLeaf(0,31,grip), atLeaf(1,32,bite), readyLeaf,
  ];

  // Keep the far paw tucked. The near wrist uncurls past the cheek,
  // catches the tip from below, then folds on the way back to the bib.
  const cockedPaw = arms(2,19,`
.bbbb...www
.bbxbbbxwww
.ubbbbxbbcc
..ubbbbwww
....uuu.cc`);
  const swipingPaw = arms(2,23,`
..........www
.........bwww
........bxbcc
.......bbbu
.bbbb.bxbu
.bbxbbbbbu
.ubbbbxbu
..ubbbbwww
....uuu.cc`);
  const tappingPaw = arms(2,26,`
............ww
...........www
..........bxbc
..........bbu
.........bxbu
........bxbu
.......bbbu
.bbbb.bxbu
.bbxbbbbbu
.ubbbbxbu
..ubbbbwww
....uuu.cc`);
  // Frame 3 meets lift. Rebound through settle before returning to whole.
  const leafBat = [
    readyLeaf, atLeaf(0,30,upward,cockedPaw), atLeaf(-1,30,upward,swipingPaw),
    atLeaf(-1,30,upward,tappingPaw), atLeaf(0,30,upward,swipingPaw), atLeaf(0,30,upward,cockedPaw), readyLeaf,
  ];

  return {
    leafSniff, leafTug, leafBat,
    yawn, watch, pawUp, reach: deskReach, peer, enter, turnIn, peek: peeking, leave,
    stand, walk, leap, drop, turnFront, turnBack, sitBack, sitdown, curl, stretch, groom, sit, sleep, blink,
    run, stalk, wiggle, pounce, rebound, loaf, loafing, sniff, rub, bat, lie, lying,
    sofaLie, sofaLying, sofaStretch,
    plushHop, plushTurn: turning(false, true),
    walkAway: travelling(true, false), walkToward: travelling(false, false),
    walkBackAngle: travelling(true, true), walkFrontAngle: travelling(false, true),
    runAway: bounding(true, false), runToward: bounding(false, false),
    runBackAngle: bounding(true, true), runFrontAngle: bounding(false, true),
    ...depthPoses(),
  };
}

// Absolute sprite pixels. Pin to the hind toes through the push,
// interpolate the torso in flight, then pin to the receiving forepaw.
// On descent the front pair releases after the look over the edge.
export const anchors: Record<string, number[][]> = {
  // Hinds, airborne torso, forepaws, then the step onto the cushion.
  jumpAway: [[-3,1],[-3,1],[-3,1],[-3,1],[-3,1],[2,14],[2,14],[10,12],[7,7],[6,1],[3,1],[3,1]],
  jumpToward: [[-3,1],[-3,1],[-3,6],[-3,10],[0,13],[4,1],[3,1],[3,1],[3,1]],
  hopAway: [[-3,1],[-3,1],[-3,1],[0,12],[3,6],[3,1],[3,1],[3,1]],
  hopToward: [[-3,1],[-3,1],[-3,6],[0,11],[3,1],[3,1],[3,1]],
  pounce: [[-5,1],[-5,1],[0,12],[0,11],[8,1],[8,1],[8,1]],
  leap: [[-5,1],[-5,1],[-5,1],[0,12],[0,12],[8,1],[8,1],[8,1]],
  drop: [[-5,1],[-5,5],[0,17],[0,19],[8,1],[8,1],[8,1],[8,1]],
};
for (const [pose, points] of Object.entries(anchors)) {
  anchors[pose] = points.map(([x,h]) => [CENTRE + x, HEIGHT - h]);
}

// Open eyes are drawn as a two by two block of ink, with a pixel missing in some poses. The outer column becomes the
// iris and the inner one the pupil. Closed eyes are a single row, so they stay as they are.
function colourEyes(cells: WeakKey) {
  const ink = new Set(cells.filter(([,, key]) => key === 'e').map(([x, y]: Point) => `${x},${y}`));
  const blocks = [];
  for (const start of [...ink]) {
    if (!ink.delete(start)) continue;
    const block = [start.split(',').map(Number)];
    for (const [x, y] of block) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (ink.delete(`${x + dx},${y + dy}`)) block.push([x + dx, y + dy]);
    }
    const [xs, ys] = [block.map(([x]) => x), block.map(([, y]) => y)];
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    if (block.length >= 3 && Math.max(...xs) === left + 1 && Math.max(...ys) === top + 1) blocks.push({ left, top, block });
  }
  if (blocks.length !== 2) return cells;
  const [a, b] = blocks.sort((one, two) => one.left - two.left);
  const paint = new Map();
  for (const [eye, outer] of [[a, a.left], [b, b.left + 1]]) {
    for (const x of [eye.left, eye.left + 1]) for (const y of [eye.top, eye.top + 1]) paint.set(`${x},${y}`, x === outer ? 'Y' : 'e');
  }
  const wide = cells.map(([x, y, key]) => [x, y, paint.get(`${x},${y}`) ?? key]);
  if (nods.has(cells)) nods.set(wide, colourEyes(nodded(cells)));
  return wide;
}
const withEyes = (drawn: Poses): Poses => Object.fromEntries(Object.entries(drawn).map(([pose, frames]) => [pose, frames.map(colourEyes)]));

export const poses: Poses = makePoses(false);
const heapPoses = makePoses(true);
// Heap's drawings with her eyes wide open. Stack's stay dark, as colour gets lost in her fur.
const wideHeapPoses = withEyes(heapPoses);

// The two crossings are drawn against a fixed floor. Re-anchor each
// drawing at its lowest pixel so depth sorting, shadows and the frame
// viewer follow the cat. Both coats follow the same track.
export const rimLift: Record<string, number[]> = {};
for (const pose of ['enter', 'leave']) {
  rimLift[pose] = poses[pose].map((cells: [any,any][]) => HEIGHT - 1 - Math.max(...cells.map(([, y]) => y)));
  for (const set of [poses, heapPoses, wideHeapPoses]) {
    set[pose] = set[pose].map((cells: [any,any,any][], i: number) =>
      cells.map(([x, y, key]) => [x, y + rimLift[pose][i], key]));
  }
}

export function posesFor(coat: Coat): Poses {
  return coat === coats.gray ? heapPoses : poses;
}
export const wideFor = (coat: Coat) => coat === coats.gray ? wideHeapPoses : poses;

// Draw once at the top basket with the usual CENTRE and bottom-row
// anchor. A shared frame carries RGB triplets because it uses both coats.
const heapCurl = `
...hhbbbbb
..hbbbbbbbb
.hbbbbbbbbb
hbbbbbbbbbbw
hbbbbbbbcwww
bbbbbbbcwwww
ubbbbbbcwwww
.ubbbbbcwww
..uubbbbuu`;
const stackCurl = `
...hhbbbxbb
..hbxbbxbbbb
.hxbbbbbxbbbu
hbbbxbbbxxbbbu
bbxbbxxbbbbxbu
bbbbbbbbxxbbu
.bbxxbbbbbbu
..uubbbbuuu`;
const heapHead = `
.b.......b
.hb.....bu
.hahbbbauu
.hbbbbbbbu
hbbbbwbbbbu
hbbeeweebbu
cbbwwwwwbbc
.wwwwnwwww
..wwwwwww`;
const stackHead = `
.b.......b
.hb.....bu
.habbxbabu
.hbxbxbxbu
hbbxzxbxbbu
hbbeezeebbu
.ubbmnmbbu
..btmmmtt
...cwwwc
....xxb`;

// Offset the two inhales by one beat. The folded paws and chins stay put.
export const shared = [[0,0],[1,0],[1,1],[0,1]].map(([left,right]) => {
  const cells = new Map();
  function add(coat: { [x: string]: any; h?: number[]; b?: number[]; u?: number[]; x?: number[]; z?: number[]; t?: number[]; m?: number[]; s?: number[]; w?: number[]; c?: number[]; a?: number[]; n?: number[]; e?: number[]; p?: number[]; Y?: number[]; }, ...layers: (string|number)[][]) {
    for (const [x,y,key] of compose(...layers)) {
      cells.set(y*WIDTH+x, [x,y,coat[key],coat]);
    }
  }
  add(coats.tabby, [-2,9+right,stackCurl], [0,13,stackHead],
    [0,4,`
ubbbxxbbbxbu
bbwwbbhxxbu
.wwwwbxxbu
..uuuuuu`]);
  add(coats.gray, [-11,10,heapCurl], [-12,7,left ? 'h\nh\nb\nu' : '.'], [-10,11,heapHead],
    [-10,3,`
ubbwcwwwwc
.bbbwwbwwwc
..uuuccwwww`]);
  return [...cells.values()];
});

export const basketStep = 5;

// A pair of cats in the top basket. Keep the ground line and the coat on
// each stitch, just as in shared, for the front braid and for petting.
function basketCat(coat: { [x: string]: any; h?: number[]; b?: number[]; u?: number[]; x?: number[]; z?: number[]; t?: number[]; m?: number[]; s?: number[]; w?: number[]; c?: number[]; a?: number[]; n?: number[]; e?: number[]; p?: number[]; Y?: number[]; }, facing: number, moving: boolean) {
  const gray = coat === coats.gray;
  // Draw in the cat's local coordinates. Stack sleeps on the right,
  // Heap on the left, whichever direction they arrived from.
  const side = (gray ? -1 : 1) * facing;
  const nose = (x: number) => side === 1 ? 5 : x;
  const bed = shared[0].filter(([, , , owner]) => owner === coat);
  const ink = (cells: any[]) => cells.map(([x, y, key]) => [CENTRE + facing * (x - CENTRE), y, coat[key], coat]);
  const poses = posesFor(coat);
  const start = moving ? poses.stand[0] : poses.sleep[0];
  const closed = gray ? heapHead : stackHead;
  const open = gray
    ? heapHead.replace('hbbbbwbbbbu', 'hbbeeweebbu')
    : stackHead.replace('hbbxzxbxbbu', 'hbbeezeebbu');
  const full = gray ? `
..b.......b
..hb.....bu
..habbxbbau
.hhaaxbxabu
.wbbbbbbbbb
wwbbbbbwbbbb
wwbbebbwbbeb
wwbbeewwweebb
.wwwwwwnwwww
..wwwwwwwwww` : crown + eyes + muzzle;
  const dozing = gray ? full.replace('wwbbebbwbbeb', 'wwbbbbbwbbbb') : crown + shut + muzzle;
  const head = (x: number, h: any, art: string) => [x - (art === full || art === dozing ? 7 : 5), h, art];
  const folded = gray ? 'cwwwwww' : 'bwww.bww';
  const draw = (...layers: any[][]) => ink(compose(...layers));
  if (!moving) {
    // Lift an ear, open both eyes, and tuck the nose in as the
    // shoulders slide over. The paws are last to leave the middle.
    const shift = [-10, 10,`
...hhbbbxbbbbb
.hhbbxxbbbxbbbbbu
hbbxxbbbbbbbxbbbbu
hbbbbbbxxbbbbbbxbu
bxxbbbbbbbxbbbbbbbu
bbbbxxbbbbbxxbbbbu
ubbbbbbuuubbbbcww
.ubxxbbhbbbuccwww
..uubbxxbbbbuuuu
....uuuuu`];
    const coil = [-8, 10,`
...hhbbbxbbbb
.hhbbxxbbxbbbbb
hbbxxbbbbbxxbbbb
hbbbbbbxbbbxxbbu
bbbxbbbbxxbbbbbbu
bbbbbxxbbbbxbbbu
ubxxbbbbbbuccww
.ubbxxbbbuccwww
..uubbbxxbbu
....uuuuu`];
    const fold = (x: number) => [x, 10,`
...hhbbbxbb
.hhbbxxbbbbbb
hbbxxbbbbxxbbb
hbbbbbxbbbbbbbu
bbbxbbbbbxxbbbu
bbbxxbbbbbxbbu
ubbxxbbbbbbbu
.ubbxbbbcwww
..uuuucwwww
....uuuuu`];
    const final = gray ? 11 : 13;
    const tuck = (body: (string|number)[], x: number, h: number, face: string) => draw(body, [x - 4, 2, folded], [x - 4, 1, folded], head(x, h, face));
    return [
      ink(start), ink(start),
      tuck(shift, 5, 12, dozing),
      tuck(shift, 5, 13, full),
      tuck(coil, nose(4), 13, full),
      tuck(coil, nose(3), 13, open),
      tuck(fold(-7), nose(2), 13, open),
      tuck(fold(-7 + side), nose(0), 13, open),
      tuck(fold(-7 + 2 * side), nose(-2), 13, closed),
      tuck(fold(-7 + 3 * side), nose(-3), 12, closed),
      tuck(fold(-7 + 4 * side), nose(-4), final, closed),
      tuck(fold(side === 1 ? -2 : -11), 5 * side, final, closed),
      bed,
    ];
  }

  // Step inside the rim. Lead with the nose, let the hindquarters
  // follow, then fold the tail down along the outside of the basket.
  const lowerTail = (drop: number) => start.filter(([x, y]) => x < CENTRE && y < HEIGHT - 12)
    .map(([x, y, k]) => [x, y+drop, k]);
  const reachBack = [-21, 21,`
xx
hxx
.bhh
..bxb
...bx
....hhb
.....bxb
......xxb
.......bhb
........bhhb
.........bxb`];
  const reaching = [-18, 20,`
.xx
.bx
..hh
..bhb
...bxx
....bx
....hhb
.....bhb
......xxbb
.......buub`];
  const curl = [-15, 20,`
..xx
.xxh
.x.b
bx
hb
hb
.bx
.xx
..hb
...xx
....bhbb`];
  const hook = [-16, 18,`
..xxx
.xxbhb
bx..bb
hb
.hb
.bxx
..bxx
....bhbbb
......uuub`];
  const sweep = [-16, 16,`
.xxx
xbhxb
hb..bb
.bx
..xxbhbb
....ubbbu`];
  const low = [-15, 14,`
.xx
bxbb
hb.bhhbb
.bxxbbbu
...uuu`];
  const tip = [-13, 12,`
xx...hbb
bb..hbbu
.bxxbbu
..ubbu`];
  const hind = [-9, 6,`
ubbbbbb
ubbbxxb
ubbbbb
uc.bww
cc.ww
cccwww`];
  const step = (left: number, h: number) => [left, h, gray ? `cww\ncww\ncwb\ncw.\ncw.\ncww` : `bbx\nbbx\nubx\nub.\nub.\nbww`];
  const shoulder = [-9, 13,`
...hhbbbxbbbbb
.hhbbxxbbbbxbbbbb
hbbxxbbbbxxbbbbbbbt
hbbbbxxbbbbbbbxxbtt
bbxxbbbbbxxbbbbbttt
bbbbbxbbbbbuuuubbtt
.ubbbbbbuuu...ubbbb
..ubbbbu.......ubb`];
  const haunch = `
...hhbbbxbbb
.hhbbxxbbbbbbbb
hbbxxbbbbbxbbbbbu
hbbbbxxbbbbbxbbbu
bbxxbbbbbxxbbbbbbu
bbbbbxbbbbbxxbbbbu
ubbbbbbuuuububbbb
.ubbxxbbubububbb
..ubbbbu.ubuubbb`;
  const sit = `
...hhbbbxbbb
.hhbbxxbbbbbbb
hbbxxbbbbbxbbbb
hbbbbxxbbbbbbxbu
bbxxbbbbbxxbbbbu
bbbxbxbbbbbbbbu
ubbbbxxbbbbbbu
.ubbxxbbbbbbbu
..ubbbbuuubbu
...uuuu..ubu`;
  const bib = (x: number, h: number) => [x - 3, h, gray ? 'cwwwwww\n.cwwww\n..cww' : 'cwwwwc\n.xxbb\n..xb'];
  const reach = (x: number, h: number, a: number, b: number) => [
    back, hind, step(a, 6), step(b, 7), bib(x, h-10), head(x, h, full),
  ];
  const lean = (tipArt: (string|number)[], x: number, h: number, a: number, b: number) => draw(tipArt, shoulder, hind, step(a, 6), step(b, 6), bib(x, h-10), head(x, h, full));
  const swish = [-11, 12,`
.xx.hhbb
bxhhbbbb
.bxbbbbb
..ubbbb`];
  const under = [-8, 12,'hhbb\nhbbbx\n.ubbb'];
  const turn = (tipArt: (string|number)[], x: number, h: number, offset = 0) => draw(
    tipArt, [-8 + offset, 13, haunch], [-7 + offset, 6, hind[2]],
    step(x - 3, 6), step(x + 1, 6), bib(x, h - 8), head(x, h, open),
  );
  const nest = (x: number, h: number, face: string, offset = side * 2) => draw(
    [-7 + offset, 12, sit], [x - 4, 3, folded], [x - 4, 2, folded],
    [x - 3, 1, folded], bib(x, h - 8), head(x, h, face),
  );
  // Match stand on landing and drop[0] on departure. The step left
  // before the drop keeps the straight tail inside the narrowest room.
  const forward = (cells: [any,any,...any[]][], by: number) => cells.map(([x, y, ...rest]) => [x - by, y, ...rest]);
  const rim = facing > 0 ? [
    ink(start),
    ink([...lowerTail(2), ...compose(...reach(10, 17, 7, 4))]),
    ink([...lowerTail(4), ...compose(...reach(9, 16, 7, 3))]),
    ink([...lowerTail(gray ? 6 : 5), ...compose(...reach(8, 16, 7, 2))]),
  ] : [
    forward(ink(poses.drop[0]), basketStep),
    forward(draw(reachBack, ...reach(12, 15, 7, 4)), 4),
    forward(draw(reaching, ...reach(10, 16, 7, 3)), 3),
    forward(draw(curl, ...reach(9, 16, 7, 2)), 2),
  ];
  // Wrap the tail around the toes as the shoulders drop below the ears.
  const wrap = gray ? [-11, 5,`
hbbb
bbbcwwww
.ubbcwwwww
..ubbcwwww
...uuuccww`] : [-1, 5,`
.bbbxxbbbxbu
ubbbxxbbbxbu
bbwwbbhxxbu
.wwwwbxxbu
..uuuuuu`];
  const bundled = (h: number, x: number) => [
    ...draw([x - 7, 11, sit], head(x, h, closed)),
    ...compose(wrap).map(([px, py, k]) => [px, py, coat[k], coat]),
  ];
  const lower = gray ? 11 : 13;
  return [
    ...rim,
    forward(lean(curl, 8, 16, 7, 2), facing < 0 ? 1 : 0),
    lean(hook, 7, 17, 6, 2),
    lean(sweep, 6, 18, 5, 1),
    lean(low, 5, 19, 5, 1),
    turn(tip, nose(4), 19),
    turn(swish, nose(3), 19),
    turn(under, nose(1), 18, side),
    turn(under, nose(-1), 16, side),
    turn(under, nose(-3), 17, 2 * side),
    nest(4 * side, 17, open),
    nest(5 * side, 16, closed),
    nest(5 * side, 15, closed),
    nest(5 * side, 14, closed),
    nest(5 * side, lower+1, closed, 3 * side),
    bundled(lower, 4 * side),
    bundled(lower, 5 * side),
    bed,
  ];
}

// The stationary cat stays in front until her partner is tucked in.
export function basketFrames(coat: Coat, entering: any, facing: number) {
  const other = coat === coats.gray ? coats.tabby : coats.gray;
  const step = basketCat(coat, entering ? 1 : -1, true);
  const shift = basketCat(other, facing, false);
  return step.map((cat, i) => {
    if (i === step.length - 1) return { cells: shared[0] };
    const cells = new Map();
    const sleeper = shift[Math.max(i - 1, 0)] ?? shift.at(-1);
    for (const cell of [...cat, ...sleeper]) cells.set(cell[1] * WIDTH + cell[0], cell);
    return { cells: [...cells.values()], behind: cat, backCoat: coat, lift: 1 - i / (step.length - 1) };
  });
}
