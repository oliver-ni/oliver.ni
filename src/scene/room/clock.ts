import type { Dab, Point, Rgb } from '../types.ts';
import type { RoomName } from './light.ts';

// The last row and column are wall shadow. The pin is at (CENTRE, CENTRE).
export const SIZE = 19;
export const CENTRE = 8;

// Top left, in room coordinates.
export const CLOCK_AT: Record<RoomName, Point> = {
  wide: [27, 10],
  full: [16, 10],
  cosy: [16, 10],
  snug: [16, 10],
  small: [88, 12],
};

const inks: Record<string, Rgb> = {
  s: [203,175,151], // shadow
  e: [102,52,36],   // walnut edge
  w: [185,101,54],
  h: [224,146,82],
  l: [255,203,137], // sun on the bevel
  d: [224,189,144],
  c: [255,246,216], // enamel
  i: [53,43,49],
  b: [255,181,73],  // brass pin
  v: [228,57,20],
};

const face = [
  '.....lllllhh.......',
  '...llwdddddwww.....',
  '..lhddcciccccwh....',
  '.lhdciccccciccwh...',
  '.hdccccccccccccwe..',
  'lwcicccccccccicwwe.',
  'hwccccccccccccccwes',
  'hcccccccccccccccwes',
  'wcicccccbcccccicwes',
  'wcccccccccccccccwes',
  'wcccccccccccccccwes',
  'wwcicccccccccichwes',
  '.wccccccccccccchees',
  '.wwccicccccicchwess',
  '..whccccicccchwees.',
  '...whhccccchhweess.',
  '....ewwwwwwweesss..',
  '......eeeeeeesss...',
  '.......sssssss.....',
];

// From twelve towards one-thirty, in six-degree steps. Each row gives
// the sideways offset at each pixel out from the pin. Reflect for the
// other half of the quadrant, then turn in whole quarters.
const strokes = [
  [0,0,0,0,0],
  [0,0,0,1,1],
  [0,0,1,1,1],
  [0,1,1,1,2],
  [0,1,1,2,2],
  [1,1,2,2],
  [1,1,2,3],
  [1,2,3,4],
];

export function clockCells(hour: number): Dab[] {
  const pixels = face.map(row => [...row]);
  function hand(minute: number, ink: string, length: number) {
    const quarter = Math.floor(minute / 15) % 4;
    const step = minute % 15;
    const stroke = strokes[Math.round(Math.min(step, 15 - step, 7))];
    for (let i = 0; i < Math.min(length, stroke.length); i++) {
      let [x, y] = step < 7.5 ? [stroke[i], -i - 1] : [i + 1, -stroke[i]];
      for (let j = 0; j < quarter; j++) [x, y] = [-y, x];
      // When the hands coincide, keep the inner two pixels dark and the tip red.
      const row = pixels[CENTRE + y];
      if (i >= 2 || row[CENTRE + x] !== 'i') row[CENTRE + x] = ink;
    }
  }
  hand(hour * 5, 'i', 3);
  hand(hour * 60, 'v', 5);

  const cells: Dab[] = [];
  for (const [y, row] of pixels.entries()) {
    for (const [x, key] of row.entries()) {
      if (key !== '.') cells.push([x, y, inks[key]]);
    }
  }
  return cells;
}
