// Each time of day tints the scene: `tint` multiplies, `shade` fills the darker tones,
// `sun` colours the window light on the floor (null when there is none), `glow` scales the lamps.
import type { Rgb } from '../types.ts';

/** How one time of day lights the room. */
export type Time = { tint: Rgb; shade: Rgb; sun: Rgb | null; glow: number; rich?: number; unlit?: boolean };
const night: Time = { tint: [0.44, 0.35, 0.42], shade: [10, 9, 22], sun: null, glow: 1, rich: 1 };
export const times: Record<'morning' | 'day' | 'sunset' | 'night' | 'dark', Time> = {
  morning: { tint: [1.0, 0.95, 0.93], shade: [30, 22, 48], sun: [255, 226, 186], glow: 0 },
  day: { tint: [1, 1, 1], shade: [0, 0, 0], sun: [245, 223, 192], glow: 0 },
  sunset: { tint: [0.98, 0.74, 0.66], shade: [46, 16, 76], sun: [255, 184, 104], glow: 0.35 },
  night,
  // Night with the orange lamp switched off, leaving only the screens.
  dark: { ...night, unlit: true },
};

// Neutral surfaces have their own fill. Leave the full sky tint on
// coloured objects, the screen pictures and the cats.
const metals = new Set(['silver', 'steel', 'pewter', 'M', 'N', 'q', 'K', 'F', 'f']);
/** The fill a neutral surface gets in place of the sky's. */
type Fill = Pick<Time, 'tint' | 'shade'>;
const metalLight = new Map<Time, Fill>([
  [times.morning, { tint: [0.99, 0.96, 0.95], shade: [29, 24, 29] }],
  [times.day, times.day],
  [times.sunset, { tint: [0.865, 0.82, 0.796], shade: [42, 26, 34] }],
  [times.night, { tint: [0.395, 0.39, 0.39], shade: [11, 11, 15] }],
  [times.dark, { tint: [0.395, 0.39, 0.39], shade: [11, 11, 15] }],
]);

// Screen interiors, the orange globe and the server's activity lights.
/** Something that keeps its own colour after dark: left, top, width, height. */
type Emitter = [left: number, top: number, width: number, height: number];
/** A lamp colours what's near it: where it is, how far it reaches each way, its colour and strength. */
type Lamp = [x: number, y: number, rx: number, ry: number, colour: Rgb, strength: number];
const globe: Emitter = [121, 39, 15, 13];
const allEmitters: Emitter[] = [
  [11, 41, 62, 34],
  [232, 34, 31, 16],
  globe,
  [80, 64, 12, 9],
  [222, 82, 1, 1], [225, 82, 1, 1],
  [222, 87, 1, 1], [225, 87, 1, 1],
  [226, 89, 1, 1],
];

// x, y, radii, colour, strength. The first two are the orange lamp and its pool on the floor.
const allLamps: Lamp[] = [
  [128, 67, 60, 52, [255, 196, 122], 0.95],
  [128, 108, 78, 22, [255, 188, 110], 0.85],
  [42, 98, 56, 34, [190, 190, 235], 0.75],
  [248, 61, 44, 34, [190, 200, 235], 0.7],
];

// Narrow windows get a room with less in it, so what's left stays a good size. `shown` is the first column
// on show and how many there are. Without the server and litter robot, the desk moves in to fill the gap.
/** What a room of one size has in it, and how far its furniture is moved in. */
export type Room = {
  shown: [first: number, count: number]; tvIn: number; deskIn: number; plantIn?: number;
  /** The wall clock's top left, in the rooms that have one. */
  clock?: [x: number, y: number];
  extras?: boolean; desk?: boolean; printer?: boolean;
};
export type RoomName = 'wide' | 'full' | 'cosy' | 'snug' | 'small';
export const ROOMS: Record<RoomName, Room> = {
  // In both rooms, leave two columns past the outermost monstera leaf.
  wide: { shown: [-12, 332], extras: true, desk: true, printer: true, tvIn: -12, deskIn: 12, plantIn: 14, clock: [85, 16] },
  full: { shown: [0, 306], extras: true, desk: true, printer: true, tvIn: 0, deskIn: 0, plantIn: 0, clock: [16, 10] },
  cosy: { shown: [5, 250], desk: true, printer: true, tvIn: 0, deskIn: -22, clock: [16, 10] },
  snug: { shown: [3, 210], printer: true, tvIn: 0, deskIn: 0, clock: [16, 10] },
  // The TV sits further in.
  small: { shown: [14, 194], tvIn: 14, deskIn: 0, clock: [52, 14] },
};
// The TV and its table are centred on the dance pad, and the printer makes room for them.
export const TV_X = 5, PRINTER_X = 8;
// The server stands under the desk, right of the litter robot.
export const SERVER_X = 11;
// How far right the lamp stands of where it's drawn.
export const LAMP_IN = 3;
// The glowing opening under the shade.
const rimRows: [y: number, from: number, to: number, rgb: Rgb][] = [[50, 125, 131, [255, 218, 115]], [51, 124, 132, [255, 239, 182]]];
export const lampRim = rimRows
  .flatMap(([y, from, to, rgb]) => Array.from({ length: to - from + 1 }, (_, i): [x: number, y: number, rgb: Rgb] => [from + i, y, rgb]));
const moved = <Light extends Emitter | Lamp>([x, ...rest]: Light, by: number) => [x + by, ...rest] as Light;

// What lights one room: the lamps that colour things near them, and the screens and bulbs that keep their own colour.
function lightsFor(room: Room) {
  const { desk, deskIn } = room;
  const [tv, lampX] = [TV_X + room.tvIn, LAMP_IN];
  const globeAt = moved(globe, lampX);
  const [television, monitor, , printer, ...server] = allEmitters;
  const emitters = [
    moved(television, tv),
    ...(desk ? [moved(monitor, deskIn)] : []),
    globeAt,
    ...(room.printer ? [moved(printer, PRINTER_X)] : []),
    ...(room.extras ? server.map((led) => moved(led, SERVER_X + deskIn)) : []),
  ];
  const [shade, pool, screen, deskLight] = allLamps;
  const lamps = [moved(shade, lampX), moved(pool, lampX), moved(screen, tv), ...(desk ? [moved(deskLight, deskIn)] : [])];
  return Object.freeze({ desk, deskIn, tv, lampX, globeAt, emitters, lamps });
}
export type Lights = ReturnType<typeof lightsFor>;
const LIGHTS: Record<RoomName, Lights> = {
  wide: lightsFor(ROOMS.wide), full: lightsFor(ROOMS.full), cosy: lightsFor(ROOMS.cosy), snug: lightsFor(ROOMS.snug), small: lightsFor(ROOMS.small),
};
export const lightsOf = (name: RoomName) => LIGHTS[name];

const STEPS = 5;

// The colour a surface takes at (x, y) at one time of day. The browser uses this for the cats too.
export function light({ lamps }: Lights, own: Rgb, x: number, y: number, time: Time, material?: string) {
  const metal = !!material && metals.has(material);
  const { glow, rich = 0 } = time;
  const shadow = material === 'm' || material === 'n';
  const fill = metalLight.get(time) ?? time;
  const tint = metal ? fill.tint : time.tint;
  const shade = (shadow || metal) ? fill.shade : time.shade;
  const luma = (own[0] * 0.3 + own[1] * 0.59 + own[2] * 0.11) / 255;
  // At night, deepen the darks and strengthen the colours so objects keep their own hue.
  own = own.map((v) => Math.min(255, Math.max(0, 255 * luma + (v - 255 * luma) * (1 + rich * 0.4)) * (1 - rich * 0.45 * (1 - luma))));
  const out = own.map((v, c) => v * tint[c] + shade[c] * (1 - luma));
  for (const [lx, ly, rx, ry, colour, strength] of glow ? (time.unlit ? lamps.slice(2) : lamps) : []) {
    const near = 1 - Math.hypot((x - lx) / rx, (y - ly) / ry);
    if (near <= 0) continue;
    // Stepped falloff, so the light has pixel-art bands and not a smooth gradient.
    const step = strength * glow * (Math.ceil(near * STEPS) / STEPS) * 0.75;
    // Keep the brightness steps of the two displays on brushed metal.
    const neutral = metal && colour[2] > colour[0];
    for (let c = 0; c < 3; c++) out[c] += own[c] * ((neutral ? 196 : colour[c]) / 255) * step;
  }
  return out;
}

type PaintSpan = (left: number, row: number, size: number, rgb: Rgb, opacity: number) => void;

// Spans in local screen pixels. Both the room renderer and the live
// game use these same stepped corner shadows and reflected window.
function glassSpans(width: number, height: number, paint: PaintSpan) {
  const shadow = [12, 13, 32];
  const sky = [210, 235, 255];
  for (let row = 0; row < height; row++) {
    const edge = Math.min(row, height - row - 1);
    if (edge < 4) {
      const span = [7, 5, 3, 1][edge];
      paint(0, row, span, shadow, 0.23);
      paint(width-span, row, span, shadow, 0.23);
    }
    const left = Math.round(width * 0.55 - row * 0.85);
    const band = Math.round(width / 6);
    paint(left, row, band, sky, 0.14);
    paint(left+band+2, row, 2, sky, 0.09);
  }
}

function glaze(pixels: Uint8Array, stride: number, above: number, edge: number, [x, y, width, height]: Emitter) {
  glassSpans(width, height, (left: number, row: number, size: number, rgb: Rgb, opacity: number) => {
    let at = 4 * ((y + row + above) * stride + edge + x + left);
    for (let i = 0; i < size; i++, at += 4) {
      for (let c = 0; c < 3; c++) {
        pixels[at+c] += Math.round((rgb[c] - pixels[at+c]) * opacity);
      }
    }
  });
}

// A soft cool pool and a few broken streaks on the two walnut tops.
// Skip the pedestal, keyboard and cup.
function reflectedLight({ tv, desk, deskIn }: Lights, pixels: Uint8Array, stride: number, above: number, glow: number, edge: number) {
  function streak(y: number, start: number, end: number, opacity: number, rgb = [149, 191, 244]) {
    for (let x = start; x <= end; x++) {
      const at = 4 * ((y + above) * stride + edge + x + (y > 60 ? tv : deskIn));
      for (let c = 0; c < 3; c++) {
        pixels[at+c] += Math.round((rgb[c] - pixels[at+c]) * opacity * (1 + glow));
      }
    }
  }
  streak(76,14,35,0.23);
  streak(76,48,69,0.23);
  streak(77,15,33,0.16);
  streak(77,51,68,0.16);
  streak(78,20,32,0.09);
  streak(78,52,63,0.09);
  streak(77,22,25,0.17);
  streak(76,57,61,0.22);
  streak(78,54,56,0.12,[255,138,118]);
  if (!desk) return;
  streak(54,232,239,0.20);
  streak(54,255,262,0.20);
  streak(55,233,239,0.13);
  streak(55,255,261,0.13);
  streak(55,237,239,0.11);
  streak(55,255,257,0.10,[255,196,119]);
}

export function relight(
  lights: Lights, pixels: Uint8Array<ArrayBuffer>, sunlit: Uint8Array, width: number, height: number, above: number,
  floor: Rgb, time: Time, materials: (string | undefined)[] | null, edge = 0,
) {
  const { desk, emitters, globeAt, lampX } = lights;
  const out = new Uint8Array(pixels);
  for (let row = 0; row < height; row++) {
    const y = row - above;
    for (let x = -edge; x < width - edge; x++) {
      const at = (row * width + edge + x) * 4;
      if (!pixels[at + 3]) continue;
      const inSun = sunlit[row * width + edge + x];
      const own = [...(inSun ? floor : pixels.subarray(at, at + 3))].slice(0, 3);
      const material = materials?.[row * width + edge + x];
      let lit = inSun && time.sun ? time.sun : light(lights, own, x, y, time, material);
      if (time.glow && emitters.some((emitter) => {
        const [l, t, w, h] = emitter;
        return !(time.unlit && emitter === globeAt) && x >= l && x < l + w && y >= t && y < t + h;
      })) {
        const keep = Math.min(1, time.glow * 1.5);
        lit = lit.map((v, c) => v + (own[c] - v) * keep);
      }
      if (material === 'v') lit = [82, 150, 216];
      if (material === 'blueTile') {
        lit = [lit[0] * 0.8, lit[1] * 1.07, lit[2] * 1.1];
      }
      // The glass opening is visible as a narrow ellipse under the lip.
      const onRim = (y === 50 && x >= 125 + lampX && x <= 131 + lampX) || (y === 51 && x >= 124 + lampX && x <= 132 + lampX);
      if (time.glow && !time.unlit && onRim) {
        const rim = y === 50 ? [255, 218, 115] : [255, 239, 182];
        lit = lit.map((v, c) => v + (rim[c] - v) * time.glow);
      }
      for (let c = 0; c < 3; c++) out[at + c] = Math.min(255, Math.round(lit[c]));
    }
  }
  glaze(out, width, above, edge, emitters[0]);
  if (desk) glaze(out, width, above, edge, emitters[1]);
  reflectedLight(lights, out, width, above, time.glow, edge);
  return out;
}
