// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// The dance pad's tiles and bars, shared by the drawing and by the lights and cats on top of it.
// Project each 11" square to roughly 11 × 8 pixels. The 13 / 7 / 13" spans
// round to 9 / 4 / 9 rows, leaving the centre two rows against each corner.
// Divide each scanline in thirds before reflecting the whole deck across the seam.
export function padLeft(y: number) {
  return 14 - Math.round((y - 95) * 5 / 22);
}
function column(y: number, col: number) {
  const left = padLeft(y) + 1;
  return left + Math.round((46 - left) * col / 3);
}

// The opaque channel (x) stays dark between the head and the inner chevron.
const arrow = [
  '#####..',
  '#xxx##.',
  '#x++...',
  '#x+##..',
  '##.###.',
  '.#..###',
  '.....#.',
];
const medallion = [
  '.YYYYY.',
  'YYxxxYY',
  'YxiiixY',
  'YxeeexY',
  'YYxxxYY',
  '.YYYYY.',
];
const steps = [
  { '+':'p', '#':'R', '-':'r' },
  { i:'i', Y:'Y', e:'e' },
  { '+':'b', '#':'v', '-':'blueTile' },
];

// Centre the print on the unbroken panel, with one row of black above and below.
function tile(col: number, row: number) {
  const art = row === 1 ? medallion : arrow;
  const top = [96, 103, 109][row];
  const cy = top + Math.floor((art.length + 1) / 2);
  // Round half pixels on the inner panels toward the seam, away from the rail.
  const center = (column(cy, col) + column(cy, col + 1) - 1) / 2;
  const cx = col === 2 ? Math.ceil(center) : Math.floor(center);
  const cells = [];
  for (let j = 0; j < art.length + 2; j++) {
    const y = top + j;
    const scan = art[row === 2 ? art.length - j : j - 1];
    for (let x = column(y, col); x < column(y, col + 1); x++) {
      const i = 3 + (col === 2 ? cx - x : x - cx);
      const mark = scan?.[i];
      const ink = steps[row][mark] ?? 'K';
      const litInk = mark === 'x' ? 'gap' : mark ? ink : 'rim';
      cells.push([x, y, ink, litInk]);
    }
  }
  return cells;
}

// Lanes run bottom left, top left, centre, top right, bottom right.
export const padTiles = [];
const lanes = [[0,2], [0,0], [1,1], [2,0], [2,2]];
for (const [lane, [col, row]] of lanes.entries()) {
  const cells = tile(col, row);
  padTiles.push({ deck: 0, row, lane, cells });
  padTiles.push({ deck: 1, row, lane: 4 - lane, cells: cells.map(([x,...cell]) => [93-x,...cell]) });
}

// The level grips sit just below the TV bench. Reflect the tube paths
// about the centre seam, keeping the lit edge on the left of each leg.
const bars = new Map();
function stripe(x: number, y: number, inks: string|any[]) {
  for (const left of [x, 94 - x - inks.length]) {
    for (const [i, ink] of [...inks].entries()) bars.set(`${left+i},${y}`, ink);
  }
}
for (const x of [19,33]) {
  stripe(x-1,120,'ffff');
  stripe(x-2,122,'ffffff');
  stripe(x-1,121,'MMMMf');
}
stripe(16,91,'TRKKKKKKKKKKKKKRRr');
stripe(14,92,'RRPZFFFFFFFFFFFFKRPr');
stripe(18,93,'KKKKKKKKKKKKK');
stripe(32,93,'RPZ');
for (let y = 94; y <= 121; y++) stripe(33,y,'RZ');

// The outside leg rounds into a short level return, then bends down to its socket.
stripe(13,93,'RPZ');
stripe(12,94,'RPZ');
for (let y = 95; y <= 99; y++) stripe(12,y,'RZ');
stripe(12,100,'TRZ');
stripe(13,101,'RZ');
stripe(13,102,'RZ');
stripe(13,103,'rRZ');
stripe(14,104,'rRTTTT');
stripe(15,105,'rZZZZRR');
stripe(20,106,'rRP');
stripe(21,107,'rRZ');
for (let y = 108; y <= 121; y++) stripe(22 - Math.round((y-108)*3/13), y, 'RZ');
export const padBars = [...bars].map(([at, ink]) => [...at.split(',').map(Number), ink]);

// The two five-lane groups share the same silhouettes for notes, targets and panel highlights.
const note = [
  '++##.',
  '+##..',
  '####.',
  '#.###',
  '...#.',
];
const centreNote = [
  '.+++.',
  '#####',
  '##.##',
  '#####',
  '.###.',
];
export const TARGET_Y = 42;
export function noteCells(set: number, lane: number) {
  const rows = lane === 2 ? centreNote : note;
  const cells = [];
  for (const [j, row] of rows.entries()) {
    for (const [i, key] of [...row].entries()) {
      if (key === '.') continue;
      const x = 12 + set * 31 + lane * 6 + (lane > 2 ? 4 - i : i);
      cells.push([x, lane === 0 || lane === 4 ? 4 - j : j, key === '+']);
    }
  }
  return cells;
}
