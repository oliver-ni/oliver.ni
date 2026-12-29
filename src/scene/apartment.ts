// The two cats who live in the apartment: their natures, where they start, and what happens to them each tick.
import { coats } from './art/cats.ts';
import type { Coat } from './art/cats.ts';
import { embody, pairUp, placeAt } from './cat/body.ts';
import { live } from './cat/decide.ts';
import { freeze, squashOctopus, wake } from './cat/furniture.ts';
import { AIRBORNE, between, clamp, DEPTH_JUMPS, floored, hold, setAt, sit, soles, upright } from './cat/moves.ts';
import { HEART_TIME, petting, RESTING } from './cat/petting.ts';
import { ask, listAsks } from './debug-actions.ts';
import { makeMatic } from './matic/matic.ts';
import type { Matic } from './matic/matic.ts';
import { canCutIn, freshScreen, screenAfter } from './monitor/slideshow.ts';
import { gulping, swallowed } from './octopus/swallow.ts';
import { fine, follows, monitorAfter, playBirds, printerAfter, resting, slideshow, unknocked } from './room/gadgets.ts';
import { cleaningRoute, homeOf } from './room/layout.ts';
import type { Home } from './room/layout.ts';
import type { RoomName } from './room/light.ts';
import { litArrows, panelAt } from './room/overlays.ts';
import { freshLeaves, LEAF_LIFE } from './room/plant.ts';
import { NO_PRESSES } from './types.ts';
import type { Cat, Nature, Needs, Plan, Point, Presses, Sky, Swallow } from './types.ts';

/** The room the cats are in, the cats, and everything else that changes. */
type Show = { home: Home; cats: [Cat, Cat]; sky: Sky; matic: Matic };
/** What a new room is handed from the one before. */
type Before = Pick<Show, 'cats' | 'sky'>;

// How fast each need grows per second, and how much each cat enjoys acting on it.
const STACK = {
  grows: { sleepy: 0.004, curious: 0.03, playful: 0.016, dirty: 0.012, social: 0.014, litter: 0.003 },
  yawns: 0.3, paws: 0.3, wide: 0,
  likes: { nap: 0.7, explore: 1.3, play: 1.4, wash: 0.8, greet: 1.2, perch: 0.8, lounge: 0.7 },
};
const HEAP = {
  grows: { sleepy: 0.011, curious: 0.012, playful: 0.007, dirty: 0.016, social: 0.007, litter: 0.003 },
  yawns: 0.9, paws: 0.8, wide: 0.15,
  likes: { nap: 1.4, explore: 0.8, play: 0.6, wash: 1.2, greet: 0.8, perch: 1.3, lounge: 1.3 },
};

const ASLEEP = ['curl', 'sleep', 'together'];
// What a new room keeps from the one before.
const KEPT_SKY: (keyof Sky)[] = ['hour', 'rise', 'set', 'dark', 'nextBird', 'nextPrank', 'nextDance', 'lastPrank', 'leaves', 'age', 'screen', 'pad', 'calm'];
// Where the octopus spits each cat out.
// Where each cat is spat out to, either side of the rug.
const landings = ({ rug }: Home): Point[] => [[rug[0] + 44, 113], [rug[0] - 40, 120]];
// The closest two cats may start on the floor.
const APART = 36;

function makeCat(scene: Home, coat: Coat, nature: Nature, at: Point, needs?: Needs) {
  const cat = embody({
    scene, coat, nature,
    needs: { sleepy: 0.2, curious: 0.5, playful: 0.3, dirty: 0.2, social: 0.3, litter: 0.1, ...needs },
    last: null, seen: {},
    nextStare: between(5, 15), stare: 0,
  }, at, 'sit');
  // Read by the page's tests.
  return Object.defineProperty(cat, 'swallowed', { get: () => cat.hidden, enumerable: true });
}

// Everything in the room that changes besides the cats: the hour, and what the gadgets are up to.
function makeSky(): Sky {
  return {
    hour: 12, rise: 7, set: 17, monitor: slideshow, nextBird: between(40, 120), cycling: 0, odor: 0,
    nextPrank: between(60, 200), nextDance: between(20, 60), lastPrank: null, dark: false, lamp: follows,
    printer: fine, octopus: resting, matic: { kind: 'docked' }, leaves: freshLeaves(),
    age: 0, screen: freshScreen, pad: litArrows.map(() => 0), calm: false,
  };
}

function* sleepIn(cat: Cat): Plan {
  yield* hold(cat, 'sleep', between(15, 30), 1.2);
  yield* wake(cat);
}

function makePair(home: Home): [Cat, Cat] {
  const stack = makeCat(home, coats.tabby, STACK, home.room.extras ? [212, 116] : [150, 116]);
  const heap = makeCat(home, coats.gray, HEAP, home.places.top.at, { sleepy: 0.6 });
  heap.show('sleep');
  placeAt(heap, 'top', ...home.places.top.at);
  pairUp(stack, heap);
  return [stack, heap];
}

function startDay([stack, heap]: [Cat, Cat], sky: Sky) {
  stack.begin(live(stack, sky, (cat: Cat) => sit(cat, 2)));
  heap.begin(live(heap, sky, function* (cat: Cat): Plan {
    yield* sleepIn(cat);
    cat.needs.sleepy = 0;
  }));
}

// Puts a cat about where she was in another room: on the same perch if this room has it, or on the floor nearby.
function carryOver(cat: Cat, was: Cat, sky: Sky) {
  const { floor, places } = cat.scene;
  const seat = !was.tossed && was.perch ? places[was.perch] : undefined;
  const perch = seat ? was.perch : null;
  const asleep = ASLEEP.includes(was.pose) && !!perch;
  const onFloor: Point = [clamp(was.x, floor.left, floor.right), clamp(was.y, floor.top, floor.bottom)];
  const [x, y] = seat ? seat.at : onFloor;
  const pose = asleep ? 'sleep' : !perch && upright(was.pose) ? 'stand' : 'sit';
  const { facing, needs, last } = was;
  Object.assign(cat, { needs, last });
  placeAt(cat, perch, x, y);
  cat.snapTo(facing);
  cat.show(pose, 0);
  cat.begin(live(cat, sky, function* (cat: Cat): Plan {
    if (perch === 'plush') {
      cat.act.pressure = 6;
      cat.snapTo(-1);
      return yield* squashOctopus(cat);
    }
    if (pose === 'stand') return yield* hold(cat, 'stand', 0.5);
    if (pose === 'sit') return yield* sit(cat, 2);
    yield* sleepIn(cat);
  }));
}

function carryAllOver({ home: { floor }, cats: [stack, heap], sky }: Show, before: Before) {
  Object.assign(sky, Object.fromEntries(KEPT_SKY.map((key) => [key, before.sky[key]])));
  sky.lamp = unknocked(before.sky.lamp);
  carryOver(stack, before.cats[0], sky);
  carryOver(heap, before.cats[1], sky);
  if (floored(stack) && floored(heap) && Math.abs(stack.x - heap.x) < APART) {
    setAt(heap, stack.x - APART >= floor.left ? stack.x - APART : stack.x + APART, heap.y);
  }
}

function giveHeart(cat: Cat) {
  [cat.heart, cat.heartFrom] = [HEART_TIME, null];
  cat.needs.social *= 0.6;
}

function pet({ sky, matic }: Show, cat: Cat) {
  if (matic.active) {
    giveHeart(cat);
    matic.interrupt();
    return;
  }
  if (sky.octopus.kind === 'swallowing' || cat.tossed || AIRBORNE[cat.pose] || DEPTH_JUMPS.includes(cat.pose)) return;
  giveHeart(cat);
  const pettable = upright(cat.pose) || RESTING.includes(cat.pose);
  cat.pet(pettable ? (pause) => {
    const plan = petting(cat, pause);
    plan.next();
    return plan;
  } : null);
}

// The octopus on the sofa swallows both cats and spits them back out.
function gulp({ home, cats, sky, matic }: Show) {
  if (sky.octopus.kind === 'swallowing') return;
  if (matic.active) matic.reset();
  for (const leaf of Object.values(sky.leaves)) leaf.pose = null;
  for (const cat of cats) {
    cat.heart = 0;
    cat.stopPetting();
    cat.halt();
  }
  const swallow: Swallow = {
    squash: 0, mouth: 0, wind: 0, look: [0, 0], from: 0, blink: false, prey: null, cheeks: [0, 0],
    landings: new Map(cats.map((cat, i) => [cat, landings(home)[i]])), spat: new Set(),
  };
  sky.lamp = unknocked(sky.lamp);
  for (const cat of cats) {
    cat.dismiss();
    freeze(cat);
    const was = { grounded: floored(cat), pressure: cat.act.pressure ?? 0 };
    cat.begin(live(cat, sky, (cat: Cat) => swallowed(cat, swallow, was)), 'swallowed');
    cat.act.plan!.next();
  }
  const plan = gulping(sky, swallow, cats);
  sky.octopus = { kind: 'swallowing', swallow, plan };
  plan.next();
}

function tickGadgets({ room }: Home, sky: Sky, dt: number) {
  sky.monitor = monitorAfter(sky.monitor, dt);
  sky.cycling = Math.max(0, sky.cycling - dt);
  sky.odor = Math.max(0, sky.odor - dt);
  for (const leaf of Object.values(sky.leaves)) {
    if (leaf.age !== null && (leaf.age += dt) >= LEAF_LIFE) leaf.age = null;
  }
  sky.nextPrank -= dt;
  sky.nextDance -= dt;
  sky.printer = printerAfter(sky.printer, dt);
  // The birds wait for a logo to fade out before they cut in.
  const birdsWait = sky.monitor.kind === 'slideshow' && !canCutIn(sky.screen, sky.calm);
  if (room.desk && (sky.nextBird -= dt) < 0 && sky.monitor.kind !== 'off' && !birdsWait) {
    [sky.monitor, sky.nextBird] = [playBirds(between(50, 80)), between(200, 400)];
  }
}

// Arrows light under a paw, a finger or a held key, and stay lit for a moment after it leaves.
// How long an arrow stays lit after it's let go, in seconds.
const LIT = 0.12;

function pressPad({ room }: Home, cats: Cat[], sky: Sky, { held, tapped }: Presses, dt: number) {
  const panels = (spots: number[][]) => spots.map(([x, y]) => panelAt(x - room.tvIn, y));
  const down = panels([...cats.flatMap(soles), ...held]), struck = panels(tapped);
  sky.pad = litArrows.map((arrow, i) => down.includes(arrow) ? LIT : Math.max(0, (struck.includes(arrow) ? LIT : sky.pad[i]) - dt));
}

// Time passes on the monitor and the pad even while the cats hold still.
function watch({ home, cats, sky }: Show, dt: number, presses: Presses) {
  sky.age += dt;
  const { kind } = sky.monitor;
  const shows = kind === 'birds' ? 'birds' : kind === 'slideshow' && home.room.desk ? 'slideshow' : 'nothing';
  sky.screen = screenAfter(sky.screen, dt, shows, sky.calm);
  pressPad(home, cats, sky, presses, dt);
}

function tickCat(cat: Cat, matic: Matic, dt: number) {
  cat.stare = Math.max(0, cat.stare - dt);
  if (cat.nature.wide && !ASLEEP.includes(cat.pose) && (cat.nextStare -= dt) < 0) {
    [cat.stare, cat.nextStare] = [between(4, 7), between(20, 35)];
  }
  for (const need in cat.needs) cat.needs[need] = Math.min(1, cat.needs[need] + cat.nature.grows[need] * dt);
  cat.heart = Math.max(0, (cat.heart ?? 0) - dt);
  if (matic.active) return;
  if (!cat.purr(dt)) cat.act.plan!.next(dt);
}

function step(show: Show, dt: number, presses: Presses) {
  const { home, cats, sky, matic } = show;
  if (sky.octopus.kind === 'swallowing') sky.octopus.plan.next(dt);
  else if (matic.step(dt)) {
    // Matic has finished, so the cats pick up from where it left them.
    for (const cat of cats) cat.begin(live(cat, sky, (cat: Cat) => hold(cat, cat.pose, 0.4)));
  }
  tickGadgets(home, sky, dt);
  for (const cat of cats) tickCat(cat, matic, dt);
  watch(show, dt, presses);
}

// Starts the cats in a room. `before` is the cats and sky of the room they're leaving, if any.
export function makeCats(name: RoomName = 'full', before: Before | null = null) {
  const home = homeOf(name), sky = makeSky(), cats = makePair(home);
  const show: Show = { home, cats, sky, matic: makeMatic(cleaningRoute(home), cats, sky) };
  startDay(cats, sky);
  if (before) carryAllOver(show, before);
  for (const cat of show.cats) cat.act.plan!.next();
  return {
    get home() { return show.home; },
    cats: show.cats,
    sky,
    matic: show.matic,
    asks: () => listAsks(show.home, sky),
    ask: (name: string, cat: Cat) => ask(show, name, cat),
    pet: (cat: Cat) => pet(show, cat),
    gulp: () => gulp(show),
    /** The one way time passes. `presses` is what the visitor is doing to the pad. */
    step: (dt: number, presses = NO_PRESSES) => step(show, dt, presses),
    /** Time passing for the gadgets alone, while reduced motion holds the cats still. */
    watch: (dt: number, presses = NO_PRESSES) => watch(show, dt, presses),
    // The same cats carry on with what they're doing in another room.
    rehome(to: RoomName) {
      show.home = homeOf(to);
      for (const cat of show.cats) cat.rehome(show.home);
    },
  };
}
