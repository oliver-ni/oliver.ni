// The two cats who live in the apartment: their natures, where they start, and what happens to them each tick.
import { coats } from './art/cats.ts';
import type { Coat } from './art/cats.ts';
import { Cat, whereaboutsOf } from './cat/cat.ts';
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
import type { Home, PerchName } from './room/layout.ts';
import type { RoomName } from './room/light.ts';
import { litArrows, panelAt } from './room/overlays.ts';
import { freshLeaves, LEAF_LIFE } from './room/plant.ts';
import { NO_PRESSES } from './types.ts';
import type { Nature, Needs, Plan, Point, Presses, RoomState, Swallow } from './types.ts';

/** The room the cats are in, the cats, and everything else that changes. */
type Show = { home: Home; cats: [Cat, Cat]; roomState: RoomState; matic: Matic };
/** What a new room is handed from the one before. */
type Before = Pick<Show, 'cats' | 'roomState'>;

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
const KEPT: (keyof RoomState)[] = ['hour', 'rise', 'set', 'dark', 'nextBird', 'nextPrank', 'nextDance', 'lastPrank', 'leaves', 'age', 'screen', 'pad'];
// Where each cat is spat out to, either side of the rug.
const landings = ({ rug }: Home): Point[] => [[rug[0] + 44, 113], [rug[0] - 40, 120]];
// The closest two cats may start on the floor.
const APART = 36;

function makeCat(scene: Home, coat: Coat, nature: Nature, at: Point, needs?: Needs) {
  return new Cat({
    scene, coat, nature, at, pose: 'sit', nextStare: between(5, 15),
    needs: { sleepy: 0.2, curious: 0.5, playful: 0.3, dirty: 0.2, social: 0.3, litter: 0.1, ...needs },
  });
}

function makeRoomState(): RoomState {
  return {
    hour: 12, rise: 7, set: 17, monitor: slideshow, nextBird: between(40, 120), cycling: 0, odor: 0,
    nextPrank: between(60, 200), nextDance: between(20, 60), lastPrank: null, dark: false, lamp: follows,
    printer: fine, octopus: resting, matic: { kind: 'docked' }, leaves: freshLeaves(),
    age: 0, screen: freshScreen, pad: litArrows.map(() => 0),
  };
}

function* sleepIn(cat: Cat): Plan {
  yield* hold(cat, 'sleep', between(15, 30), 1.2);
  yield* wake(cat);
}

/** Where a cat is when the visitor walks in: settled on a spot, or on the floor (null). */
type Start = { perch: PerchName | null; at: Point; asleep: boolean };
// The spots a cat is found napping or sitting on, and the ones she only sits on.
const BEDS: PerchName[] = ['top', 'basket', 'couch'], SEATS: PerchName[] = ['deskLeft', 'deskRight'];
const pick = <Value>(from: Value[]) => from[Math.floor(Math.random() * from.length)];

// Somewhere different on each visit, never where the other cat already is.
function startOf({ floor, places }: Home, other: Start | null): Start {
  const free = (perch: PerchName) => places[perch] && perch !== other?.perch;
  const beds = BEDS.filter(free), seats = SEATS.filter(free);
  const roll = Math.random();
  if (roll < 0.4 && beds.length) {
    const perch = pick(beds);
    return { perch, at: places[perch]!.at, asleep: Math.random() < 0.6 };
  }
  if (roll < 0.55 && seats.length) {
    const perch = pick(seats);
    return { perch, at: places[perch]!.at, asleep: false };
  }
  const x = Math.round(between(floor.left, floor.right)), y = Math.round(between(floor.top, floor.bottom));
  const crowded = other && !other.perch && Math.abs(x - other.at[0]) < APART;
  // Step to the side that has room. The smallest floor is a pixel short of that for a cat in its middle.
  const clear = crowded ? (other.at[0] - APART >= floor.left ? other.at[0] - APART : other.at[0] + APART) : x;
  return { perch: null, at: [clamp(clear, floor.left, floor.right), y], asleep: false };
}

// Where they always are for a trick being checked: Stack up and near everything, Heap asleep out of the way.
function usualStarts({ room, places }: Home): Start[] {
  return [
    { perch: null, at: room.extras ? [212, 116] : [150, 116], asleep: false },
    { perch: 'top', at: places.top.at, asleep: true },
  ];
}

function makePair(home: Home, usual: boolean): [Cat, Cat] {
  const first = startOf(home, null), starts = usual ? usualStarts(home) : [first, startOf(home, first)];
  const [stack, heap] = [[coats.tabby, STACK], [coats.gray, HEAP]].map(([coat, nature], i) => {
    const { perch, at, asleep } = starts[i];
    const cat = makeCat(home, coat as Coat, nature as Nature, at, asleep ? { sleepy: 0.6 } : undefined);
    whereaboutsOf(cat).startAt(perch, ...at);
    if (asleep) cat.show('sleep');
    else if (!perch) cat.snapTo(pick([-1, 1]));
    return cat;
  });
  Cat.pairUp(stack, heap);
  return [stack, heap];
}

function startDay(cats: [Cat, Cat], roomState: RoomState) {
  for (const cat of cats) {
    cat.begin(live(cat, roomState, cat.pose === 'sleep' ? function* (cat: Cat): Plan {
      yield* sleepIn(cat);
      cat.needs.sleepy = 0;
    } : (cat: Cat) => sit(cat, 2)));
  }
}

// Puts a cat about where she was in another room: on the same perch if this room has it, or on the floor nearby.
function carryOver(cat: Cat, was: Cat, roomState: RoomState) {
  const { floor, places } = cat.scene;
  const seat = !was.tossed && was.perch ? places[was.perch] : undefined;
  const perch = seat ? was.perch : null;
  const asleep = ASLEEP.includes(was.pose) && !!perch;
  const onFloor: Point = [clamp(was.x, floor.left, floor.right), clamp(was.y, floor.top, floor.bottom)];
  const [x, y] = seat ? seat.at : onFloor;
  const pose = asleep ? 'sleep' : !perch && upright(was.pose) ? 'stand' : 'sit';
  const { facing, needs, last } = was;
  Object.assign(cat, { needs, last });
  whereaboutsOf(cat).startAt(perch, x, y);
  cat.snapTo(facing);
  cat.show(pose, 0);
  cat.begin(live(cat, roomState, function* (cat: Cat): Plan {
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

function carryAllOver({ home: { floor }, cats: [stack, heap], roomState }: Show, before: Before) {
  Object.assign(roomState, Object.fromEntries(KEPT.map((key) => [key, before.roomState[key]])));
  roomState.lamp = unknocked(before.roomState.lamp);
  carryOver(stack, before.cats[0], roomState);
  carryOver(heap, before.cats[1], roomState);
  if (floored(stack) && floored(heap) && Math.abs(stack.x - heap.x) < APART) {
    setAt(heap, stack.x - APART >= floor.left ? stack.x - APART : stack.x + APART, heap.y);
  }
}

function giveHeart(cat: Cat) {
  [cat.heart, cat.heartFrom] = [HEART_TIME, null];
  cat.needs.social *= 0.6;
}

function pet({ roomState, matic }: Show, cat: Cat) {
  if (matic.active) {
    giveHeart(cat);
    matic.interrupt();
    return;
  }
  if (roomState.octopus.kind === 'swallowing' || cat.tossed || AIRBORNE[cat.pose] || DEPTH_JUMPS.includes(cat.pose)) return;
  giveHeart(cat);
  const pettable = upright(cat.pose) || RESTING.includes(cat.pose);
  cat.pet(pettable ? (pause) => {
    const plan = petting(cat, pause);
    plan.next();
    return plan;
  } : null);
}

// The octopus on the sofa swallows both cats and spits them back out.
function gulp({ home, cats, roomState, matic }: Show) {
  if (roomState.octopus.kind === 'swallowing') return;
  matic.sendHome();
  for (const leaf of Object.values(roomState.leaves)) leaf.pose = null;
  for (const cat of cats) {
    cat.heart = 0;
    cat.stopPetting();
    cat.halt();
  }
  const swallow: Swallow = {
    squash: 0, mouth: 0, wind: 0, look: [0, 0], from: 0, blink: false, prey: null, cheeks: [0, 0],
    landings: new Map(cats.map((cat, i) => [cat, landings(home)[i]])), spat: new Set(),
  };
  roomState.lamp = unknocked(roomState.lamp);
  for (const cat of cats) {
    cat.endMeeting();
    freeze(cat);
    const was = { grounded: floored(cat), pressure: cat.act.pressure ?? 0 };
    cat.begin(live(cat, roomState, (cat: Cat) => swallowed(cat, swallow, was)), 'swallowed');
    cat.act.plan!.next();
  }
  const plan = gulping(roomState, swallow, cats);
  roomState.octopus = { kind: 'swallowing', swallow, plan };
  plan.next();
}

function tickGadgets({ room }: Home, roomState: RoomState, dt: number) {
  roomState.monitor = monitorAfter(roomState.monitor, dt);
  roomState.cycling = Math.max(0, roomState.cycling - dt);
  roomState.odor = Math.max(0, roomState.odor - dt);
  for (const leaf of Object.values(roomState.leaves)) {
    if (leaf.age !== null && (leaf.age += dt) >= LEAF_LIFE) leaf.age = null;
  }
  roomState.nextPrank -= dt;
  roomState.nextDance -= dt;
  roomState.printer = printerAfter(roomState.printer, dt);
  // The birds wait for a logo to fade out before they cut in.
  const birdsWait = roomState.monitor.kind === 'slideshow' && !canCutIn(roomState.screen);
  if (room.desk && (roomState.nextBird -= dt) < 0 && roomState.monitor.kind !== 'off' && !birdsWait) {
    [roomState.monitor, roomState.nextBird] = [playBirds(between(50, 80)), between(200, 400)];
  }
}

// How long an arrow stays lit after it's let go, in seconds.
const LIT = 0.12;

// Arrows light under a paw, a finger or a held key, and stay lit for a moment after it leaves.
function pressPad({ room }: Home, cats: Cat[], roomState: RoomState, { held, tapped }: Presses, dt: number) {
  const panels = (spots: number[][]) => spots.map(([x, y]) => panelAt(x - room.tvIn, y));
  const down = panels([...cats.flatMap(soles), ...held]), struck = panels(tapped);
  roomState.pad = litArrows.map((arrow, i) => {
    if (down.includes(arrow)) return LIT;
    return Math.max(0, (struck.includes(arrow) ? LIT : roomState.pad[i]) - dt);
  });
}

// Time passes on the monitor and the pad.
function watch({ home, cats, roomState }: Show, dt: number, presses: Presses) {
  roomState.age += dt;
  const { kind } = roomState.monitor;
  const shows = kind === 'birds' ? 'birds' : kind === 'slideshow' && home.room.desk ? 'slideshow' : 'nothing';
  roomState.screen = screenAfter(roomState.screen, dt, shows);
  pressPad(home, cats, roomState, presses, dt);
}

function tickCat(cat: Cat, matic: Matic, dt: number) {
  cat.stare = Math.max(0, cat.stare - dt);
  if (cat.nature.wide && !ASLEEP.includes(cat.pose) && (cat.nextStare -= dt) < 0) {
    [cat.stare, cat.nextStare] = [between(4, 7), between(20, 35)];
  }
  for (const need in cat.needs) cat.needs[need] = Math.min(1, cat.needs[need] + cat.nature.grows[need] * dt);
  cat.heart = Math.max(0, cat.heart - dt);
  if (matic.active) return;
  if (!cat.purr(dt)) cat.act.plan!.next(dt);
}

function step(show: Show, dt: number, presses: Presses) {
  const { home, cats, roomState, matic } = show;
  const { octopus } = roomState;
  if (octopus.kind === 'swallowing') octopus.plan.next(dt);
  // Matic stays docked while the octopus has the cats, but one already on its way home keeps going.
  if ((octopus.kind !== 'swallowing' || matic.goingHome) && matic.step(dt)) {
    // Matic has finished, so the cats pick up from where it left them.
    for (const cat of cats) cat.begin(live(cat, roomState, (cat: Cat) => hold(cat, cat.pose, 0.4)));
  }
  tickGadgets(home, roomState, dt);
  for (const cat of cats) tickCat(cat, matic, dt);
  watch(show, dt, presses);
}

// Starts the cats in a room. `before` is the cats and state of the room they're leaving, if any.
/** `usual` starts the cats where a trick can be checked, not somewhere different each visit. */
export function makeCats(name: RoomName = 'full', before: Before | null = null, usual = false) {
  const home = homeOf(name), roomState = makeRoomState(), cats = makePair(home, usual);
  const show: Show = { home, cats, roomState, matic: makeMatic(cleaningRoute(home), cats, roomState) };
  startDay(cats, roomState);
  if (before) carryAllOver(show, before);
  for (const cat of show.cats) cat.act.plan!.next();
  return {
    get home() { return show.home; },
    cats: show.cats,
    roomState,
    matic: show.matic,
    asks: () => listAsks(show.home, roomState),
    ask: (name: string, cat: Cat) => ask(show, name, cat),
    pet: (cat: Cat) => pet(show, cat),
    gulp: () => gulp(show),
    /** The one way time passes. `presses` is what the visitor is doing to the pad. */
    step: (dt: number, presses = NO_PRESSES) => step(show, dt, presses),
    // The same cats carry on with what they're doing in another room.
    rehome(to: RoomName) {
      show.home = homeOf(to);
      for (const cat of show.cats) cat.rehome(show.home);
    },
  };
}
