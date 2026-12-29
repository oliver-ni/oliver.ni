// Where Matic is and who is on it, and how that is drawn.
import { pixels, stamp, station } from '../art/matic.ts';
import type { Facing } from '../art/matic.ts';
import { seatedCells } from '../art/rider.ts';
import { depthOf } from '../cat/moves.ts';
import type { Cat } from '../cat/cat.ts';
import type { Point, Rgb } from '../types.ts';

/** Where Matic is while it's out: at the wheels, in room pixels. `turning` is the eighth-turn drawn on the way to the next facing. */
export type Out = {
  x: number; y: number; facing: Facing;
  /** An eighth of a turn past `facing`, on the way to the next one. */
  turning: boolean;
  /** How far the lid is pressed down, and how far the wheels have rolled. */
  dip: number; travel: number;
  /** A cat climbing on or off, who's drawn at Matic's depth. */
  touching: Cat | null;
};
/**
 * What Matic is up to. Docked, it stands at the room's dock and has no position of its own. Who's riding is read from
 * the seat that carries her, so the two can't disagree.
 */
export type MaticState =
  | Readonly<{ kind: 'docked' }>
  | Readonly<{ kind: 'cleaning' } & Out>
  | Readonly<{ kind: 'carrying'; rider: Cat; seatView: number; wobble: number } & Out>;

const whereabouts = (state: MaticState, [x, y]: Point): Out =>
  state.kind === 'docked' ? { x, y, facing: 'toward', turning: false, dip: 0, travel: 0, touching: null } : state;

/** The depth a cat is drawn at: Matic's while she's on it or climbing on, her own otherwise. */
export const depthBy = (state: MaticState, cat: Cat) =>
  state.kind !== 'docked' && (cat === state.touching || (state.kind === 'carrying' && cat === state.rider)) ? state.y : depthOf(cat);
export const inFrontOf = (state: MaticState, dock: Point, cat: Cat) => depthBy(state, cat) >= whereabouts(state, dock).y;

const LEANS = [0, 0, 1, 1, 1, 0, -1, -1, -2, -2, -2, -1, 0];
/** How the rider is drawn, sat on the lid; null for any other cat. */
export const seatedOn = (state: MaticState, cat: Cat) =>
  state.kind === 'carrying' && state.rider === cat ? seatedCells(cat, state.seatView, LEANS[state.wobble]) : null;

/** The row of the nearest furniture drawn over a dot of the room. */
type Near = (x: number, y: number) => number;
// The dock and the appliance are separate depth layers. A cat on the lid
// shares the appliance's motion, even when the viewer sees her from behind.
type Dab = (x: number, y: number, rgb: Rgb) => void;
type Shade = (x: number, y: number, depth: number) => void;

/** Draws the dock, and Matic wherever its state says it is. */
export function paintMatic(state: MaticState, dock: Point, near: Near, dab: Dab, shade: Shade) {
  const [home, park] = dock;
  const bot = whereabouts(state, dock);
  function layer(x: number, y: number, row: number) {
    return (dx: number, dy: number, rgb: Rgb) => {
      if (near(x+dx, y+dy) <= row) dab(x+dx, y+dy, rgb);
    };
  }
  stamp(layer(home, park-7, park-7), station, -5, -7);
  const x = Math.round(bot.x), y = Math.round(bot.y);
  for (let j = 0; j < 3; j++) {
    for (let i = -8 + j; i <= 8 - j; i++) {
      if (near(x+i, y+j) <= y) shade(x+i, y+j, 80 - j*20);
    }
  }
  const put = layer(x, y, y);
  for (const [dx, dy, rgb] of pixels(bot, state.kind !== 'docked')) put(dx, dy, rgb);
}
