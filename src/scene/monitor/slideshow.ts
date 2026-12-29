// What the monitor shows and for how long: rounds of logos, and now and then what becomes of Ferris.
import { elixir, ferris, kubernetes, nixos, ocf, reactions } from '../art/monitor.ts';
import type { PhotoName, Picture } from '../art/monitor.ts';

function loop(frames: Picture[], fps: number, sequence: number[]) {
  return (seconds: number) => frames[sequence[Math.floor(seconds * fps) % sequence.length]];
}

// Each logo and where it leads.
/** A logo: its animation, its name, and where it leads. */
type Logo = [draw: (seconds: number) => Picture, label: string, href: string];
const logos: Logo[] = [
  [loop(kubernetes, 8, [0, 1, 2, 3, 4, 5]), 'Kubernetes', 'https://kubernetes.io/'],
  [loop(nixos, 4, [0, 1, 2, 1, 0, 0, 0, 3, 4, 3, 0, 0]), 'NixOS', 'https://nixos.org/'],
  [loop(ocf, 3, [0, 0, 1, 2, 2, 1, 0, 0, 0, 3, 3, 4, 5, 5, 4, 3, 3, 3]), 'Open Computing Facility', 'https://www.ocf.berkeley.edu/'],
  [loop(ferris, 6, [0, 0, 5, 0, 0, 4, 1, 2, 2, 1, 4, 3, 4, 1, 2, 1, 4, 0]), 'Rust', 'https://www.rust-lang.org/'],
];
const lastLogo: Logo = [loop(elixir, 4, [0, 0, 1, 2, 3, 4, 5, 0, 0, 0, 0, 0]), 'Elixir', 'https://elixir-lang.org/'];

// What becomes of Ferris. The link on each photo goes to its source and names who took it, which the licences ask for.
export const photos: [name: PhotoName, label: string, href: string][] = [
  ['whole', 'Whole steamed snow crabs, photo by donchili, CC BY-SA 2.0', 'https://commons.wikimedia.org/wiki/File:Daegae-jjim_1.jpg'],
  ['pile', 'King crab legs, photo by missbossy, CC BY 2.0', 'https://commons.wikimedia.org/wiki/File:Alaskan_King_Crab_Legs_(3241225745).jpg'],
  ['claws', 'Crab claws, photo by Takashi Hososhima, CC BY-SA 2.0', 'https://commons.wikimedia.org/wiki/File:A_dish_of_crab_(8683974461).jpg'],
  ['close', 'King crab legs, photo by Frank Mayne, CC BY-SA 2.0', 'https://commons.wikimedia.org/wiki/File:Alaskan_King_Crab.jpg'],
  ['shell', 'Snow crab shells filled with rice, photo by Studio 4cats, KOGL Type 1', 'https://commons.wikimedia.org/wiki/File:Daege_Jjim(Steamed_Snow_Crab)_(1).jpg'],
  ['plate', 'A plate of king crab, photo by JIP, CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:King_crab_in_Kirkenes.jpg'],
  ['cracked', 'A cracked king crab leg, photo by JIP, CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:King_crab_leg.jpg'],
  ['meat', 'Picked crab meat, photo by BrokenSphere, CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Peeled_crab_meat.JPG'],
];

// Everything fades in from black and back out, so no change is a hard cut.
const LOGO = 12, POSE = 1.2, PHOTO = 2.6;
export const FADE = 0.3;
/** One thing the monitor shows for a while: a drawing, or a photo by its number. `pose` marks Ferris's quick reactions, `wave` his goodbye. */
type Cue = {
  lasts: number;
  link: [label: string, href: string];
  draw?: (seconds: number) => Picture;
  photo?: number;
  pose?: boolean;
  wave?: boolean;
};
const logoCue = ([draw, label, href]: Logo): Cue => ({ lasts: LOGO, draw, link: [label, href] });
const poseCue = (frames: Picture[]): Cue => ({
  lasts: POSE, pose: true, link: ['Ferris', 'https://rustacean.net/'],
  draw: (seconds: number) => frames[Math.min(frames.length - 1, Math.floor(seconds / POSE * frames.length))],
});
const crabCues = photos.flatMap(([name, ...link], photo): Cue[] => [
  ...(reactions[name] ? [poseCue(reactions[name])] : []),
  { lasts: PHOTO, photo, link },
]);
const lastCue = logoCue(lastLogo);
const plainRound = [...logos.map(logoCue), lastCue];
const crabRound: Cue[] = [...logos.slice(0, -1).map(logoCue), { ...logoCue(logos.at(-1)!), wave: true }, ...crabCues, lastCue];
// Reduced motion skips the quick poses.
const calmCrabRound = crabRound.filter((cue) => !cue.pose);

/**
 * The monitor's own clock. `seconds` is how long the slideshow has played, which stops while the birds are on;
 * `birdAge` is how long the birds have been on; `crabs` says, round by round, whether that round has the crab photos.
 */
export type Screen = Readonly<{ seconds: number; birdAge: number; crabs: readonly boolean[] }>;
export const freshScreen: Screen = { seconds: 0, birdAge: 0, crabs: [] };

const CRAB_ODDS = 1 / 3;
const roundOf = (crab: boolean | undefined, calm: boolean) => crab ? (calm ? calmCrabRound : crabRound) : plainRound;
const lengthOf = (round: Cue[]) => round.reduce((sum, { lasts }) => sum + lasts, 0);

/**
 * The screen a moment later. `shows` is what's on it: the birds hold the slideshow's clock, and a round the slideshow
 * is seen to reach for the first time rolls for its crab.
 */
export function screenAfter(screen: Screen, dt: number, shows: 'slideshow' | 'birds' | 'nothing', calm: boolean): Screen {
  if (shows === 'birds') return { ...screen, birdAge: screen.birdAge + dt };
  const seconds = screen.seconds + dt, crabs = [...screen.crabs];
  if (shows === 'slideshow') {
    for (let left = seconds, n = 0; left >= 0; n++) left -= lengthOf(roundOf(crabs[n] ??= Math.random() < CRAB_ODDS, calm));
  }
  return { seconds, birdAge: 0, crabs };
}

function cueAt({ seconds, crabs }: Screen, calm: boolean, ahead = 0) {
  let into = seconds + ahead, n = 0;
  while (into >= lengthOf(roundOf(crabs[n], calm))) into -= lengthOf(roundOf(crabs[n++], calm));
  const round = roundOf(crabs[n], calm);
  let i = 0;
  while (i < round.length - 1 && into >= round[i].lasts) into -= round[i++].lasts;
  const cue = round[i];
  return { ...cue, into, shown: Math.min(1, Math.max(0, Math.min(into, cue.lasts - into) / FADE)) };
}

export function photoAt(screen: Screen, calm: boolean) {
  const { photo, shown } = cueAt(screen, calm);
  return photo === undefined ? null : { index: photo, opacity: shown };
}

// Whether to start loading the photos.
export const photosSoon = (screen: Screen, calm: boolean) => cueAt(screen, calm, LOGO).photo !== undefined || photoAt(screen, calm) !== null;

// Another picture can cut in as a logo fades out, but not between Ferris waving and the last photo.
export function canCutIn(screen: Screen, calm: boolean) {
  const { lasts, into, wave } = cueAt(screen, calm);
  return lasts === LOGO && !wave && lasts - into < FADE / 3;
}

export const linkAt = (screen: Screen, calm: boolean) => cueAt(screen, calm).link;

export function wallpaper(screen: Screen, calm: boolean): Picture {
  const { draw, into, shown } = cueAt(screen, calm);
  if (!draw) return [];
  const cells = draw(into);
  return shown < 1 ? cells.map(([x, y, rgb]) => [x, y, rgb.map((v) => v * shown)]) : cells;
}
