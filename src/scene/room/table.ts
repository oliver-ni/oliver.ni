// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
import type { Rgb } from '../types.ts';

// Both sketches share the right edge, the cup and the incense. Centre each on its rug.
export const tableX = (small: boolean) => small ? -6 : 5;
export const TABLE_DEPTH = 106;

// Opacity from the first thread above the cup or ember to the fading tip.
const steam = [0.24, 0.42, 0.45, 0.4, 0.36, 0.32, 0.23, 0.14, 0.06];
const smoke = [0.35, 0.46, 0.48, 0.47, 0.44, 0.41, 0.39, 0.37, 0.34, 0.31, 0.29, 0.25, 0.2, 0.14, 0.09, 0.04];

export function wisps(image: ImageData, left: number, seconds: number, night: number) {
  // The room is underneath this canvas. Over a cat on the far side,
  // tint her fur instead of punching a transparent hole through it.
  const { data, width } = image;
  function veil(x: number, y: number, rgb: Rgb, opacity: number) {
    const i = (y * width + left + x) * 4;
    const under = data[i + 3] / 255 * (1 - opacity);
    const alpha = opacity + under;
    for (let c = 0; c < 3; c++) data[i + c] = (rgb[c] * opacity + data[i + c] * under) / alpha;
    data[i + 3] = 255 * alpha;
  }

  // A curl travels upwards, barely moving at the base. The tea
  // makes two small curls in the time it takes the smoke to make one.
  const phase = (Math.floor(seconds * 6) % 72) * Math.PI / 36;
  function curl(x: number, y: number, thread: string|any[], colour: number[], angle: number, bend: number, spread: number) {
    for (let h = 0; h < thread.length; h++) {
      const wave = angle - h * bend;
      const offset = Math.sin(wave) * Math.min(1, h / 5) * spread;
      const opacity = thread[h] * (0.85 + 0.15 * Math.cos(wave));
      veil(x + Math.round(offset), y - h, colour, opacity);
    }
  }
  curl(132, 92, steam, [255, 248, 229], phase * 2, 0.79, 1.15);
  curl(145, 86, smoke, [247, 243, 240], phase + 1, 0.46, 1.8);

  if (night) {
    const glow = night * (0.86 + 0.12 * Math.sin(phase * 3));
    veil(145, 87, [255, 185, 76], glow);
    for (const x of [144, 146]) veil(x, 87, [255, 104, 35], 0.2 * glow);
    veil(145, 88, [255, 104, 35], 0.15 * glow);
  }
}
