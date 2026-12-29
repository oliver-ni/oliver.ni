// What cats do on their own or with each other, in any scene. See moves.ts for what a scene is.
import type { PoseName } from '../art/cats.ts';
import { between, clamp, face, go, groom, hold, inside, jump, play, setAt, sit, startle, walk } from './moves.ts';
import type { Cat } from './cat.ts';
import type { Plan, Point } from '../types.ts';

// Settles from sitting or standing into a pose, holds it, and gets up again.
export function* loaf(cat: Cat, seconds: number): Plan {
  yield* play(cat, 'sitdown', 8);
  yield* play(cat, 'loaf', 5);
  yield* hold(cat, 'loafing', seconds, 0.8);
  yield* play(cat, 'loaf', 5, true);
  yield* play(cat, 'sitdown', 8, true);
}

// Next to the other cat, on the near side if there is room.
export function beside(cat: Cat, gap = 30): Point {
  const { x } = cat.other;
  const { floor, meetAt = floor.top } = cat.scene;
  const y = Math.max(cat.other.y, meetAt);
  const side = Math.sign(cat.x - x) || 1;
  const near = x + side * gap;
  return [clamp(near >= floor.left && near <= floor.right ? near : x - side * gap, floor.left, floor.right), y];
}

export function* makeRoom(cat: Cat): Plan {
  const { floor } = cat.scene;
  if (cat.perch || !inside(cat, [cat.x, cat.y])) return;
  // Towards whichever side has more floor. On the short rug, a cat
  // stepping aside at the tree needs to clear the table on her way past.
  const { x, y } = cat.other;
  const row = cat.scene.small ? Math.max(y, floor.top) : y;
  yield* walk(cat, [x + (x - floor.left > floor.right - x ? -36 : 36), row]);
}

// Hold the partner in place until the pounce.
export function* approach(cat: Cat, react: (them: Cat) => Plan<unknown>): Plan<boolean> {
  const { floor } = cat.scene;
  const { other } = cat;
  if (!(yield* go(cat, null)) || !other.act.calm) return false;
  const meeting = { met: false };
  const invited = cat.invite('chase', function* (them: Cat): Plan {
    yield* face(them, cat.x - them.x);
    yield* sit(them, 12, () => meeting.met);
    yield* react(them);
  });
  if (!invited) return false;
  // Creep up, wiggle, then pounce just short of it.
  yield* walk(cat, () => beside(cat, 90));
  startle(cat, 6, 4);
  yield* walk(cat, () => beside(cat, 62), 'stalk');
  yield* face(cat, other.x - cat.x);
  yield* hold(cat, 'wiggle', 1.2, 8);
  meeting.met = true;
  yield* jump(cat, [clamp(cat.x + 26 * cat.facing, floor.left, floor.right), cat.y]);
  return true;
}

export function* greet(cat: Cat): Plan {
  const { other } = cat;
  if (!(yield* go(cat, null)) || !other.act.calm) return;
  const relax = (them: Cat) => Math.random() < 0.5 ? groom(them, 4) : sit(them, between(3, 6));
  // Both noses are 17 pixels forward. The caller runs a single clock
  // once the other cat has finished standing up and turning to meet her.
  let ready = false, done = false;
  const invited = cat.invite('greet', function* (them: Cat): Plan {
    yield* face(them, beside(cat, 35)[0] - them.x);
    them.show('stand');
    them.show(them.pose, 0);
    ready = true;
    while (!done) yield;
    yield* relax(them);
  });
  if (!invited) return;
  yield* walk(cat, () => beside(cat, 35), 'walk', true);
  while (!ready) yield;
  const target: Point = [other.x + other.facing * 35, other.y];
  yield* walk(cat, target, 'walk', true);
  yield* face(cat, other.x - cat.x);
  setAt(cat, ...target);
  const pair = function* (pose: PoseName, a: number, b: number, seconds: number): Plan {
    cat.show(pose, a);
    other.show(pose, b);
    for (let t = 0; t < seconds; t += yield);
  };
  yield* pair('sniff', 0, 0, 0.16);
  yield* pair('sniff', 1, 1, 0.16);
  yield* pair('sniff', 2, 2, 0.32);
  yield* pair('sniff', 3, 3, 0.16);
  if (Math.random() < 0.84) {
    yield* pair('rub', 1, 1, 0.16);
    yield* pair('rub', 2, 1, 0.24);
    yield* pair('rub', 3, 1, 0.16);
    yield* pair('rub', 4, 4, 0.20);
  }
  done = true;
  cat.endOwnMeeting();
  cat.needs.social = other.needs.social = 0;
  if (Math.random() < 0.3) cat.needs.playful += 0.3;
  yield* relax(cat);
}

export function* chase(cat: Cat): Plan {
  const { floor } = cat.scene;
  const { other } = cat;
  // A sleepy cat won't have it, and washes instead.
  const game = other.needs.sleepy < 0.6;
  const flee = function* (them: Cat): Plan {
    if (!game) return yield* groom(them, 5);
    for (let n = 0; n < 3; n++) {
      const ahead = them.x > cat.x ? floor.right : floor.left;
      // Run away from the chaser, or double back past it when cornered.
      const away = Math.abs(ahead - them.x) > 40 ? ahead : floor.left + floor.right - ahead;
      const lap = n < 2, room = lap ? Math.sign(them.x - away) * 16 : 0;
      yield* walk(them, [away + room, between(floor.top, floor.bottom)], 'run', false, undefined, lap);
    }
    them.needs.playful *= 0.3;
    yield* makeRoom(them);
    yield* sit(them, between(3, 6));
  };
  const pounced = yield* approach(cat, flee);
  if (pounced && game) {
    for (let n = 0; n < 6; n++) {
      yield* hold(cat, 'stand', 0.15);
      // Gives it a head start, or there would be nowhere to run to.
      for (let t = 0; t < 1.5 && Math.abs(other.x - cat.x) < 62; t += yield);
      yield* walk(cat, () => beside(cat, 36), 'run');
    }
  }
  // The chase is over; each settles down on her own.
  cat.endOwnMeeting();
  if (pounced) {
    yield* makeRoom(cat);
    yield* face(cat, other.x - cat.x);
    yield* sit(cat, between(3, 6));
  }
  cat.needs.playful *= 0.2;
}
