// The litter robot: a cat's visit, and the drum's light while it cleans.
import { coats, posesFor, rimLift } from '../art/cats.ts';
import type { PoseName } from '../art/cats.ts';
import { whereaboutsOf } from './cat.ts';
import { between, crowded, face, FPS, go, hold, play, setAt, spot, startle, walk } from './moves.ts';
import { drum, odorDuration } from '../room/overlays.ts';
import type { Cat } from './cat.ts';
import type { Plan, Point, RoomState } from '../types.ts';

const LITTER: Point = [drum.x, 110], RIM: Point = [drum.x - 15, 100];
// Drawing durations in 24 Hz ticks. Linger at the sniff, then spend
// a single tick on each drawing through the push and the landing.
const rimTicks: Record<string, number[]> = {
  enter: [1,2,2,2,2,2,1,2,2,4,3,2,2,1,1,1,1,1,1,1,2],
  leave: [2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,2,1,1,2],
};

function* throughRim(cat: Cat, pose: PoseName): Plan {
  cat.show(pose);
  let wait = 0;
  for (const [frame, lift] of rimLift[pose].entries()) {
    cat.show(cat.pose, frame);
    setAt(cat, cat.x, LITTER[1] - lift);
    for (wait += rimTicks[pose][frame] / FPS; wait > 1e-8; ) wait -= yield;
  }
}

// The crossing joins the first turn and the peek pixel for pixel.
// Only the fully enclosed drawings take the shade inside the globe.
export function drumLight(pose: PoseName, frame: number) {
  if (pose === 'enter' && frame === rimLift.enter.length - 1) return 0.78;
  if (pose === 'turnIn') return frame === posesFor(coats.tabby).turnIn.length - 1 ? 0.92 : 0.78;
  if (pose === 'peek' || (pose === 'leave' && frame === 0)) return 0.92;
  return 1;
}

export function* litter(cat: Cat, roomState: RoomState): Plan {
  if (!(yield* go(cat, null)) || roomState.cycling || crowded(cat, LITTER)) return;
  const { other } = cat;
  if (other.claims.includes('drum') || other.claims.includes('den')) return;
  // The return from the monitor can cut across the opening.
  if (other.act.doing === 'unplug') return;
  // A cat between perches can still cross the opening on its way down.
  if (other.perch) {
    const [x, y] = cat.scene.places[other.perch]!.at;
    if (other.x !== x || other.y !== y) return;
  }
  if (Math.abs(other.x - drum.x) < 34 && other.y >= drum.top && other.y < 114) return;
  cat.act.reserved = ['drum'];
  yield* walk(cat, LITTER, 'walk', true);
  yield* throughRim(cat, 'enter');
  setAt(cat, cat.x, drum.bottom);
  whereaboutsOf(cat).stepInto('drum');
  yield* play(cat, 'turnIn', 12);
  cat.show('peek');
  const seconds = between(4, 6);
  startle(cat, seconds, 2);
  const blink = between(1, 2);
  const again = Math.random() < 0.5 ? seconds - 1 : Infinity;
  for (let t = 0; t < seconds; t += yield) {
    cat.show(cat.pose, (t >= blink && t < blink + 0.2) || (t >= again && t < again + 0.2) ? 1 : 0);
  }
  whereaboutsOf(cat).stepOut();
  roomState.odor = odorDuration;
  yield* throughRim(cat, 'leave');
  cat.needs.litter = 0;
  yield* hold(cat, 'stand', 0.6);
  roomState.cycling = 30;
  cat.act.reserved = [];
  // Every cat knows you run away afterwards.
  if (Math.random() < 0.5) yield* walk(cat, spot(cat), 'run');
}

// Looks in on the litter robot while it cycles.
export function* inspect(cat: Cat, roomState: RoomState): Plan {
  if (!(yield* go(cat, null)) || crowded(cat, RIM) || !roomState.cycling) return;
  // Come up from the left, then creep the last few pixels so the paws land on the rim.
  const approach: Point = [RIM[0] - 26, cat.scene.floor.top];
  yield* walk(cat, approach, 'walk', true);
  const { other } = cat;
  if (roomState.cycling < 5 || other.claims.includes('drum') || other.claims.includes('den')) return;
  if (other.claims.includes('couch') && other.y > cat.scene.places.couch.at[1]) return;
  cat.act.reserved = ['drum'];
  yield* walk(cat, RIM, 'stalk', true);
  yield* face(cat, drum.x - cat.x);
  yield* play(cat, 'peer', 5);
  for (let t = 0; t < 8 && roomState.cycling > 0; t += yield) cat.show(cat.pose, 3);
  yield* play(cat, 'peer', 5, true);
  yield* walk(cat, approach, 'walk', true);
  cat.act.reserved = [];
  cat.needs.curious *= 0.3;
}
