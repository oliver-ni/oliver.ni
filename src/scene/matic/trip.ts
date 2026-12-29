// A floor appliance. The scene supplies a parking point and the clear cleaning
// lanes. All coordinates are in room pixels, measured at the wheels.
import type { PoseName } from '../art/cats.ts';
import { changesOf } from '../cat/body.ts';
import { clamp, face, FLOOR_SCALE, FPS, play, setAt, turnBy, turnTo, walk } from '../cat/moves.ts';
import type { Cat, Plan, Point, Riding } from '../types.ts';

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

// Drives to each corner in turn. Every leg runs straight along or straight across the floor, so Matic only ever
// travels right, toward us, left or away; in reverse it backs up without turning.
function* drive(bot: Bot, trip: Trip, corners: Point[], speed: number, reverse = false): Plan {
  for (const [tx, ty] of corners) {
    const across = ty === bot.y;
    const sign = Math.sign(across ? tx - bot.x : ty - bot.y);
    if (!sign) continue;
    if (!reverse) yield* turnOnSpot(bot, across ? (sign > 0 ? 0 : 4) : (sign > 0 ? 2 : 6));
    // A row of floor is further than a column of it, so legs toward us and away take longer per pixel.
    const pixel = across ? 1 : FLOOR_SCALE;
    let motor = 0;
    for (let left = Math.abs(across ? tx - bot.x : ty - bot.y); left > 0;) {
      if (bot.interrupted && bot.rider) yield* dismount(bot, bot.rider);
      // What's a few pixels ahead on this leg.
      const ahead = Math.min(left, 6) * sign;
      const [ax, ay] = across ? [bot.x + ahead, bot.y] : [bot.x, bot.y + ahead];
      const obstacle = bot.cats.find((cat: Cat) => cat !== bot.rider &&
        Math.abs(cat.x - ax) < 22 && Math.abs(cat.y - ay) < 8 &&
        (across ? (cat.x - bot.x) * sign : (cat.y - bot.y) * sign) > 0);
      if (obstacle) {
        yield* giveWay(bot, trip, obstacle);
        motor = 0;
      }
      motor = Math.min(motor + 0.16, speed / FPS);
      const step = Math.min(motor / pixel, left);
      left -= step;
      bot.travel += step * pixel;
      if (across) bot.x = tx - left * sign;
      else bot.y = ty - left * sign;
      yield;
    }
  }
}

export function* clean(bot: Bot, trip: Trip): Plan {
  const [home, park] = bot.dock;
  const { lane, front, bend, outward, pickup, end } = bot;
  const towardDock = outward < 0 ? 0 : 4;
  const { customer, watcher } = trip;
  if (!trip.demo) {
    if (watcher.pose === 'sit') yield* play(watcher, 'sitdown', 10, true);
    yield* walk(watcher, bot.lookout, 'walk', true, towardDock);
    yield* play(watcher, 'sitdown', 10);
    watcher.show('sit', 0);
    if (customer.pose === 'sit') yield* play(customer, 'sitdown', 10, true);
    yield* walk(customer, trip.start, 'walk', true, towardDock);
    yield* play(customer, 'sitdown', 10);
    customer.show('sit', 0);
  }
  yield* pause(10);
  yield* drive(bot, trip, [[home, lane], [pickup, lane]], 21);
  if (trip.ride && !bot.interrupted) yield* board(bot, customer);

  // Sweep the recess below the desk, then go around the outer corner
  // of the table. On a narrower floor the two parallel passes suffice.
  const rows: Point[] = [];
  if (bend && Math.abs(bend - pickup) > 48) {
    const back = lane - 9;
    const [into, out] = [pickup + 15*outward, bend - 11*outward];
    rows.push([into, lane], [into, back], [out, back], [out, lane]);
  }
  const edge = end + 3*outward;
  rows.push([edge, lane], [edge, front], [home, front]);
  yield* drive(bot, trip, rows, 25);
  // Spin in the open, then reverse between the two charging rails.
  while (bot.view !== 2) {
    bot.view = (bot.view + outward + 8) % 8;
    bot.travel += 2;
    yield* pause(3);
  }
  yield* drive(bot, trip, [[home, park-1]], 13, true);
  bot.dip = 1;
  yield* pause(2);
  bot.y = park + 1;
  bot.dip = 0;
  yield* pause(2);
  bot.y = park;
  yield* pause(9);
  if (bot.rider) yield* dismount(bot, bot.rider);
  yield* pause(6);
}

function* pose(cat: Cat, name: PoseName, frame: number, ticks: number): Plan {
  cat.show(name, frame);
  yield* pause(ticks);
}

function* board(bot: Bot, cat: Cat): Plan {
  const { x, y, outward } = bot;
  const side = outward < 0 ? 4 : 0;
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
  yield* walk(cat, [x-10*outward, y+3], 'walk', true, 6);
  if (bot.interrupted) {
    yield* turnTo(cat, 6, side, true);
    return;
  }
  cat.act.reserved = ['matic'];
  changesOf(cat).leap(null);
  changesOf(cat).takeOff(cat.y);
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
  changesOf(cat).takeOff(undefined);
  yield* pose(cat, 'hopAway', 5, 2);
  bot.dip = 0;
  setAt(cat, cat.x, lid(bot));
  yield* pose(cat, 'hopAway', 6, 1);
  yield* pose(cat, 'hopAway', 7, 1);
  yield* play(cat, 'sitBack', 16);
  changesOf(cat).carriedBy(bot.seat);
  bot.touching = null;
  for (const view of [6, 6+outward, side]) {
    bot.seatView = view;
    yield* pause(3);
  }
  bot.seatView = null;
}

function* dismount(bot: Bot, cat: Cat): Plan {
  while ((bot.seatView ?? bot.view) !== 2) {
    const from = bot.seatView ?? bot.view;
    bot.seatView = (from + Math.sign(turnBy(from, 2)) + 8) % 8;
    yield* pause(2);
  }
  bot.seatView = null;
  changesOf(cat).setDown();
  bot.touching = cat;
  const { floor } = cat.scene;
  const direction = bot.x > (floor.left + floor.right)/2 ? -1 : 1;
  const x = clamp(Math.round(bot.x) + direction*15, floor.left, floor.right);
  const y = Math.min(floor.bottom, Math.round(bot.y) + 12);
  const sy = lid(bot);
  changesOf(cat).takeOff(y);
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
  changesOf(cat).land();
  bot.touching = null;
  yield* turnTo(cat, 2, direction > 0 ? 0 : 4, true);
  yield* walk(cat, [clamp(x+direction*35, floor.left, floor.right), floor.bottom-2], 'walk', true);
}
