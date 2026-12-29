// Puts the apartment's cats on the page: runs them at a steady rate, draws them, and answers the page and the visitor.
import { makeCats } from './apartment.ts';
import { joining } from './cat/furniture.ts';
import { dance, flick, spoil, unplug } from './cat/mischief.ts';
import { between, FPS } from './cat/moves.ts';
import { lampIsOn, makePicture } from './picture.ts';
import { knockOff, lampAtTurn, playBirds, setLamp, smackOff, tangle } from './room/gadgets.ts';
import type { Home } from './room/layout.ts';
import { times } from './room/light.ts';
import type { RoomName, Time } from './room/light.ts';
import type { Cat } from './cat/cat.ts';
import type { Act, RoomState } from './types.ts';
import { watchVisitor } from './visitor.ts';

// `?egg=` has a trick happen right away, for checking it.
// A room too small for the desk or the printer has nothing for its trick to happen to.
const EGGS: Record<string, { act: Act; fits?: (room: Home['room']) => boolean }> = {
  computer: { act: unplug, fits: (room) => !!room.desk },
  printer: { act: spoil, fits: (room) => !!room.printer },
  lamp: { act: flick },
  pad: { act: dance },
};
// A stalled tab catches up by at most this many seconds.
const LONGEST_STEP = 0.2;
const TICK = 1 / FPS;
// The longest the room lives, in seconds, before the visitor first sees it.
const HEAD_START = 240;
// Keeps a frame that arrives a hair early from waiting for the next one.
const SLACK = 1e-9;

/** What the page is showing: the cats in their room, and the light they're drawn in. */
export type Stage = {
  show: ReturnType<typeof makeCats>;
  // The two times of day the room is between, set by relight().
  base: { from: Time; to: Time; mix: number } | null;
  // The visitor has stopped the room. No time passes and nothing moves until it's started again.
  paused: boolean;
};

/** The page's handle on the cats: what it can ask of them, and what it can read. */
export type Cats = ReturnType<typeof startCats>;

export function startCats(canvas: HTMLCanvasElement, egg: string, name: RoomName) {
  const stage: Stage = {
    show: makeCats(name),
    base: null,
    paused: false,
  };
  const draw = makePicture(canvas, stage);
  const presses = watchVisitor(canvas, stage);
  // The visitor walks in on a day already under way: the room lives through a random stretch before it's first drawn.
  for (let lived = between(0, HEAD_START); lived > 0; lived -= TICK) stage.show.step(TICK);
  const trick = EGGS[egg];
  if (trick && (trick.fits?.(stage.show.home.room) ?? true)) {
    stage.show.roomState.nextBird = 300;
    stage.show.cats[0].ask(trick.act);
  }

  // The cats live in ticks of a fixed length, however often the screen redraws. Time owed builds up between frames
  // and is paid off a tick at a time, so every drawing is shown for as long as it was meant to be.
  let last: number|null = null, owed = 0, moved = false;
  requestAnimationFrame(function frame(t: number) {
    requestAnimationFrame(frame);
    if (stage.paused) {
      last = null;
      return;
    }
    owed = Math.min(LONGEST_STEP, owed + (t - (last ?? t)) / 1000);
    last = t;
    if (owed + SLACK < TICK) return;
    for (; owed + SLACK >= TICK; owed -= TICK) stage.show.step(TICK, presses());
    draw();
  });

  // Both baskets are in the same place in every room, so a nap for two keeps its plans through a resize.
  const nappingTogether = ({ cats }: { cats: Cat[] }) =>
    cats.some(joining) && cats.every((cat: Cat) => ['top', 'basket'].includes(cat.perch!));

  return {
    get cats() { return stage.show.cats; },
    get roomState() { return stage.show.roomState; },
    get matic() { return stage.show.matic; },
    step: (dt: number) => stage.show.step(dt),
    gulp: () => { if (!stage.paused) stage.show.gulp(); },
    get paused() { return stage.paused; },
    // Drawn once here, in case the room is stopped before its first frame.
    pause(paused: boolean) {
      stage.paused = paused;
      if (stage.base) draw();
    },
    switchLamp() {
      if (!stage.base) return;
      stage.show.roomState.lamp = setLamp(!lampIsOn(stage));
      draw();
    },
    // The gadgets' own transitions, for the Debug panel. Each is there only from the kinds it can start from.
    playBirds(seconds: number) { stage.show.roomState.monitor = playBirds(seconds); },
    smackMonitor(seconds: number) {
      const { roomState } = stage.show;
      if (roomState.monitor.kind !== 'off') roomState.monitor = smackOff(seconds);
    },
    tanglePrinter(seconds: number) {
      const { roomState } = stage.show;
      if (roomState.printer.kind === 'fine') roomState.printer = tangle(seconds);
    },
    knockLamp() {
      stage.show.roomState.lamp = knockOff(stage.show.roomState.lamp);
      draw();
    },
    get home() { return stage.show.home; },
    asks: () => stage.show.asks(),
    ask: (name: string, who: number) => stage.show.ask(name, stage.show.cats[who]),
    // Carries on in the other room. relight() has to follow, and draws it straight away.
    move(to: RoomName) {
      if (nappingTogether(stage.show)) stage.show.rehome(to);
      else stage.show = makeCats(to, { cats: stage.show.cats, roomState: stage.show.roomState });
      moved = true;
    },
    relight(from: Time, to: Time, mix: number, time: Pick<RoomState, 'hour' | 'rise' | 'set'>) {
      const { roomState } = stage.show;
      Object.assign(roomState, time);
      stage.base = { from, to, mix };
      const dark = from === times.night && to === times.night;
      if (dark !== roomState.dark) roomState.lamp = lampAtTurn(roomState.lamp);
      roomState.dark = dark;
      if (stage.paused || moved) draw();
      moved = false;
    },
  };
}
