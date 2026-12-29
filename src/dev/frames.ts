// Debug only: every cat animation, frame by frame.
import { makeCats } from '../scene/apartment.ts';
import { CENTRE, coats, HEIGHT, posesFor, shared, wideFor, WIDTH } from '../scene/art/cats.ts';
import type { PoseName } from '../scene/art/cats.ts';
import { furAt, soften } from '../scene/cat/fur.ts';
import { drumLight } from '../scene/cat/litter-robot.ts';
import { light, lightsOf, times } from '../scene/room/light.ts';
import { inDrum } from '../scene/room/overlays.ts';
import type { Cat } from '../scene/cat/cat.ts';
import type { NestCell, Rgb } from '../scene/types.ts';

// The gallery is lit as the full room is.
const LIGHTS = lightsOf('full');

const STEP = 1 / 24;
const ROOM_MARGIN = 600;
const CATS = [coats.tabby, coats.gray];
/** Where a recorded drawing was in the room. */
type Spot = { x: number; y: number; facing: number };
/** A pose's drawing held for a while: on a plain wall, or where it was recorded in the room. */
type Posed = { seconds: number; pose: PoseName; frame: number; spot?: Spot };
type Taken = Posed & { spot: Spot };
/** Or cells painted outright. */
type Painted = { seconds: number; cells: NestCell[] };
type Shot = Posed | Painted;
/** One entry in the gallery. */
type Clip = { id: string; name: string; shots: Shot[] };

// A pose with each drawing held for the same time, or for the times given.
const timed = (pose: PoseName, name: string, timings: [frame: number, seconds: number][]): Clip =>
  ({ id: pose, name, shots: timings.map(([frame, seconds]) => ({ pose, frame, seconds })) });
const at = (pose: PoseName, name: string, rate: number) =>
  timed(pose, name, posesFor(coats.tabby)[pose].map((_, frame) => [frame, 1 / rate]));

// Plays the real thing off screen, so places and timings are the ones on the site.
function record(ask: string, wanted: (cat: Cat, taken: Taken[]) => boolean, tries = 40) {
  while (tries--) {
    const world = makeCats('full');
    Object.assign(world.roomState, { hour: 13, rise: 7.3, set: 17 });
    const cat = world.cats[0];
    world.ask(ask, cat);
    const taken: Taken[] = [];
    for (let t = 0; t < 90; t += STEP) {
      world.step(STEP);
      const { pose, frame, facing } = cat;
      if (!wanted(cat, taken)) {
        if (taken.length) return taken;
        continue;
      }
      const [x, y] = [Math.round(cat.x), Math.round(cat.y)];
      const last = taken.at(-1);
      if (last && last.pose === pose && last.frame === frame && last.spot.x === x && last.spot.y === y) last.seconds += STEP;
      else taken.push({ pose, frame, spot: { x, y, facing }, seconds: STEP });
    }
  }
  return [];
}
const visit = record('Use litter robot', ({ pose }) => ['enter', 'turnIn', 'peek', 'leave'].includes(pose));
const airborne = new Set<PoseName>(['leap', 'pounce', 'drop', 'jumpAway', 'jumpToward', 'hopAway', 'hopToward']);
// The cat tree takes three jumps each way: the box, the left basket, then the top one.
const jumpUp = record('Nap in tree', ({ pose, perch }, taken) => airborne.has(pose) || (taken.length > 0 && perch !== 'top'));
const jumpDown = record('Nap in tree', ({ pose, perch }, taken) => (taken.length ? airborne.has(pose) || !!perch : airborne.has(pose) && perch === 'top'));
const part = (pose: PoseName) => visit.filter((step) => step.pose === pose);

const lick: [number, number][] = [[2, 0.12], [3, 0.16], [4, 0.2]], wipe: [number, number][] = [[5, 0.16], [6, 0.2], [7, 0.16]];
const GROUPS: Record<string, Clip[]> = {
  Moving: [
    at('walk', 'Walk', 11), at('walkAway', 'Walk away', 11), at('walkToward', 'Walk toward', 11),
    at('walkBackAngle', 'Walk diagonally away', 11), at('walkFrontAngle', 'Walk diagonally toward', 11),
    at('run', 'Run', 15), at('runAway', 'Run away', 15), at('runToward', 'Run toward', 15),
    at('runBackAngle', 'Run diagonally away', 15), at('runFrontAngle', 'Run diagonally toward', 15),
    at('stalk', 'Stalk', 10), at('turnFront', 'Turn around, facing us', 12), at('turnBack', 'Turn around, facing away', 12),
    { id: 'jumpUp', name: 'Climb the cat tree', shots: jumpUp }, { id: 'jumpDown', name: 'Climb down the cat tree', shots: jumpDown },
    at('leap', 'Drawings for jumping up', 10), at('drop', 'Drawings for jumping down', 10),
  ],
  'Sitting and resting': [
    at('stand', 'Stand', 1), at('sitdown', 'Sit down', 8), at('sit', 'Sit', 5), at('blink', 'Blink', 5),
    at('loaf', 'Lower into a loaf', 5), at('loafing', 'Loaf', 0.8), at('lie', 'Lie down', 6), at('lying', 'Sprawl', 3),
    at('curl', 'Curl up', 5), at('sleep', 'Sleep', 1.2),
    { id: 'together', name: 'Sleep together', shots: shared.map((cells) => ({ cells, seconds: 0.9 })) },
    at('yawn', 'Yawn', 4), at('stretch', 'Stretch', 3),
    at('sofaLie', 'Lie down on sofa', 6), at('sofaLying', 'Sprawl on sofa', 3), at('sofaStretch', 'Stretch on sofa', 3),
  ],
  'Licking and playing': [
    timed('groom', 'Lick paw, then wipe ear', [[0, 0.15], [1, 0.15], ...lick, ...lick, ...lick, ...wipe, ...wipe]),
    at('wiggle', 'Wiggle before a pounce', 8), at('pounce', 'Pounce', 10), at('sniff', 'Sniff', 4), at('rub', 'Rub', 4), at('bat', 'Bat the lamp', 1 / 0.13),
  ],
  'At the monitor': [
    at('sitBack', 'Sit down facing away', 12), at('watch', 'Watch', 1.5), at('pawUp', 'Paw up', 7),
    timed('reach', 'Smack', [0.08, 0.14, 0.32, 0.05, 0.14, 0.14, 0.1].map((seconds, frame) => [frame, seconds])),
  ],
  'Litter robot': [
    { id: 'visit', name: 'Whole visit', shots: visit }, { id: 'enter', name: 'Climb in', shots: part('enter') },
    { id: 'turnIn', name: 'Turn around inside', shots: part('turnIn') },
    { id: 'peek', name: 'Look out', shots: part('peek') }, { id: 'leave', name: 'Climb out', shots: part('leave') }, at('peer', 'Watch it clean', 5),
  ],
};
// Anything drawn later turns up here by itself.
const listed = new Set(Object.values(GROUPS).flatMap((clips) => clips.map(({ id }) => id)));
const rest = (Object.keys(posesFor(coats.tabby)) as PoseName[]).filter((pose) => !listed.has(pose));
if (rest.length) GROUPS.Other = rest.map((pose) => at(pose, pose, 8));

const animations = Object.entries(GROUPS).flatMap(([group, clips]) => clips.map(({ id, name, shots: timeline }) => {
  // The strip has each drawing once per place, in order. The player follows the timeline.
  const same = (a: Shot, b: Shot) => {
    if ('cells' in a || 'cells' in b) return 'cells' in a && 'cells' in b && a.cells === b.cells;
    return a.pose === b.pose && a.frame === b.frame && a.spot?.x === b.spot?.x && a.spot?.y === b.spot?.y;
  };
  const frames = timeline.filter((step, i) => timeline.findIndex((other) => same(step, other)) === i);
  return { group, id, name, timeline, frames, at: timeline.map((step) => frames.findIndex((frame) => same(frame, step))), view: viewOf(timeline) };
}));
type Animation = (typeof animations)[number];

// The part of the room a recorded animation happens in. The rest are drawn on a plain wall.
/** The part of the picture a clip is drawn in, and whether the room is behind it. */
type View = { room: boolean; left: number; top: number; width: number; height: number };
function viewOf(timeline: Shot[]): View {
  const placed = timeline.flatMap((shot) => 'cells' in shot || !shot.spot ? [] : [shot.spot]);
  const [first] = timeline;
  if (!placed.length) {
    // Leave space below the seat for the hanging tail.
    const bottom = 'pose' in first && (first.pose === 'sofaLie' || first.pose === 'sofaLying') ? 10 : 1;
    return { room: false, left: 0, top: 0, width: WIDTH, height: HEIGHT + bottom };
  }
  const [xs, ys] = [placed.map(({ x }) => x), placed.map(({ y }) => y)];
  const [left, right, top, bottom] = [Math.min(...xs) - 30, Math.max(...xs) + 30, Math.min(...ys) - 40, Math.max(...ys) + 5];
  return { room: true, left, top, width: right - left, height: bottom - top };
}

const query = new URLSearchParams(location.hash.slice(1));
const state = {
  cat: query.get('cat') === 'heap' ? 1 : 0, wide: false, night: query.get('light') === 'night', speed: 1, step: 0, spent: 0,
  playing: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  animation: animations.find(({ id }) => id === query.get('play')) ?? animations[0],
};
const roomAt = (name: 'day' | 'night') => Object.assign(new Image(), { src: `/home/rooms/full/${name}.webp` });
const rooms = { day: roomAt('day'), night: roomAt('night') };

function draw(canvas: HTMLCanvasElement, { view }: Animation, shot: Shot) {
  Object.assign(canvas, { width: view.width, height: view.height });
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const time = state.night ? times.night : times.day;
  if (view.room) {
    context.imageSmoothingEnabled = false;
    context.fillStyle = state.night ? '#141723' : '#fffaf1';
    context.fillRect(0, 0, view.width, view.height);
    context.drawImage(rooms[state.night ? 'night' : 'day'], view.left + ROOM_MARGIN, view.top, view.width, view.height, 0, 0, view.width, view.height);
  }
  const image = context.getImageData(0, 0, view.width, view.height);
  const dab = (px: number, py: number, rgb: Rgb) => {
    const [left, top] = [px - view.left, py - view.top];
    if (left >= 0 && left < view.width && top >= 0 && top < view.height) image.data.set([...rgb, 255], (top * view.width + left) * 4);
  };
  const daylight = state.night ? 0 : 1;
  if ('cells' in shot) for (const cell of shot.cells) {
    const [px, py, rgb] = cell;
    dab(px, py, light(LIGHTS, furAt(shot.cells, cell, rgb, px, py, daylight), 160, 80, soften(time)));
  }
  else {
    const { pose, frame } = shot;
    const { x, y, facing } = shot.spot ?? { x: 0, y: 0, facing: 1 };
    const coat = CATS[state.cat];
    const inside = ['turnIn', 'peek'].includes(pose), drumTint = drumLight(pose, frame);
    const drawing = (state.wide && state.cat ? wideFor : posesFor)(coat)[pose][frame];
    for (const cell of drawing) {
      const [cx, cy, key] = cell;
      const [px, py] = view.room ? [x + (cx - CENTRE) * facing, y - (HEIGHT - 1) + cy] : [cx, cy];
      const recessed = view.room && (inside || drumTint < 1) && inDrum(px, py);
      if (view.room && inside && !recessed) continue;
      const fur = furAt(drawing, cell, coat[key], px, py, daylight);
      const lit = light(LIGHTS, fur, view.room ? px : 160, view.room ? py : 80, soften(time));
      dab(px, py, lit.map((v) => v * (recessed ? drumTint : 1)));
    }
  }
  context.putImageData(image, 0, 0);
}

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const make = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, props: Partial<HTMLElementTagNameMap[Tag]> = {}, ...children: (Node | string)[]) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};
const stage = document.querySelector<HTMLCanvasElement>('#stage')!;

function show() {
  const { animation, step } = state;
  const at = animation.at[step];
  draw(stage, animation, animation.timeline[step]);
  $('#title h3').textContent = animation.name;
  $('#count').textContent = `Frame ${at + 1} of ${animation.frames.length}`;
  stage.setAttribute('aria-label', `${['Stack', 'Heap'][state.cat]}: ${animation.name}`);
  play.textContent = state.playing ? 'Pause' : 'Play';
  for (const { box, cells, animation: each } of strips) {
    box.classList.toggle('playing', each === animation);
    cells.forEach((cell, i) => cell.setAttribute('aria-current', String(each === animation && i === at)));
  }
}
const go = (by: number) => {
  const { length } = state.animation.timeline;
  Object.assign(state, { playing: false, spent: 0, step: (state.step + by + length) % length });
  show();
};
const pick = (animation: Animation, step: number, playing: boolean) => {
  Object.assign(state, { animation, step, playing, spent: 0 });
  remember();
  show();
};
const toggle = () => {
  state.playing = !state.playing;
  show();
};
// The address keeps what's showing, so a reload or a shared link comes back to it.
const remember = () => {
  const showing = { play: state.animation.id, cat: ['stack', 'heap'][state.cat], light: state.night ? 'night' : 'day' };
  history.replaceState(null, '', `${location.pathname}${location.search}#${new URLSearchParams(showing)}`);
};
const button = (textContent: string, onclick: () => void) => make('button', { type: 'button', textContent, onclick });
const play = make('button', { type: 'button', onclick: toggle });
$('#transport').append(button('Previous', () => go(-1)), play, button('Next', () => go(1)));

// A row of buttons, one pressed: `chosen` reads which, `choose` sets it.
const choice = <Value>(label: string, options: [name: string, value: Value][], chosen: () => Value, choose: (value: Value) => void) => {
  const buttons = options.map(([name, value]) => button(name, () => {
    choose(value);
    press();
    show();
  }));
  const press = () => buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(options[i][1] === chosen())));
  press();
  const set = make('fieldset', {}, make('legend', { textContent: label }), make('div', { className: 'row' }, ...buttons));
  $('#settings').append(set);
  return set;
};
choice('Speed', [['1×', 1], ['½×', 0.5], ['¼×', 0.25], ['⅒×', 0.1]], () => state.speed, (speed) => { state.speed = speed; });
choice('Cat', [['Stack', 0], ['Heap', 1]], () => state.cat, (cat) => { state.cat = cat; refresh(); });
const eyes = choice('Eyes', [['Normal', false], ['Wide', true]], () => state.wide, (wide) => { state.wide = wide; refresh(); });
choice('Light', [['Day', false], ['Night', true]], () => state.night, (night) => { state.night = night; refresh(); });

const strips = animations.map((animation) => {
  const { name, frames } = animation;
  const canvases = frames.map(() => make('canvas'));
  const cells = canvases.map((canvas, i) => make(
    'button',
    { type: 'button', ariaLabel: `${name}, frame ${i + 1}`, onclick: () => pick(animation, animation.at.indexOf(i), false) },
    canvas,
    make('span', { textContent: String(i + 1) }),
  ));
  const head = make(
    'div',
    { className: 'head' },
    make('button', { type: 'button', textContent: 'Play', ariaLabel: `Play ${name}`, onclick: () => pick(animation, 0, true) }),
    make('h3', { textContent: name }),
    make('small', { textContent: `${frames.length} frame${frames.length > 1 ? 's' : ''}` }),
  );
  const box = make('div', {}, head, make('div', { className: 'strip' }, ...cells));
  return { animation, box, cells, canvases };
});
for (const group of Object.keys(GROUPS)) {
  const boxes = strips.filter(({ animation }) => animation.group === group).map(({ box }) => box);
  $('#gallery').append(make('section', {}, make('h2', { textContent: group }), ...boxes));
}

function refresh() {
  // Only Heap has the wide eyes.
  eyes.hidden = !state.cat;
  eyes.style.display = state.cat ? '' : 'none';
  document.body.style.setProperty('--wall', state.night ? '#141723' : '#fffaf1');
  for (const { animation, canvases } of strips) canvases.forEach((canvas, i) => draw(canvas, animation, animation.frames[i]));
  remember();
}
await Promise.all(Object.values(rooms).map((image) => image.decode()));
refresh();
show();

addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'ArrowLeft') go(-1);
  else if (event.key === 'ArrowRight') go(1);
  else if (event.key === ' ' && !(event.target instanceof Element && event.target.closest('button, a'))) toggle();
  else return;
  event.preventDefault();
});

let last = performance.now();
requestAnimationFrame(function tick(now) {
  requestAnimationFrame(tick);
  const passed = Math.min(0.2, (now - last) / 1000);
  last = now;
  if (!state.playing) return;
  state.spent += passed * state.speed;
  const { timeline } = state.animation;
  const before = state.step;
  while (state.spent >= timeline[state.step].seconds) {
    state.spent -= timeline[state.step].seconds;
    state.step = (state.step + 1) % timeline.length;
  }
  if (state.step !== before) show();
});
