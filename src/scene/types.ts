// The shapes everything else is written against. Each state is a union of variants tagged by `kind`.

import type { MaticState } from './matic.ts';
import type { Screen } from './screens.ts';
import type { PoseName } from './cats.ts';
import type { Coat, Drawing } from './cats.ts';
import type { Home, PerchName } from './home.ts';

export type Point = [x: number, y: number];
export type Rgb = number[];
/** A plan is a generator that is handed the seconds since it last ran each time it's resumed. */
export type Plan<Result = void> = Generator<undefined, Result, number>;

// ── Where a cat is ──────────────────────────────────────────────────────────────────────────────────────────────

/** A spot a cat can be on or keep to herself: furniture she perches on, or something only one cat can be at. */
export type SpotName = PerchName | 'drum' | 'matic' | 'octopus' | 'plant';
export type Floor = Readonly<{ kind: 'floor'; across: number; depth: number }>;
/** On a spot, `off` pixels from where it seats her. */
export type OnSpot = Readonly<{ kind: 'spot'; spot: SpotName; off: Point }>;
/** The two rows of floor a jump goes between, and where across it starts and ends. */
export type Over = [fromRow: number, toRow: number, fromX: number, toX: number];
/** Between two places. `to` is the spot she lands on, or null for the floor; `shadow` the row her shadow falls on. */
export type Jumping = Readonly<{
  kind: 'jumping'; from: Floor | OnSpot; to: SpotName | null; at: Point; over: Over | null; shadow: number | undefined;
}>;
export type Place = Floor | OnSpot | Jumping;

/** Something that carries a cat and says where she is: Matic's lid, or the octopus. */
export type Carry = Riding | Tossed | Swallowed;
type Holds = () => [x: number, y: number, row: number];
/** Sitting on Matic's lid. */
export type Riding = Readonly<{ kind: 'riding'; holds: Holds }>;
/** Tumbling in the octopus's gust: how small she's drawn, how many quarter turns round, and in which fur. */
export type Tossed = Readonly<{ kind: 'tossed'; holds: Holds; size: number; turn: number; fur: Map<string, Rgb> | null }>;
/** Inside the octopus, out of sight. */
export type Swallowed = Readonly<{ kind: 'swallowed'; holds: Holds }>;
/** One dot of a drawing: where it goes and its colour. */
export type Dab = [x: number, y: number, rgb: Rgb];
export type Petting = { plan: Plan | null; again: boolean; nod: boolean };
export type Body =
  | Readonly<{ kind: 'onHerOwn'; place: Place; petting: Petting | null }>
  | Readonly<{ kind: 'carried'; by: Carry }>;

// ── Which way she's turned ──────────────────────────────────────────────────────────────────────────────────────

export type Side = 1 | -1 | number;
/** The three ways of getting across the floor. */
export type Gait = 'walk' | 'run' | 'stalk';

export type Stance =
  | Readonly<{ kind: 'posed'; pose: PoseName; frame: number; mirror: Side }>
  | Readonly<{ kind: 'turned'; heading: number; flipped: boolean }>
  | Readonly<{ kind: 'walking'; gait: Gait; view: number; frame: number; bearing: number; step: Step }>;

/** One drawn step of a walk: the drawing, where each paw is planted, the drawing leaned to the way she's going, and the view it's from. */
export type Step = Readonly<{ cells: Drawing; feet: (Point | null)[]; normal: Drawing; wide: Drawing; view: number }>;

// ── What she's doing ────────────────────────────────────────────────────────────────────────────────────────────

/** Something a cat does: a function that makes the plan for it. */
export type Act = (cat: Cat, sky: Sky) => Plan<unknown>;
export type Doing = {
  plan: Plan<unknown> | null; doing: string | null; reserved: SpotName[]; calm: boolean; going: Point | null;
  pressure?: number;
};

/** What's between the two cats, kept once. */
export type Meeting = Readonly<{ kind: 'greet' | 'chase'; caller: Cat; called: Cat; part: Act; joined: boolean }>;
export type Cuddle = Readonly<{
  kind: 'cuddle'; joiner: Cat | null; sleeper: Cat; stirring: boolean; nest: Nest | null; left: Cat | null;
}>;
export type Interaction = Meeting | Cuddle;
/** The drawing of the basket with one or both cats in it. */
/** A dot of the shared curl, and whose fur it is. */
export type NestCell = [x: number, y: number, rgb: Rgb, coat: Coat];
/** The two cats curled up as one drawing. `behind` is what's left when the cat in front goes. */
export type Nest = { cells: NestCell[]; behind?: NestCell[]; backCoat?: Coat; lift?: number };

// ── The room ────────────────────────────────────────────────────────────────────────────────────────────────────

export type Spot = Readonly<{
  at: Point; depth: number; from?: SpotName; foot?: Point; faces?: number; through?: boolean; rebound?: boolean;
  clear?: number; stride?: number;
  approach?: (cat: Cat, gait: Gait) => Plan<unknown>;
  hop?: (cat: Cat, up: boolean) => Plan<unknown>;
}>;
/** The spots a scene has. A smaller room has fewer. */
export type Spots = Readonly<Partial<Record<SpotName, Spot>>>;
export type FloorArea = Readonly<{ left: number; right: number; top: number; bottom: number }>;
/** What the reusable moves need to know about wherever the cats are. */
export type Scene = Readonly<{
  floor: FloorArea; places: Spots; meetAt?: number;
  blocked?: (cat: Cat, to: SpotName | null, falling: (SpotName | null)[], rising: SpotName[]) => boolean;
  detour?: (cat: Cat, dx: number, y: number) => number;
}>;

// ── A cat ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type Needs = Record<string, number>;
/** A cat's temperament: how fast each need grows, how much she enjoys acting on it, and her habits. */
export type Nature = Readonly<{ grows: Needs; likes: Record<string, number>; yawns: number; paws: number; wide: number }>;
export interface Cat {
  readonly scene: Home;
  readonly coat: Coat;
  readonly nature: Nature;
  readonly other: Cat;
  needs: Needs;
  stare: number;
  heart: number;
  heartFrom: Point | null;
  last: Act | null;
  seen: Record<string, number>;
  nextStare: number;

  readonly body: Body;
  readonly stance: Stance;
  // Read from her body and stance.
  readonly x: number;
  readonly y: number;
  readonly at: Readonly<{ across: number; depth: number; height: number }>;
  readonly perch: SpotName | null;
  readonly ground: number | undefined;
  readonly holder: Carry | null;
  /** Thrown about by the octopus, in the air or inside it. */
  readonly tossed: boolean;
  readonly hidden: boolean;
  readonly petted: boolean;
  readonly nodding: boolean;
  readonly pose: PoseName;
  readonly frame: number;
  readonly facing: number;
  readonly heading: number;
  readonly step: Step | null;
  readonly bearing: number | null;

  // Read from what she's doing.
  act: Doing;
  pair: { together: Interaction | null };
  readonly claims: SpotName[];
  readonly doing: string | null;
  readonly cuddling: boolean;
  readonly wanted: boolean;

  // The only ways her place changes.
  moveTo(x: number, y: number): void;
  rehome(scene: Cat['scene']): void;

  // The only ways her stance changes.
  show(pose?: PoseName, frame?: number): void;
  pivotTo(heading: number, flipped?: boolean): void;
  snapTo(side: number): void;
  stride(gait: Gait, view: number, frame: number, bearing: number, step: Step): void;
  halt(): void;

  pet(start: ((pause: Petting) => Plan) | null): void;
  stopPetting(): void;
  purr(dt: number): boolean;

  begin(plan: Plan<unknown> | null, doing?: string | null): void;
  ask(act: Act): void;
  invite(meeting: Meeting): boolean;
  next(): Act | null;
  leave(): void;
  dismiss(): void;
  part(): void;
}

/**
 * The changes from one place to another. They aren't on `Cat`, so an act can't start a jump and leave it unfinished:
 * only the whole movements ask for them (`changesOf` in body.ts), and each of those ends on the floor or a spot.
 */
export interface PlaceChanges {
  leap(to: SpotName | null, over?: Over | null): void;
  takeOff(shadow: number | undefined): void;
  land(): void;
  stepInto(spot: SpotName): void;
  stepOut(): void;
  carriedBy(by: Carry): void;
  setDown(): void;
  /** Puts her somewhere outright, whatever she was in the middle of. For setting a room up. */
  startAt(spot: SpotName | null, x: number, y: number): void;
}

// ── The room's gadgets ──────────────────────────────────────────────────────────────────────────────────────────

export type Monitor =
  | Readonly<{ kind: 'slideshow' }>
  | Readonly<{ kind: 'birds'; left: number }>
  | Readonly<{ kind: 'off'; since: number; lasts: number }>;
export type Printer = Readonly<{ kind: 'fine' }> | Readonly<{ kind: 'tangled'; since: number; lasts: number }>;
export type SteadyLamp = Readonly<{ kind: 'follows' }> | Readonly<{ kind: 'on' }>;
export type Lamp = SteadyLamp | Readonly<{ kind: 'off' }> | Readonly<{ kind: 'knocked'; under: SteadyLamp }>;

/** What the octopus looks like: how squashed, where its eyes point, and how far its mouth is open. */
export type OctopusShape = { squash: number; look: Point; mouth: number };
/** A swallowing in progress. The cats it holds are carried by it until it spits them out at their landings. */
export type Swallow = OctopusShape & {
  wind: number; from: number; blink: boolean;
  cheeks: [number, number];
  prey: Cat | null;
  spat: Set<Cat>;
  landings: Map<Cat, Point>;
};
/** Squashed isn't stored: it's a cat on the plush, and how hard she presses is part of her act. */
export type Octopus = Readonly<{ kind: 'resting' }> | Readonly<{ kind: 'swallowing'; swallow: Swallow; plan: Plan }>;

export type LeafSide = 'left' | 'front' | 'right';
/** A leaf of the plant: whole (`age` null) or snapped that many seconds ago, and how a cat is holding it. */
export type Leaf = { age: number | null; pose: 'pull' | 'lift' | 'settle' | null };

/** The visitor's fingers and keys on the dance pad, in room pixels: those still down, and those that went down since the last tick. */
export type Presses = { held: Point[]; tapped: Point[] };
export const NO_PRESSES: Presses = { held: [], tapped: [] };

export interface Sky {
  hour: number; rise: number; set: number; dark: boolean;
  monitor: Monitor; printer: Printer; lamp: Lamp;
  nextBird: number; nextPrank: number; nextDance: number; lastPrank: Act | null;
  cycling: number; odor: number;
  octopus: Octopus;
  matic: MaticState;
  leaves: Record<LeafSide, Leaf>;
  /** Seconds the scene has run. */
  age: number;
  screen: Screen;
  /** Seconds each arrow of the dance pad stays lit, in the order of `litArrows`. */
  pad: number[];
  /** The visitor asked for reduced motion. */
  calm: boolean;
}
