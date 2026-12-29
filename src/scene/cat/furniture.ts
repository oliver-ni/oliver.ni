// Everyday things the apartment's cats do at its furniture: naps, perches, watching, the tree and the sofa.
import { basketFrames, basketStep, coats, shared } from '../art/cats.ts';
import { between, crowded, depthJump, face, floored, FPS, go, groom, hold, hop, open, play, seated, setAt, sit, spot, walk } from './moves.ts';
import { beside, loaf } from './social.ts';
import { approachCouch, favourite } from '../room/layout.ts';
import type { Cat } from './cat.ts';
import type { Cuddle, Nest, Plan, RoomState } from '../types.ts';

// Sharing the basket is one thing the pair is in together: who climbed in, whether the sleeper has stirred, the
// drawing of the two of them, and who has since been taken out of it.
const snuggling = (cat: Cat) => cat.pair.together?.kind === 'cuddle' ? cat.pair.together : null;
const snuggleOn = (cat: Cat, change: Partial<Cuddle>) => { cat.pair.together = { ...snuggling(cat)!, ...change }; };
export const joining = (cat: Cat) => snuggling(cat)?.joiner === cat;
const waking = (cat: Cat) => !!snuggling(cat)?.stirring && !joining(cat);
// The drawing of the basket with her in it, if she's in it.
export function nestOf(cat: Cat) {
  const cuddle = snuggling(cat);
  return cuddle && cuddle.left !== cat ? cuddle.nest : null;
}
const nestle = (cat: Cat, nest: Nest | null) => snuggleOn(cat, { nest, left: null });
// Takes her out of the drawing, leaving the other cat's half.
export function leaveNest(cat: Cat) {
  const cuddle = snuggling(cat)!;
  const { cells, behind, lift } = cuddle.nest!;
  if (cuddle.left) cat.pair.together = cuddle.joiner ? { ...cuddle, nest: null, left: null } : null;
  else snuggleOn(cat, { nest: { cells: behind ?? cells.filter((cell) => cell[3] === cat.other.coat), lift }, left: cat });
}
// Stops the climbing and stirring but leaves them where they lie.
export function freeze(cat: Cat) {
  const cuddle = snuggling(cat);
  if (cuddle) cat.pair.together = nestOf(cat) || nestOf(cat.other) ? { ...cuddle, joiner: null, stirring: false } : null;
}

export function* wake(cat: Cat): Plan {
  // The pair shares the step out. Wait here while the other plan
  // animates both cats, including the first one's descent.
  while (joining(cat.other)) {
    snuggleOn(cat, { stirring: true });
    while (joining(cat.other)) yield;
    if (cat.perch === 'basket') {
      cat.last = snuggle;
      return;
    }
    yield* hold(cat, 'sleep', 3, 1.2);
  }
  yield* play(cat, 'curl', 5, true);
  if (Math.random() < cat.nature.yawns) yield* play(cat, 'yawn', 4);
  yield* play(cat, 'sitdown', 8, true);
  if (cat.perch === 'couch') {
    yield* face(cat, -10, true);
    yield* play(cat, 'sofaStretch', 3);
  } else yield* play(cat, 'stretch', 3);
}

// Sleeps for as long as it takes to be rested, up to `most` seconds.
export function* rest(cat: Cat, most: number): Plan {
  yield* play(cat, 'sitdown', 8);
  yield* play(cat, 'curl', 5);
  yield* hold(cat, 'sleep', Math.min(most, 12 + cat.needs.sleepy * 45), 1.2);
  yield* wake(cat);
  cat.needs.sleepy = 0;
}

export function* nap(cat: Cat): Plan {
  // Both want the top basket. Whoever is second makes do.
  const bed = favourite(cat, Math.random() < 0.75 ? ['top', 'basket', 'couch'] : ['couch', 'top', 'basket']);
  // Now and then, or with nowhere else to go, curl up next to the other cat or on the rug.
  const { other } = cat;
  const together = floored(other) && other.pose === 'sleep' && Math.random() < 0.6;
  if (together || !bed) {
    if (!(yield* go(cat, null))) return;
    yield* walk(cat, together ? beside(cat) : crowded(cat, cat.scene.rug) ? spot(cat) : cat.scene.rug);
  } else yield* go(cat, bed);
  yield* rest(cat, 60);
}

export function* sprawl(cat: Cat, seconds: number): Plan {
  const couch = cat.perch === 'couch';
  if (couch) yield* face(cat, 10, true);
  const lower = couch ? 'sofaLie' : 'lie';
  yield* play(cat, lower, 6);
  yield* hold(cat, couch ? 'sofaLying' : 'lying', seconds, 3);
  yield* play(cat, lower, 6, true);
}

// Both bodies advance on the same clock. The first drawing matches the
// landing going in, and the crouch at the start of the drop going out.
function* tuckIn(moving: Cat, entering: boolean): Plan {
  const still = moving.other;
  const frames = basketFrames(moving.coat, entering, still.facing);
  // Two quick steps, pause to sniff, fold the paws, tuck the chin.
  const ticks = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 5, 3, 3, 3, 3, 3, 3, 3, 3, 2];
  let time = 0;
  for (let n = 0; n < frames.length; n++) {
    const i = entering ? n : frames.length - 1 - n;
    nestle(moving, frames[i]);
    for (time += ticks[i] / FPS; time > 1e-8;) time -= yield;
  }
}

// The sleeper's own timer keeps running during the climb and the nap.
// Whichever timer expires first gets the step down to the lower basket.
export function* snuggle(cat: Cat, roomState: RoomState, demo = false): Plan {
  const { other } = cat;
  cat.pair.together = { kind: 'cuddle', joiner: cat, sleeper: cat.other, stirring: false, nest: null, left: null };
  if (!(yield* go(cat, 'basket'))) {
    cat.pair.together = null;
    return;
  }
  yield* hop(cat, 'top');
  cat.act.reserved = ['top'];
  cat.show('sleep', 0);
  yield* tuckIn(cat, true);

  const breath = 0.9 * shared.length;
  const resting = shared.map((cells) => ({ cells }));
  const nap = demo ? breath : between(25, 50);
  for (let t = 0; t < nap && (t < breath || !waking(other)); t += yield) {
    nestle(cat, resting[Math.floor(t / 0.9) % resting.length]);
  }

  const first = waking(other) ? other : cat;
  const still = first.other;
  still.snapTo(still.coat === coats.gray ? -1 : 1);
  yield* tuckIn(first, false);
  nestle(first, null);
  first.snapTo(-1);
  first.show('drop', 0);
  setAt(first, first.x - basketStep, first.y);
  cat.needs.sleepy = 0;
  yield* go(first, 'basket');
  cat.pair.together = null;
  if (first === other) {
    yield* hold(cat, 'sleep', between(6, 12), 1.2);
    yield* wake(cat);
  }
}

export function* lounge(cat: Cat): Plan {
  if (!(yield* go(cat, 'couch'))) return;
  yield* Math.random() < 0.5 ? loaf(cat, between(8, 16)) : sprawl(cat, between(8, 16));
  if (Math.random() < 0.4) yield* groom(cat, between(3, 6));
  cat.needs.dirty *= 0.5;
  cat.needs.sleepy *= 0.8;
}

export function* squashOctopus(cat: Cat): Plan {
  if (!(yield* go(cat, 'plush'))) return;
  yield* seated(cat, 1.4);
  yield* play(cat, 'loaf', 7);
  yield* hold(cat, 'loafing', between(3, 6), 0.8);
  yield* play(cat, 'loaf', 7, true);
  yield* go(cat, 'couch');
}

export function* perch(cat: Cat): Plan {
  if (yield* go(cat, favourite(cat, ['top', 'basket']) ?? cat.perch)) yield* Math.random() < 0.5 ? sit(cat, between(6, 14)) : loaf(cat, between(8, 16));
  cat.needs.curious *= 0.5;
}

export function* explore(cat: Cat): Plan {
  if (!(yield* go(cat, null))) return;
  // Whatever it hasn't seen for longest.
  const names = Object.keys(cat.scene.sights).filter((name) => !crowded(cat, cat.scene.sights[name].at));
  const name = names.sort((a, b) => (cat.seen[a] ?? Math.random()) - (cat.seen[b] ?? Math.random()))[0];
  if (name && Math.random() < 0.7) {
    const { at, faces } = cat.scene.sights[name];
    cat.seen[name] = Math.max(0, ...Object.values(cat.seen)) + 1;
    yield* walk(cat, at);
    yield* face(cat, faces - cat.x);
    yield* hold(cat, 'stand', between(0.6, 1.5));
    yield* sit(cat, between(4, 9));
  } else {
    yield* walk(cat, spot(cat));
    yield* hold(cat, 'stand', between(0.8, 2));
  }
  cat.needs.curious *= 0.4;
}

export function* wash(cat: Cat): Plan {
  yield* groom(cat, between(4, 8));
  cat.needs.dirty = 0;
}

function* bounceOffCouch(cat: Cat): Plan<boolean> {
  const { foot } = cat.scene.places.couch;
  yield* approachCouch(cat, 'run');
  if (!open(cat, 'couch') || crowded(cat, foot!)) return false;
  cat.act.reserved = ['couch'];
  yield* depthJump(cat, 'couch', true);
  yield* depthJump(cat, null, true);
  cat.act.reserved = [];
  return true;
}

// Tears back and forth for no reason.
export function* zoomies(cat: Cat): Plan {
  const { floor, places } = cat.scene;
  if (!(yield* go(cat, null))) return;
  // Tears from one end of the room to the other, starting with the longer way.
  let end = cat.x - floor.left > floor.right - cat.x ? floor.left : floor.right;
  let bounced = false;
  for (let n = 0; n < 4; n++) {
    // The first time she's heading left, she bounces off the couch instead of running to the end.
    const bounce = !bounced && end === floor.left && cat.x > places.couch.foot![0];
    if (bounce) bounced = yield* bounceOffCouch(cat);
    // Short of the end, so there's room to swing round for the next lap without stopping.
    const lap = n < 3, room = lap ? Math.sign(cat.x - end) * 16 : 0;
    if (!bounce || !bounced) yield* walk(cat, [end + room, between(floor.top, floor.bottom)], 'run', false, undefined, lap);
    end = floor.left + floor.right - end;
  }
  yield* sit(cat, 3);
  cat.needs.playful *= 0.3;
}

// The shared curl in the basket, and how hard the octopus is being sat on. Both cats carry the same value.
export const sharedNest = (cats: Cat[]) => nestOf(cats[0]) ?? nestOf(cats[1]);
export const squashOf = (cats: Cat[]) => cats[0].act.pressure || cats[1].act.pressure || 0;
