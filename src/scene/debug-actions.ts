// The Debug panel's buttons: each sets the room up for one act and has a cat do it straight away.
import { whereaboutsOf } from './cat/cat.ts';
import { live } from './cat/decide.ts';
import { rest, snuggle, sprawl, squashOctopus, wake, zoomies } from './cat/furniture.ts';
import { inspect, litter } from './cat/litter-robot.ts';
import { birds, dance, flick, nibble, spoil, unplug } from './cat/mischief.ts';
import { between, clamp, go, groom, hold, sit } from './cat/moves.ts';
import { chase, greet, loaf } from './cat/social.ts';
import type { Matic } from './matic/matic.ts';
import { fine, playBirds, resting, slideshow, unknocked } from './room/gadgets.ts';
import type { Home } from './room/layout.ts';
import { drum } from './room/overlays.ts';
import { freshLeaves, wholeLeaves } from './room/plant.ts';
import type { Cat } from './cat/cat.ts';
import type { Plan, RoomState, SpotName } from './types.ts';

const settle = (place: SpotName, how: (cat: Cat) => Plan<unknown>) => function* (cat: Cat): Plan { if (yield* go(cat, place)) yield* how(cat); };
const atCouch = ({ places }: Home) => places.couch.foot![0];
const atTree = ({ places }: Home) => places.den.foot![0];
const atDesk = ({ places }: Home) => places.chair!.foot![0];
const midFloor = ({ floor }: Home) => (floor.left + floor.right) / 2;

/**
 * One button: an act for a cat, or a trip for Matic. `x` is where it happens, `fits` whether this room has what it
 * needs, and `ready` sets the room up for it. `pair` acts need the other cat awake, `asleep` ones need her napping
 * in the tree, `night` ones only work after dark, and `only` keeps the button to one cat.
 */
/** An act that can be told it was asked for, to skip the wait before it. */
type AskedAct = (cat: Cat, roomState: RoomState, asked?: boolean) => Plan<unknown>;
type Ask = {
  act?: AskedAct; matic?: 'clean' | 'ride';
  x?: (home: Home) => number; fits?: (home: Home) => boolean | undefined; ready?: (roomState: RoomState) => void;
  pair?: boolean; asleep?: boolean; night?: boolean; only?: number;
};
// `cat.act.doing` shows each act's name, so the unnamed ones here have to stay unnamed.
const ASKS: Record<string, Ask> = {
  'Vacuum': { matic: 'clean' },
  'Ride Matic': { matic: 'ride' },
  'Use litter robot': {
    act: litter, x: () => drum.x, fits: ({ room }: Home) => room.extras,
    ready: (roomState: RoomState) => { roomState.cycling = roomState.odor = 0; },
  },
  'Watch it clean': {
    act: inspect, x: () => drum.x, fits: ({ room }: Home) => room.extras,
    ready: (roomState: RoomState) => { roomState.cycling = 30; },
  },
  'Wide eyes': { only: 1, act: function* (cat: Cat): Plan { cat.stare = 6; yield* sit(cat, 6); } },
  'Lick paw': { act: (cat: Cat) => groom(cat, 7) },
  'Nap in tree': { act: settle('top', (cat: Cat) => rest(cat, 12)), x: atTree },
  'Squash octopus': { act: squashOctopus, x: atCouch },
  'Nap on sofa': { act: settle('couch', (cat: Cat) => rest(cat, 12)), x: atCouch },
  'Loaf on sofa': { act: settle('couch', (cat: Cat) => loaf(cat, 10)), x: atCouch },
  'Sprawl on sofa': { act: settle('couch', (cat: Cat) => sprawl(cat, 10)), x: atCouch },
  'Smack monitor': {
    act: unplug, x: atDesk, fits: ({ room }: Home) => room.desk,
    ready: (roomState: RoomState) => { roomState.monitor = slideshow; },
  },
  'Watch birds': {
    act: birds, x: atDesk, fits: ({ room }: Home) => room.desk,
    ready: (roomState: RoomState) => { roomState.monitor = playBirds(30); },
  },
  'Ruin 3D print': {
    act: spoil, x: ({ places }: Home) => places.cart!.foot![0], fits: ({ room }: Home) => room.printer,
    ready: (roomState: RoomState) => { roomState.printer = fine; },
  },
  'Break leaf': {
    act: nibble, x: ({ plant }: Home) => plant.front.paws.x - 30, fits: ({ room }: Home) => room.extras,
    ready: (roomState: RoomState) => { if (!wholeLeaves(roomState).length) roomState.leaves = freshLeaves(); },
  },
  'Lamp off': { act: flick, x: atCouch, night: true },
  'Dance pad': { act: dance, x: ({ floor }: Home) => floor.left },
  'Zoomies': { act: zoomies },
  'Say hi': { act: greet, pair: true },
  'Chase': { act: chase, pair: true },
  'Share the tree': { act: snuggle, x: atTree, asleep: true },
};

export const listAsks = (home: Home, roomState: RoomState) => Object.entries(ASKS).map(([name, { fits, night, only }]) => (
  { name, only, fits: !fits || !!fits(home), night: !!night, ready: !night || roomState.dark }
));

// The asked cat stands beside where it happens, and the other waits at the far end or asleep in the tree.
function placePair(cat: Cat, at: number, asleep = false) {
  const { other, scene: { floor, places } } = cat;
  const side = at - 44 >= floor.left ? -1 : 1;
  const far = at - floor.left > floor.right - at ? floor.left : floor.right;
  whereaboutsOf(cat).startAt(null, clamp(at + side * 44, floor.left, floor.right), 112);
  if (asleep) {
    other.show('sleep');
    whereaboutsOf(other).startAt('top', ...places.top.at);
  } else whereaboutsOf(other).startAt(null, far, 122);
  if (cat.x > at) cat.snapTo(-1);
  if (other.x > cat.x) other.snapTo(-1);
}

function* sleepThenWake(cat: Cat): Plan {
  yield* hold(cat, 'sleep', between(9, 16), 1.2);
  yield* wake(cat);
}

// Drops what both cats are doing and starts over close to where the sequence happens, so nothing is in the way.
export function ask({ home, cats, roomState, matic }: { home: Home; cats: Cat[]; roomState: RoomState; matic: Matic }, name: string, cat: Cat) {
  const { other } = cat;
  const { x = midFloor, ready, pair, asleep, ...what } = ASKS[name];
  roomState.octopus = resting;
  cat.endEverything();
  if (matic.active) matic.reset();
  for (const leaf of Object.values(roomState.leaves)) leaf.pose = null;
  for (const each of cats) {
    each.begin(null);
    each.stopPetting();
    each.stare = 0;
    each.heart = 0;
    each.halt();
    each.snapTo(1);
    each.show('stand', 0);
  }
  placePair(cat, x(home), asleep);
  if (pair) other.needs.sleepy = Math.min(other.needs.sleepy, 0.2);
  roomState.lamp = unknocked(roomState.lamp);
  if (what.matic) return matic.start(cat, what.matic === 'ride', true);
  const act = what.act!;
  ready?.(roomState);
  cat.last = act;
  other.begin(live(other, roomState, asleep ? sleepThenWake : (cat: Cat) => sit(cat, 20)));
  cat.begin(live(cat, roomState, function* (cat: Cat): Plan {
    while (pair && !other.act.calm) yield;
    yield* act(cat, roomState, asleep);
  }), act.name);
  for (const each of cats) each.act.plan!.next();
}
