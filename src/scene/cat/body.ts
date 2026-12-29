// A cat's body: where she is, which way she's turned, and what she's doing. Each is one value that is only ever
// replaced whole, by the transitions below, so the things read from it can't disagree with each other.
import type { PoseName } from '../art/cats.ts';
import type { Act, Body, Carry, Cat, Doing, Floor, Gait, Jumping, Meeting, OnSpot, Over, Petting, Place, PlaceChanges, Plan, Point, SpotName, Spots, Stance } from '../types.ts';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// ── Where she is ────────────────────────────────────────────────────────────────────────────────────────────────

const floor = (across: number, depth: number): Floor => ({ kind: 'floor', across, depth });

function onSpot(places: Spots, spot: SpotName, x: number, y: number): OnSpot {
  const [seatX, seatY] = places[spot]?.at ?? [0, 0];
  return { kind: 'spot', spot, off: [x - seatX, y - seatY] };
}

const leap = (from: Floor | OnSpot, to: SpotName | null, at: Point, over: Over | null): Jumping =>
  ({ kind: 'jumping', from, to, at, over, shadow: undefined });

/** She lands at the spot she took off for, or on the floor under her. */
const land = ({ to, at: [x, y] }: Jumping, places: Spots): Floor | OnSpot => to ? onSpot(places, to, x, y) : floor(x, y);

/** The same place, with her at (x, y) in it. */
function moved(place: Place, x: number, y: number, places: Spots): Place {
  switch (place.kind) {
    case 'floor': return floor(x, y);
    case 'spot': return onSpot(places, place.spot, x, y);
    case 'jumping': return { ...place, at: [x, y] };
  }
}

/** A transition was asked of a place it doesn't start from. That's a mistake in an act, not something to recover. */
function expect<Kind extends Place['kind']>(place: Place, ...kinds: Kind[]): Extract<Place, { kind: Kind }> {
  if (!kinds.includes(place.kind as Kind)) throw new Error(`a cat ${place.kind} can't do that`);
  return place as Extract<Place, { kind: Kind }>;
}

// The drawing of each jump at which she passes from the row of floor she left to the one she's going to.
const CROSSES_AT: Record<string, number> = { jumpAway: 9, hopAway: 4, leap: 4, drop: 4, jumpToward: 2, hopToward: 3 };

// How far forward a jump has got between the two rows of floor it joins. A jump away stays in front of things until
// she's pulled herself up, and one toward us starts behind them.
function rowBetween([from, to, fromX, toX]: Over, x: number, pose: PoseName, frame: number) {
  const crossing = CROSSES_AT[pose];
  if (crossing) return frame < crossing ? from : to;
  if (toX === fromX) return from;
  return from + (to - from) * clamp((x - fromX) / (toX - fromX), 0, 1);
}

/** Where a place puts her: x and y on the screen, and the row of floor she's over. */
function screenOf(place: Place, places: Spots, pose: PoseName, frame: number): [x: number, y: number, row: number] {
  switch (place.kind) {
    case 'floor': return [place.across, place.depth, place.depth];
    case 'spot': {
      const [seatX, seatY] = places[place.spot]?.at ?? [0, 0];
      const [x, y] = [seatX + place.off[0], seatY + place.off[1]];
      return [x, y, places[place.spot]?.depth ?? y];
    }
    case 'jumping': {
      const { from, at: [x, y], over } = place;
      const leftFrom = from.kind === 'spot' ? places[from.spot]?.depth : undefined;
      return [x, y, over ? rowBetween(over, x, pose, frame) : leftFrom ?? y];
    }
  }
}

// ── Which way she's turned ──────────────────────────────────────────────────────────────────────────────────────

// The eight ways a walking cat is drawn, clockwise from screen right: the suffix of the pose for each.
export const views = ['', 'FrontAngle', 'Toward', 'FrontAngle', '', 'BackAngle', 'Away', 'BackAngle'] as const;
/** The drawing of a gait from one of the eight views. A stalk is only drawn side on, so it borrows the walk. */
export function gaitPose(gait: Gait, view: number): PoseName {
  const suffix = views[view];
  return suffix ? `${gait === 'stalk' ? 'walk' : gait}${suffix}` : gait;
}
export const facingOf = (view: number) => view > 2 && view < 6 ? -1 : 1;

// Headings are twentieths of a circle, clockwise from screen right, so 5 looks at us and 15 away.
const HEADING_OF_VIEW = [0, 3, 5, 7, 10, 13, 15, 17];
const LOOKS: Record<string, number> = { jumpAway: 15, hopAway: 15, jumpToward: 5, hopToward: 5 };
const mirrored = (heading: number) => (30 - heading) % 20;

// The drawing of a cat standing turned to a heading. The two steps nearest side-on from behind show one eye, so they
// borrow the full face from the matching front turn.
function turnDrawing(heading: number): [pose: PoseName, frame: number] {
  if (heading <= 10) return ['turnFront', heading];
  const frame = 20 - heading;
  return [frame === 1 || frame === 9 ? 'turnFront' : 'turnBack', frame];
}

type Drawn = { pose: PoseName; frame: number; facing: number; heading: number };

function drawn(stance: Stance): Drawn {
  switch (stance.kind) {
    // Held in one drawing of a pose, as drawn or mirrored.
    case 'posed': {
      const { pose, frame, mirror } = stance;
      return { pose, frame, facing: mirror, heading: LOOKS[pose] ?? (mirror > 0 ? 0 : 10) };
    }
    // Standing still, part of the way round. Each heading has two drawings, one the mirror of the other heading's;
    // `flipped` picks the mirrored one, so a turn begun facing left keeps the drawings it began with.
    case 'turned': {
      const { heading, flipped } = stance;
      const [pose, frame] = turnDrawing(flipped ? mirrored(heading) : heading);
      return { pose, frame, facing: flipped ? -1 : 1, heading };
    }
    case 'walking': {
      const { gait, view, frame } = stance;
      return { pose: gaitPose(gait, view), frame, facing: facingOf(view), heading: HEADING_OF_VIEW[view] };
    }
  }
}

// ── What's between two cats ─────────────────────────────────────────────────────────────────────────────────────

// Kept once, on a value the pair shares, so neither can be left holding half of it. It's one thing at a time: a
// greeting or a chase, which the caller starts and the other joins when she's free to play her `part`, or a cuddle.
export const greeting = (caller: Cat, part: Act): Meeting => ({ kind: 'greet', caller, called: caller.other, part, joined: false });
export const chasing = (caller: Cat, part: Act): Meeting => ({ kind: 'chase', caller, called: caller.other, part, joined: false });

const freshAct = (plan: Plan<unknown> | null = null, doing: string | null = null): Doing =>
  ({ plan, doing, reserved: [], calm: false, going: null });

// ── The cat ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** What a cat is made from: her scene, her coat, and whatever the scene keeps on her. */
type Makings = { scene: Cat['scene']; coat: Cat['coat'] } & Record<string, unknown>;

const changes = new WeakMap<Cat, PlaceChanges>();
/** For the whole movements only: the jump players, the hops onto the octopus and Matic, the swallow and the litter robot. */
export const changesOf = (cat: Cat) => changes.get(cat)!;
/** Puts her on a spot, or the floor (null), outright. For setting a room up. */
export const placeAt = (cat: Cat, spot: SpotName | null, x: number, y: number) => changesOf(cat).startAt(spot, x, y);

export function embody(makings: Makings, [x, y]: Point, pose: PoseName = 'stand'): Cat {
  const cat = makings as unknown as Cat;
  const places = () => cat.scene.places;

  // She's on her own somewhere, or carried by something that says where she is. A carried cat has no place, and
  // nobody petting her.
  let body: Body = { kind: 'onHerOwn', place: floor(x, y), petting: null };
  let stance: Stance = { kind: 'posed', pose, frame: 0, mirror: 1 };

  const screen = () => body.kind === 'carried'
    ? body.by.holds()
    : screenOf(body.place, places(), cat.pose, cat.frame);
  const place = () => body.kind === 'onHerOwn' ? body.place : null;
  /** The place she's in, which must be one of these kinds. */
  const placed = <Kind extends Place['kind']>(...kinds: Kind[]) => {
    if (body.kind === 'carried') throw new Error("a carried cat can't do that");
    return expect(body.place, ...kinds);
  };
  // A jump drops the petting: only a cat on the floor or a spot can be petted.
  const put = (next: Place) => {
    const petting = body.kind === 'onHerOwn' && next.kind !== 'jumping' ? body.petting : null;
    body = { kind: 'onHerOwn', place: next, petting };
  };

  const read = <Key extends keyof Drawn>(key: Key) => ({ get: () => drawn(stance)[key], enumerable: true });
  Object.defineProperties(cat, {
    x: { get: () => screen()[0], enumerable: true },
    y: { get: () => screen()[1], enumerable: true },
    at: { get: () => { const [x, y, row] = screen(); return { across: x, depth: row, height: row - y }; } },
    // The spot she's on, or jumping from.
    perch: {
      get: () => {
        const here = place();
        if (here?.kind === 'spot') return here.spot;
        return here?.kind === 'jumping' && here.from.kind === 'spot' ? here.from.spot : null;
      },
      enumerable: true,
    },
    ground: { get: () => { const here = place(); return here?.kind === 'jumping' ? here.shadow : undefined; } },
    body: { get: () => body },
    stance: { get: () => stance },
    holder: { get: () => body.kind === 'carried' ? body.by : null },
    tossed: { get: () => body.kind === 'carried' && body.by.kind !== 'riding' },
    hidden: { get: () => body.kind === 'carried' && body.by.kind === 'swallowed' },
    petted: { get: () => body.kind === 'onHerOwn' && !!body.petting, enumerable: true },
    nodding: { get: () => body.kind === 'onHerOwn' && !!body.petting?.nod },
    pose: read('pose'), frame: read('frame'), facing: read('facing'), heading: read('heading'),
    // While she's mid-stride: the drawing with her paws planted, and the exact way she's going.
    step: { get: () => stance.kind === 'walking' ? stance.step : null },
    bearing: { get: () => stance.kind === 'walking' ? stance.bearing : null },
  });

  // Moves her within the place she's in: along the floor, about on a spot, or through a jump.
  cat.moveTo = (x, y) => put(moved(placed('floor', 'spot', 'jumping'), x, y, places()));
  // The changes from one place to another, kept off the cat herself: see `PlaceChanges`.
  changes.set(cat, {
    // Starts a jump to a spot, or to the floor (null).
    leap: (to, over = null) => put(leap(placed('floor', 'spot'), to, [cat.x, cat.y], over)),
    // Leaves the ground, with her shadow on that row of floor if it falls on the floor at all.
    takeOff: (shadow) => put({ ...placed('jumping'), shadow }),
    land: () => put(land(placed('jumping'), places())),
    // Walks onto a spot that needs no jump, and back off it.
    stepInto: (spot) => { const { across, depth } = placed('floor'); put(onSpot(places(), spot, across, depth)); },
    stepOut: () => { placed('spot'); put(floor(cat.x, cat.y)); },
    // Hands her to something that carries her from now on: a ride she has jumped onto, or the octopus from anywhere.
    carriedBy: (by: Carry) => { body = { kind: 'carried', by }; },
    // Ends that. She comes down already jumping, to land on the floor.
    setDown: () => {
      if (body.kind !== 'carried') throw new Error("only a carried cat can be set down");
      const [x, y] = body.by.holds();
      body = { kind: 'onHerOwn', place: leap(floor(x, y), null, [x, y], null), petting: null };
    },
    // Puts her on a spot, or the floor (null), outright: for setting a scene, and moving to another room.
    startAt: (spot, x, y) => {
      body = { kind: 'onHerOwn', place: spot ? onSpot(places(), spot, x, y) : floor(x, y), petting: null };
    },
  });

  // The same cat in another room: where she is is kept, read against the new room.
  cat.rehome = (scene) => { makings.scene = scene; };

  const stand = (next: Stance) => { stance = next; };
  // Shows a drawing without turning her.
  cat.show = (pose = cat.pose, frame = cat.frame) => {
    if (pose !== cat.pose || frame !== cat.frame) stand({ kind: 'posed', pose, frame, mirror: cat.facing });
  };
  // Turns her on the spot, one drawing at a time.
  cat.pivotTo = (heading, flipped = false) => {
    const turned = (heading + 20) % 20;
    stand({ kind: 'turned', heading: flipped ? mirrored(turned) : turned, flipped });
  };
  // Faces her left (-1) or right (1) at once. For setting a scene, and for moves drawn to end the other way round.
  cat.snapTo = (side) => {
    if (side !== cat.facing) stand({ kind: 'posed', pose: cat.pose, frame: cat.frame, mirror: side });
  };
  cat.stride = (gait, view, frame, bearing, step) => stand({ kind: 'walking', gait, view, frame, bearing, step });
  // Stops a walk where it is, with her paws no longer planted.
  cat.halt = () => {
    if (stance.kind === 'walking') stand({ kind: 'posed', pose: cat.pose, frame: cat.frame, mirror: cat.facing });
  };

  // Being petted is a pause laid over what she's doing. Only a cat on the floor or a spot has one.
  cat.pet = (start) => {
    if (body.kind !== 'onHerOwn' || body.place.kind === 'jumping') return;
    const pause: Petting = body.petting ?? { plan: null, again: false, nod: false };
    pause.again = true;
    pause.plan ??= start?.(pause) ?? null;
    body = { ...body, petting: pause.plan ? pause : null };
  };
  cat.stopPetting = () => { if (body.kind === 'onHerOwn' && body.petting) body = { ...body, petting: null }; };
  // Runs the pause for a moment. False when there's none.
  cat.purr = (dt) => {
    const pause = body.kind === 'onHerOwn' ? body.petting : null;
    if (!pause?.plan) return false;
    if (pause.plan.next(dt).done && body.kind === 'onHerOwn' && body.petting === pause) cat.stopPetting();
    return true;
  };

  engage(cat);
  return cat;
}

/** Gives her what she's doing, and her side of what's between her and the other cat. */
function engage(cat: Cat) {
  cat.act = freshAct();
  cat.pair = { together: null };
  // Something the page has asked her to do next.
  let asked: Act | null = null;
  cat.ask = (act) => { asked = act; };

  const meeting = () => cat.pair.together && cat.pair.together.kind !== 'cuddle' ? cat.pair.together : null;
  /** The meeting she's been called to and hasn't joined yet. */
  const waiting = () => {
    const called = meeting();
    return called?.called === cat && !called.joined ? called : null;
  };
  // Starts something with the other cat, unless something is between them already.
  cat.invite = (start) => {
    if (cat.pair.together) return false;
    cat.pair.together = start;
    return true;
  };
  // What she does next, if it isn't up to her: her part of what the other cat started, or what the page asked for.
  cat.next = () => {
    const called = waiting();
    if (called) {
      cat.pair.together = { ...called, joined: true };
      return called.part;
    }
    const act = asked;
    asked = null;
    return act;
  };
  // Ends the greeting or chase she started, for both at once.
  cat.leave = () => { if (meeting()?.caller === cat) cat.pair.together = null; };
  // Ends a greeting or chase whoever started it, and forgets what the page asked for.
  cat.dismiss = () => {
    asked = null;
    if (meeting()) cat.pair.together = null;
  };
  // Ends whatever is between the pair.
  cat.part = () => {
    asked = null;
    cat.pair.together = null;
  };
  // Starts her on a new plan. Everything about the old one goes with it, except a petting she's in the middle of.
  cat.begin = (plan, doing = null) => { cat.act = freshAct(plan, doing); };

  Object.defineProperties(cat, {
    // The spots nobody else may use: the one she's on and any she's kept for the rest of what she's doing.
    claims: { get: () => [...new Set([cat.perch, ...cat.act.reserved])].filter(Boolean), enumerable: true },
    doing: { get: () => cat.act.doing, enumerable: true },
    cuddling: { get: () => cat.pair.together?.kind === 'cuddle' },
    // Whether she has something to get to as soon as she's free.
    wanted: { get: () => !!waiting() || !!asked },
  });
}

/** Makes two cats a pair, sharing one record of what's between them. */
export function pairUp(a: Cat, b: Cat): [Cat, Cat] {
  a.pair = b.pair = { together: null };
  Object.defineProperty(a, 'other', { value: b });
  Object.defineProperty(b, 'other', { value: a });
  return [a, b];
}
