// How a cat moves: walking, jumping, turning and sitting, on any floor and between any places. Nothing here knows about
// a particular room. Each cat carries her own `scene`:
//   floor    left, right, top and bottom of where she can walk.
//   places   spots off the floor. `at` is where a cat there is drawn, `depth` the row of floor underneath, so she's
//            `depth - at[1]` pixels up. `foot` is where to jump from, or `from` the place to go through first.
//            Optional: `faces`, which way she ends up. `through`, whether she can pass without stopping. `rebound`,
//            whether she can spring off it backwards. `clear` and `stride`, how far to keep from things in front of it.
//            `approach` and `hop`, her own way there.
//   blocked  optional, says whether the other cat is in the way of a route.
//   detour   optional, moves the row she's walking to around something.
import { anchors, CENTRE, coats, HEIGHT, plantStep, posesFor, wideFor } from '../art/cats.ts';
import type { Cell, PoseName } from '../art/cats.ts';
import { whereaboutsOf } from './cat.ts';
import { facingOf, gaitPose, views } from './stance.ts';
import type { Cat } from './cat.ts';
import type { Gait, Over, Plan, Point, Spot, SpotName, Spots } from '../types.ts';

export const FPS = 24;

export const between = (a: number, b: number) => a + Math.random() * (b - a);

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The spot of that name. Routes only ever name spots the scene has. */
const spotOf = (places: Spots, name: SpotName): Spot => places[name]!;

// Fast at first, then settling.
export const eased = (u: number) => 1 - (1 - u) ** 3;

// Each step of a plan lasts until its generator returns; it is resumed with the seconds since the last frame.
export function* hold(cat: Cat, pose: PoseName, seconds: number, rate = 1): Plan {
  cat.show(pose);
  const { length } = posesFor(cat.coat)[pose];
  for (let t = 0; t < seconds && !(cat.act.calm && cat.wanted); t += yield) cat.show(cat.pose, Math.floor(t * rate) % length);
}

// Runs through a pose once, forwards or backwards.
export function* play(cat: Cat, pose: PoseName, rate: number, backwards = false): Plan {
  cat.show(pose);
  const { length } = posesFor(cat.coat)[pose];
  for (let t = 0; t < length / rate; t += yield) {
    const n = Math.min(length - 1, Math.floor(t * rate));
    cat.show(cat.pose, backwards ? length - 1 - n : n);
  }
}

// Now and then something catches its eye, and its eyes go wide for a moment. `wide` is how often.
export function startle(cat: Cat, seconds: number, likelier = 1) {
  if (Math.random() < cat.nature.wide * likelier) cat.stare = seconds;
}

// Sits until the time is up, `done` says so or, on the floor, the other cat wants something.
export function* sit(cat: Cat, seconds: number, done?: () => boolean): Plan {
  yield* play(cat, 'sitdown', 8);
  yield* seated(cat, seconds, done);
  yield* play(cat, 'sitdown', 8, true);
}

export function* seated(cat: Cat, seconds: number, done = () => false): Plan {
  cat.act.calm = !cat.perch;
  for (let end = seconds; end > 0 && !cat.wanted && !done(); ) {
    const calm = between(1, 3);
    startle(cat, calm);
    yield* hold(cat, 'sit', calm, 0);
    if (Math.random() < 0.5) yield* hold(cat, 'blink', 0.2);
    else yield* play(cat, 'sit', 5);
    end -= calm;
  }
  cat.act.calm = false;
}

export function* groom(cat: Cat, seconds: number): Plan {
  yield* play(cat, 'sitdown', 8);
  cat.act.calm = !cat.perch;
  const steps = function* (...frames: number[][]): Plan {
    for (const [frame, time] of frames) {
      cat.show('groom', frame);
      for (let t = 0; t < time; ) {
        const dt = yield;
        t += dt;
        seconds -= dt;
      }
    }
  };
  yield* steps([1, 0.15]);
  // A few licks, then the damp paw goes over the ear.
  while (seconds > 0) {
    for (let licks = 3 + Math.floor(Math.random() * 3); licks > 0; licks--) yield* steps([2, 0.12], [3, 0.16], [4, 0.2]);
    if (seconds > 0) for (let wipes = 2; wipes > 0; wipes--) yield* steps([5, 0.16], [6, 0.2], [7, 0.16]);
  }
  yield* steps([1, 0.15]);
  cat.act.calm = false;
  yield* play(cat, 'sitdown', 8, true);
}

export function* face(cat: Cat, dx: number, hurried = false, dy = 0): Plan {
  if (Math.abs(dx) < 2 || Math.sign(dx) === cat.facing) return;
  // The turn is drawn from facing right to facing left.
  const facing = Math.sign(dx);
  const backwards = cat.facing < 0;
  // Stop for a moment first, unless it's in a hurry.
  if (!hurried) yield* hold(cat, 'stand', between(0.2, 0.45));
  cat.snapTo(1);
  // Show her back if the next steps lead deeper into the room.
  yield* pivot(cat, dy < -2 ? 'turnBack' : 'turnFront', backwards, hurried);
  cat.snapTo(facing);
  cat.show('stand', 0);
}

// Planted paws move back `stride` pixels per frame, so the body has to move forward by the same amount, and only
// when the frame changes. Moving it in between would drag the paws along the floor. `rate` is in frames per second.
// `turn` is the most she turns per drawing, in radians.
type Pace = { stride: number; rate: number; slowest: number; turn: number };
export const GAITS: Record<Gait, Pace> = {
  walk: { stride: 2, rate: 11, slowest: 0.45, turn: 0.2 },
  run: { stride: 6, rate: 15, slowest: 0.8, turn: 0.65 },
  stalk: { stride: 1, rate: 10, slowest: 0.7, turn: 0.15 },
};

// How far apart on the floor the cats have to be for one to look like it's behind the other.
const DEPTH = 9;

// Whether the other cat is standing where this one would be.
export const inside = ({ other }: Cat, [x, y]: Point) =>
  !!other && !other.perch && Math.abs(other.x - x) < 28 && Math.abs(other.y - y) < DEPTH - 2;

export const floored = (cat: Cat) => !cat.perch && !cat.claims.length;

// Moves a cat within the place she's in.
export const setAt = (cat: Cat, x: number, y: number) => cat.moveTo(x, y);

export const depthOf = (cat: Cat) => cat.at.depth;

export const AIRBORNE: Record<string, number[]> = { pounce: [2, 3], leap: [3, 4], drop: [2, 3] };

export const DEPTH_JUMPS = ['jumpAway', 'jumpToward', 'hopAway', 'hopToward'];

export function currentStep(cat: Cat) {
  if (!cat.step || !walking(cat.pose)) return null;
  const cells = posesFor(cat.coat)[cat.pose][cat.frame];
  return cat.step.cells === cells ? cat.step : null;
}

export function drawing(cat: Cat) {
  const step = currentStep(cat);
  if (step) return cat.stare > 0 && cat.coat === coats.gray ? step.wide : step.normal;
  return (cat.stare > 0 ? wideFor : posesFor)(cat.coat)[cat.pose][cat.frame];
}

export function soles(cat: Cat) {
  if (cat.perch || cat.tossed || AIRBORNE[cat.pose]?.includes(cat.frame)) return [];
  const step = currentStep(cat);
  if (step) return step.feet.filter(Boolean).flatMap((paw) => paw ? [[paw[0] - 1, paw[1]], paw, [paw[0] + 1, paw[1]]] : []);
  if (!floored(cat)) return [];
  const lowest = drawing(cat).filter(([, y]: Cell) => y === HEIGHT - 1);
  return lowest.map(([x]: Cell) => [Math.round(cat.x) + (x - CENTRE) * cat.facing, Math.round(cat.y)]);
}

// Clockwise from screen right. A diagonal covers three columns for two
// rows of floor. Keep five degrees of slack at each sector boundary.
export const FLOOR_SCALE = 1.5;

export const sideOf = (facing: number) => facing > 0 ? 0 : 4;

export const turnBy = (from: number, to: number) => (to - from + 12) % 8 - 4;

export function heading(dx: number, dy: number, last: number|null) {
  const angle = Math.atan2(dy * FLOOR_SCALE, dx) * 4 / Math.PI;
  if (last != null && Math.abs(turnBy(last, angle)) < 0.5 + 5 / 45) return last;
  return (Math.round(angle) + 8) % 8;
}

// All eight stationary views use the same ground mark (cat.x, cat.y).
// The straight-on contacts are also the last drawings of the depth jumps.
const HEADINGS = [0, 3, 5, 7, 10, 13, 15, 17];

function standAt(cat: Cat, view: number) {
  if (views[view]) return cat.pivotTo(HEADINGS[view]);
  cat.snapTo(view === 0 ? 1 : -1);
  cat.show('stand', 0);
}

function contactView(cat: Cat) {
  const { pose, frame, facing } = cat;
  if (pose === 'turnFront' || pose === 'turnBack') {
    const toward = Math.round((facing > 0 ? frame : 10 - frame) * 0.4);
    return pose === 'turnFront' ? toward : (8 - toward) % 8;
  }
  if (DEPTH_JUMPS.includes(pose) && frame === anchors[pose].length - 1) return pose.endsWith('Away') ? 6 : 2;
  return sideOf(facing);
}

export function* turnTo(cat: Cat, from: number, to: number, fast: boolean): Plan {
  let delta = turnBy(from, to);
  if (delta === -4 && from === 0) delta = 4;
  while (delta) {
    from = (from + Math.sign(delta) + 8) % 8;
    delta -= Math.sign(delta);
    standAt(cat, from);
    for (let t = 0; t < (fast ? 1 : 2) / FPS; t += yield);
  }
}

export const walking = (pose: PoseName) => pose === 'stalk' || pose.startsWith('walk') || pose.startsWith('run');

export const upright = (pose: PoseName) => pose === 'stand' || walking(pose);

// Aim past a cat crossing our path. Steer towards a point just short
// of her, then recover the original line once the two have passed.
export function course(cat: Cat, gx: number, gy: number, precise: boolean) {
  const { other, scene: { floor, detour } } = cat;
  const dx = gx - cat.x;
  const ahead = other ? (other.x - cat.x) * Math.sign(dx) : 0;
  const passing = other && Math.abs(dx) >= 0.01 && !other.perch && ahead > -30 && ahead < 60 && Math.abs(dx) > ahead - 26;
  if (passing && !(precise && Math.abs(dx) < 30)) {
    const far = other.y - DEPTH >= floor.top, close = other.y + DEPTH <= floor.bottom;
    const behind = !walking(other.pose) && far !== close ? far :
      other.y === cat.y ? dx > 0 : cat.y < other.y;
    const lane = clamp(other.y + (behind ? -DEPTH : DEPTH), floor.top, floor.bottom);
    gy = Math.abs(other.y - cat.y) < DEPTH ? lane : cat.y;
    gx = cat.x + Math.sign(dx) * Math.min(Math.abs(dx), Math.max(10, ahead - 24));
  }
  if (detour) gy = detour(cat, dx, gy);
  return [gx - cat.x, gy - cat.y];
}

// Follow a fixed spot or a moving target. She steers a little on every step, so she rounds a corner without stopping, and
// shows whichever view is closest to the way she's going. The drawing leans to make up the difference.
// Supply an exit view to line up another move (6 away, 2 toward), or `onward` to run straight into the next walk.
/** Somewhere to walk to: a point, or a function that says where it is now. */
export type Goal = Point | (() => Point);
export function* walk(cat: Cat, goal: Goal, gait: Gait = 'walk', precise = false, exitView?: number, onward = false): Plan {
  const side = sideOf(cat.facing);
  const view = yield* strideTo(cat, goal, gait, precise, contactView(cat));
  if (onward && cat.step) return;
  const exit = exitView ?? (view === 2 || view === 6 ? side : sideOf(facingOf(view)));
  cat.halt();
  if (exit !== view) yield* turnTo(cat, view, exit, gait === 'run');
  else if (walking(cat.pose)) {
    standAt(cat, exit);
    for (let t = 0; t < 1 / FPS; t += yield);
  }
}

// Bearings are angles on the floor, clockwise from screen right.
const bearingOf = (dx: number, dy: number) => Math.atan2(dy * FLOOR_SCALE, dx);
const wrap = (angle: number) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

// How many rows down the drawing goes per column, so her body lies along the way she's going. Each view is drawn for one
// slope, and leans as far as the edge of the next view's.
function leanOf(bearing: number, view: number) {
  if (view === 2 || view === 6) return 0;
  const slope = (angle: number) => Math.tan(angle) / FLOOR_SCALE;
  const drawn = view * Math.PI / 4;
  const off = clamp(wrap(bearing - drawn), -Math.PI / 6, Math.PI / 6);
  return clamp(slope(drawn + off) - slope(drawn), -0.35, 0.35);
}

function* strideTo(cat: Cat, goal: Goal, gait: Gait, precise: boolean, view: number): Plan<number> {
  const { stride, rate, slowest, turn } = GAITS[gait];
  const { floor } = cat.scene;
  const fast = gait === 'run';
  const tracking = typeof goal === 'function';
  const aim = tracking ? goal : () => goal;
  const initialSide = Math.sign(aim()[0] - cat.x) || cat.facing;
  const moving = cat.bearing != null;
  let bearing = cat.bearing, previous = moving ? cat.step : null;
  let phase = 0, wait = 0, travelled = 0, direct = 0;
  for (let n = 0; ; n++) {
    const [gx, gy] = cat.act.going = aim();
    const left = Math.hypot(gx - cat.x, (gy - cat.y) * FLOOR_SCALE);
    if (left < (precise ? 0.01 : stride / 2)) break;
    // Don't keep following a fleeing target after it has turned back.
    if (tracking && ((gx - cat.x) * initialSide < -1 || n > 2 * (floor.right - floor.left))) break;
    const [dx, dy] = course(cat, gx, gy, precise);
    const distance = Math.hypot(dx, dy * FLOOR_SCALE);
    if (distance < 0.01) break;
    const wanted = bearingOf(dx, dy);
    if (!n) direct = left;
    if (bearing == null) {
      // From a standstill, turn on the spot until she's roughly facing the right way.
      const first = heading(dx, dy, view);
      const off = turnBy(view, first);
      const start = Math.abs(off) > 1 ? (first - Math.sign(off) + 8) % 8 : view;
      if (start !== view) yield* turnTo(cat, view, start, fast);
      view = start;
      bearing = view * Math.PI / 4 + clamp(wrap(wanted - view * Math.PI / 4), -Math.PI / 6, Math.PI / 6);
    }
    const suffixed = Math.abs(Math.sin(bearing));
    // Turn tighter close to the goal, and give up on curves if she's gone well out of her way, so she can't circle it.
    const sharpest = travelled > direct * 1.05 + 10 ? Math.PI : Math.max(turn, 2 * stride / distance);
    const swing = wrap(wanted - bearing);
    bearing += distance < stride * 2 ? swing : clamp(swing, -sharpest, sharpest);
    const next = heading(Math.cos(bearing), Math.sin(bearing) / FLOOR_SCALE, view);
    if (next !== view) previous = null;
    view = next;
    const pose = gaitPose(gait, view);
    const drawings = posesFor(cat.coat)[pose];
    // Start the run on the hind contact, past the tucked suspension. Changing view keeps her place in the cycle.
    if (!n) {
      const carriesOn = moving && walking(cat.pose);
      phase = carriesOn ? (cat.frame + 1) / posesFor(cat.coat)[cat.pose].length : (fast ? 1 : 0) / drawings.length;
    }
    const i = Math.round(phase * drawings.length) % drawings.length;
    phase = (i + 1) / drawings.length;
    const facing = facingOf(view);
    const pace = moving ? 1 : clamp(Math.min(slowest + (n + 1) / 8, slowest + left / 16), slowest, 1);
    const projected = view % 2 ? Math.hypot(1.5, FLOOR_SCALE) : FLOOR_SCALE;
    const length = views[view] ? projected * (fast ? 2 : 1) : stride;
    // Avoid spending a full beat on a fractional last pixel.
    const step = distance < length * 1.25 ? distance : length;
    travelled += step;
    if (step === distance) setAt(cat, cat.x + dx, cat.y + dy);
    else {
      const x = cat.x + Math.cos(bearing) * step;
      const y = cat.y + Math.sin(bearing) * step / FLOOR_SCALE;
      // Kept on the floor, unless she starts or ends off it.
      setAt(cat,
        clamp(x, Math.min(cat.x, gx, floor.left), Math.max(cat.x, gx, floor.right)),
        clamp(y, Math.min(cat.y, gy, floor.top), Math.max(cat.y, gy, floor.bottom)));
    }
    const lean = leanOf(bearing, view) * facing;
    previous = { ...plantStep(drawings[i], Math.round(cat.x), Math.round(cat.y), facing, previous, lean), view };
    cat.stride(gait, view, i, bearing, previous);
    // The views cover different amounts of floor per drawing. Run through the shorter ones faster, so she doesn't
    // slow down in the middle of a curve.
    const even = fast ? stride / length * (1 - 0.25 * suffixed) : 1;
    for (wait += 1 / (rate * pace * even); wait > 1e-8;) wait -= yield;
  }
  cat.act.going = null;
  return view;
}

// Each jump is a wind-up on the hind paws, an arc through the air, and a landing on the front paws.
// Steps are [pose, frame, seconds]. In the air, frames change at a share of the flight instead.
type Step = [pose: PoseName, frame: number, seconds: number];
type Steps = Record<string, Step[]>;
const WIND_UP: Steps = {
  up: [['leap', 0, 0.18], ['leap', 1, 0.13], ['leap', 2, 0.07]],
  down: [['drop', 0, 0.22], ['drop', 1, 0.09]],
  pounce: [['pounce', 0, 0.08], ['pounce', 1, 0.06]],
};

const AIR: Steps = {
  up: [['leap', 3, 0], ['leap', 4, 0.68]],
  pounce: [['pounce', 2, 0], ['pounce', 3, 0.48]],
};

export const LANDING: Steps = {
  up: [['leap', 5, 0.10], ['leap', 6, 0.10], ['leap', 7, 0.08]],
  down: [['drop', 4, 0.06], ['drop', 5, 0.09], ['drop', 6, 0.10], ['drop', 7, 0.08]],
  pounce: [['pounce', 4, 0.08], ['pounce', 5, 0.10], ['pounce', 6, 0.08]],
};

// Pixels per second squared, and the least the arc goes over the higher end. Longer jumps go higher.
const GRAVITY = 900, CLEARANCE = 2;

// The middle of a drawing, from where the cat stands. The arc moves this, so a change of pose doesn't jolt the body.
const middles = new Map();

export function middle(cat: Cat, pose: PoseName, frame: number) {
  const key = `${pose} ${frame}`;
  if (!middles.has(key)) {
    const cells = posesFor(cat.coat)[pose][frame];
    const sum = cells.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
    middles.set(key, [sum[0] / cells.length - CENTRE, sum[1] / cells.length - (HEIGHT - 1)]);
  }
  const [x, y] = middles.get(key);
  return [x * cat.facing, y];
}

// `quick` skips most of the look before the jump, for the next hop in a row, and `passing` springs straight off the landing.
// `landing` is the spot she lands on, or null for the floor; left out, she stays on whatever she's on.
export function* jump(
  cat: Cat, [x, y]: Point, quick = false, passing = false,
  landing: SpotName | null = cat.perch, over: Over | null = null,
): Plan {
  const { places } = cat.scene;
  const shadowed = !cat.perch || !landing || landing === cat.perch;
  whereaboutsOf(cat).leap(landing, over);
  const view = contactView(cat);
  const reverse = quick && (cat.perch && places[cat.perch]?.rebound) && view % 4 === 0 && (x - cat.x) * cat.facing < 0;
  if (view === 2 || view === 6) {
    yield* turnTo(cat, view, sideOf(Math.sign(x - cat.x) || cat.facing), quick);
    standAt(cat, sideOf(Math.sign(x - cat.x) || cat.facing));
  } else if (reverse) {
    yield* play(cat, 'rebound', FPS);
    cat.snapTo(-cat.facing);
  } else yield* face(cat, x - cat.x, quick, y - cat.y);
  const start: Point = [cat.x, cat.y];
  const rise = start[1] - y;
  // The floor she takes off from or lands on, if either end is the floor.
  whereaboutsOf(cat).takeOff(shadowed ? Math.round(rise > 0 ? start[1] : y) : undefined);
  const kind = rise === 0 ? 'pounce' : rise > 0 ? 'up' : 'down';
  // Where the cat has to be for the paws carrying it to sit where they do when it's standing.
  const pinned = (pose: PoseName, frame: number, [px, py]: Point, [sx, sy]: number[]): Point => {
    const [ax, ay] = anchors[pose][frame];
    return [px + (sx - ax) * cat.facing, py + sy - ay];
  };
  const [hind, front] = [anchors.leap[0], anchors.pounce.at(-1)!];
  const planted = function* (steps: Step[], spot: Point, paws: number[], hurry = 1): Plan<number> {
    let dt = 0;
    for (const [pose, frame, seconds] of steps) {
      cat.show(pose, frame);
      setAt(cat, ...pinned(pose, frame, spot, paws));
      for (let t = 0; t < seconds * hurry; t += dt) dt = yield;
    }
    return dt;
  };
  const wind = quick && rise > 0 ? WIND_UP.up.slice(reverse ? 2 : 1) : WIND_UP[kind];
  // Reuse the last planted tick as the first interval of flight. Otherwise
  // each takeoff stalls for one extra frame, especially visible on the box.
  const first = yield* planted(wind, start, hind, quick ? 0.4 : 1);

  if (kind === 'down') {
    // The wrists are already below the perch. Follow them down, keeping
    // the nose ahead of the shoulders. Only a long drop needs a full dive.
    const [left, top] = [cat.x, cat.y];
    const flight = Math.max(0.16, Math.sqrt(2 * (y - top) / GRAVITY));
    for (let t = first; t < flight; t += yield) {
      const u = t / flight;
      cat.show(cat.pose, rise < -19 && u >= 0.45 ? 3 : 2);
      setAt(cat, left + (x - left) * u, Math.min(y - 1, top + (y - top) * u * u));
    }
  } else {
    const centre = (pose: PoseName, frame: number, spot: Point, paws: number[]) => {
      const [at, mid] = [pinned(pose, frame, spot, paws), middle(cat, pose, frame)];
      return [at[0] + mid[0], at[1] + mid[1]];
    };
    const [pushPose, pushFrame] = wind.at(-1)!, [landPose, landFrame] = LANDING[kind][0];
    const from = centre(pushPose, pushFrame, start, hind), to = centre(landPose, landFrame, [x, y], front);
    const top = Math.min(from[1], to[1]) - Math.max(CLEARANCE, Math.abs(to[0] - from[0]) / 9);
    const [climb, fall] = [Math.sqrt((2 * (from[1] - top)) / GRAVITY), Math.sqrt((2 * (to[1] - top)) / GRAVITY)];
    const flight = climb + fall;
    // The toes in the reach sit four pixels above the sprite base on
    // a climb, two on a pounce. Leave one pixel clear until contact.
    const reach = AIR[kind].at(-1)![1];
    const base = y + (kind === 'pounce' ? 1 : 3);
    for (let t = first; t < flight; t += yield) {
      const [pose, frame] = AIR[kind].findLast(([, , share]) => t / flight >= share)!;
      const mid = middle(cat, pose, frame);
      cat.show(pose, frame);
      const height = top + (GRAVITY * (t - climb) ** 2) / 2 - mid[1];
      setAt(cat, from[0] + ((to[0] - from[0]) * t) / flight - mid[0], frame === reach ? Math.min(height, base) : height);
    }
  }
  // Leave the tail trailing and load the next spring on these same feet.
  const settle = passing ? LANDING[kind].slice(0, rise > 0 ? 1 : 2) : LANDING[kind];
  yield* planted(settle, [x, y], front, passing ? 0.4 : 1);
  setAt(cat, x, y);
  whereaboutsOf(cat).land();
}

// The four jumps seen from behind or in front, as clips. `gather` is the crouch a cat in a hurry skips, `push` the
// take-off with her hind paws on the mark, `air` the flight and `land` the landing with a forepaw on the seat.
// Steps are [drawing, ticks, ticks in a hurry, how far past the middle of the seat the forepaw lands]; in the air,
// [drawing, share of the way across, height], where the height is worked out from the rows she leaves and lands on.
const stopShort = (to: number, by: number) => (from: number, landing: number) => from - (from - landing - by) * to;
const partWay = (share: number) => (from: number, landing: number) => from + (landing - from) * share;
/** How high a jump has her, given the rows she leaves and lands on. */
type Height = (from: number, landing: number) => number;
type DepthClip = {
  gather: number[][];
  push: number[][];
  air: [drawing: number, share: number, height: Height][];
  land: number[][];
};
const DEPTH_CLIPS: Record<string, DepthClip> = {
  hopAway: {
    gather: [],
    push: [[0, 3], [1, 2], [2]],
    air: [[3, 0.55, (from, landing) => landing + 7], [3, 0.85, (from, landing) => landing + 5]],
    land: [[4], [5], [6], [7]],
  },
  jumpAway: {
    gather: [[0, 5], [1, 2], [2, 2]],
    push: [[3, 2, 1], [4]],
    // The rise stops eleven pixels short of the seat, where she catches it.
    air: [[5, 0.18, stopShort(0.45, 11)], [5, 0.32, stopShort(0.8, 11)], [6, 0.55, stopShort(0.91, 11)]],
    land: [[7, 1, 1, 2], [8, 1, 1, 2], [9, 1, 1, 2], [10], [11]],
  },
  hopToward: {
    gather: [[0], [1, 2]],
    push: [[2, 2, 1]],
    air: [[3, 0.4, (from, landing) => Math.max(from + 5, partWay(0.55)(from, landing))], [3, 0.8, partWay(0.78)]],
    land: [[4, 2], [5], [6]],
  },
  jumpToward: {
    gather: [[0], [1, 5]],
    push: [[2, 2, 1], [3]],
    air: [[3, 0.22, (from) => from + 9], [4, 0.5, partWay(0.48)], [4, 0.72, partWay(0.68)], [4, 0.9, (from, landing) => landing - 4]],
    land: [[5], [6, 2, 1], [7], [8]],
  },
};

// Face into the room on the way up, out on the way down. The last
// pivot step puts the hind paws on the mark just inside the approach.
export function* depthJump(cat: Cat, to: SpotName | null, quick = false, passing = false, over: Over | null = null): Plan {
  const { places } = cat.scene;
  const [x, y] = to ? spotOf(places, to!).at : spotOf(places, cat.perch!).foot!;
  const takeoff = !cat.perch && to && places[to]?.foot;
  const stride = !to && quick ? spotOf(places, cat.perch!).stride ?? 0 : 0;
  const [sx, sy] = takeoff || [cat.x, cat.y];
  const up = y < sy;
  const short = Math.abs(y - sy) <= 16;
  const pose = up ? (short ? 'hopAway' : 'jumpAway') : (short ? 'hopToward' : 'jumpToward');
  // The outer steps of turnBack use a one-eyed profile. At the
  // side-on angle, borrow the full face from the matching front turn.
  const TURN = 'turn';
  // The heading `i` steps round from the side she starts on: by the back going up, by the front coming down.
  const turned = (i: number, side: number) => up ? (side > 0 ? 20 - i : 10 + i) : (side > 0 ? i : 10 - i);
  const direction = Math.sign(x - sx) || cat.facing;
  const shadowed = !cat.perch || !to;
  whereaboutsOf(cat).leap(to, over);
  let wait = 0;
  function* show(name: PoseName | typeof TURN, frame: number, ticks: number, facing: number, px: number, py: number): Plan {
    if (name === TURN) cat.pivotTo(frame);
    else {
      cat.snapTo(facing);
      cat.show(name, frame);
    }
    setAt(cat, px, py);
    for (wait += ticks / FPS; wait > 1e-8;) wait -= yield;
  }

  // Straight on from another jump, she may already be facing the right way.
  if (contactView(cat) !== (up ? 6 : 2)) {
    const { facing, x: startX, y: startY } = cat;
    for (const i of quick ? [2, 4] : [1, 2, 3, 4]) {
      const t = i / 5;
      const px = startX + (sx - startX) * t;
      // Already close to what's in front, start with the narrower head angle.
      if (i === 1 && facing < 0 && up && px < spotOf(places, to!).clear!) continue;
      yield* show(TURN, turned(i, facing), 1, 1, px, startY + (sy - startY) * t);
    }
    // Jumping back the way she came, she turns on past the middle first so her tail doesn't switch sides.
    if (facing !== direction) for (const i of [5, 6]) yield* show(TURN, turned(i, facing), 1, 1, sx, sy);
  }

  // The receiving forepaw is two pixels past the middle of the seat.
  // Keep it fixed through the pull-up, then step onto the hind feet.
  whereaboutsOf(cat).takeOff(shadowed ? Math.max(sy, y) : undefined);
  function* pin(i: number, ticks: number, px: number, py: number, dx: number): Plan {
    const [ax, ay] = anchors[pose][i];
    yield* show(pose, i, ticks, direction, px + (CENTRE + dx - ax) * direction, py + HEIGHT - 1 - ay);
  }
  const push = (i: number, ticks = 1) => pin(i, ticks, sx, sy, -3);
  const land = (i: number, dx = 3, ticks = 1) => pin(i, ticks, x, y, dx);
  // A short hop lands with the body still behind the paws, so it can't get ahead of that on the way.
  const pullUp = up && !short ? x + (CENTRE + 2 - anchors.jumpAway[7][0]) * direction : x;
  const fly = (i: number, t: number, base: number) => {
    const [along, held] = [sx + (x - sx) * t, sx + (pullUp - sx) * t / 0.55];
    const px = pullUp === x || (along - held) * direction < 0 ? along : held;
    return show(pose, i, 1, direction, px, base);
  };
  const clip = DEPTH_CLIPS[pose];
  const ticks = ([, slow = 1, hurried = slow]: number[]) => quick ? hurried : slow;
  if (!quick) for (const step of clip.gather) yield* push(step[0], step[1]);
  for (const step of clip.push) yield* push(step[0], ticks(step));
  for (const [i, share, height] of clip.air) yield* fly(i, share, height(sy, y));
  for (const step of clip.land) yield* land(step[0], step[3], ticks(step));
  whereaboutsOf(cat).land();
  if (passing) return;
  // Finish the other half of the turn, facing what the place faces or the open floor.
  const exit = (to && places[to]?.faces) ?? direction;
  for (const i of quick ? [3, 1] : [4, 3, 2, 1]) {
    // Start a sprint a little further on, so even the longer running
    // tail clears what's in front on her first full stride.
    const step = i === 3 ? Math.min(3, stride) : stride;
    yield* show(TURN, turned(i, exit), 1, 1, x + step, y);
  }
  cat.snapTo(exit);
  cat.show('stand', 0);
}

// Where a place is on the floor plan: across, and back to front.
const planOf = (place: Spot | undefined, foot: Point): Point => place ? [place.at[0], place.depth] : foot;

// Jumps to the next place on a route, or the floor. Which way it goes across the floor plan decides whether she's seen
// from the side, from behind or from the front.
export function* hop(cat: Cat, to: SpotName | null, quick = false, passing = false): Plan {
  const { places } = cat.scene;
  const foot = spotOf(places, (cat.perch ?? to)!).foot!;
  const [[x, depth], [tx, tdepth]] = [planOf(spotOf(places, cat.perch!), foot), planOf(spotOf(places, to!), foot)];
  const over: Over = [depth, tdepth, x, tx];
  // The side view covers anything within thirty degrees of straight across.
  if (Math.abs(tdepth - depth) * FLOOR_SCALE > Math.abs(tx - x) * Math.tan(Math.PI / 6)) yield* depthJump(cat, to, quick, passing, over);
  else yield* jump(cat, to ? spotOf(places, to!).at : foot, quick, passing, to, over);
}

// Whether the other cat is there already, or on its way.
export function crowded({ other }: Cat, [x, y]: Point) {
  if (!other || !floored(other)) return false;
  return [[other.x, other.y], other.act.going].some((at) => at && Math.abs(at[0] - x) < 34 && Math.abs(at[1] - y) < DEPTH);
}

// Leave room for a few strides, including trips across the depth of the floor.
export function spot(cat: Cat): Point {
  const { floor } = cat.scene;
  for (let tries = 0; tries < 20; tries++) {
    const x = between(floor.left, floor.right);
    const at: Point = [x, between(floor.top, floor.bottom)];
    if ((Math.abs(x - cat.x) >= 30 || Math.abs(cat.y - at[1]) >= 7) && !crowded(cat, at)) return at;
  }
  return [cat.x, cat.y];
}

// The perches from a place down to the floor.
export function descent(places: Spots, from: SpotName | null) {
  const names: SpotName[] = [];
  for (let name = from ?? undefined; name; name = spotOf(places, name).from) names.push(name);
  return names;
}

// The perches to jump through to get from one place to another, where null is the floor.
export function route(places: Spots, from: SpotName | null, to: SpotName | null) {
  const [down, up] = [descent(places, from), descent(places, to)];
  const shared = down.find((name) => up.includes(name));
  const falling: (SpotName | null)[] = shared ? down.slice(1, down.indexOf(shared) + 1) : [...down.slice(1), ...(down.length ? [null] : [])];
  const rising = (shared ? up.slice(0, up.indexOf(shared)) : up).reverse();
  return { falling, rising };
}

// Whether nothing is on the way, or about to be.
export function open(cat: Cat, to: SpotName | null) {
  const { places } = cat.scene;
  const { falling, rising } = route(places, cat.perch, to);
  if (cat.scene.blocked?.(cat, to, falling, rising)) return false;
  if ([...falling, ...rising].some((name) => name && cat.other?.claims.includes(name))) return false;
  return !falling.includes(null) || !crowded(cat, spotOf(places, descent(places, cat.perch).at(-1)!).foot!);
}

export function* go(cat: Cat, to: SpotName | null): Plan<boolean> {
  if (cat.perch === to) return true;
  if (!open(cat, to)) return false;
  const { places } = cat.scene;
  const { falling, rising } = route(places, cat.perch, to);
  cat.act.reserved = [cat.perch, ...falling, ...rising].filter((name) => name !== null);
  let quick = false;
  for (const name of falling) {
    // Wait for the other cat to clear the landing.
    const below = () => spotOf(places, descent(places, cat.perch).at(-1)!).foot!;
    for (let n = 0; !name && n < 20 && inside(cat, below()); n++) yield* hold(cat, 'stand', 0.3);
    // A spot with a hop of its own leaps and lands her itself.
    const own = spotOf(places, cat.perch!).hop;
    if (own) yield* own(cat, false);
    else yield* hop(cat, name, quick, !!name && name !== to);
    quick = true;
  }
  if (!cat.perch && rising.length) {
    const { approach, foot } = spotOf(places, rising[0]);
    if (approach) yield* approach(cat, 'walk');
    else yield* walk(cat, foot!);
  }
  quick = false;
  for (const name of rising) {
    const passing = !!spotOf(places, name).through && name !== to && !spotOf(places, to!).hop;
    if (spotOf(places, name).hop) yield* spotOf(places, name).hop!(cat, true);
    else yield* hop(cat, name, quick, passing);
    // Pass straight through on the way up.
    quick = !!spotOf(places, to!).hop || name === to || passing || Math.random() > 0.4;
    if (!quick) yield* sit(cat, 1.5);
  }
  cat.act.reserved = to ? [to] : [];
  return true;
}

// One tick per drawing in a hurry, two otherwise. Count from each
// contact so rounding at 24 Hz cannot skip a planted foot.
export function* pivot(
  cat: Cat, pose: PoseName, backwards: boolean, hurried = false, count = posesFor(cat.coat)[pose].length,
): Plan {
  const duration = (hurried ? 1 : 2) / FPS;
  const flipped = cat.facing < 0;
  for (let i = 0; i < count; i++) {
    const frame = backwards ? count - 1 - i : i;
    if (pose === 'turnFront') cat.pivotTo(frame, flipped);
    else if (pose === 'turnBack') cat.pivotTo(20 - frame, flipped);
    else cat.show(pose, frame);
    for (let t = 0; t < duration; t += yield);
  }
}
