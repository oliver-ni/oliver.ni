// Feet and shadows stay planted on the sofa. The first and last drawings
// use the very same stitches as the plush in the room.
import { changesOf } from './body.ts';
import type { PoseName } from './cats.ts';
import { setAt } from './moves.ts';
import type { Cat, Dab, OctopusShape, Plan, Swallow } from './types.ts';

const MIDDLE = 124;
const red: Record<string, number[]> = {
  T: [255, 118, 82], P: [240, 68, 39], Z: [178, 52, 35], H: [255, 143, 66], A: [246, 182, 117],
  o: [81, 28, 18], O: [48, 14, 12], k: [43, 43, 44],
};

// Just the strip of cushion revealed when it winds up to spit.
export const seat = [...'ccsssss'].map((c, i): Dab => [121 + i, 68, c === 'c' ? [245, 223, 192] : [222, 195, 164]]);
const body = `
......TTTPPPP......
....TTPPPPPPPPP....
...TTPPPPPPPPPPP...
..TTPPPPPPPPPPPPZ..
.TTPPPPPPPPPPPPPPZ.
.TPPPPPPPPPPPPPPPZ.
TPPPPPPPPPPPPPPPPZZ
PPPPPPPPPPPPPPPPPZZ
PPPPPPPPPPPPPPPPPZZ
.PPPPPPPPPPPPPPPZZ.
.TPPPPPPPPPPPPPZZZ.
TPPPZTTPPZTTPPZPPZZ
.PPZ.PPPZ.PPPZ.PZZ.
......PZ..PZ.......`.trim().split('\n');

// Carry the crown highlight into the cheek. The sides fill out
// at mouth height, with a fold of shadow just over the toes.
const left = [
  [],
  ['.TPP', 'TPPP', 'TPPP', 'PPPP', 'PPPP', '.ZZP'],
  ['.TTPP', 'TTPPP', 'TPPPP', 'PPPPP', 'PPPPP', '.ZZZP'],
  ['..TTPP', '.TTPPP', 'TTPPPP', 'TPPPPP', 'PPPPPP', 'PPPPPP', '.ZZZZP'],
  ['..TTTPP', '.TTPPPP', 'TTPPPPP', 'TTPPPPP', 'TPPPPPP', 'PPPPPPP', '.ZZZZZP'],
  ['..TTTTPP', '.TTTPPPP', 'TTPPPPPP', 'TTPPPPPP', 'TPPPPPPP', 'PPPPPPPP', '.PPPZZZP', '..ZZZ...'],
];
const right = [
  [],
  ['PPZ.', 'PPPZ', 'PPPZ', 'PPPZ', 'PPZZ', 'ZZZ.'],
  ['PPPZ.', 'PPPPZ', 'PPPPZ', 'PPPPZ', 'PPPZZ', 'ZZZZ.'],
  ['PPPZ..', 'PPPPZ.', 'PPPPPZ', 'PPPPPZ', 'PPPPPZ', 'PPPPZZ', 'ZZZZZ.'],
  ['PPPPZ..', 'PPPPPZ.', 'PPPPPPZ', 'PPPPPPZ', 'PPPPPPZ', 'PPPPPZZ', 'ZZZZZZ.'],
  ['PPPPPZ..', 'PPPPPPZ.', 'PPPPPPPZ', 'PPPPPPPZ', 'PPPPPPPZ', 'PPPPPPZZ', 'ZZZPPZZ.', '...ZZZ..'],
];

// A rolled orange lip, deeper in shadow at the top of the opening.
const lips = [
  ['.HAAAH.', 'HHoooHH', 'HoooooH', 'HHoooHH', '.TTTTT.'],
  ['..HAAAH..', '.HHoooHH.', '.HOOOOOH.', 'HoooooooH', '.HoooooH.', '..TTTTT..'],
  ['..HAAAH..', '.HHOOOHH.', 'HHOOOOOOH', 'HOOOOOOOH', 'HoooooooH', '.HoooooH.', '..TTTTT..'],
  ['...HAAAH...', '..HHOOOHH..', '.HHOOOOOOH.', 'HHOOOOOOOOH', 'HOOOOOOOOOH', '.HoooooooH.', '..HoooooH..', '...TTTTT...'],
];
// In profile, the lip turns the corner before it reaches the far eye.
const turned = [
  lips[0],
  ['.HAAAH.', 'HHOOOHH', 'HOOOOOH', 'HoooooH', 'HHoooHH', '.TTTTT.'],
  ['..HAH..', '.HHOHH.', 'HOOOOOH', 'HOOOOOH', 'HoooooH', '.HoooH.', '..TTT..'],
  ['..HAH..', '.HHOOH.', 'HOOOOOH', 'HOOOOOH', 'HOOOOOH', 'HoooooH', '.HoooH.', '..TTT..'],
];

// Share the pixel at the centre of the mouth with the wind and the cats.
export function shapeOf({ squash = 0, look = [0, 0], mouth = 0 }: Partial<OctopusShape>) {
  const turn = Math.round(look[0] * 3);
  const drop = Math.round(look[1] * 1.4);
  const bend = Math.round(squash * 7);
  const gape = Math.round(mouth * 3);
  const mx = MIDDLE + turn;
  const my = Math.max(74, Math.min(77, 76 + drop + bend) - (gape >= 2 ? 1 : 0));
  return { x: MIDDLE, y: 73 + bend, turn, bend, gape, mouth: [mx, my] };
}

/** The octopus to draw: its shape, puffed cheeks and blink while swallowing, or how hard it's being sat on. */
type OctopusLook = Partial<OctopusShape> & { pressure?: number; cheeks?: [number, number]; blink?: boolean };
export function octopus(state: OctopusLook) {
  const { cheeks = [0, 0], blink = false } = state;
  const { turn, bend, gape, mouth: [mx, my] } = shapeOf(state);
  const cells = new Map();
  function stamp(x: number, y: number, rows: string[], material?: string) {
    for (const [j, row] of rows.entries()) {
      for (const [i, ink] of [...row].entries()) {
        if (ink !== '.') cells.set(`${x + i},${y + j}`, [x + i, y + j, red[ink], ink === 'k' ? 'K' : material]);
      }
    }
  }
  const rows = state.pressure === undefined ? undefined : pressed[state.pressure];
  if (rows) {
    stamp(114, 79 - rows.length, rows);
    stamp(115, 79, body.slice(11));
    return [...cells.values()];
  }
  stamp(115, 68 + Math.max(0, bend), body.slice(Math.max(0, bend)));
  if (state.pressure === -2) stamp(118, 66, [
    '....TTTPP',
    '..TTPPPPPPP',
    '.TTPPPPPPPPP',
    'TTPPPPPPPPPPP',
  ]);
  if (state.pressure === -1) stamp(115, 67, body.slice(0, 3));
  if (bend > 0) stamp(119, 69, ['TTTTPPPPPPP']);
  if (bend < 0) stamp(120, 67, ['..TTTPP..', 'TTPPPPPPP']);
  const [a, b] = cheeks.map((full: number) => Math.round(full * (left.length - 1)));
  if (a) stamp(115 - a, a < 3 ? 73 : 72, left[a]);
  if (b) stamp(131, b < 3 ? 73 : 72, right[b]);

  const spread = gape === 3 && Math.abs(turn) < 2 ? 6 : 5;
  for (const side of [-1, 1]) {
    const eye = MIDDLE + side * Math.min(7, spread + side * turn);
    const y = Math.max(72, my - 2 - (gape ? 1 : 0));
    stamp(eye - (side < 0 ? 1 : 0), y, blink ? ['..', 'kk'] : ['kk', 'kk'], 'K');
  }
  const lip = (Math.abs(turn) >= 2 ? turned : lips)[gape];
  stamp(mx - (lip[0].length >> 1), my - (lip.length >> 1), lip);
  return [...cells.values()];
}

// Air rushing in from the side it's facing: streaks that start far out and speed up towards the mouth.
const streaks = Array.from({ length: 14 }, (_, i) => ({ angle: ((i * 0.618) % 1 - 0.5) * 1.5, start: (i * 0.382) % 1, reach: 60 + (i * 23) % 40 }));
export function wind(t: number, state: Swallow) {
  const [mx, my] = shapeOf(state).mouth;
  const cells: Dab[] = [];
  for (const { angle, start, reach } of streaks) {
    const u = (t * 1.7 + start) % 1;
    const far = 8 + reach * (1 - u * u), length = 4 + u * 9;
    for (let d = far; d < far + length; d++) {
      const bend = state.from + angle * Math.min(1, d / 60);
      cells.push([Math.round(mx + Math.cos(bend) * d), Math.round(my + Math.sin(bend) * d), [150, 184, 198]]);
    }
  }
  return cells;
}

// The crown gives way under the paws. The left edge stops just inside
// the arm, so the stuffing spreads a little farther to the right.
const pressed: Record<number, string[]> = {
  2: [
    '.......TTTPPPP',
    '....TTTPPPPPPPPP',
    '..TTTPPPPPPPPPPPPP',
    '.TTPPPPPPPPPPPPPPPPZ',
    'TTPPkkPPHAAAHPPkkPPZZ',
    'TPPPkkPHHoooHHPkkPPZZ',
    'PPPPPPPHoooooHPPPPPZZ',
    '.PPPPPPHHoooHHPPPPZZ',
    '..TPPPPPTTTTTPPPPZZ',
  ],
  4: [
    '.......TTTPPPP',
    '....TTTPPPPPPPPPP',
    '..TTTPPPPPPPPPPPPPP',
    '.TTPPPPPPPPPPPPPPPPZZ',
    'TTPPkkPPHAAAHPPPkkPPZZ',
    'TPPPkkPHHoooHHPPkkPPZZ',
    '.PPPPPPHoooooHPPPPPZZ',
    '..ZPPPPPTTTTTPPPPPZZ',
  ],
  5: [
    '........TTTPPP',
    '....TTTTPPPPPPPPPP',
    '..TTTPPPPPPPPPPPPPPPZ',
    '.TTPPPPPPHAAAHPPPPPPZZ',
    'TTPPkkPPHHoooHHPPkkPPZZ',
    'TPPPkkPPHoooooHPPkkPPZZ',
    '..ZPPPPPPTTTTTPPPPPZZ',
  ],
  6: [
    '........TTTPPPP',
    '....TTTTPPPPPPPPPPP',
    '.TTTPPPPPHAAAHPPPPPPPZ',
    'TTPPkkPPHHoooHHPPkkPPZZ',
    'TPPPkkPPHoooooHPPkkPPZZ',
    '..ZPPPPPPTTTTTPPPPPZZ',
  ],
  7: [
    '........TTTPPPP',
    '...TTTTPPPPPPPPPPPPPZ',
    '.TTPPPPPHAAAAAHPPPPPPZZ',
    'TPPkkkPHHoooooHHPPkkkPZZ',
    '..ZZPPPPTTTTTTTPPPPPZZ',
  ],
};
const cushion = [
  'ccccccccssssstttttt',
  'cccccccccsssssttttt',
  'tcccccccccssssstttt',
  'cccccccccccsssstttt',
  'ccccccccccccssssttt',
  'cccccccccccccsssstt',
  'ccccccccccccccsssst',
  'cccccccccccccccssst',
  'ccccccccccccccccsss',
  'ttsssssssssttssssss',
  'nnttttttttttttttttn',
];
const linen: Record<string, number[]> = { c: [245, 223, 192], s: [222, 195, 164], t: [199, 176, 154], n: [148, 118, 101] };

// The room already contains the relaxed plush. Restore just the pixels
// uncovered by each drawing, keeping the cushion's stripe of sunlight.
function makePlush(pressure: number) {
  const cells = octopus({ pressure });
  const mask = new Set(cells.map(([x, y]) => `${x},${y}`));
  const exposed = octopus({}).filter(([x, y]) => !mask.has(`${x},${y}`))
    .map(([x, y]) => {
      const ink = cushion[y - 68][x - 115];
      return [x, y, linen[ink], ink];
    });
  return { mask, cells: [...exposed, ...cells] };
}

export const plushFrames = new Map([0, -2, -1, 2, 4, 5, 6, 7].map((p) => [p, makePlush(p)]));

// A short, low hop under the glass shade. The paws and crown share
// a timeline so neither gets a tick ahead when the frame rate dips.
export function* plushHop(cat: Cat, up: boolean, fps: number): Plan {
  changesOf(cat).leap(up ? 'plush' : 'couch');
  let wait = 0;
  function* show(pose: PoseName, frame: number, x: number, y: number, pressure: number, ticks = 1): Plan {
    cat.show(pose, frame);
    cat.act.pressure = pressure;
    setAt(cat, x, y);
    for (wait += ticks / fps; wait > 1e-8;) wait -= yield;
  }
  if (up) {
    yield* show('plushHop', 0, 146, 81, 0, 2);
    yield* show('plushHop', 1, 146, 81, 0, 3);
    yield* show('leap', 2, 146, 81, 0, 2);
    yield* show('leap', 3, 143, 77, 0);
    yield* show('pounce', 2, 140, 71, 0);
    yield* show('pounce', 2, 137, 70, 0);
    yield* show('pounce', 3, 134, 69, 0);
    yield* show('pounce', 3, 131, 69, 0);
    yield* show('leap', 5, 129, 70, 2);
    yield* show('leap', 5, 129, 72, 4);
    yield* show('pounce', 4, 128, 75, 7, 2);
    yield* show('plushHop', 4, 127, 74, 6);
    yield* show('plushHop', 0, 127, 73, 5, 2);
    yield* show('plushHop', 0, 127, 74, 6, 4);
    yield* show('sitdown', 1, 126, 74, 6, 3);
    yield* show('sit', 0, 125, 74, 6, 2);
    changesOf(cat).land();
    return;
  }

  yield* show('sitdown', 1, 126, 74, 6, 3);
  cat.snapTo(1);
  for (let i = 10; i >= 0; i--) {
    // Step up onto the crown as her feet come together.
    yield* show('plushTurn', i, i > 5 ? 127 : 126, Math.abs(i - 5) <= 1 ? 73 : 74, 6);
  }
  yield* show('plushHop', 1, 126, 75, 7, 3);
  yield* show('plushHop', 2, 127, 73, 5);
  yield* show('plushHop', 3, 130, 72, 2);
  yield* show('plushHop', 3, 134, 71, 0);
  yield* show('plushHop', 3, 137, 71, -2);
  yield* show('plushHop', 3, 140, 72, -2);
  yield* show('plushHop', 3, 142, 74, -1);
  yield* show('plushHop', 4, 145, 78, 0);
  changesOf(cat).land();
  yield* show('plushHop', 1, 146, 81, 2, 2);
  yield* show('plushHop', 0, 146, 81, 0, 2);
  yield* show('stand', 0, 146, 81, -1, 2);
  yield* show('stand', 0, 146, 81, 0, 4);
}
