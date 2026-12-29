// Turns cats into pixels: where each one lands, what hides her, and her shadow. The colours are up to the scene.
import { CENTRE, HEIGHT } from './art/cats.ts';
import type { Cell } from './art/cats.ts';
import { clamp, currentStep, DEPTH_JUMPS, depthOf, drawing, GAITS } from './cat/moves.ts';
import type { Cat } from './cat/cat.ts';
import type { Rgb } from './types.ts';

const JUMPS = [...DEPTH_JUMPS, 'leap', 'drop', 'pounce', 'rebound'];

// Each pixel of a cat as [x, y, cell], where `cell` is the drawing's own [x, y, key].
export function placed(cat: Cat, cells = drawing(cat)) {
  const [left, top] = [Math.round(cat.x), Math.round(cat.y) - (HEIGHT - 1)];
  return cells.map((cell): [x: number, y: number, cell: Cell] => [left + (cell[0] - CENTRE) * cat.facing, top + cell[1], cell]);
}

// The shadow under a cat, as `alpha` out of 255 over some [x, y]s. It stays on the floor and fades as she leaves it.
// `ground` is the row it's on and `fade` how high she is when it's gone.
export function shadowOf(cat: Cat, ground?: number, fade = 22) {
  const [cx, base] = [Math.round(cat.x), Math.round(cat.y)];
  const step = currentStep(cat);
  const feet = step?.feet.filter((paw) => paw !== null);
  const lowestPaw = feet?.length ? Math.max(...feet.map(([, y]) => y)) : base;
  ground ??= (JUMPS.includes(cat.pose) ? cat.ground : undefined) ?? lowestPaw;
  const radius = !step || cat.pose in GAITS ? 13 : cat.pose.endsWith('Angle') ? 10 : 7;
  const alpha = Math.round(70 * clamp(1 - Math.max(0, ground - base) / fade, 0, 1));
  const cells = [];
  // Three rows, each a pixel shorter at both ends.
  if (alpha > 0) {
    for (let j = 0; j < 3; j++) for (let i = -radius + j; i <= radius - j; i++) cells.push([cx + i, ground + j]);
  }
  return { ground, alpha, cells };
}

// Paints cats from back to front. `near(x, y)` is how far forward the scene stands at a pixel, as a row of floor.
export function paintCats(
  cats: Cat[],
  near: (x: number, y: number) => number,
  dab: (x: number, y: number, rgb: Rgb) => void,
  shade: (x: number, y: number, alpha: number) => void,
) {
  for (const cat of cats.toSorted((a, b) => depthOf(a) - depthOf(b))) {
    const row = depthOf(cat);
    const { ground, alpha, cells } = shadowOf(cat);
    if (!cat.perch || cat.ground !== undefined) for (const [x, y] of cells) if (near(x, y) <= ground) shade(x, y, alpha);
    for (const [x, y, [, , key]] of placed(cat)) if (near(x, y) <= row) dab(x, y, cat.coat[key]);
  }
}
