// Where a cat is. It's one value that is only ever replaced whole, by the changes below, so the things read from it
// can't disagree with each other.
import type { PoseName } from '../art/cats.ts';
import type { Body, Carry, Floor, Jumping, OnSpot, Over, Petting, Place, Point, Scene, SpotName, Spots } from '../types.ts';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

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

/**
 * Where one cat is, and the only ways that changes. An act can't reach this from the cat, so it can't start a jump and
 * leave it unfinished: only the whole movements ask for it (`whereaboutsOf` in cat.ts), and each of those ends on the
 * floor or a spot.
 */
export class Whereabouts {
  // She's on her own somewhere, or carried by something that says where she is. A carried cat has no place, and
  // nobody petting her.
  body: Body;
  scene: Pick<Scene, 'places'>;

  constructor(scene: Pick<Scene, 'places'>, [x, y]: Point) {
    this.scene = scene;
    this.body = { kind: 'onHerOwn', place: floor(x, y), petting: null };
  }

  /** Where she is, or null while she's carried. */
  get place(): Place | null {
    return this.body.kind === 'onHerOwn' ? this.body.place : null;
  }

  get petting(): Petting | null {
    return this.body.kind === 'onHerOwn' ? this.body.petting : null;
  }

  /** The spot she's on, or jumping from. */
  get perch(): SpotName | null {
    const { place } = this;
    if (place?.kind === 'spot') return place.spot;
    return place?.kind === 'jumping' && place.from.kind === 'spot' ? place.from.spot : null;
  }

  /** Where that is in the room, and the row of floor she counts as standing on. The drawing says how far a jump has got. */
  onScreen(pose: PoseName, frame: number): [x: number, y: number, row: number] {
    return this.body.kind === 'carried' ? this.body.by.holds() : screenOf(this.body.place, this.scene.places, pose, frame);
  }

  /** Moves her within the place she's in: along the floor, about on a spot, or through a jump. */
  moveTo(x: number, y: number) {
    this.#put(moved(this.#placed('floor', 'spot', 'jumping'), x, y, this.scene.places));
  }

  /** Starts a jump to a spot, or to the floor (null). */
  leap(to: SpotName | null, over: Over | null = null) {
    const from = this.#placed('floor', 'spot');
    const [x, y] = screenOf(from, this.scene.places, 'stand', 0);
    this.#put(leap(from, to, [x, y], over));
  }

  /** Leaves the ground, with her shadow on that row of floor if it falls on the floor at all. */
  takeOff(shadow: number | undefined) {
    this.#put({ ...this.#placed('jumping'), shadow });
  }

  land() {
    this.#put(land(this.#placed('jumping'), this.scene.places));
  }

  /** Walks onto a spot that needs no jump. */
  stepInto(spot: SpotName) {
    const { across, depth } = this.#placed('floor');
    this.#put(onSpot(this.scene.places, spot, across, depth));
  }

  /** Walks back off it. */
  stepOut() {
    const [x, y] = screenOf(this.#placed('spot'), this.scene.places, 'stand', 0);
    this.#put(floor(x, y));
  }

  /** Hands her to something that carries her from now on: a ride she has jumped onto, or the octopus from anywhere. */
  carriedBy(by: Carry) {
    this.body = { kind: 'carried', by };
  }

  /** Ends that. She comes down already jumping, to land on the floor. */
  setDown() {
    if (this.body.kind !== 'carried') throw new Error('only a carried cat can be set down');
    const [x, y] = this.body.by.holds();
    this.body = { kind: 'onHerOwn', place: leap(floor(x, y), null, [x, y], null), petting: null };
  }

  /** Puts her on a spot, or the floor (null), outright, whatever she was in the middle of. For setting a room up. */
  startAt(spot: SpotName | null, x: number, y: number) {
    this.body = { kind: 'onHerOwn', place: spot ? onSpot(this.scene.places, spot, x, y) : floor(x, y), petting: null };
  }

  /** Being petted is a pause laid over what she's doing. Only a cat on the floor or a spot has one. */
  setPetting(petting: Petting | null) {
    if (this.body.kind === 'onHerOwn' && this.body.place.kind !== 'jumping') this.body = { ...this.body, petting };
  }

  // The place she's in, which must be one of these kinds.
  #placed<Kind extends Place['kind']>(...kinds: Kind[]) {
    if (this.body.kind === 'carried') throw new Error("a carried cat can't do that");
    return expect(this.body.place, ...kinds);
  }

  // A jump drops the petting.
  #put(place: Place) {
    this.body = { kind: 'onHerOwn', place, petting: place.kind === 'jumping' ? null : this.petting };
  }
}
