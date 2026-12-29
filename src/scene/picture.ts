// Paints each frame of the apartment's moving layer: the screens, lamp, pad, plant, octopus, Matic, cats and hearts.
import { CENTRE, HEIGHT, nodded, posesFor } from './art/cats.ts';
import { octopus, plushFrames, seat, wind } from './art/octopus.ts';
import { furAt, soften } from './cat/fur.ts';
import { nestOf, sharedNest, squashOf } from './cat/furniture.ts';
import { drumLight } from './cat/litter-robot.ts';
import { currentStep, DEPTH_JUMPS, drawing, floored, middle } from './cat/moves.ts';
import { HEART_TIME, heartAt } from './cat/petting.ts';
import { depthBy, inFrontOf, paintMatic, seatedOn } from './matic/state.ts';
import type { MaticState } from './matic/state.ts';
import { FADE, linkAt, photoAt, photos, photosSoon, wallpaper } from './monitor/slideshow.ts';
import type { Screen } from './monitor/slideshow.ts';
import { placed, shadowOf } from './paint.ts';
import { lampLit } from './room/gadgets.ts';
import { behindArm, behindSofa, PLUSH_ROW, rugShade } from './room/layout.ts';
import { clockCells } from './room/clock.ts';
import { LAMP_IN, lampRim, light, PRINTER_X, times } from './room/light.ts';
import type { Time } from './room/light.ts';
import { bird, cycling, drum, inDrum, lampOff, litArrows, monitorBlink, monitorOff, odor, odorDuration, spaghetti } from './room/overlays.ts';
import { leafStage, LEAVES, REGROWING } from './room/plant.ts';
import { TABLE_DEPTH, tableX, wisps } from './room/table.ts';
import type { Stage } from './stage.ts';
import type { Cat } from './cat/cat.ts';
import type { Point, Rgb, Tossed } from './types.ts';

// The canvas is as wide as the room's, so the browser scales both the same way. Only the middle is drawn on.
// Room columns run from -EDGE to past the plant, so the spread-out room has somewhere to go.
export const EDGE = 24, MARGIN = 600 - EDGE;
const WIDTH = 288 + EDGE + 40;

const BLINK = 0.1;
const SHADOW = [70, 45, 50];
const BIRD_FRAMES = [0, 0, 1, 2, 1, 0];
const QUARTER_TURNS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const JUMPS_OFF_A_SEAT = ['leap', 'drop', 'pounce', 'rebound'];
const PLANT_LAYERS = ['shadow', 'stem', 'leaf'];
// When a sleeping cat nuzzles down under a hand, in seconds after the click.
const NUZZLES = [0.15, 0.7], NUZZLE = 0.3;

type Lighting = NonNullable<Stage['base']>;
const glowOf = ({ from, to, mix }: Lighting) => from.glow + (to.glow - from.glow) * mix;

// The lamp comes on at sunset, unless a visitor or a cat has switched it.
export const lampIsOn = ({ show: { roomState }, base }: Stage) => lampLit(roomState.lamp, glowOf(base!) > 0);

// Returns the function that draws the current frame. `stage` holds the cats, the room's state and the light to draw them in.
export function makePicture(canvas: HTMLCanvasElement, stage: Stage) {
  // The room can change under the picture, so it's looked up each time.
  const home = () => stage.show.home;
  const roomState = () => stage.show.roomState;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(WIDTH, canvas.height);
  const darkRoom = document.querySelector<HTMLElement>('#dark')!;
  const link = document.querySelector<HTMLAnchorElement>('#monitor');
  const photo = document.querySelector<HTMLElement>('#photo')!;
  const plush = document.querySelector('#octopus')!;
  const lampButton = document.querySelector('#lamp')!;
  const clockHands = document.querySelector<HTMLElement>('#clock')!;
  let shownPixels: number[]|Uint32Array<ArrayBuffer>|null = null;
  canvas.addEventListener('contextrestored', () => { shownPixels = null; });
  // What this frame is lit by: `now` is the light to blend, `glow` the lamp's, `daylight` how much sun is on the fur.
  let frame: ReturnType<typeof startFrame> & { matic: MaticState; plushCells: Set<string> };

  const offset = (x: number, y: number) => (y * WIDTH + EDGE + x) * 4;
  const inside = (x: number, y: number) => x >= -EDGE && x < WIDTH - EDGE && y >= 0 && y < canvas.height;
  const plot = (x: number, y: number, rgb: Rgb, alpha = 255) => image.data.set([...rgb, alpha], offset(x, y));
  const near = (x: number, y: number) => home().standing[y * canvas.width + MARGIN + EDGE + x];
  const shade = (x: number, y: number, alpha: number) => plot(x, y, SHADOW, alpha);

  // Lit as the room is, halfway between two times of day.
  function dab(x: number, y: number, rgb: Rgb, lighting: { from: Time; to: Time } = frame.now, material?: string) {
    const [from, to] = [light(home().lights, rgb, x, y, lighting.from, material), light(home().lights, rgb, x, y, lighting.to, material)];
    plot(x, y, from.map((v, c) => v + (to[c] - v) * frame.now.mix));
  }

  function startFrame() {
    const { roomState } = stage.show;
    const glow = glowOf(stage.base!);
    const lampOn = lampIsOn(stage);
    const unlit = !lampOn && roomState.dark;
    lampButton.ariaPressed = String(lampOn);
    darkRoom.style.visibility = unlit ? 'visible' : 'hidden';
    const now = unlit ? { from: times.dark, to: times.dark, mix: 0 } : stage.base!;
    const daylight = (now.from.sun ? 1 - now.mix : 0) + (now.to.sun ? now.mix : 0);
    return { glow, lampOn, now, daylight };
  }

  // These are real photos, so they sit under the canvas at full resolution and the cats still pass in front.
  function showPhoto(screen: Screen, showing: boolean) {
    if (showing && !photo.children.length && photosSoon(screen)) {
      const src = (name: string) => `/home/crab/${name}.webp`;
      photo.append(...photos.map(([name]) => Object.assign(new Image(), { src: src(name), alt: '' })));
    }
    const up = showing ? photoAt(screen) : null;
    photo.hidden = !up;
    if (!up) return;
    for (const [i, image] of ([...photo.children] as HTMLElement[]).entries()) image.style.opacity = String(i === up.index ? up.opacity : 0);
  }

  // The display links to whatever it shows, unless the cats have it showing something else.
  function drawMonitor() {
    if (!link) return;
    const { roomState } = stage.show;
    const showing = !!home().room.desk && roomState.monitor.kind === 'slideshow';
    const { screen } = roomState;
    link.hidden = !showing;
    showPhoto(screen, showing);
    if (!showing) return;
    const [label, href] = linkAt(screen);
    if (link.href !== href) [link.href, link.ariaLabel] = [href, `On the monitor: ${label} (opens in a new tab)`];
    for (const each of [link, photo]) each.style.setProperty('--desk-in', String(home().room.deskIn));
    // It lights itself, so it keeps its own colours at night.
    for (const [x, y, rgb] of wallpaper(screen)) plot(x + home().room.deskIn, y, rgb);
  }

  function drawTricks() {
    const { roomState } = stage.show;
    const { glow, lampOn } = frame;
    const { monitor, printer } = roomState;
    if (monitor.kind === 'birds') {
      const shown = Math.min(1, roomState.screen.birdAge / FADE, monitor.left / FADE);
      const flap = bird[BIRD_FRAMES[Math.floor(monitor.left * 3) % BIRD_FRAMES.length]];
      for (const [x, y, rgb] of flap) dab(x + home().room.deskIn, y, rgb.map((v: number) => v * shown));
    }
    if (monitor.kind === 'off') {
      for (const [x, y, rgb] of monitorBlink[Math.floor(monitor.since / BLINK)] ?? monitorOff) dab(x + home().room.deskIn, y, rgb);
    }
    if (!lampOn && glow > 0) for (const [x, y, rgb] of lampOff) dab(x + LAMP_IN, y, rgb);
    // By day the daylight drowns out all but the glow inside the shade.
    if (lampOn && !(glow > 0)) for (const [x, y, rgb] of lampRim) plot(x + LAMP_IN, y, rgb);
    if (printer.kind === 'tangled') {
      for (const [x, y, rgb] of spaghetti[Math.min(3, Math.floor(printer.since / 1.2))]) dab(x + PRINTER_X, y, rgb);
    }
  }

  function drawClock() {
    const at = home().room.clock;
    clockHands.hidden = !at;
    if (!at) return;
    const [left, top] = at;
    for (const [x, y, rgb] of clockCells(roomState().hour, clockHands.dataset.hand as 'hour' | 'minute' | undefined)) dab(left + x, top + y, rgb);
    for (const [name, at] of [['--clock-x', left], ['--clock-y', top]] as const) clockHands.style.setProperty(name, String(at));
  }

  function drawPad() {
    for (const [i, arrow] of litArrows.entries()) {
      if (roomState().pad[i] > 0) for (const [x, y, rgb] of arrow.cells) plot(x + home().room.tvIn, y, rgb);
    }
  }

  function drawAir() {
    const { roomState } = stage.show;
    const { now } = frame;
    if (roomState.cycling > 0) for (const [x, y, rgb] of cycling) dab(x, y, rgb);
    if (!home().room.extras || !(roomState.odor > 0)) return;
    // Keep the single-pixel lines visible against the window at night.
    const tint = { from: soften(now.from, 1.7), to: soften(now.to, 1.7) };
    for (const [x, y, rgb] of odor(odorDuration - roomState.odor)) dab(x, y, rgb, tint);
  }

  function drawPlant() {
    if (!home().room.extras) return;
    const parts = LEAVES.map((side) => {
      const { age, pose } = stage.show.roomState.leaves[side];
      const leaf = age === null ? pose ?? 'whole' : leafStage(age) ?? 'whole';
      return [home().plant[side][leaf], REGROWING.some(([name]) => name === leaf) && home().plant[side].floor];
    });
    const paint = (art: { [x: string]: any; }) => {
      for (const layer of PLANT_LAYERS) for (const [x, y, rgb, material] of art[layer]) dab(x, y, rgb, frame.now, material);
    };
    for (const [growing] of parts) paint(growing);
    for (const [, fallen] of parts) if (fallen) paint(fallen);
  }

  // Both cats curled up in the basket are one drawing.
  function drawNest() {
    const nest = sharedNest(stage.show.cats);
    if (!nest?.cells) return;
    const { now, daylight } = frame;
    const [left, top] = [home().places.top.at[0] - CENTRE, home().places.top.at[1] - (HEIGHT - 1)];
    // Ease from the standing palette into the darker shared curl.
    const lift = nest.lift ?? 0;
    const curled = (time: Time) => lift && time.rich ? {
      ...time, rich: time.rich * (1 - lift), tint: time.tint.map((v: number) => v * (1 + 0.3 * lift)),
    } : time;
    const lightOnFur = { from: curled(now.from), to: curled(now.to) };
    for (const cell of nest.cells) {
      const [x, y, rgb] = cell;
      dab(left + x, top + y, furAt(nest.cells, cell, rgb, left + x, top + y, daylight), lightOnFur);
    }
  }

  function drawOctopus() {
    const { cats, roomState } = stage.show;
    const { octopus: plushie } = roomState;
    plush.toggleAttribute('data-gulping', plushie.kind === 'swallowing');
    const squash = squashOf(cats);
    frame.plushCells = plushFrames.get(squash)!.mask;
    if (squash) {
      for (const [x, y, rgb, material] of plushFrames.get(squash)!.cells) dab(x, y, rgb, frame.now, material);
    } else if (plushie.kind === 'swallowing') {
      const { swallow } = plushie;
      for (const [x, y, rgb] of seat) dab(x, y, rgb);
      for (const [x, y, rgb, material] of octopus(swallow)) if (inside(x, y)) dab(x, y, rgb, frame.now, material);
      if (swallow.prey) for (const [x, y, rgb] of wind(swallow.wind, swallow)) if (inside(x, y)) dab(x, y, rgb);
    }
  }

  // A cat in mid-air: turned by quarters, and shrunk by leaving pixels out.
  function drawTumbling(cat: Cat, { fur, turn, size }: Tossed) {
    const [mx, my] = middle(cat, cat.pose, cat.frame);
    const cells = fur ?? new Map<string, Rgb>(posesFor(cat.coat)[cat.pose][cat.frame].map(([x, y, key]: [number, number, string]) => [
      `${Math.round((x - CENTRE) * cat.facing - mx)},${Math.round(y - (HEIGHT - 1) - my)}`, cat.coat[key],
    ]));
    const [cos, sin] = QUARTER_TURNS[((turn % 4) + 4) % 4];
    const reach = Math.ceil(30 * size);
    for (let v = -reach; v <= reach; v++) for (let u = -reach; u <= reach; u++) {
      const [du, dv] = [(u * cos + v * sin) / size, (v * cos - u * sin) / size];
      const rgb = cells.get(`${Math.round(du)},${Math.round(dv)}`);
      const [x, y] = [Math.round(cat.x) + u, Math.round(cat.y) + v];
      if (rgb && inside(x, y)) dab(x, y, rgb);
    }
  }

  // Whether she's drawn as sitting in the sofa, so its arm covers her.
  function sunkInCouch(cat: Cat) {
    if (DEPTH_JUMPS.includes(cat.pose)) return behindSofa(cat);
    // In a jump, only while her paws are still on the seat.
    const takingOff = JUMPS_OFF_A_SEAT.includes(cat.pose) && cat.frame > 1;
    const overSeat = cat.claims.includes('couch') && Math.abs(cat.x - home().places.couch.at[0]) < 12;
    const settling = cat.pose === 'leap' && cat.frame > 3 && overSeat;
    return settling || (cat.perch === 'couch' && !takingOff);
  }

  // Plots one pixel of a cat unless something in the room is in front of her there.
  function plotterFor(cat: Cat, row: number) {
    const hiddenByArm = sunkInCouch(cat) || cat.perch === 'plush';
    return (x: number, y: number, rgb: Rgb, alpha = 255) => {
      if (hiddenByArm && behindArm(cat, x, y)) return;
      // The octopus moves, so it isn't in the room's own depth.
      if (row < PLUSH_ROW && frame.plushCells.has(`${x},${y}`)) return;
      if (near(x, y) > row) return;
      if (inside(x, y)) plot(x, y, rgb, alpha);
    };
  }

  function drawShadow(cat: Cat, put: (x: number, y: number, rgb: Rgb, alpha?: number) => void) {
    // Walk the shadow up to the base, then leave it on the floor
    // and fade it over the twelve pixels between there and the lip.
    const crossing = cat.pose === 'enter' || cat.pose === 'leave';
    const lip = crossing ? [Math.max(Math.round(cat.y), drum.bottom + 12), 12] : [];
    const { ground, alpha, cells } = shadowOf(cat, ...lip);
    if (!(ground > 90) || cat.perch === 'drum' || cat.claims.includes('matic')) return;
    for (const [x, y] of cells) {
      if (near(x, y) > y) continue;
      // Darkens a lit panel instead of replacing it.
      const under = image.data.subarray(offset(x, y)).subarray(0, 4);
      const lit = under[3] === 255;
      put(x, y, lit ? SHADOW.map((v, c) => under[c] + (v - under[c]) * alpha / 255) : SHADOW, lit ? 255 : alpha);
    }
  }

  // Asleep, she just nuzzles down a little twice.
  function purring(cat: Cat) {
    const since = HEART_TIME - cat.heart;
    return cat.heart > 0 && ['sleep', 'curl'].includes(cat.pose)
      && NUZZLES.some((start) => since > start && since < start + NUZZLE);
  }

  const rugShadeHere = (x: number, y: number) => rugShade(home(), x, y);

  function drawFur(cat: Cat, put: (x: number, y: number, rgb: Rgb, alpha?: number) => void) {
    const { now, daylight } = frame;
    const seated = cat.perch === 'drum';
    const occupied = cat.other.perch === 'drum';
    const drumTint = drumLight(cat.pose, cat.frame);
    const drawn = seatedOn(frame.matic, cat) ?? drawing(cat);
    const cells = cat.nodding || purring(cat) ? nodded(drawn) : drawn;
    const onFloor = floored(cat) || !!currentStep(cat) || (DEPTH_JUMPS.includes(cat.pose) && cat.ground !== undefined);
    for (const [x, y, cell] of placed(cat, cells)) {
      const recessed = (seated || drumTint < 1) && inDrum(x, y);
      if (seated && !recessed) continue;
      if (occupied && inDrum(x, y)) continue;
      const fur = furAt(cells, cell, cat.coat[cell[2]], x, y, daylight, onFloor ? rugShadeHere : null);
      const from = light(home().lights, fur, x, y, soften(now.from)), to = light(home().lights, fur, x, y, soften(now.to));
      put(x, y, from.map((v, c) => (v + (to[c] - v) * now.mix) * (recessed ? drumTint : 1)));
    }
  }

  function drawCat(cat: Cat, row: number) {
    if (cat.hidden || nestOf(cat)) return;
    if (cat.holder?.kind === 'tossed') return drawTumbling(cat, cat.holder);

    const put = plotterFor(cat, row);
    drawShadow(cat, put);
    drawFur(cat, put);
  }

  // On the rim the moving cat steps behind the sleeper. Keep her
  // there through the drop so the first paw down doesn't swap layers.
  function layerOf(cat: Cat) {
    if (frame.matic.kind !== 'docked') return depthBy(frame.matic, cat);
    const behindSleeper = cat.perch === 'top' && cat.pose === 'sleep' && ['basket', 'top'].includes(cat.other.perch!);
    return behindSleeper ? home().places.basket.at[1] + 1 : cat.y;
  }

  // Back to front: the cats and Matic, with the tea's steam between them.
  function drawBodies() {
    const { cats } = stage.show;
    const { matic } = frame, { dock } = stage.show.matic;
    const sorted = cats.toSorted((a, b) => layerOf(a) - layerOf(b));
    const front = sorted.findIndex((cat) => inFrontOf(matic, dock, cat));
    const layers: (Cat | 'matic')[] = [...sorted];
    layers.splice(front < 0 ? layers.length : front, 0, 'matic');
    // Draw the wisps over the seat but under anyone crossing in front.
    let mistPending = true;
    const mist = () => wisps(image, EDGE + tableX(home().small), roomState().age, frame.glow);
    for (const body of layers) {
      // Matic never goes behind the table.
      const row = body === 'matic' ? TABLE_DEPTH : depthBy(matic, body);
      if (mistPending && ((body !== 'matic' && body.tossed) || row >= TABLE_DEPTH)) {
        mist();
        mistPending = false;
      }
      if (body === 'matic') paintMatic(matic, dock, near, dab, shade);
      else drawCat(body, row);
    }
    if (mistPending) mist();
  }

  // Where a heart is let go: over the head of the cat that was clicked.
  function crownOf(cat: Cat): Point {
    const nest = sharedNest(stage.show.cats);
    const together = !!nest?.cells;
    const drawn = posesFor(cat.coat)[cat.pose][cat.frame];
    const facesUs = ['blink', 'sit'].includes(cat.pose);
    // Follow the clicked coat, even as the cats cross.
    const head = together ? nest.cells.filter(([, , , coat]) => coat === cat.coat)
      : facesUs ? drawn : drawn.filter(([x]) => x > CENTRE);
    // An upright tail can be several rows above the ears.
    const ears = together ? head.filter(([, y]) => y >= HEIGHT - 20) : head;
    const top = Math.min(...ears.map(([, y]) => y));
    const crown = ears.filter(([, y]) => y <= top + 3).map(([x]) => x);
    const middleOfCrown = (Math.min(...crown) + Math.max(...crown)) / 2;
    return [
      Math.round(cat.x + (middleOfCrown - CENTRE) * (together ? 1 : cat.facing)),
      Math.round(cat.y) - (HEIGHT - 1) + top - 5,
    ];
  }

  function drawHearts() {
    for (const cat of stage.show.cats) {
      if (!(cat.heart > 0) || cat.hidden || cat.tossed) continue;
      // It's let go over her head, then drifts on its own.
      const [cx, cy] = cat.heartFrom ??= crownOf(cat);
      const asleep = ['sleep', 'curl', 'together'].includes(cat.pose);
      for (const [dx, dy, rgb] of heartAt(HEART_TIME - cat.heart, asleep)) {
        if (inside(cx + dx, cy + dy)) plot(cx + dx, cy + dy, rgb);
      }
    }
  }

  // Skips the upload while nothing has moved, which is most of the time when both cats are asleep.
  function upload() {
    const pixels = new Uint32Array(image.data.buffer);
    if (shownPixels && pixels.every((pixel, i) => pixel === shownPixels![i])) return;
    shownPixels = pixels.slice();
    context.putImageData(image, MARGIN, 0);
  }

  return function draw() {
    if (!stage.base) return;
    frame = { ...startFrame(), matic: roomState().matic, plushCells: new Set() };
    image.data.fill(0);
    drawMonitor();
    drawTricks();
    drawClock();
    drawPad();
    drawAir();
    drawPlant();
    drawNest();
    drawOctopus();
    drawBodies();
    drawHearts();
    upload();
  };
}
