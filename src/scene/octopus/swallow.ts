import { CENTRE, HEIGHT, posesFor } from '../art/cats.ts';
import { shapeOf } from '../art/octopus.ts';
import { whereaboutsOf } from '../cat/cat.ts';
import { leaveNest, nestOf } from '../cat/furniture.ts';
import { eased, groom, LANDING, middle, setAt } from '../cat/moves.ts';
import { resting } from '../room/gadgets.ts';
import type { Cat } from '../cat/cat.ts';
import type { Plan, Point, Rgb, RoomState, Swallow } from '../types.ts';

// The octopus on the sofa, when it's clicked, inhales both cats, a cheek filling up with each one, then spits them out.
// Each step changes the swallow, which the picture reads.
export function* gulping(roomState: RoomState, state: Swallow, cats: Cat[]): Plan {
  const over = function* (seconds: number, set: (u: number) => void): Plan {
    for (let t = 0; t < seconds; t += yield) set(t / seconds);
    set(1);
  };
  const turn = function* ([x, y]: Point): Plan {
    const { x: cx, y: cy } = shapeOf(state), start = state.look;
    const to: Point = [Math.max(-1, Math.min(1, (x - cx) / 40)), Math.max(-1, Math.min(1, (y - cy) / 60))];
    yield* over(0.28, (u: number) => { state.look = [start[0] + (to[0] - start[0]) * eased(u), start[1] + (to[1] - start[1]) * eased(u)]; });
  };
  const middleOf = (cat: Cat) : Point => [cat.x, cat.y - 9];
  // One cat at a time, the nearer first, into a cheek each.
  const cheekOf = new Map<Cat, 0 | 1>();
  const order = cats.toSorted((a, b) => Math.abs(a.x - shapeOf(state).x) - Math.abs(b.x - shapeOf(state).x));
  // Free the cat in front first so the one behind can unfold into view.
  if (nestOf(order[0])?.backCoat === order[0].coat) order.reverse();
  for (const cat of order) {
    yield* turn(middleOf(cat));
    yield* over(0.16, (u: number) => { state.mouth = u; });
    state.prey = cat;
    while (!cat.hidden) {
      const [x, y] = middleOf(cat), [mx, my] = shapeOf(state).mouth;
      if (!cat.tossed) state.from = Math.atan2(y - my, x - mx);
      state.wind += yield;
      state.squash = 0.025 * Math.sin(state.wind * 30);
    }
    state.prey = null;
    // The cheek on her side pops out the moment she's in, or the other one if that's taken.
    const near = state.look[0] < 0 ? 0 : 1, cheek = state.cheeks[near] ? (near ? 0 : 1) : near;
    cheekOf.set(cat, cheek);
    [state.squash, state.cheeks[cheek]] = [0, 1];
    yield* over(0.08, (u: number) => { state.mouth = 1 - u; });
    yield* over(0.25, () => {});
  }
  // Then it just stares straight ahead, cheeks full, and does nothing but blink.
  const look = state.look;
  yield* over(0.25, (u: number) => { state.look = [look[0] * (1 - eased(u)), look[1] * (1 - eased(u))]; });
  for (const [open, shut] of [[0.7, 0.13], [0.8, 0.12], [0.14, 0.12], [0.5, 0]]) {
    yield* over(open, () => {});
    state.blink = shut > 0;
    yield* over(shut, () => {});
    state.blink = false;
  }
  for (const cat of order) {
    yield* turn(state.landings.get(cat)!);
    yield* over(0.25, (u: number) => { state.squash = 0.16 * eased(u); });
    yield* over(0.08, (u: number) => { [state.mouth, state.squash] = [0.8 * u, 0.16 - 0.26 * u]; });
    state.spat.add(cat);
    const cheek = cheekOf.get(cat)!, was = state.cheeks[cheek];
    yield* over(0.45, (u: number) => { [state.mouth, state.squash, state.cheeks[cheek]] = [0.8 * (1 - u), -0.1 + 0.26 * u, was * (1 - eased(u))]; });
  }
  yield* turn([shapeOf(state).x, shapeOf(state).y]);
  yield* over(0.4, (u: number) => { state.squash = 0.16 * Math.cos(u * 14) * (1 - u); });
  roomState.octopus = resting;
}

// What a cat goes through meanwhile. In the air, (x, y) is the middle of the cat rather than its paws.
/** What a cat was pulled out of: on the floor or not, and how hard she was pressing on the octopus. */
export type PulledFrom = { grounded: boolean; pressure: number };
export function* swallowed(cat: Cat, state: Swallow, was: PulledFrom): Plan {
  const landing = state.landings.get(cat)!;
  // In the gust she's the octopus's to throw about: it says where she is, how small and which way up.
  const toss = (x: number, y: number, size: number, turn: number, fur: Map<string, Rgb> | null = null) =>
    whereaboutsOf(cat).carriedBy({ kind: 'tossed', size, turn, fur, holds: () => [x, y, y] });
  const mouth = () => shapeOf(state).mouth;
  const away = Math.sign(cat.x - mouth()[0]) || 1;
  const { grounded } = was;
  if (grounded) {
    cat.snapTo(-away);
    cat.show('stand', 0);
    cat.stare = 9;
  }
  cat.act.pressure = was.pressure;
  if (cat.act.pressure) {
    // Lift the passenger with the returning crown before opening the mouth.
    for (const pressure of [5, 4, 2]) {
      if (pressure >= cat.act.pressure) continue;
      if (cat.perch === 'plush' && cat.act.pressure >= 5) setAt(cat, cat.x, cat.y - 1);
      cat.act.pressure = pressure;
      yield;
    }
    cat.act.pressure = 0;
  }
  while (state.prey !== cat) yield;
  // On the floor it tries to run for it, and loses ground.
  if (grounded) {
    cat.snapTo(away);
    cat.show('run');
    const { length } = posesFor(cat.coat).run;
    for (let t = 0; t < 0.8; ) {
      const dt = yield;
      t += dt;
      cat.show(cat.pose, Math.floor(t * 22) % length);
      if ((cat.x - mouth()[0]) * away > 6) setAt(cat, cat.x - away * t * 40 * dt, cat.y);
    }
  }
  // Carry the actual basket drawing into the gust. The other cat
  // keeps her own pixels until her turn, even in the middle of a step.
  let [dx, dy] = middle(cat, 'leap', 4), fur: Map<string, Rgb> | null = null;
  if (nestOf(cat)) {
    const { cells } = nestOf(cat)!;
    const mine = cells.filter((cell) => cell[3] === cat.coat);
    leaveNest(cat);
    dx = Math.round(mine.reduce((sum, [x]) => sum + x - CENTRE, 0) / mine.length);
    dy = Math.round(mine.reduce((sum, [, y]) => sum + y - HEIGHT + 1, 0) / mine.length);
    fur = new Map(mine.map(([x, y, rgb]) => [`${x - CENTRE - dx},${y - HEIGHT + 1 - dy}`, rgb]));
  }
  cat.show('leap', 4);
  const from = [cat.x + dx, cat.y + dy];
  cat.act.reserved = ['octopus'];
  toss(cat.x, cat.y, 1, 0, fur);
  const flight = 0.5 + Math.hypot(from[0] - mouth()[0], from[1] - mouth()[1]) / 260;
  for (let t = 0; t < flight; t += yield) {
    const u = (t / flight) ** 2, [mx, my] = mouth();
    const x = from[0] + (mx - from[0]) * u;
    const y = from[1] + (my - from[1]) * u - Math.sin(u * Math.PI) * 8;
    const size = 1 - 0.8 * u ** 2;
    const turns = Math.floor(t * 9) * away;
    toss(x, y, size, turns, fur);
  }
  const [x, y] = [cat.x, cat.y];
  whereaboutsOf(cat).carriedBy({ kind: 'swallowed', holds: () => [x, y, y] });
  while (!state.spat.has(cat)) yield;
  // Out again in an arc, and down on all fours.
  const [mx, my] = mouth();
  cat.snapTo(Math.sign(landing[0] - mx) || 1);
  cat.show('leap', 4);
  const mid = middle(cat, 'leap', 4), to = [landing[0] + mid[0], landing[1] + mid[1]];
  for (let t = 0; t < 0.75; t += yield) {
    const u = t / 0.75;
    const x = mx + (to[0] - mx) * u;
    const y = my + (to[1] - my) * u - 4 * u * (1 - u) * 22;
    const size = Math.min(1, 0.3 + u * 2);
    const turns = u > 0.8 ? 0 : Math.floor(u * 10) * cat.facing;
    toss(x, y, size, turns);
  }
  whereaboutsOf(cat).setDown();
  setAt(cat, landing[0], landing[1]);
  whereaboutsOf(cat).land();
  cat.act.reserved = [];
  cat.stare = 5;
  for (const [pose, frame, seconds] of LANDING.down) {
    cat.show(pose, frame);
    for (let t = 0; t < seconds; t += yield);
  }
  // Straight to getting the slobber off.
  yield* groom(cat, 6);
}
