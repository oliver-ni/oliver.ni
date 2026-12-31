// The time of day in Berkeley, and the colors the page takes from it.
// ?hour=18.5 previews a time and ?play runs through a day.

export type TimeOfDay = 'morning' | 'day' | 'sunset' | 'night';
/** The two times of day being mixed, and how far from the first to the second. */
export type Phase = { from: TimeOfDay; to: TimeOfDay; mix: number };
/** The hour now, and when the sun rises and sets today. */
export type Sun = { hour: number; rise: number; set: number };
type Rgb = number[];

// Berkeley.
const LAT = 37.87, LON = -122.27, RAD = Math.PI / 180;
const page: Record<TimeOfDay, Rgb> = {
  morning: [255, 246, 238], day: [255, 250, 241], sunset: [249, 238, 227], night: [20, 22, 36],
};
const glowing: Record<TimeOfDay, Rgb> = { ...page, sunset: [250, 214, 186] };
// The floorboards along the room's bottom edge, for the strip behind a phone browser's bar.
const floor: Record<TimeOfDay, Rgb> = {
  morning: [230, 187, 153], day: [223, 191, 153], sunset: [229, 145, 118], night: [94, 61, 56],
};

export const params = new URLSearchParams(location.search);

const DATE_AND_TIME = {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  hourCycle: 'h23',
} as const;
const part = (parts: Intl.DateTimeFormatPart[], type: string) => Number(parts.find((p) => p.type === type)!.value);

function sunTimes(now: Date): Sun {
  const parts = new Intl.DateTimeFormat('en-US', DATE_AND_TIME).formatToParts(now);
  const date = Date.UTC(part(parts, 'year'), part(parts, 'month') - 1, part(parts, 'day'));
  const hour = part(parts, 'hour') + part(parts, 'minute') / 60;
  const offset = Math.round((date + hour * 36e5 - now.valueOf()) / 9e5) / 4;
  const dayOfYear = (date - Date.UTC(part(parts, 'year'), 0, 0)) / 864e5;
  const b = (360 / 365) * (dayOfYear - 81) * RAD;
  const equationOfTime = (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60;
  const noon = 12 - LON / 15 + offset - equationOfTime;
  const tilt = 23.45 * Math.sin(b) * RAD;
  // The sun counts as up from 0.833 degrees below the horizon.
  const cosHalfDay = (Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(tilt)) / (Math.cos(LAT * RAD) * Math.cos(tilt));
  const halfDay = Math.acos(cosHalfDay) / RAD / 15;
  return { hour, rise: noon - halfDay, set: noon + halfDay };
}

/** The sun now, at the hour in `?hour=` if there is one. */
export function sunNow(): Sun {
  const sun = sunTimes(new Date());
  return params.has('hour') ? { ...sun, hour: Number(params.get('hour')) % 24 } : sun;
}

const blend = (a: Rgb, b: Rgb, mix: number) => a.map((v, c) => v + (b[c] - v) * mix);

// Colors are mixed in OKLab, as sRGB goes gray between blue and peach.
const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const encoded = (v: number) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function toLab(rgb: Rgb) {
  const [r, g, b] = rgb.map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function fromLab([L, a, b]: Rgb) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(encoded);
}
const mixLab = (a: Rgb, b: Rgb, mix: number) => fromLab(blend(toLab(a), toLab(b), mix));

// The wall on the way to night, as [how far into night, color]. The top turns blue and the bottom keeps a warm
// glow for longer.
type Stop = [at: number, color: Rgb];
const DUSK: { top: Stop[]; glow: Stop[] } = {
  top: [[0.3, [214, 214, 226]], [0.55, [80, 90, 124]], [0.8, [56, 61, 82]]],
  glow: [[0.3, [247, 201, 172]], [0.55, [168, 124, 126]], [0.8, [98, 74, 86]]],
};

/** The wall's two colors: behind the text, and down by the furniture. */
function wall({ from, to, mix }: Phase) {
  if ((from === 'night') === (to === 'night')) return [page, glowing].map((colors) => mixLab(colors[from], colors[to], mix));
  const [lit, night] = from === 'night' ? [to, 1 - mix] : [from, mix];
  return ([[page, DUSK.top], [glowing, DUSK.glow]] as const).map(([colors, between]) => {
    const stops: Stop[] = [[0, colors[lit]], ...between, [1, page.night]];
    const i = Math.max(1, stops.findIndex(([at]) => night <= at));
    const [[a, start], [b, end]] = [stops[i - 1], stops[i]];
    return mixLab(start, end, (night - a) / (b - a));
  });
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Pushes a text color towards black or white until it has enough contrast. */
function readable(color: Rgb, bg: Rgb, extreme: number) {
  const contrast = (rgb: Rgb) => {
    const [a, b] = [luminance(rgb), luminance(bg)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  let mix = 0;
  while (mix < 1 && contrast(blend(color, [extreme, extreme, extreme], mix)) < 4.6) mix += 0.1;
  return blend(color, [extreme, extreme, extreme], Math.min(1, mix)).map(Math.round);
}

export function phaseAt(hour: number, { rise, set }: Sun): Phase {
  const keys: [hour: number, time: TimeOfDay][] = [
    [0, 'night'], [rise - 1.05, 'night'], [rise + 0.2, 'morning'], [rise + 1.5, 'morning'], [rise + 3, 'day'],
    [set - 2.2, 'day'], [set - 0.7, 'sunset'], [set - 0.1, 'sunset'], [set + 1.15, 'night'], [24, 'night'],
  ];
  const i = keys.findIndex(([h], n) => n && hour <= h);
  const [[h0, from], [h1, to]] = [keys[i - 1], keys[i]];
  if (from === to) return { from, to, mix: 0 };
  // It gets dark quickly at first, then lingers just short of night. Mornings are the reverse.
  const along = (hour - h0) / (h1 - h0);
  const mix = to === 'night' ? 1 - (1 - along) ** 1.8 : from === 'night' ? along ** 1.8 : along;
  return { from, to, mix };
}

export const phaseNow = () => phaseAt(sunNow().hour, sunNow());

/** Sets the page's colors for a time of day. */
export function colorPage(phase: Phase) {
  const [bg, glow] = wall(phase);
  const dark = luminance(bg) < 0.18;
  const root = document.documentElement.style;
  root.setProperty('--page', `rgb(${bg.map(Math.round)})`);
  root.setProperty('--glow', `rgb(${glow.map(Math.round)})`);
  // The room's pictures cross-fade, so the floor's color is a plain mix.
  root.setProperty('--floor', `rgb(${floor[phase.from].map((v, i) => Math.round(v + (floor[phase.to][i] - v) * phase.mix))})`);
  root.setProperty('--text', `rgb(${readable(dark ? [213, 215, 222] : [54, 65, 83], bg, dark ? 255 : 0)})`);
  root.setProperty('--link', dark ? '#ffffff' : `rgb(${readable([16, 24, 40], bg, 0)})`);
  document.documentElement.toggleAttribute('data-dark', dark);
  root.setProperty('--mark', dark ? '#934e30' : '#f6b675');
}
