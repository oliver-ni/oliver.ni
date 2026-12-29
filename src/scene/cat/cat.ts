// A cat: where she is, which way she's turned, what she's doing, and what's between her and the other cat.
import type { Coat, PoseName } from '../art/cats.ts';
import type { Home } from '../room/layout.ts';
import type { Act, Doing, Gait, Interaction, Meeting, Nature, Needs, Petting, Plan, Point, SpotName, Stance, Step } from '../types.ts';
import { drawn, mirrored } from './stance.ts';
import { Whereabouts } from './whereabouts.ts';

/** What's between the two cats. They share one of these, so neither can be left holding half of it. */
type Pair = { together: Interaction | null };

const freshAct = (plan: Plan<unknown> | null = null, doing: string | null = null): Doing =>
  ({ plan, doing, reserved: [], calm: false, going: null });

export class Cat {
  readonly coat: Coat;
  readonly nature: Nature;
  scene: Home;

  // What she feels like, and what she did lately.
  needs: Needs;
  last: Act | null = null;
  seen: Record<string, number> = {};
  /** Seconds left of staring wide-eyed, and until she next does. */
  stare = 0;
  nextStare: number;
  /** Seconds left of the heart over her, and where it floats up from. */
  heart = 0;
  heartFrom: Point | null = null;

  act = freshAct();
  pair: Pair = { together: null };

  #whereabouts: Whereabouts;
  #stance: Stance;
  #other: Cat | null = null;
  // Something the page has asked her to do next.
  #asked: Act | null = null;

  constructor({ scene, coat, nature, needs, nextStare, at, pose }: {
    scene: Home; coat: Coat; nature: Nature; needs: Needs; nextStare: number; at: Point; pose: PoseName;
  }) {
    this.scene = scene;
    this.coat = coat;
    this.nature = nature;
    this.needs = needs;
    this.nextStare = nextStare;
    this.#whereabouts = new Whereabouts(scene, at);
    this.#stance = { kind: 'posed', pose, frame: 0, mirror: 1 };
  }

  /** Makes two cats a pair. */
  static pairUp(a: Cat, b: Cat) {
    a.pair = b.pair = { together: null };
    [a.#other, b.#other] = [b, a];
  }

  /** For the whole movements only: the jump players, the hops onto the octopus and Matic, the swallow and the litter robot. */
  static whereaboutsOf = (cat: Cat) => cat.#whereabouts;

  get other(): Cat { return this.#other!; }

  // ── Where she is ──────────────────────────────────────────────────────────────────────────────────────────────

  get body() { return this.#whereabouts.body; }
  get x() { return this.#onScreen()[0]; }
  get y() { return this.#onScreen()[1]; }
  get at() {
    const [x, y, row] = this.#onScreen();
    return { across: x, depth: row, height: row - y };
  }
  /** The spot she's on, or jumping from. */
  get perch() { return this.#whereabouts.perch; }
  /** The row of floor her shadow falls on in a jump, if it does. */
  get ground() {
    const { place } = this.#whereabouts;
    return place?.kind === 'jumping' ? place.shadow : undefined;
  }
  get holder() { return this.body.kind === 'carried' ? this.body.by : null; }
  /** Thrown about by the octopus, in the air or inside it. */
  get tossed() { return !!this.holder && this.holder.kind !== 'riding'; }
  get hidden() { return this.holder?.kind === 'swallowed'; }

  moveTo(x: number, y: number) { this.#whereabouts.moveTo(x, y); }
  /** Moves her to another room. Where she is is kept, read against the new room. */
  rehome(scene: Home) { this.scene = this.#whereabouts.scene = scene; }

  #onScreen() { return this.#whereabouts.onScreen(this.pose, this.frame); }

  // ── Which way she's turned ────────────────────────────────────────────────────────────────────────────────────

  get stance() { return this.#stance; }
  get pose() { return drawn(this.#stance).pose; }
  get frame() { return drawn(this.#stance).frame; }
  get facing() { return drawn(this.#stance).facing; }
  get heading() { return drawn(this.#stance).heading; }
  /** While she's mid-stride: the drawing with her paws planted. */
  get step() { return this.#stance.kind === 'walking' ? this.#stance.step : null; }
  /** While she's mid-stride: the exact way she's going. */
  get bearing() { return this.#stance.kind === 'walking' ? this.#stance.bearing : null; }

  /** Shows a drawing without turning her. */
  show(pose = this.pose, frame = this.frame) {
    if (pose !== this.pose || frame !== this.frame) this.#stance = { kind: 'posed', pose, frame, mirror: this.facing };
  }
  /** Turns her on the spot, one drawing at a time. */
  pivotTo(heading: number, flipped = false) {
    const turned = (heading + 20) % 20;
    this.#stance = { kind: 'turned', heading: flipped ? mirrored(turned) : turned, flipped };
  }
  /** Faces her left (-1) or right (1) at once. For setting a scene, and for moves drawn to end the other way round. */
  snapTo(side: number) {
    if (side !== this.facing) this.#stance = { kind: 'posed', pose: this.pose, frame: this.frame, mirror: side };
  }
  stride(gait: Gait, view: number, frame: number, bearing: number, step: Step) {
    this.#stance = { kind: 'walking', gait, view, frame, bearing, step };
  }
  /** Stops a walk where it is, with her paws no longer planted. */
  halt() {
    if (this.#stance.kind === 'walking') {
      this.#stance = { kind: 'posed', pose: this.pose, frame: this.frame, mirror: this.facing };
    }
  }

  // ── Being petted ──────────────────────────────────────────────────────────────────────────────────────────────

  get petted() { return !!this.#whereabouts.petting; }
  get nodding() { return !!this.#whereabouts.petting?.nod; }

  /** Pets her, with `start` making the plan for it if she isn't being petted already. */
  pet(start: ((pause: Petting) => Plan) | null) {
    const { place, petting } = this.#whereabouts;
    if (!place || place.kind === 'jumping') return;
    const pause: Petting = petting ?? { plan: null, again: false, nod: false };
    pause.again = true;
    pause.plan ??= start?.(pause) ?? null;
    this.#whereabouts.setPetting(pause.plan ? pause : null);
  }
  stopPetting() { this.#whereabouts.setPetting(null); }
  /** Runs the petting for a moment. False when there's none. */
  purr(dt: number) {
    const pause = this.#whereabouts.petting;
    if (!pause?.plan) return false;
    if (pause.plan.next(dt).done && this.#whereabouts.petting === pause) this.stopPetting();
    return true;
  }

  // ── What she's doing ──────────────────────────────────────────────────────────────────────────────────────────

  get doing() { return this.act.doing; }
  /** The spots nobody else may use: the one she's on and any she's kept for the rest of what she's doing. */
  get claims(): SpotName[] {
    return [...new Set([this.perch, ...this.act.reserved])].filter((spot) => spot !== null);
  }
  /** Whether she has something to get to as soon as she's free. */
  get wanted() { return !!this.#calledTo || !!this.#asked; }

  /** Starts her on a new plan. Everything about the old one goes with it, except a petting she's in the middle of. */
  begin(plan: Plan<unknown> | null, doing: string | null = null) { this.act = freshAct(plan, doing); }
  /** Asks her to do something next, for the page. */
  ask(act: Act) { this.#asked = act; }
  /** What she does next, if it isn't up to her: her part of what the other cat started, or what the page asked for. */
  next(): Act | null {
    const called = this.#calledTo;
    if (called) {
      this.pair.together = { ...called, joined: true };
      return called.part;
    }
    const act = this.#asked;
    this.#asked = null;
    return act;
  }

  // ── What's between her and the other cat ──────────────────────────────────────────────────────────────────────

  get cuddling() { return this.pair.together?.kind === 'cuddle'; }

  /**
   * Starts a greeting or a chase, unless something is between them already. The other cat plays her `part` of it when
   * she's free.
   */
  invite(kind: Meeting['kind'], part: Act) {
    if (this.pair.together) return false;
    this.pair.together = { kind, caller: this, called: this.other, part, joined: false };
    return true;
  }
  /** Ends the greeting or chase she started, for both at once. One the other cat started goes on. */
  endOwnMeeting() {
    if (this.#meeting?.caller === this) this.pair.together = null;
  }
  /** Ends a greeting or chase whoever started it, and forgets what the page asked for. A cuddle goes on. */
  endMeeting() {
    this.#asked = null;
    if (this.#meeting) this.pair.together = null;
  }
  /** Ends whatever is between the pair, a cuddle too, and forgets what the page asked for. */
  endEverything() {
    this.#asked = null;
    this.pair.together = null;
  }

  get #meeting() {
    const { together } = this.pair;
    return together && together.kind !== 'cuddle' ? together : null;
  }
  // The meeting she's been called to and hasn't joined yet.
  get #calledTo() {
    const meeting = this.#meeting;
    return meeting?.called === this && !meeting.joined ? meeting : null;
  }
}

export const { whereaboutsOf } = Cat;
