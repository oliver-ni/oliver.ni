// One outing of Matic, the robot vacuum: out of the dock, around the floor and back, with a cat riding if she got on.
// All coordinates are in room pixels, measured at the wheels.
import type { PoseName } from '../art/cats.ts';
import { whereaboutsOf } from '../cat/cat.ts';
import { clamp, face, FLOOR_SCALE, FPS, play, setAt, turnBy, turnTo, walk } from '../cat/moves.ts';
import type { Cat } from '../cat/cat.ts';
import type { Plan, Point, Riding } from '../types.ts';

/** Where Matic cleans in one room: its dock, the rows it sweeps, and where the cats wait. */
export type Route = {
  dock: Point; pickup: number; bend?: number; lane: number; front: number; left: number; right?: number;
  lookout: Point; refuge?: Point;
};
/** One outing: who called it, who watches, and whether the caller rides. `demo` skips the walk to their marks. */
export type Trip = { customer: Cat; watcher: Cat; ride: boolean; demo: boolean; start: Point };
/** The robot itself: where it is on its route and how it's being bothered. */
export type Bot = Route & {
  cats: Cat[]; outward: number; end: number; seat: Riding; readonly rider: Cat | null;
  x: number; y: number; view: number; dip: number; travel: number; wobble: number;
  interrupted: boolean; waiting: boolean; swiped: boolean; wobbled: boolean;
  reaction: Plan | null; touching: Cat | null; seatView: number | null;
};

// The ways Matic can point: eighths of a circle, clockwise from screen right.
const RIGHT = 0, TOWARD_US = 2, LEFT = 4, AWAY = 6;

// Speeds, in pixels a second.
const CROSSING_SPEED = 21, SWEEPING_SPEED = 25, DOCKING_SPEED = 13;
/** What the motor gains each tick, in pixels, until it's at full speed. */
const ACCELERATION = 0.16;
/** How far ahead Matic looks for a cat, and how near its path she has to be to stop it. */
const LOOK_AHEAD = 6, CLEARANCE = { across: 22, depth: 8 };

/** How deep the recess below the desk is, how far its sides are set in, and the shortest one worth sweeping. */
const RECESS = { depth: 9, near: 15, far: 11, shortest: 48 };
/** How far past the last row's end Matic goes before it turns the corner. */
const OVERSHOOT = 3;

/** The row of the screen a cat on the lid sits on. */
export const lid = (bot: Bot) => Math.round(bot.y) - 9 + bot.dip;
const pause = function* (ticks: number): Plan {
  for (let i = 0; i < ticks; i++) yield;
};

// Once the path is clear the motor winds back up. A curious cat sometimes
// waits until the very last moment to get out of the way.
function* giveWay(bot: Bot, { watcher }: Trip, cat: Cat): Plan {
  bot.waiting = true;
  cat.stare = 1.2;
  while (cat === watcher && bot.reaction) yield;
  yield* pause(14);
  yield* play(cat, 'sitdown', 14, true);
  const across = cat.y > bot.lane + 4;
  const y = across ? bot.lane : bot.front + 1;
  const { floor } = cat.scene;
  const x = clamp(cat.x + bot.outward * (across ? -17 : 11), floor.left, floor.right);
  const goal: Point = !across && bot.refuge ? bot.refuge : [x, y];
  yield* walk(cat, goal, across ? 'walk' : 'run', true);
  yield* face(cat, bot.x - cat.x, true);
  yield* play(cat, 'sitdown', 10);
  cat.show('sit', 0);
  bot.waiting = false;
}

// Turns on the spot, an eighth at a time: the diagonal drawings are only ever the in-between of a turn.
function* turnOnSpot(bot: Bot, view: number): Plan {
  while (bot.view !== view) {
    bot.view = (bot.view + Math.sign(turnBy(bot.view, view)) + 8) % 8;
    bot.travel += 2;
    if (bot.rider && !bot.wobbled) {
      bot.wobble = 13;
      bot.wobbled = true;
      bot.rider.stare = 1.3;
    }
    yield* pause(3);
  }
}

/** The cat just ahead of Matic, `ahead` pixels along or across the floor, if there is one. */
function catInTheWay(bot: Bot, across: boolean, ahead: number) {
  const [x, y] = across ? [bot.x + ahead, bot.y] : [bot.x, bot.y + ahead];
  return bot.cats.find((cat) => {
    const isNear = Math.abs(cat.x - x) < CLEARANCE.across && Math.abs(cat.y - y) < CLEARANCE.depth;
    const isAhead = (across ? cat.x - bot.x : cat.y - bot.y) * Math.sign(ahead) > 0;
    return !cat.holder && !cat.perch && isNear && isAhead;
  });
}

// Drives to each corner in turn. Every leg runs straight along or straight across the floor, so Matic only ever
// travels right, toward us, left or away; in reverse it backs up without turning. On a trip the cats make way for it.
// Without one it waits for them to move.
function* drive(bot: Bot, trip: Trip | null, corners: Point[], speed: number, reverse = false): Plan {
  for (const [tx, ty] of corners) {
    const across = ty === bot.y;
    const sign = Math.sign(across ? tx - bot.x : ty - bot.y);
    if (!sign) continue;
    const ahead = across ? (sign > 0 ? RIGHT : LEFT) : (sign > 0 ? TOWARD_US : AWAY);
    if (!reverse) yield* turnOnSpot(bot, ahead);
    // A row of floor is further than a column of it, so legs toward us and away take longer per pixel.
    const pixel = across ? 1 : FLOOR_SCALE;
    let motor = 0;
    for (let left = Math.abs(across ? tx - bot.x : ty - bot.y); left > 0;) {
      if (bot.interrupted && bot.rider) yield* dismount(bot, bot.rider);
      const obstacle = catInTheWay(bot, across, Math.min(left, LOOK_AHEAD) * sign);
      if (obstacle) {
        motor = 0;
        if (!trip) {
          yield;
          continue;
        }
        yield* giveWay(bot, trip, obstacle);
      }
      motor = Math.min(motor + ACCELERATION, speed / FPS);
      const step = Math.min(motor / pixel, left);
      left -= step;
      bot.travel += step * pixel;
      if (across) bot.x = tx - left * sign;
      else bot.y = ty - left * sign;
      yield;
    }
  }
}

/** Sends a cat to her mark to sit and wait for Matic. */
function* waitAt(cat: Cat, mark: Point, heading: number): Plan {
  if (cat.pose === 'sit') yield* play(cat, 'sitdown', 10, true);
  yield* walk(cat, mark, 'walk', true, heading);
  yield* play(cat, 'sitdown', 10);
  cat.show('sit', 0);
}

/** The corners of the sweep, from where the cats meet Matic to the floor in front of the dock. */
function sweep({ dock: [home], lane, front, bend, outward, pickup, end }: Bot): Point[] {
  const corners: Point[] = [];
  // Into the recess below the desk and out again. A narrower floor has no room for it.
  if (bend && Math.abs(bend - pickup) > RECESS.shortest) {
    const back = lane - RECESS.depth;
    const near = pickup + RECESS.near * outward;
    const far = bend - RECESS.far * outward;
    corners.push([near, lane], [near, back], [far, back], [far, lane]);
  }
  // Around the outer corner of the table, and back along the front.
  const edge = end + OVERSHOOT * outward;
  corners.push([edge, lane], [edge, front], [home, front]);
  return corners;
}

/** Turns in the open to face us, then backs in between the two charging rails, with a bump as it goes over the lip. */
function* park(bot: Bot, trip: Trip | null): Plan {
  const [home, parked] = bot.dock;
  while (bot.view !== TOWARD_US) {
    bot.view = (bot.view + bot.outward + 8) % 8;
    bot.travel += 2;
    yield* pause(3);
  }
  yield* drive(bot, trip, [[home, parked - 1]], DOCKING_SPEED, true);
  bot.dip = 1;
  yield* pause(2);
  bot.y = parked + 1;
  bot.dip = 0;
  yield* pause(2);
  bot.y = parked;
  yield* pause(9);
}

/** Drives back to the dock from anywhere on the route, by itself. */
export function* goHome(bot: Bot): Plan {
  const { dock: [home], lane, front } = bot;
  // Already in front of the dock, or on the way in or out of it.
  if (bot.x !== home) {
    const row = bot.y <= lane ? lane : front;
    yield* drive(bot, null, [[bot.x, row], [home, row]], SWEEPING_SPEED);
  }
  yield* park(bot, null);
}

export function* clean(bot: Bot, trip: Trip): Plan {
  const { dock: [home], lane, outward, pickup } = bot;
  const { customer, watcher } = trip;
  if (!trip.demo) {
    const towardDock = outward < 0 ? RIGHT : LEFT;
    yield* waitAt(watcher, bot.lookout, towardDock);
    yield* waitAt(customer, trip.start, towardDock);
  }
  yield* pause(10);
  yield* drive(bot, trip, [[home, lane], [pickup, lane]], CROSSING_SPEED);
  if (trip.ride && !bot.interrupted) yield* board(bot, customer);
  yield* drive(bot, trip, sweep(bot), SWEEPING_SPEED);
  yield* park(bot, trip);
  if (bot.rider) yield* dismount(bot, bot.rider);
  yield* pause(6);
}

function* pose(cat: Cat, name: PoseName, frame: number, ticks: number): Plan {
  cat.show(name, frame);
  yield* pause(ticks);
}

/** Walks up to Matic, taps it, hops on and turns round to sit the way it's going. */
function* board(bot: Bot, cat: Cat): Plan {
  const { x, y, outward } = bot;
  const side = outward < 0 ? LEFT : RIGHT;
  yield* play(cat, 'sitdown', 10, true);
  yield* walk(cat, [x-34*outward, y+1], 'walk', true, side);
  yield* walk(cat, [x-23*outward, y+1], 'stalk', true, side);
  yield* play(cat, 'sniff', 7);
  yield* walk(cat, [x-15*outward, y-3], 'walk', true, side);
  yield* play(cat, 'sitdown', 11);
  bot.touching = cat;
  yield* pose(cat, 'bat', 1, 10);
  yield* pose(cat, 'bat', 0, 3);
  bot.touching = null;
  yield* play(cat, 'sitdown', 12, true);
  yield* walk(cat, [x-10*outward, y+3], 'walk', true, AWAY);
  if (bot.interrupted) {
    yield* turnTo(cat, AWAY, side, true);
    return;
  }
  cat.act.reserved = ['matic'];
  whereaboutsOf(cat).leap(null);
  whereaboutsOf(cat).takeOff(cat.y);
  cat.snapTo(outward);
  yield* pose(cat, 'hopAway', 1, 3);
  yield* pose(cat, 'hopAway', 2, 2);
  for (const [dx, dy] of [[9,1], [6,-2], [3,-5]]) {
    setAt(cat, x-dx*outward, y+dy);
    yield* pose(cat, 'hopAway', 3, 1);
  }
  bot.touching = cat;
  setAt(cat, x, lid(bot)+5);
  yield* pose(cat, 'hopAway', 4, 1);
  bot.dip = 1;
  setAt(cat, cat.x, lid(bot));
  whereaboutsOf(cat).takeOff(undefined);
  yield* pose(cat, 'hopAway', 5, 2);
  bot.dip = 0;
  setAt(cat, cat.x, lid(bot));
  yield* pose(cat, 'hopAway', 6, 1);
  yield* pose(cat, 'hopAway', 7, 1);
  yield* play(cat, 'sitBack', 16);
  whereaboutsOf(cat).carriedBy(bot.seat);
  bot.touching = null;
  for (const view of [AWAY, AWAY + outward, side]) {
    bot.seatView = view;
    yield* pause(3);
  }
  bot.seatView = null;
}

/** Turns to face us and hops down in front, then walks clear. */
function* dismount(bot: Bot, cat: Cat): Plan {
  while ((bot.seatView ?? bot.view) !== TOWARD_US) {
    const from = bot.seatView ?? bot.view;
    bot.seatView = (from + Math.sign(turnBy(from, TOWARD_US)) + 8) % 8;
    yield* pause(2);
  }
  bot.seatView = null;
  whereaboutsOf(cat).setDown();
  bot.touching = cat;
  const { floor } = cat.scene;
  const direction = bot.x > (floor.left + floor.right)/2 ? -1 : 1;
  const x = clamp(Math.round(bot.x) + direction*15, floor.left, floor.right);
  const y = Math.min(floor.bottom, Math.round(bot.y) + 12);
  const sy = lid(bot);
  whereaboutsOf(cat).takeOff(y);
  cat.snapTo(direction);
  yield* pose(cat, 'hopToward', 0, 2);
  yield* pose(cat, 'hopToward', 1, 4);
  setAt(cat, cat.x, sy+5);
  yield* pose(cat, 'hopToward', 2, 2);
  for (const t of [0.35, 0.62, 0.84]) {
    setAt(cat, bot.x + (x-bot.x)*t, sy+5 + (y-sy-5)*t);
    yield* pose(cat, 'hopToward', 3, 1);
  }
  setAt(cat, x, y);
  yield* pose(cat, 'hopToward', 4, 2);
  yield* pose(cat, 'hopToward', 5, 1);
  yield* pose(cat, 'hopToward', 6, 1);
  cat.act.reserved = [];
  whereaboutsOf(cat).land();
  bot.touching = null;
  yield* turnTo(cat, TOWARD_US, direction > 0 ? RIGHT : LEFT, true);
  yield* walk(cat, [clamp(x+direction*35, floor.left, floor.right), floor.bottom-2], 'walk', true);
}
