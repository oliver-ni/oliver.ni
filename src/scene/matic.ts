// A floor appliance. The scene supplies a parking point and the clear cleaning
// lanes. All coordinates are in room pixels, measured at the wheels.
import { changesOf, placeAt } from './body.ts';
import type { PoseName } from './cats.ts';
import { CENTRE, HEIGHT, coats, posesFor, wideFor } from './cats.ts';
import { FPS, FLOOR_SCALE, between, clamp, depthOf, face, play, setAt, turnBy, turnTo, walk } from './moves.ts';
import type { Cat, Plan, Point, Rgb, Riding, Sky } from './types.ts';

/** The row of the nearest furniture drawn over a dot of the room. */
type Near = (x: number, y: number) => number;
/** Where Matic cleans in one room: its dock, the rows it sweeps, and where the cats wait. */
export type Route = {
  dock: Point; pickup: number; bend?: number; lane: number; front: number; left: number; right?: number;
  lookout: Point; refuge?: Point;
};
/** One outing: who called it, who watches, and whether the caller rides. `demo` skips the walk to their marks. */
type Trip = { customer: Cat; watcher: Cat; ride: boolean; demo: boolean; start: Point };
/** The robot itself: where it is on its route and how it's being bothered. */
type Bot = Route & {
  cats: Cat[]; outward: number; end: number; seat: Riding; readonly rider: Cat | null;
  x: number; y: number; view: number; dip: number; travel: number; wobble: number;
  interrupted: boolean; waiting: boolean; swiped: boolean; wobbled: boolean;
  reaction: Plan | null; touching: Cat | null; seatView: number | null;
};

const finish: Record<string, Rgb> = {
  w: [255, 253, 245], m: [239, 236, 232], s: [212, 208, 207], a: [175, 171, 178],
  b: [121, 119, 129], g: [79, 78, 88], k: [41, 39, 48], c: [111, 230, 208],
};

// White enamel, rubber tyres and the narrow black gasket around the lid.
// Draw the two diagonals separately so the cleaning head can pass behind.
const shell = [
  `
..ggggggggg..
.gkwwwwwwwkg.
ggkmmmmmmmkgk
gkkkkkkkkkkkg
smmmmmmmmmwms
smmmmmmsmmwms
smmmmmmmmmwms
smmmmmmmmmssa
asssssssssaa.
.bbbbbbbbbg..`,
  `
....gggggg...
..ggkwwwwwgg.
.gkwwwwwwwwgk
ggkmmmmmmmkkg
sgkkggggkgkkg
msgkkkckkkgws
mmssgggggsmws
mmmmmmmmmwmws
ssmmmmmmmwmsa
aassssssssaa.
..abbbbbbbg..`,
  `
.ggggggggggg.
gkwwwwwwwwwkg
gkmmmmmmmmmkg
ggggggggggggg
gkkbkkckkbkkg
swwwwwwwwwwws
smmmmmsmmmmms
smmmmmmmmmmsa
assssssssssaa
.bgggggggggb.`,
  `
....ggggg....
..ggggkkkgk..
.gkkwwwwwwgkg
ggkwwwwwwwwkg
sgkkmmmmmkkgs
msgkkkkkkgssm
mmmssggssmmms
mmmmmmmmmmmms
ssmmmmmmmmmss
aassssssssaa.
..abbbbbbbg..`,
  `
.ggggggggggg.
ggggggggggggg
gkwwwwwwwwwkg
gkmmmmmmmmmkg
gkkkkkkkkkkkg
smmmmmmmmmmms
smmmmmmmmmmms
smmmgggggmmms
assssssssssaa
.bgggggggggb.`,
];
const brush = [
  [6, -5, `
...ss.
..swws
aaswwm
ggsmmm
..smms
..aaab`],
  [3, -3, `
.....ss
....swws
..aswwwm
.aswwmma
.swwmma.
swwmma..
smmsa...
.aab....`],
  [-6, -1, `
....agga.....
.sssssssssss.
swwwwwwwwwwws
smmmmmmmmmmms
asssssssssssa
.bgggggggggb.`],
  [3, -9, `
..ss....
.swws...
..swws..
...swws.
...mswws
....smma
.....aa.`],
  [-6, -10, `
.sssssssssss.
swwwwwwwwwwws
smmmmmmmmmmms`],
];
const tyre = `
..gkkk..
.kssssk.
gswwwwsk
kswwwwmk
kswwwwmg
gsmmmmsk
.kassak.
..kkgk..`;
const narrow = `
.gkk.
kswsk
gswmk
kswmk
kswmk
gsmmk
ksmak
.kgk.`;
const tread = `
.gk
.gk
.kk
.gg
.kk
.gk
.kg
.k.`;

const station = `
.sssssssss.
swwwwwwwwws
sgggggggggs
skkkskskkks
skksmsmskks
skkkkkkkkks
sabbbbbbabs
.sm.....ms.
.sm.....ms.
.aga...aga.
.aaa...aaa.`;

function stamp(put: (x: number, y: number, rgb: Rgb) => void, art: string, x: number, y: number, mirror = 1) {
  const rows = art.trim().split('\n');
  for (const [j, row] of rows.entries()) {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') put((x + i) * mirror, y + j, finish[row[i]]);
    }
  }
}

const views = [0, 1, 2, 1, 0, 3, 4, 3];
function robot(view: number, phase: number, dip: number, running: boolean) {
  const kind = views[view], sign = view >= 3 && view <= 5 ? -1 : 1;
  const cells = new Map();
  const put = (x: number, y: number, rgb: Rgb) => cells.set(y * 64 + x, [x, y, rgb]);
  const draw = (art: string, x: number, y: number) => stamp(put, art, x, y, sign);
  const [bx, by, head] = brush[kind] as [number, number, string];
  if (kind > 2) draw(head, bx, by);
  draw(shell[kind], -6, (kind === 0 ? -11 : -12) + dip);
  if (kind === 0) {
    draw(tyre, -4, -7);
    const [x, y] = [[1,-6],[2,-4],[1,-2],[-2,-2],[-3,-4],[-2,-6]][phase];
    put(sign * x, y, finish.s);
    put(sign * (phase % 2 ? 0 : -1), 0, finish.b);
  } else if (kind === 1 || kind === 3) {
    draw(narrow, -6, -7);
    put(-4 * sign, -6 + [0,1,3,4,3,1][phase], finish.s);
    put(-6 * sign, -5 + phase % 3, finish.b);
  } else {
    draw(tread, -8, -7);
    stamp(put, tread, -8, -7, -1);
    for (const x of [-7, 7]) put(x, -6 + phase % 3, finish.b);
  }
  if (kind === 1) draw('agga', 3, -2);
  if (kind === 2) draw('agggga', -3, -2);
  if (kind < 3) draw(head, bx, by);
  if (running && kind === 0) put(5 * sign, -8 + dip, finish.c);
  return [...cells.values()];
}

const robots = new Map();
function pixels({ facing, turning, travel, dip }: Out, running: boolean) {
  const view = FACINGS.indexOf(facing) * 2 + Number(turning);
  const phase = Math.floor(travel / 2) % 6;
  const key = [view, phase, dip, running].join();
  if (!robots.has(key)) robots.set(key, robot(view, phase, dip, running));
  return robots.get(key);
}

const lid = (bot: Bot) => Math.round(bot.y) - 9 + bot.dip;
const pause = function* (ticks: number): Plan {
  for (let i = 0; i < ticks; i++) yield;
};

// Once the path is clear the motor winds back up. A curious cat sometimes
// waits until the very last moment to get out of the way.
function* giveWay(bot: Bot, { watcher }: Trip, cat: Cat): Plan {
  bot.waiting = true;
  cat.stare = 1.2;
  while (cat === watcher && bot.reaction) yield;
  yield* pause(14);
  yield* play(cat, 'sitdown', 14, true);
  const across = cat.y > bot.lane + 4;
  const y = across ? bot.lane : bot.front + 1;
  const { floor } = cat.scene;
  const x = clamp(cat.x + bot.outward * (across ? -17 : 11), floor.left, floor.right);
  const goal: Point = !across && bot.refuge ? bot.refuge : [x, y];
  yield* walk(cat, goal, across ? 'walk' : 'run', true);
  yield* face(cat, bot.x - cat.x, true);
  yield* play(cat, 'sitdown', 10);
  cat.show('sit', 0);
  bot.waiting = false;
}

// Turns on the spot, an eighth at a time: the diagonal drawings are only ever the in-between of a turn.
function* turnOnSpot(bot: Bot, view: number): Plan {
  while (bot.view !== view) {
    bot.view = (bot.view + Math.sign(turnBy(bot.view, view)) + 8) % 8;
    bot.travel += 2;
    if (bot.rider && !bot.wobbled) {
      bot.wobble = 13;
      bot.wobbled = true;
      bot.rider.stare = 1.3;
    }
    yield* pause(3);
  }
}

// Drives to each corner in turn. Every leg runs straight along or straight across the floor, so Matic only ever
// travels right, toward us, left or away; in reverse it backs up without turning.
function* drive(bot: Bot, trip: Trip, corners: Point[], speed: number, reverse = false): Plan {
  for (const [tx, ty] of corners) {
    const across = ty === bot.y;
    const sign = Math.sign(across ? tx - bot.x : ty - bot.y);
    if (!sign) continue;
    if (!reverse) yield* turnOnSpot(bot, across ? (sign > 0 ? 0 : 4) : (sign > 0 ? 2 : 6));
    // A row of floor is further than a column of it, so legs toward us and away take longer per pixel.
    const pixel = across ? 1 : FLOOR_SCALE;
    let motor = 0;
    for (let left = Math.abs(across ? tx - bot.x : ty - bot.y); left > 0;) {
      if (bot.interrupted && bot.rider) yield* dismount(bot, bot.rider);
      // What's a few pixels ahead on this leg.
      const ahead = Math.min(left, 6) * sign;
      const [ax, ay] = across ? [bot.x + ahead, bot.y] : [bot.x, bot.y + ahead];
      const obstacle = bot.cats.find((cat: Cat) => cat !== bot.rider &&
        Math.abs(cat.x - ax) < 22 && Math.abs(cat.y - ay) < 8 &&
        (across ? (cat.x - bot.x) * sign : (cat.y - bot.y) * sign) > 0);
      if (obstacle) {
        yield* giveWay(bot, trip, obstacle);
        motor = 0;
      }
      motor = Math.min(motor + 0.16, speed / FPS);
      const step = Math.min(motor / pixel, left);
      left -= step;
      bot.travel += step * pixel;
      if (across) bot.x = tx - left * sign;
      else bot.y = ty - left * sign;
      yield;
    }
  }
}

function* clean(bot: Bot, trip: Trip): Plan {
  const [home, park] = bot.dock;
  const { lane, front, bend, outward, pickup, end } = bot;
  const towardDock = outward < 0 ? 0 : 4;
  const { customer, watcher } = trip;
  if (!trip.demo) {
    if (watcher.pose === 'sit') yield* play(watcher, 'sitdown', 10, true);
    yield* walk(watcher, bot.lookout, 'walk', true, towardDock);
    yield* play(watcher, 'sitdown', 10);
    watcher.show('sit', 0);
    if (customer.pose === 'sit') yield* play(customer, 'sitdown', 10, true);
    yield* walk(customer, trip.start, 'walk', true, towardDock);
    yield* play(customer, 'sitdown', 10);
    customer.show('sit', 0);
  }
  yield* pause(10);
  yield* drive(bot, trip, [[home, lane], [pickup, lane]], 21);
  if (trip.ride && !bot.interrupted) yield* board(bot, customer);

  // Sweep the recess below the desk, then go around the outer corner
  // of the table. On a narrower floor the two parallel passes suffice.
  const rows: Point[] = [];
  if (bend && Math.abs(bend - pickup) > 48) {
    const back = lane - 9;
    const [into, out] = [pickup + 15*outward, bend - 11*outward];
    rows.push([into, lane], [into, back], [out, back], [out, lane]);
  }
  const edge = end + 3*outward;
  rows.push([edge, lane], [edge, front], [home, front]);
  yield* drive(bot, trip, rows, 25);
  // Spin in the open, then reverse between the two charging rails.
  while (bot.view !== 2) {
    bot.view = (bot.view + outward + 8) % 8;
    bot.travel += 2;
    yield* pause(3);
  }
  yield* drive(bot, trip, [[home, park-1]], 13, true);
  bot.dip = 1;
  yield* pause(2);
  bot.y = park + 1;
  bot.dip = 0;
  yield* pause(2);
  bot.y = park;
  yield* pause(9);
  if (bot.rider) yield* dismount(bot, bot.rider);
  yield* pause(6);
}

// The dock and the appliance are separate depth layers. A cat on the lid
// shares the appliance's motion, even when the viewer sees her from behind.
type Dab = (x: number, y: number, rgb: Rgb) => void;
type Shade = (x: number, y: number, depth: number) => void;

/** Draws the dock, and Matic wherever its state says it is. */
export function paintMatic(state: MaticState, dock: Point, near: Near, dab: Dab, shade: Shade) {
  const [home, park] = dock;
  const bot = whereabouts(state, dock);
  function layer(x: number, y: number, row: number) {
    return (dx: number, dy: number, rgb: Rgb) => {
      if (near(x+dx, y+dy) <= row) dab(x+dx, y+dy, rgb);
    };
  }
  stamp(layer(home, park-7, park-7), station, -5, -7);
  const x = Math.round(bot.x), y = Math.round(bot.y);
  for (let j = 0; j < 3; j++) {
    for (let i = -8 + j; i <= 8 - j; i++) {
      if (near(x+i, y+j) <= y) shade(x+i, y+j, 80 - j*20);
    }
  }
  const put = layer(x, y, y);
  for (const [dx, dy, rgb] of pixels(bot, state.kind !== 'docked')) put(dx, dy, rgb);
}

// The chin comes down over the bib. Keep the crown, eyes and nose together
// during a wobble and let the shoulders follow by half as much.
const cheeks = `
..b.........b
..hb.......bu
..hab.....bau
..haabxxbxabu
.hhbbxbxbzzbbu
.hbbbbbbzbbbbu
hbbbbbbzzbbbbbu
hbbbbbbzzzbbbbu
.uxbbbmmnmmubu
..utttmmmmmtt
....utmmmtt`;
const whiteCheeks = `
..b.........b
..hb.......bu
..hab.....bau
..haabxxbxabu
.hhbbbbbbbbbbu
.hwwbbbbwbbbbu
hwwwbbbbwbbbbbu
hwwbbbbwwwbbbbu
.cwwwwwwnwwwwc
..cwwwwwwwwwc
....cwwwwwc`;
const forward = `
..b.........b
..hb.......bu
..hab.....bau
..haabbxbxaau
.hhbbxbzbxbbbu
.hbbbbbzbbbbbu
hbbbbzzzzzbbbbu
hbbbbzzzzzbbbbu
.ubbmmmnmmmbbu
..utttmmmtttu
....utmmmtu`;
const whiteFront = `
..b.........b
..hb.......bu
..hab.....bau
..haabbxbxaau
.hhbbbbbbbbbbu
.hbbbbbwbbbbbu
hbbbbbbwbbbbbbu
hbbbbbwwwbbbbbu
.cwwwwwnwwwwwc
..cwwwwwwwwwc
....cwwwwwc`;

const profile = `
.........hhbbt
.......hhbbctttt
......hhbbxtcwwct
.....hhbxxbbxcwwt
...hhbxxbbbbbttt
..hbbbbbbxxbbtxb
.hhbbxxbbbbbbuub
.hbxxbbbbbxb.bxb
hbbbbbxxbbbbu.ubb
hbbxxbbbbcwwb.bbw
.ubbxxxbbcwwb.bww
..uubbbbcww..cww
....uucww...cww`;
const whiteProfile = `
.........hhbbb
.......hhbcwwwww
......hhbcwwwwwww
.....hhbbbwwwwwww
...hhbbbbbcwwwww
..hbbbbbbbbcwwww
.hhbbbbbbbbbcwwb
.hbbbbbbbbbb.cww
hbbbbbbbbbbbu.cww
hbbbbbbbbcwwb.cww
.ubbbbbbbcwwb.cww
..uubbbbcww..cww
....uucww...cww`;
const chest = `
.....hhbbbu
....hhbxbbbu
...hbbcwwwcbu
..hhbbtcwctbbu
..hbxxbtttxbbu
.hbbbbxbxbxbbbu
hhbbxxbbbbxxbbbu
hbbbxbbbbbbxbbbu
hbxbbbbuubbbbxbu
.ubxbbbuubbbxbu
..ubbbx...xbbbu
...ubcw...wcbu
....cww...cww`;
const whiteChest = `
.....hhbbbu
....hhbbbcbu
...hbcwwwwwbu
..hhbcwwwwwbbu
..hbccwwwwwbbu
.hbbbcwwwwwbbbu
hhbbbcwwwwcbbbbu
hbbbbcwwwwcbbbbu
hbbbbcwwwwwcbbbu
.ubbbcwccwwcbbu
..ubbww...cwwbu
...ucww...cwwu
....cww...cww`;
const drape = `
.......hbbbu
.....hhbxxbu
....hbxxbbu
...hxxbbu
..hbbu
..xxu
..hbu
..hbu
..xx
.xx`;
const endOn = `
..hb
..xx
..hb
..bbu
...xx
...hbu
...hbu
..xxu
.xx`;

const seats = new WeakMap();
function seatedCells(cat: Cat, view: number, lean: number) {
  const poses = (cat.stare > 0 ? wideFor : posesFor)(cat.coat);
  if (!seats.has(poses)) seats.set(poses, new Map());
  const cache = seats.get(poses), key = view * 10 + lean;
  if (cache.has(key)) return cache.get(key);

  const rear = view > 4, side = view === 0 || view === 4;
  const gray = cat.coat === coats.gray;
  const sway = view >= 3 && view <= 5 ? -lean : lean;
  const shoulder = Math.trunc(sway / 2);
  const cells = new Map();
  const put = (x: number, y: number, ink: string) => cells.set(y * 64 + x, [CENTRE+x, HEIGHT-1+y, ink]);
  function layer(x: number, y: number, art: string, tilt = 0) {
    for (const [j, row] of art.trim().split('\n').entries()) {
      const shift = j < 6 ? tilt : 0;
      for (let i = 0; i < row.length; i++) if (row[i] !== '.') put(x+i+shift, y+j, row[i]);
    }
  }

  if (view !== 2 && view !== 6) layer(side ? -15 : -12, -4, drape);
  if (rear) {
    // Continue the rear sit exactly where the hop leaves it. Only the
    // desk-length tail is replaced, so the ears and ruff stay in register.
    const neck = view === 6 ? 0 : 2;
    for (const [x, y, ink] of poses.watch[0]) {
      const dx = x - CENTRE, dy = y - (HEIGHT-1);
      if (dy >= -2 && dx < -6) continue;
      const tilt = dy <= -11 ? sway + neck : dy < -6 ? shoulder : 0;
      put(dx+tilt, dy, ink);
    }
    if (view === 6) layer(-3, -3, endOn);
  } else {
    if (side) layer(-10, -12, gray ? whiteProfile : profile, shoulder);
    else layer(-8, -12, gray ? whiteChest : chest, shoulder);
    const offset = Math.abs(view - 2) + sway;
    const head = side ? (gray ? whiteCheeks : cheeks) : (gray ? whiteFront : forward);
    layer(offset-7, -20, head);
    // Borrow both dot eyes or both gold eyes from the matching expression.
    const face = side ? poses.sit[0] : poses.turnFront[5];
    for (const [x, y, ink] of face) {
      if (ink === 'e' || ink === 'Y') put(x-CENTRE+offset-(side ? 2 : 0), y-HEIGHT+(side ? 0 : -2), ink);
    }
  }
  const result = [...cells.values()];
  cache.set(key, result);
  return result;
}

function* pose(cat: Cat, name: PoseName, frame: number, ticks: number): Plan {
  cat.show(name, frame);
  yield* pause(ticks);
}

function* board(bot: Bot, cat: Cat): Plan {
  const { x, y, outward } = bot;
  const side = outward < 0 ? 4 : 0;
  yield* play(cat, 'sitdown', 10, true);
  yield* walk(cat, [x-34*outward, y+1], 'walk', true, side);
  yield* walk(cat, [x-23*outward, y+1], 'stalk', true, side);
  yield* play(cat, 'sniff', 7);
  yield* walk(cat, [x-15*outward, y-3], 'walk', true, side);
  yield* play(cat, 'sitdown', 11);
  bot.touching = cat;
  yield* pose(cat, 'bat', 1, 10);
  yield* pose(cat, 'bat', 0, 3);
  bot.touching = null;
  yield* play(cat, 'sitdown', 12, true);
  yield* walk(cat, [x-10*outward, y+3], 'walk', true, 6);
  if (bot.interrupted) {
    yield* turnTo(cat, 6, side, true);
    return;
  }
  cat.act.reserved = ['matic'];
  changesOf(cat).leap(null);
  changesOf(cat).takeOff(cat.y);
  cat.snapTo(outward);
  yield* pose(cat, 'hopAway', 1, 3);
  yield* pose(cat, 'hopAway', 2, 2);
  for (const [dx, dy] of [[9,1], [6,-2], [3,-5]]) {
    setAt(cat, x-dx*outward, y+dy);
    yield* pose(cat, 'hopAway', 3, 1);
  }
  bot.touching = cat;
  setAt(cat, x, lid(bot)+5);
  yield* pose(cat, 'hopAway', 4, 1);
  bot.dip = 1;
  setAt(cat, cat.x, lid(bot));
  changesOf(cat).takeOff(undefined);
  yield* pose(cat, 'hopAway', 5, 2);
  bot.dip = 0;
  setAt(cat, cat.x, lid(bot));
  yield* pose(cat, 'hopAway', 6, 1);
  yield* pose(cat, 'hopAway', 7, 1);
  yield* play(cat, 'sitBack', 16);
  changesOf(cat).carriedBy(bot.seat);
  bot.touching = null;
  for (const view of [6, 6+outward, side]) {
    bot.seatView = view;
    yield* pause(3);
  }
  bot.seatView = null;
}

function* dismount(bot: Bot, cat: Cat): Plan {
  while ((bot.seatView ?? bot.view) !== 2) {
    const from = bot.seatView ?? bot.view;
    bot.seatView = (from + Math.sign(turnBy(from, 2)) + 8) % 8;
    yield* pause(2);
  }
  bot.seatView = null;
  changesOf(cat).setDown();
  bot.touching = cat;
  const { floor } = cat.scene;
  const direction = bot.x > (floor.left + floor.right)/2 ? -1 : 1;
  const x = clamp(Math.round(bot.x) + direction*15, floor.left, floor.right);
  const y = Math.min(floor.bottom, Math.round(bot.y) + 12);
  const sy = lid(bot);
  changesOf(cat).takeOff(y);
  cat.snapTo(direction);
  yield* pose(cat, 'hopToward', 0, 2);
  yield* pose(cat, 'hopToward', 1, 4);
  setAt(cat, cat.x, sy+5);
  yield* pose(cat, 'hopToward', 2, 2);
  for (const t of [0.35, 0.62, 0.84]) {
    setAt(cat, bot.x + (x-bot.x)*t, sy+5 + (y-sy-5)*t);
    yield* pose(cat, 'hopToward', 3, 1);
  }
  setAt(cat, x, y);
  yield* pose(cat, 'hopToward', 4, 2);
  yield* pose(cat, 'hopToward', 5, 1);
  yield* pose(cat, 'hopToward', 6, 1);
  cat.act.reserved = [];
  changesOf(cat).land();
  bot.touching = null;
  yield* turnTo(cat, 2, direction > 0 ? 0 : 4, true);
  yield* walk(cat, [clamp(x+direction*35, floor.left, floor.right), floor.bottom-2], 'walk', true);
}

// One clock owns both cats for this encounter. A new scene gets its own
// clock and parking position.
/** The four ways Matic drives. */
export type Facing = 'right' | 'toward' | 'left' | 'away';
const FACINGS: Facing[] = ['right', 'toward', 'left', 'away'];
/** Where Matic is while it's out: at the wheels, in room pixels. `turning` is the eighth-turn drawn on the way to the next facing. */
type Out = {
  x: number; y: number; facing: Facing;
  /** An eighth of a turn past `facing`, on the way to the next one. */
  turning: boolean;
  /** How far the lid is pressed down, and how far the wheels have rolled. */
  dip: number; travel: number;
  /** A cat climbing on or off, who's drawn at Matic's depth. */
  touching: Cat | null;
};
/**
 * What Matic is up to. Docked, it stands at the room's dock and has no position of its own. Who's riding is read from
 * the seat that carries her, so the two can't disagree.
 */
export type MaticState =
  | Readonly<{ kind: 'docked' }>
  | Readonly<{ kind: 'cleaning' } & Out>
  | Readonly<{ kind: 'carrying'; rider: Cat; seatView: number; wobble: number } & Out>;

const whereabouts = (state: MaticState, [x, y]: Point): Out =>
  state.kind === 'docked' ? { x, y, facing: 'toward', turning: false, dip: 0, travel: 0, touching: null } : state;

/** The depth a cat is drawn at: Matic's while she's on it or climbing on, her own otherwise. */
export const depthBy = (state: MaticState, cat: Cat) =>
  state.kind !== 'docked' && (cat === state.touching || (state.kind === 'carrying' && cat === state.rider)) ? state.y : depthOf(cat);
export const inFrontOf = (state: MaticState, dock: Point, cat: Cat) => depthBy(state, cat) >= whereabouts(state, dock).y;

const LEANS = [0, 0, 1, 1, 1, 0, -1, -1, -2, -2, -2, -1, 0];
/** How the rider is drawn, sat on the lid; null for any other cat. */
export const seatedOn = (state: MaticState, cat: Cat) =>
  state.kind === 'carrying' && state.rider === cat ? seatedCells(cat, state.seatView, LEANS[state.wobble]) : null;

export type Matic = ReturnType<typeof makeMatic>;
export function makeMatic(route: Route, cats: Cat[], sky: Sky) {
  // The same choreography works from either end of a scene. Only the
  // travel across the floor changes sign, never the perspective of the room.
  const outward = route.pickup < route.dock[0] ? -1 : 1;
  const docked = () => ({
    x: route.dock[0], y: route.dock[1], view: 2, dip: 0, travel: 0, wobble: 0,
    interrupted: false, waiting: false, swiped: false, wobbled: false,
    reaction: null, touching: null, seatView: null,
  });
  const bot: Bot = {
    ...route, cats, outward, end: (outward > 0 ? route.right : route.left) ?? route.left, ...docked(),
    // Whoever is on the lid is carried by this seat, and that's the only record of who's riding.
    seat: { kind: 'riding', holds: () => [Math.round(bot.x), lid(bot), bot.y] },
    get rider() { return cats.find((cat) => cat.holder === bot.seat) ?? null; },
  };
  // Matic is out on a trip, or docked until the next one is due.
  let out: { trip: Trip; plan: Plan } | null = null;
  let next = between(110, 220);
  function reset() {
    if (out) for (const c of cats) {
      if (c.claims.includes('matic')) {
        c.act.reserved = [];
        placeAt(c, null, c.x, bot.y);
      }
      Object.assign(c.act, { going: null, doing: null });
      c.halt();
    }
    out = null;
    next = between(110, 220);
    Object.assign(bot, docked());
  }
  function start(customer: Cat, ride: boolean, demo = false) {
    const start: Point = ride ? [route.pickup - 35*outward, route.front + 1] : [route.pickup - 7*outward, route.lane];
    const trip: Trip = { customer, watcher: customer.other, ride, demo, start };
    for (const c of cats) {
      c.dismiss();
      Object.assign(c.act, { calm: false, going: null, doing: 'matic' });
      if (demo) {
        setAt(c, ...(c === customer ? start : route.lookout));
        c.snapTo(-outward);
        c.show('sit', 0);
      }
    }
    out = { trip, plan: clean(bot, trip) };
    out.plan.next();
  }

  // The trip's script keeps its working in `bot`. What it comes to is written to the sky after every change, and
  // that record is all the picture sees.
  function record() {
    const { x, y, dip, travel, touching, view, wobble } = bot;
    const at = { x, y, dip, travel, touching, facing: FACINGS[view >> 1], turning: view % 2 === 1 };
    sky.matic = !out ? { kind: 'docked' }
      : bot.rider ? { kind: 'carrying', ...at, rider: bot.rider, seatView: bot.seatView ?? view, wobble }
      : { kind: 'cleaning', ...at };
  }
  record();

  function depth(cat: Cat) {
    return cat === bot.rider || cat === bot.touching ? bot.y : depthOf(cat);
  }

  function* swipe(other: Cat): Plan {
    yield* play(other, 'bat', 13);
    other.show('sit', 0);
  }

  function* follow(other: Cat): Plan {
    yield* play(other, 'sitdown', 14, true);
    yield* face(other, -10 * other.facing, true);
    yield* play(other, 'sitdown', 14);
    other.show('sit', 0);
  }

  function update({ watcher: other, ride, demo }: Trip) {
    const cat = bot.rider;
    if (cat) {
      const view = bot.seatView ?? bot.view;
      const facing = view >= 3 && view <= 5 ? -1 : 1;
      cat.snapTo(facing);
      cat.show(view > 4 ? 'watch' : 'sit', 0);
      if (bot.wobble) bot.wobble--;
    }
    if (demo || bot.travel > 0) {
      const dx = bot.x - other.x;
      if (Math.abs(dx) < 27) other.stare = 1.1;
      if (bot.reaction) {
        if (bot.reaction.next(1/FPS).done) bot.reaction = null;
      } else if (other.pose === 'sit' && !bot.waiting) {
        if (dx*other.facing < -3) bot.reaction = follow(other);
        else if (!bot.swiped && bot.view === 4 && other.facing > 0 && dx > 8 && dx < 16 &&
          other.y > bot.y && (!ride || bot.rider)) {
          bot.swiped = true;
          bot.reaction = swipe(other);
        } else other.show(other.pose, Math.floor(bot.travel / 5) % 4);
      }
    }
  }

  return {
    get active() { return !!out; },
    get rider() { return bot.rider; },
    start(customer: Cat, ride: boolean, demo = false) {
      start(customer, ride, demo);
      record();
    },
    reset() {
      reset();
      record();
    },
    interrupt() { bot.interrupted = true; },
    step(dt: number) {
      if (!out) {
        next -= dt;
        if (next > 0 || !cats.every(c => !c.perch && !c.claims.length && !c.wanted && !c.cuddling && !c.petted &&
          !c.holder && (c.pose === 'stand' || (c.act.calm && c.pose === 'sit')))) return;
        const closer = outward * (cats[1].x - cats[0].x) < 0 ? cats[1] : cats[0];
        start(closer, Math.random() < 0.55);
      }
      const { trip, plan } = out!;
      const done = plan.next(dt).done;
      if (done) reset();
      else update(trip);
      record();
      return done;
    },
    dock: route.dock,
  };
}
