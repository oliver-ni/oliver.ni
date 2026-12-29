// What a visitor can do with a mouse, finger or keyboard: pet a cat, poke the octopus and light the dance pad.
import { CENTRE, HEIGHT } from './art/cats.ts';
import { plushFrames } from './art/octopus.ts';
import { sharedNest, squashOf } from './cat/furniture.ts';
import { drawing } from './cat/moves.ts';
import { seatedOn } from './matic/state.ts';
import { EDGE, MARGIN } from './picture.ts';
import { panelAt } from './room/overlays.ts';
import type { Stage } from './stage.ts';
import type { Cat } from './cat/cat.ts';
import type { Point, Presses } from './types.ts';

// Keys laid out like the panels: QESZC for the left pad, and IPL,/ or the number pad for the right.
const KEYS: Record<string, Point> = {
  KeyQ: [17, 101], KeyE: [41, 101], KeyS: [29, 107], KeyZ: [16, 113], KeyC: [41, 113],
  KeyI: [52, 101], KeyP: [76, 101], KeyL: [64, 107], Comma: [52, 113], Slash: [77, 113],
  Numpad7: [52, 101], Numpad9: [76, 101], Numpad5: [64, 107], Numpad1: [52, 113], Numpad3: [77, 113],
};
const TYPING = 'input, textarea, select, [contenteditable]';
// How long after a panel is let go a still page is redrawn without it.
const REDRAW_MS = 150;

/** Listens to the visitor. `pressed` is called on a still page when the pad is pressed, and that long after it's let go. */
export function watchVisitor(canvas: HTMLCanvasElement, stage: Stage, pressed: () => void) {
  const { still } = stage;
  const scene = canvas.parentElement!;
  // Wide windows take clicks on a layer over the canvas, so the board above it stays clickable.
  const surfaces = [canvas, scene.querySelector<HTMLElement>('#touch')!];
  // A panel stays lit while a mouse or finger is held on it, even if it slides over from the next one.
  const touches = new Map<number, Point>();
  const heldKeys = new Set<string>();
  // Presses since they were last read, so that a tap shorter than a tick still lights its panel.
  let tapped: Point[] = [];
  const padKey = (key: string): Point => [KEYS[key][0] + stage.show.home.room.tvIn, KEYS[key][1]];
  // The cat or octopus the press landed on, until the click that follows it.
  let picked: Cat | 'octopus' | null | undefined = null;

  const onPad = (x: number, y: number) => !!panelAt(x - stage.show.home.room.tvIn, y);
  const later = () => setTimeout(pressed, REDRAW_MS);

  function spotAt(event: MouseEvent): Point {
    const box = canvas.getBoundingClientRect();
    return [
      Math.floor((event.clientX - box.left) * canvas.width / box.width) - MARGIN - EDGE,
      Math.floor((event.clientY - box.top) * canvas.height / box.height),
    ];
  }

  // Small screens get some slack around a cat.
  const slack = () => Math.round(5 * canvas.width / canvas.getBoundingClientRect().width);

  function cuddlerAt([px, py]: Point) {
    const { cats } = stage.show;
    const [left, top] = [stage.show.home.places.top.at[0] - CENTRE, stage.show.home.places.top.at[1] - (HEIGHT - 1)];
    const reach = slack();
    // Whoever is closest, since the slack around one cat reaches the other.
    const [distance, coat] = sharedNest(cats)!.cells
      .map(([x, y, , coat]): [number, unknown] => [Math.max(Math.abs(left + x - px), Math.abs(top + y - py)), coat])
      .reduce((a, b) => b[0] < a[0] ? b : a);
    return distance <= reach ? cats.find((cat: Cat) => cat.coat === coat) : undefined;
  }

  function covers(cat: Cat, [px, py]: Point, reach: number) {
    const [left, top] = [Math.round(cat.x), Math.round(cat.y) - (HEIGHT - 1)];
    const cells = seatedOn(stage.show.roomState.matic, cat) ?? drawing(cat);
    return cells.some(([x, y]: Point) =>
      Math.abs(left + (x - CENTRE) * cat.facing - px) <= reach && Math.abs(top + y - py) <= reach);
  }

  // The cat drawn at a spot, nearest first, or the octopus while it's sat on.
  function catAt(spot: Point): Cat | 'octopus' | undefined {
    const { cats, roomState } = stage.show;
    if (roomState.octopus.kind === 'swallowing') return;
    const squash = squashOf(cats);
    if (squash && plushFrames.get(squash)!.mask.has(`${spot[0]},${spot[1]}`)) return 'octopus';
    if (sharedNest(cats)?.cells) return cuddlerAt(spot);
    const reach = slack();
    return cats.toSorted((a, b) => b.y - a.y)
      .find((cat: Cat) => !cat.tossed && cat.perch !== 'drum' && covers(cat, spot, reach));
  }

  function touch(event: PointerEvent) {
    if (picked || event.button || !onPad(...spotAt(event))) return;
    touches.set(event.pointerId, spotAt(event));
    tapped.push(spotAt(event));
    if (still.matches) pressed();
  }

  function hover(surface: HTMLElement, event: PointerEvent) {
    const [x, y] = spotAt(event);
    surface.style.cursor = panelAt(x - stage.show.home.room.tvIn, y) || (!still.matches && catAt([x, y])) ? 'pointer' : '';
  }

  function keyDown(event: KeyboardEvent) {
    const modified = event.ctrlKey || event.metaKey || event.altKey;
    if (!KEYS[event.code] || modified || (event.target as Element).closest?.(TYPING)) return;
    // Firefox opens its find bar on a slash.
    if (event.code === 'Slash' && !event.shiftKey) event.preventDefault();
    heldKeys.add(event.code);
    if (still.matches) pressed();
  }

  // Cats are drawn over the lamp, octopus and monitor, so they get the click first.
  scene.addEventListener('pointerdown', (event) => {
    picked = event.button || still.matches ? null : catAt(spotAt(event));
  }, true);
  scene.addEventListener('click', (event) => {
    if (!picked || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
    if (picked === 'octopus') stage.show.gulp();
    else stage.show.pet(picked);
    picked = null;
  }, true);
  for (const surface of surfaces) {
    surface.addEventListener('pointerdown', touch);
    // Otherwise dragging across the pad would select the text around it.
    surface.addEventListener('mousedown', (event) => { if (touches.size) event.preventDefault(); });
    surface.addEventListener('pointermove', (event) => hover(surface, event));
  }
  addEventListener('pointermove', (event) => {
    if (touches.has(event.pointerId)) touches.set(event.pointerId, spotAt(event));
  });
  for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (event) => {
    if (touches.delete(event.pointerId) && still.matches) later();
  });
  addEventListener('keydown', keyDown);
  addEventListener('keyup', (event) => {
    if (heldKeys.delete(event.code) && still.matches) later();
  });
  addEventListener('blur', () => { heldKeys.clear(); touches.clear(); });

  /** What the visitor has done to the pad since this was last asked. */
  return (): Presses => {
    const presses = { held: [...touches.values(), ...[...heldKeys].map(padKey)], tapped };
    tapped = [];
    return presses;
  };
}
