// How a cat gets on and off the octopus.
import type { PoseName } from '../art/cats.ts';
import { whereaboutsOf } from '../cat/cat.ts';
import { setAt } from '../cat/moves.ts';
import type { Cat } from '../cat/cat.ts';
import type { Plan } from '../types.ts';

// A short, low hop under the glass shade. The paws and crown share
// a timeline so neither gets a tick ahead when the frame rate dips.
export function* plushHop(cat: Cat, up: boolean, fps: number): Plan {
  whereaboutsOf(cat).leap(up ? 'plush' : 'couch');
  let wait = 0;
  function* show(pose: PoseName, frame: number, x: number, y: number, pressure: number, ticks = 1): Plan {
    cat.show(pose, frame);
    cat.act.pressure = pressure;
    setAt(cat, x, y);
    for (wait += ticks / fps; wait > 1e-8;) wait -= yield;
  }
  if (up) {
    yield* show('plushHop', 0, 146, 81, 0, 2);
    yield* show('plushHop', 1, 146, 81, 0, 3);
    yield* show('leap', 2, 146, 81, 0, 2);
    yield* show('leap', 3, 143, 77, 0);
    yield* show('pounce', 2, 140, 71, 0);
    yield* show('pounce', 2, 137, 70, 0);
    yield* show('pounce', 3, 134, 69, 0);
    yield* show('pounce', 3, 131, 69, 0);
    yield* show('leap', 5, 129, 70, 2);
    yield* show('leap', 5, 129, 72, 4);
    yield* show('pounce', 4, 128, 75, 7, 2);
    yield* show('plushHop', 4, 127, 74, 6);
    yield* show('plushHop', 0, 127, 73, 5, 2);
    yield* show('plushHop', 0, 127, 74, 6, 4);
    yield* show('sitdown', 1, 126, 74, 6, 3);
    yield* show('sit', 0, 125, 74, 6, 2);
    whereaboutsOf(cat).land();
    return;
  }

  yield* show('sitdown', 1, 126, 74, 6, 3);
  cat.snapTo(1);
  for (let i = 10; i >= 0; i--) {
    // Step up onto the crown as her feet come together.
    yield* show('plushTurn', i, i > 5 ? 127 : 126, Math.abs(i - 5) <= 1 ? 73 : 74, 6);
  }
  yield* show('plushHop', 1, 126, 75, 7, 3);
  yield* show('plushHop', 2, 127, 73, 5);
  yield* show('plushHop', 3, 130, 72, 2);
  yield* show('plushHop', 3, 134, 71, 0);
  yield* show('plushHop', 3, 137, 71, -2);
  yield* show('plushHop', 3, 140, 72, -2);
  yield* show('plushHop', 3, 142, 74, -1);
  yield* show('plushHop', 4, 145, 78, 0);
  whereaboutsOf(cat).land();
  yield* show('plushHop', 1, 146, 81, 2, 2);
  yield* show('plushHop', 0, 146, 81, 0, 2);
  yield* show('stand', 0, 146, 81, -1, 2);
  yield* show('stand', 0, 146, 81, 0, 4);
}
