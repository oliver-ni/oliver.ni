import { leafArt } from '../art/leaves.ts';
import { descent, face, FPS, hold, open, walk } from '../cat/moves.ts';
import type { Route } from '../matic/trip.ts';
import { plushHop } from '../octopus/hop.ts';
import { nearOf } from './depth.ts';
import { LAMP_IN, lightsOf, PRINTER_X, ROOMS } from './light.ts';
import type { Room, RoomName } from './light.ts';
import { drum } from './overlays.ts';
import type { Cat } from '../cat/cat.ts';
import type { Gait, Plan, Point, Spot, SpotName, Spots } from '../types.ts';

const FLOOR = { left: 106, right: 265, top: 110, bottom: 124 };
// Places off the floor, and the place each one is reached from. `at` is where a cat there is drawn and `depth` is the row
// of floor underneath, so she's `depth - at[1]` pixels up. `foot` is the spot on the floor to jump from.
// `faces` is which way she ends up after a jump, when it isn't the way she was going.
/** The furniture a cat can be on. Written out, because deriving it from the table below would be circular. */
export type PerchName = 'den' | 'basket' | 'top' | 'plush' | 'couch' | 'backrest' | 'cart' | 'chair' | 'deskLeft' | 'deskRight';
const PERCHES: Record<PerchName, Spot> = {
  den: { at: [190, 72], depth: 100, foot: [213, 110], through: true, rebound: true },
  basket: { at: [176, 64], depth: 100, from: 'den' },
  top: { at: [190, 48], depth: 94, from: 'basket' },
  plush: { at: [125, 74], depth: 100, from: 'couch', hop: hopOnPlush },
  couch: { at: [146, 81], depth: 100, foot: [168, 110], through: true, clear: 170, stride: 7, approach: approachCouch },
  // On top of the back cushions, within reach of the lamp.
  backrest: { at: [153, 66], depth: 92, from: 'couch', faces: -1 },
  // On top of the sofa arm, within reach of the printer.
  cart: { at: [106 + PRINTER_X, 77], depth: 100, foot: [128, 111] },
  chair: { at: [246, 84], depth: 100, foot: [212, 112] },
  deskLeft: { at: [241, 58], depth: 92, from: 'chair' },
  deskRight: { at: [251, 58], depth: 92, from: 'chair' },
};
// Whether the other cat is somewhere that gets in the way of a route.
function blocked(cat: Cat, to: SpotName | null, falling: (SpotName | null)[], rising: SpotName[]) {
  // Leave room for the trailing tail and a clear landing on the return hop.
  const sofa = (name: SpotName) => ['cart', 'backrest', 'couch'].includes(name);
  if (to === 'plush' && cat.other.claims.some(sofa)) return true;
  if (cat.other.claims.includes('plush') && rising.some(sofa)) return true;
  // The jump from the den crosses the opening. The inspector also
  // stands with its tail across the landing from the couch.
  if (cat.other.claims.includes('drum')) {
    const from = falling.includes(null) && descent(cat.scene.places, cat.perch).at(-1);
    if (from === 'den' || rising.includes('den')) return true;
    if (cat.other.act.doing === 'inspect' && (from === 'couch' || rising.includes('couch'))) return true;
  }
  return false;
}

// Around the inspector at the litter robot.
function detour(cat: Cat, dx: number, y: number) {
  const inTheWay = cat.other.claims.includes('drum') && Math.abs(cat.x - drum.x) < 50 && Math.abs(dx) > 10;
  return inTheWay ? Math.max(116, y) : y;
}

function* hopOnPlush(cat: Cat, up: boolean): Plan {
  if (up) {
    yield* face(cat, cat.scene.places.plush.at[0] - cat.x, true);
    yield* hold(cat, 'stand', 0.32);
  }
  yield* plushHop(cat, up, FPS);
}

// Leave room for the nose in profile. The half turn takes the final step.
export function* approachCouch(cat: Cat, gait: Gait): Plan {
  const [x, y] = cat.scene.places.couch.foot!;
  const lead = gait === 'run' ? 7 : 4;
  yield* walk(cat, [cat.x > x ? Math.min(cat.x, x + lead) : x, y], gait, true);
}

// Up onto the couch at a run and straight off again. Lands clear of the octopus.
// The cats meet in front of the coffee table, even when one of them is further back at the litter robot.
/** Something worth a look: where to stand, and the column to face. */
export type Sight = Readonly<{ at: Point; faces: number }>;
type Sights = Readonly<Record<string, Sight>>;
const SIGHTS: Record<'printer' | 'server' | 'plant' | 'monitor' | 'pad', Sight> = {
  printer: { at: [110, 111], faces: 86 },
  server: { at: [252, 112], faces: 235 },
  plant: { at: [254, 113], faces: 279 },
  monitor: { at: [226, 117], faces: 248 },
  pad: { at: [112, 120], faces: 60 },
};
// The octopus leans out over the front of the seat.
export const PLUSH_ROW = 102;
const RUG: Point = [134, 117];

// The rooms for narrower windows have fewer sights, and less floor.
const SMALL_SIGHTS: Record<'pad' | 'tv' | 'tree', Sight> = {
  pad: { at: [118, 120], faces: 60 },
  tv: { at: [116, 114], faces: 56 },
  tree: { at: [160, 112], faces: 190 },
};
const { printer: PRINTER, pad: PAD, monitor: MONITOR } = SIGHTS, TREE = SMALL_SIGHTS.tree;
const FLOOR_ENDS: Record<RoomName, Point> = { wide: [106, 277], full: [106, 265], cosy: [106, 226], snug: [106, 184], small: [111, 182] };
const movedIn = ({ at: [x, y], faces }: Sight, by: number): Sight => ({ at: [x + by, y], faces: faces + by });

function sightsOf(name: RoomName, room: Room): Sights {
  const sights: Record<RoomName, Sights> = {
    full: SIGHTS,
    wide: {
      printer: PRINTER,
      server: movedIn(SIGHTS.server, room.deskIn),
      plant: movedIn(SIGHTS.plant, room.plantIn!),
      monitor: movedIn(SIGHTS.monitor, room.deskIn),
      pad: { at: PAD.at, faces: PAD.faces + room.tvIn },
    },
    cosy: { printer: PRINTER, pad: PAD, tree: TREE, monitor: { at: [204, 117], faces: MONITOR.faces + room.deskIn } },
    snug: { printer: PRINTER, pad: PAD, tree: TREE },
    small: SMALL_SIGHTS,
  };
  return sights[name];
}

// The furniture a room has decides which places it has, so a cat can't be sent to a desk that isn't there.
/** Every room has the tree and the sofa. The cart and the desk come with the printer and the desk. */
type Places = Spots & Required<Pick<Spots, 'den' | 'basket' | 'top' | 'plush' | 'couch' | 'backrest'>>;
function placesOf(room: Room): Places {
  const { den, basket, top, plush, couch, backrest, cart, chair, deskLeft, deskRight } = PERCHES;
  return {
    den: { ...den, foot: room.desk ? den.foot : [171, 110] },
    basket,
    top,
    plush,
    couch,
    backrest: { ...backrest, at: [146 + LAMP_IN, backrest.at[1]] },
    ...(room.printer ? { cart } : {}),
    ...(room.desk ? {
      // Clear of the chair, so the cats jump on from beside it. The plant is on the other side.
      chair: { ...chair, at: [246 + room.deskIn, chair.at[1]], foot: [212 + room.deskIn, 112] },
      // Far enough in that she stays on the desk facing either way. It's narrower in the smaller room.
      deskLeft: { ...deskLeft, at: [(room.extras ? 241 : 243) + room.deskIn, deskLeft.at[1]] },
      deskRight: { ...deskRight, at: [(room.extras ? 251 : 249) + room.deskIn, deskRight.at[1]] },
    } : {}),
  };
}

const frozen = <Value>(value: Value): Value => {
  if (!value || typeof value !== 'object' || ArrayBuffer.isView(value) || Object.isFrozen(value)) return value;
  Object.values(value).forEach(frozen);
  return Object.freeze(value);
};

// One apartment, as it's laid out for one window size. Everything about the room is read from this value.
function makeHome(name: RoomName) {
  const room = ROOMS[name], small = name === 'small';
  const [left, right] = FLOOR_ENDS[name];
  // On the short rug the cats turn right in front of the table. Leave
  // room for the outstretched paws on the diagonal running stride.
  const top = small ? 114 : FLOOR.top;
  return frozen({
    name, room, small,
    floor: { ...FLOOR, left, right, top },
    places: placesOf(room),
    sights: sightsOf(name, room),
    rug: [small ? 144 : 134, RUG[1]] as Point,
    standing: nearOf(name),
    lights: lightsOf(name),
    plant: leafArt(room),
    meetAt: small ? top : 107, blocked, detour,
  });
}
/** One apartment, as it's laid out for one window size. */
export type Home = ReturnType<typeof makeHome>;
const HOMES: Record<RoomName, Home> = {
  wide: makeHome('wide'), full: makeHome('full'), cosy: makeHome('cosy'), snug: makeHome('snug'), small: makeHome('small'),
};
export const homeOf = (name: RoomName) => HOMES[name];

export const favourite = (cat: Cat, names: SpotName[]) => names.find((name) => cat.perch === name || open(cat, name));

// The right dock clears the plant's shadow. In cosy, leave two more
// rows for the chair's casters. Allow for the stalking tail in small.
export function cleaningRoute({ room, small }: Home): Route {
  const route = { lane: 113, front: 122, left: 95 + room.tvIn, lookout: [134, 124] as Point };
  if (room.extras) return { ...route, dock: [290 + room.plantIn!, 110], pickup: 228, bend: 162 };
  const home = room.shown[1] - 17;
  if (room.desk) return { ...route, dock: [home, 112], pickup: 184 };
  // On the phone, turn clear of the pad and leave the cat room beside
  // the table, eight rows back from Matic's first pass.
  if (small) return {
    dock: [home, 108], lane: 115, front: 123, left: 114, pickup: 133,
    lookout: [122, 124], refuge: [155, 107],
  };
  return {
    ...route, dock: [home, 108], pickup: 141,
    lookout: [124, 124], refuge: [171, 103],
  };
}

// Shade the whole sock over the cream rug. Feather the shade across
// a few strides at its edge, with a little extra depth under the toes.
export function rugShade({ small }: Pick<Home, 'small'>, x: number, y: number) {
  const flare = (y - 89) * 5 / 28;
  const left = (small ? 110 : 104) - flare;
  const right = (small ? 159 : 165) + flare;
  const distance = Math.max(left - x, x - right, 93 - y, y - 116, 0);
  return Math.max(0, 1 - distance / 10);
}
// The sofa's right arm stands in front of a cat on the seat, so nothing of her shows past it.
export const behindArm = (cat: Cat, x: number, y: number) => {
  if (x < 157) return false;
  // Her tail trails over the arm as she comes down, then rises across its top edge.
  if (cat.pose === 'leap') return y >= ({ 4: 75, 6: 71 }[cat.frame] ?? 70);
  if (x >= 163) return true;
  // Only the toes of the resting paw curl over the piping.
  const resting = cat.pose === 'sofaLying' || (cat.pose === 'sofaLie' && cat.frame >= 2);
  if (resting && x >= 159) return y >= 79;
  const over = cat.facing > 0 && (cat.pose !== 'turnFront' || cat.frame < 5);
  return y >= (over ? 76 : 70);
};
// Only the floor jump crosses the front of the arm. The hip and tail
// are still on our side for the first two beats of the pull-up.
export function behindSofa(cat: Cat) {
  if (!cat.claims.includes('couch')) return false;
  if (cat.pose === 'jumpAway') return cat.frame >= 9;
  if (cat.pose === 'jumpToward') return cat.frame < 2;
  if (cat.pose === 'hopToward') return cat.frame >= 3;
  return true;
}
