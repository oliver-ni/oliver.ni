import type { Dab, Rgb } from '../types.ts';

// The last row and column are wall shadow. The pin is at (CENTRE, CENTRE).
export const SIZE = 19;
export const CENTRE = 8;

const inks: Record<string, Rgb> = {
  s: [203,175,151], // shadow
  e: [102,52,36],   // walnut edge
  w: [185,101,54],
  h: [224,146,82],
  l: [255,203,137], // sun on the bevel
  d: [224,189,144],
  c: [255,250,241], // enamel
  i: [53,43,49],
  b: [255,181,73],  // brass pin
  v: [228,57,20],
  I: [190,183,180], // a hand that isn't the one being picked up
  V: [248,188,170],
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

/** `picked` is the hand under the pointer, if there is one; the other is drawn faint. */
export function clockCells(hour: number, picked?: 'hour' | 'minute'): Dab[] {
  const pixels = face.map(row => [...row]);
  hour = ((hour % 24) + 24) % 24;
  function hand(minute: number, ink: string, length: number) {
    const quarter = Math.floor(minute / 15) % 4;
    const step = minute % 15;
    const stroke = strokes[Math.round(Math.min(step, 15 - step, 7))];
    for (let i = 0; i < Math.min(length, stroke.length); i++) {
      let [x, y] = step < 7.5 ? [stroke[i], -i - 1] : [i + 1, -stroke[i]];
      for (let j = 0; j < quarter; j++) [x, y] = [-y, x];
      // When the hands coincide, keep the inner two pixels dark and the tip red.
      const row = pixels[CENTRE + y];
      if (i >= 2 || !'iI'.includes(row[CENTRE + x]) || picked === 'minute') row[CENTRE + x] = ink;
    }
  }
  hand(hour * 5, picked === 'minute' ? 'I' : 'i', 3);
  hand(hour * 60, picked === 'hour' ? 'V' : 'v', 5);

  const cells: Dab[] = [];
  for (const [y, row] of pixels.entries()) {
    for (const [x, key] of row.entries()) {
      if (key !== '.') cells.push([x, y, inks[key]]);
    }
  }
  return cells;
}
