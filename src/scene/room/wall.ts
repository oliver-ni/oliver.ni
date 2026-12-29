// The bulletin board behind the 88x31s, and a window. Both follow the time of day.
import { board, pin } from './board.ts';
import type { PinColour } from './board.ts';
import { light, lightsOf, ROOMS } from './light.ts';
import type { RoomName, Time } from './light.ts';
import { pane } from './window.ts';
import type { Dab, Rgb } from '../types.ts';

const COLOURS: PinColour[] = ['orange', 'yellow', 'green', 'blue'];

function paint(canvas: HTMLCanvasElement, cells: Dab[]) {
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  for (const [x, y, rgb] of cells) {
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) continue;
    image.data.set([...rgb, 255], (y * canvas.width + x) * 4);
  }
  ctx.putImageData(image, 0, 0);
}

const blend = (a: Rgb, b: Rgb, mix: number) => a.map((v, c) => v + (b[c] - v) * mix);

export function startBoard(buttons: HTMLElement, scene: Element, roomNow: () => RoomName) {
  const [back, front] = ['back', 'front'].map((name) => {
    const canvas = document.createElement('canvas');
    canvas.className = `cork ${name}`;
    canvas.setAttribute('aria-hidden', 'true');
    name === 'back' ? buttons.prepend(canvas) : buttons.append(canvas);
    return canvas;
  });
  const links = [...buttons.querySelectorAll('a')];
  // The two times of day being mixed.
  let now: { from: Time; to: Time; mix: number } | null = null;

  function draw() {
    if (!now || buttons.dataset.moving) return;
    const { from, to, mix } = now;
    const box = buttons.getBoundingClientRect(), room = scene.getBoundingClientRect();
    const [first, shown] = ROOMS[roomNow()].shown;
    const unit = room.width / shown;
    // Where each button would be if it hung straight.
    const rects = links.map((link) => {
      const r = link.getBoundingClientRect(), { width, height } = getComputedStyle(link);
      const [x, y, w, h] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2, parseFloat(width) / 2, parseFloat(height) / 2];
      return { left: x - w, right: x + w, top: y - h, bottom: y + h };
    });
    const style = getComputedStyle(buttons);
    const [padTop, padSide] = [parseFloat(style.paddingTop), parseFloat(style.paddingLeft)];
    // Line the board up with the room's pixels.
    const ceiling = room.bottom - 128 * unit;
    const wx = Math.round((Math.min(...rects.map((r) => r.left)) - padSide - room.left) / unit) + first;
    const wy = Math.round((Math.min(...rects.map((r) => r.top)) - padTop - ceiling) / unit);
    const [left, top] = [room.left + (wx - first) * unit, ceiling + wy * unit];
    const width = Math.ceil((Math.max(...rects.map((r) => r.right)) + padSide - left) / unit) + 1;
    const height = Math.ceil((Math.max(...rects.map((r) => r.bottom)) + padSide - top) / unit) + 1;
    const lights = lightsOf(roomNow());
    const lit = ([x, y, rgb]: Dab): Dab =>
      [x, y, blend(light(lights, rgb, wx + x, wy + y, from), light(lights, rgb, wx + x, wy + y, to), mix)];
    for (const canvas of [back, front]) {
      [canvas.width, canvas.height] = [width, height];
      Object.assign(canvas.style, { left: `${left - box.left}px`, top: `${top - box.top}px`, width: `${width * unit}px`, height: `${height * unit}px` });
    }
    // The buttons only dim halfway, so they stay readable at night.
    const paper = lit([width >> 1, height >> 1, [255, 255, 255]])[2].map((v) => Math.round(127 + Math.min(255, v) / 2));
    buttons.style.setProperty('--lit', `rgb(${paper})`);
    paint(back, board(width, height).map(lit));
    // Each pin holds a button by its top edge.
    paint(front, rects.flatMap((r, i) => {
      const x = Math.round(((r.left + r.right) / 2 - left) / unit) - 1, y = Math.round((r.top - top) / unit) - 2;
      return pin(COLOURS[i % 4]).map(([px, py, rgb]) => lit([x + px, y + py, rgb]));
    }));
  }
  new ResizeObserver(draw).observe(buttons);
  new ResizeObserver(draw).observe(scene);
  return { draw, relight(from: Time, to: Time, mix: number) { now = { from, to, mix }; draw(); } };
}

// The small room's window is a middle strip narrower and further left.
const narrow = (cells: Dab[], by = -8) => cells.filter(([x]) => x < 165 || x >= 185).map(([x, y, rgb]): Dab => [x + by - (x < 165 ? 0 : 20), y, rgb]);

// The full room's sits a little right of where it was drawn, clear of the lamp.
const shifted = (cells: Dab[]) => cells.map(([x, y, rgb]): Dab => [x + 2, y, rgb]);

// With the desk moved in or gone, the window is narrower too.
const views: Record<RoomName, (cells: Dab[]) => Dab[]> = {
  wide: shifted, full: shifted, cosy: (cells) => narrow(cells, 2), snug: (cells) => narrow(cells, 2), small: (cells) => narrow(cells),
};
type Sky = Parameters<typeof pane>[0];

export function startWindow(scene: Element, roomNow: () => RoomName) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1088, height: 128, className: 'pane' });
  scene.append(canvas);
  return {
    relight(from: Sky, to: Sky, mix: number) {
      const [now, next] = [from, to].map((time) => views[roomNow()](pane(time)));
      // Halfway to or from night the two skies mix to a muddy gray, so lean towards a dusty blue there.
      const dusk = (from === 'night') !== (to === 'night') ? 4 * mix * (1 - mix) * 0.3 : 0;
      paint(canvas, now.map(([x, y, rgb], i): Dab => {
        const mixed = blend(rgb, next[i][2], mix), bright = (mixed[0] + mixed[1] + mixed[2]) / 3;
        return [x + 200, y, blend(mixed, [bright * 0.95, bright * 0.95, bright * 1.2].map((v) => Math.min(255, v)), dusk)];
      }));
    },
  };
}
