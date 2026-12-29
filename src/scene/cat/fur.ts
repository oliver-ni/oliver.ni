// The colour of a cat's fur and outline under the room's light.
import { coats, HEIGHT } from '../art/cats.ts';
import { clamp } from './moves.ts';
import type { Time } from '../room/light.ts';
import type { Rgb } from '../types.ts';

const SHADED = [0.73, 0.73, 0.8];
// The pixels around the outside of a drawing.
type Dot = [x: number, y: number, ...unknown[]];
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const outlines = new WeakMap<Dot[], Set<Dot>>();
function edgesOf(cells: Dot[]) {
  if (!outlines.has(cells)) {
    const filled = new Set(cells.map(([x, y]) => `${x},${y}`));
    const onEdge = ([x, y]: Dot) => NEIGHBOURS.some(([dx, dy]) => !filled.has(`${x + dx},${y + dy}`));
    outlines.set(cells, new Set(cells.filter(onEdge)));
  }
  return outlines.get(cells)!;
}

// Shared drawings keep the original palette triplets, too. Catch only
// Heap's whites on the wall and cream perches above the skirting board.
const whites = new Set(['w', 'm', 'z', 't', 'c'].map(key => coats.gray[key]));
// `shadeAt` says how deep in shade the floor is at a spot, for a cat standing on it.
export function furAt(
  cells: Dot[], cell: Dot, rgb: Rgb, x: number, y: number, daylight: number,
  shadeAt: ((x: number, y: number) => number) | null = null,
) {
  if (shadeAt && Math.min(...rgb) > 170) {
    // Ease out at the ankle so the bib and muzzle keep their own colour.
    const sock = clamp((cell[1] - (HEIGHT - 9)) / 2, 0, 1);
    const shade = sock * shadeAt(x, y);
    if (shade) {
      const depth = edgesOf(cells).has(cell) ? shade : shade * 0.82;
      return rgb.map((v, c) => v * (1 - depth * (1 - SHADED[c])));
    }
  }
  if (daylight && y < 80 && whites.has(rgb) && edgesOf(cells).has(cell)) {
    return rgb.map((v, c) => v + ([188, 177, 171][c] - v) * daylight);
  }
  return rgb;
}

// The night's deeper darks would hide the cats' dark fur and the wisps.
export const soften = (time: Time, scale = 1.3): Time =>
  time.rich ? { ...time, rich: 0, tint: time.tint.map((v) => v * scale) } : time;
