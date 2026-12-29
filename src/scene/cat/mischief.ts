// The cats' mischief: unplugging the computer, the lamp, the 3D print, the plant's leaves and the dance pad.
import { posesFor } from '../art/cats.ts';
import { between, crowded, face, go, hold, jump, pivot, play, seated, setAt, sit, spot, walk } from './moves.ts';
import { knockable, knockOff, smackOff, tangle, unknocked } from '../room/gadgets.ts';
import { favourite } from '../room/layout.ts';
import { wholeLeaves } from '../room/plant.ts';
import type { Cat } from './cat.ts';
import type { Plan, Point, RoomState } from '../types.ts';

// Seconds between tricks.
const PRANKS: Point = [150, 400], DANCES: Point = [120, 260];

// sitBack starts at the midpoint of turnBack and ends at watch[0].
function* turnAway(cat: Cat, backwards = false): Plan {
  const middle = Math.floor(posesFor(cat.coat).turnBack.length / 2);
  if (backwards) yield* pivot(cat, 'sitBack', true);
  yield* pivot(cat, 'turnBack', backwards, false, middle);
  if (!backwards) yield* pivot(cat, 'sitBack', false);
}

// Smacks the monitor off, looks at what it's done, and leaves.
export function* unplug(cat: Cat, roomState: RoomState): Plan {
  const seat = favourite(cat, ['deskRight', 'deskLeft']);
  roomState.nextPrank = 30;
  if (!seat || !(yield* go(cat, seat))) return;
  roomState.nextPrank = between(...PRANKS);
  // Towards the middle of the desk, so the paw lands on the glass.
  yield* face(cat, seat === 'deskRight' ? -10 : 10);
  yield* turnAway(cat);
  yield* hold(cat, 'watch', between(1.5, 3), 1.5);
  // A test poke first, then the real one.
  yield* play(cat, 'pawUp', 7);
  yield* hold(cat, 'watch', between(0.6, 1.2), 1.5);
  cat.show('reach');
  // A slow wind-up, a fast swipe, and a moment with the paw on the glass.
  for (const [frame, seconds] of [0.08, 0.14, 0.32, 0.05, 0.14, 0.14, 0.1].entries()) {
    cat.show(cat.pose, frame);
    // The picture goes as the paw slides off, so its white line doesn't hide the toes.
    if (frame === 5) roomState.monitor = smackOff(between(35, 60));
    for (let t = 0; t < seconds; t += yield);
  }
  yield* hold(cat, 'watch', between(1.5, 2.5), 1.5);
  yield* turnAway(cat, true);
  yield* hold(cat, 'stand', 0.8);
  if (yield* go(cat, null)) yield* walk(cat, spot(cat));
  cat.needs.curious *= 0.3;
}

// Bats at the lamp's globe from the top of the sofa, which switches it off, then on again once it's had its fun.
export function* flick(cat: Cat, roomState: RoomState): Plan {
  roomState.nextPrank = 30;
  if (!(yield* go(cat, 'backrest'))) return;
  yield* face(cat, -10);
  roomState.nextPrank = between(...PRANKS);
  yield* play(cat, 'sitdown', 8);
  yield* seated(cat, 2);
  for (const off of [true, false]) {
    if (!roomState.dark || !knockable(roomState.lamp)) break;
    yield* swat(cat, () => { roomState.lamp = off ? knockOff(roomState.lamp) : unknocked(roomState.lamp); });
    yield* seated(cat, off ? between(7, 14) : 2);
  }
  roomState.lamp = unknocked(roomState.lamp);
  yield* play(cat, 'sitdown', 8, true);
  yield* go(cat, 'couch');
  cat.needs.playful *= 0.4;
}

// Nudges the printer until the print comes loose.
export function* spoil(cat: Cat, roomState: RoomState): Plan {
  roomState.nextPrank = 30;
  if (crowded(cat, cat.scene.places.cart!.foot!) || !(yield* go(cat, 'cart'))) return;
  yield* face(cat, -10);
  roomState.nextPrank = between(...PRANKS);
  yield* play(cat, 'sitdown', 8);
  yield* seated(cat, between(3, 5));
  yield* swat(cat);
  yield* swat(cat, () => { roomState.printer = tangle(between(50, 80)); });
  yield* seated(cat, between(5, 8));
  yield* play(cat, 'sitdown', 8, true);
  if (yield* go(cat, null)) yield* walk(cat, spot(cat), 'run');
  cat.needs.curious *= 0.3;
}

// Breaks off one of the plant's bottom leaves. Stack tugs at it with her teeth and Heap bats it.
export function* nibble(cat: Cat, roomState: RoomState): Plan {
  roomState.nextPrank = 30;
  const sides = wholeLeaves(roomState);
  if (!sides.length || cat.other.claims.includes('chair') || !(yield* go(cat, null))) return;
  const side = sides[Math.floor(Math.random() * sides.length)];
  const { x, y } = cat.scene.plant[side].paws, leaf = roomState.leaves[side];
  const approach: Point = [x - 28, cat.scene.floor.top + 2];
  if (crowded(cat, approach) || crowded(cat, [x, y])) return;
  // From the left, as she's drawn reaching to the right.
  if (cat.x > approach[0] - 8) yield* walk(cat, [approach[0] - 14, approach[1]]);
  yield* walk(cat, approach, 'walk', true);
  if (leaf.age !== null || cat.other.claims.includes('chair')) return;
  roomState.nextPrank = between(...PRANKS);
  cat.act.reserved = ['plant'];
  yield* walk(cat, [x, y], 'walk', true);
  setAt(cat, x, y);
  yield* play(cat, 'leafSniff', 5);
  const tugs = cat.nature.paws < 0.5, pose = tugs ? 'leafTug' : 'leafBat';
  const passes = Math.random() < 0.5 ? 2 : 3;
  for (let pass = 1; pass <= passes; pass++) {
    cat.show(pose);
    for (const frame of posesFor(cat.coat)[pose].keys()) {
      cat.show(cat.pose, frame);
      if (frame === 3) leaf.pose = tugs ? 'pull' : 'lift';
      if (frame === 4) {
        leaf.pose = pass < passes ? 'settle' : null;
        if (pass === passes) leaf.age = 0;
      }
      if (frame === 5) leaf.pose = null;
      for (let t = 0; t < 0.13; t += yield);
    }
  }
  for (const frame of [1, 0]) {
    cat.show('leafSniff', frame);
    for (let t = 0; t < 0.14; t += yield);
  }
  yield* hold(cat, 'stand', 0.3);
  yield* play(cat, 'sniff', 5);
  yield* hold(cat, 'stand', 0.4);
  yield* walk(cat, [Math.min(x - 40, cat.scene.floor.right - 20), cat.scene.floor.top + 4]);
  cat.act.reserved = [];
  cat.needs.curious *= 0.3;
  cat.needs.playful *= 0.6;
}

// Walks over the dance pad, then hops from panel to panel. They light up under its paws, wherever it is, in draw().
export function* dance(cat: Cat, roomState: RoomState): Plan {
  roomState.nextDance = 30;
  if (!(yield* go(cat, null))) return;
  yield* walk(cat, [cat.scene.floor.left, 116]);
  roomState.nextDance = between(...DANCES);
  const pad = cat.scene.room.tvIn;
  yield* walk(cat, [22 + pad, 113]);
  yield* hold(cat, 'stand', 0.4);
  // Two hops along the back row, then two along the front.
  for (const y of [113, 103]) {
    yield* walk(cat, [(y > 110 ? 36 : 70) + pad, y]);
    for (const x of y > 110 ? [64, 38] : [44, 70]) {
      yield* face(cat, x + pad - cat.x);
      yield* jump(cat, [x + pad, cat.y]);
    }
  }
  // Between the bars, so they don't cross its face.
  yield* walk(cat, [48 + pad, 114]);
  yield* sit(cat, between(3, 5));
  yield* walk(cat, [cat.scene.floor.left + 14, 114], 'run');
  cat.needs.playful *= 0.4;
}

// One swipe. `hit` runs as the paw lands.
function* swat(cat: Cat, hit = () => {}): Plan {
  cat.show('bat');
  for (const frame of posesFor(cat.coat).bat.keys()) {
    cat.show(cat.pose, frame);
    if (frame === 2) hit();
    for (let t = 0; t < 0.13; t += yield);
  }
}

// Bird videos are watched from the desk, seen from behind.
export function* birds(cat: Cat, roomState: RoomState): Plan {
  const seat = favourite(cat, ['deskLeft', 'deskRight']);
  if (!seat || !(yield* go(cat, seat))) return;
  yield* face(cat, seat === 'deskRight' ? -10 : 10);
  yield* turnAway(cat);
  while (roomState.monitor.kind === 'birds') {
    yield* hold(cat, 'watch', between(2, 4), 1.5);
    if (Math.random() < cat.nature.paws) yield* play(cat, 'pawUp', 7);
  }
  yield* turnAway(cat, true);
  cat.needs.curious *= 0.3;
}
