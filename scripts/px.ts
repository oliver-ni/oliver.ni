// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
import { relight, times } from '../src/scene/room/light.ts';
import { type PathOrFileDescriptor, writeFileSync } from 'node:fs';
import { encodePng } from './png.ts';

// The room is 288 wide. The floor runs on past both ends, mostly to the right, for windows wider than the scene.
const edge = 200, width = 1088;
// The room is drawn on rows 0 to 127. Tall things reach up into the rows above it.
const above = 0;
const height = 128 + above;
const pixels = new Uint8Array(width * height * 4);
const materials = new Array(width * height);
const sunlit = new Uint8Array(width * height);
// How far forward each pixel stands, as the row of floor under it. 0 is anything a cat can never be behind.
const near = new Uint8Array(width * height);
let inSun = 0, standing = 0;
let shiftX = 0, shiftY = 0, placed = 0;

// Moves everything drawn from here on, on top of any at().
export function place(x: number) {
  placed = x;
}

// Draws an object moved by (dx, dy) from where it was sketched.
export function at(dx: number, dy: number, paint: { (): void; (): void; (): void; (): void; (): void; (): void; (): void; (): void; }) {
  [shiftX, shiftY] = [dx, dy];
  paint();
  [shiftX, shiftY] = [0, 0];
}

// Marks the window light on the floor, which moves in and out with the time of day.
export function sunlight(paint: { (): void; (): void; }) {
  inSun = 1;
  paint();
  inSun = 0;
}

// Everything painted inside stands on this row of floor, so it hides cats further back.
export function standsAt(row: number, paint: { (): void; (): void; (): void; (): void; }) {
  const before = standing;
  standing = row;
  paint();
  standing = before;
}

// Shared inks for the sprite sheets and the large areas of flat colour.
const swatches = {
  U:'ffc437', T:'ff7652', P:'f04427', Z:'b23423',
  '@':'511c12', D:'74331c', d:'934e30', w:'ad6a45', o:'c67b4b', O:'e4905c',
  A:'f6b675', R:'f54e28', r:'c54120', Y:'f6cf76',
  i:'fff8e5', c:'f5dfc0', s:'dec3a4', oak:'d7ba9a', t:'c7b09a', m:'bca18c', n:'947665', k:'5f483d',
  honey:'dfbf99', flax:'e4c9aa', heart:'d7b497', seam:'cbb096', joint:'c4a58e', grain:'cfab8b', ray:'efd1ad',
  y:'d5d475', L:'a1be6c', g:'7da94c', G:'56843c', h:'3b5832', u:'908c4d',
  e:'e0bd78', E:'bd8f50', J:'f0661a', j:'c4481a', H:'ff8f42',
  M:'bdbbb6', N:'888785', q:'636161', p:'f6aa8f',
  v:'518fc9', V:'345972', blueTile:'345f89',
  b:'bed5e0', B:'9ebfc9', a:'71959a', mist:'496671', slate:'354a51', ink:'283334',
  plum:'5b3fa8', orchid:'c0489a', mauve:'8a5f96',
  silver:'dad8d1', steel:'bbb9b2', target:'7f8a8c', pewter:'918f89',
  f:'6a6967', F:'494949', K:'2b2b2c',
};
const inks = {};
for (const [key, hex] of Object.entries(swatches)) {
  inks[key] = hex.match(/../g).map(channel => parseInt(channel, 16)).concat(255);
}

export function dot(x: number, y: number, colour: string) {
  x += shiftX + placed + edge;
  y += shiftY + above;
  if (x >= 0 && x < width && y >= 0 && y < height) {
    materials[y * width + x] = colour;
    pixels.set(inks[colour], (y * width + x) * 4);
    sunlit[y * width + x] = inSun;
    near[y * width + x] = standing;
  }
}

// Lets some of what's already there show through.
export function glaze(x: number, y: number, colour: string, alpha: number) {
  const at = ((y + shiftY + above) * width + x + shiftX + placed + edge) * 4;
  for (let c = 0; c < 3; c++) pixels[at + c] += (inks[colour][c] - pixels[at + c]) * alpha;
}

export function rect(x: number, y: number, w: string|number, h?: number, colour?: string) {
  for (let j = 0; j < h; ++j) {
    for (let i = 0; i < w; ++i) dot(x + i, y + j, colour);
  }
}

// Horizontal paint strokes with inclusive endpoints.
export function strokes(colour: string, ...rows: any[][]) {
  for (const [y, from, to = from] of rows) rect(from, y, to - from + 1, 1, colour);
}

// Interpolate between the left and right edges of successive scanlines.
export function shape(colour: string, ...rows: any[][]) {
  let [y, left, right] = rows[0];
  strokes(colour, rows[0]);
  for (const [next, l, r] of rows.slice(1)) {
    for (let line = y + 1; line <= next; line++) {
      const t = (line - y) / (next - y);
      strokes(colour, [line, Math.round(left + t * (l - left)), Math.round(right + t * (r - right))]);
    }
    [y, left, right] = [next, l, r];
  }
}

export function stamp(x: number, y: number, art: string) {
  for (const [j, row] of art.trim().split('\n').entries()) {
    for (const [i, colour] of [...row.trim()].entries()) {
      if (colour !== '.') dot(x + i, y + j, colour);
    }
  }
}

// Runs of [length, row], left to right and top to bottom, for scene/near.ts.
export function saveNear(path: PathOrFileDescriptor) {
  const runs: number[] = [];
  for (const row of near) {
    if (runs.length && runs.at(-1) === row) runs[runs.length - 2]++;
    else runs.push(1, row);
  }
  writeFileSync(path, `// Drawn by scripts/build.ts: how far forward each pixel of the room stands.\nexport default ${JSON.stringify(runs)};\n`);
}

export function save(lights: Readonly<{ desk: any; deskIn: number; tv: number; lampX: number; globeAt: any[]; emitters: any[][]; lamps: any[][]; }>, folder = '') {
  for (const time of Object.keys(times)) {
    const lit = relight(lights, pixels, sunlit, width, height, above, inks.s, times[time], materials, edge);
    writeFileSync(`${folder}${time}.png`, encodePng(width, height, lit, 6));
  }
}
