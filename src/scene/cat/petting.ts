import { clamp, currentStep, eased, play, sideOf, turnTo, upright } from './moves.ts';
import type { Cat } from './cat.ts';
import type { Petting, Plan, Rgb } from '../types.ts';

// When she's clicked, whatever she was doing waits while she sits and gets petted.
export const RESTING = ['sit', 'blink', 'groom', 'loaf', 'loafing', 'sofaLying'];
// `pause` is the record of it: `again` is set by each new click, and `nod` while her head is pushed up.
export function* petting(cat: Cat, pause: Petting): Plan {
  const { pose, frame, facing } = cat;
  const standing = upright(pose);
  const view = currentStep(cat)?.view ?? sideOf(facing);
  yield* turnTo(cat, view, sideOf(facing), true);
  const show = function* (seconds: number): Plan { for (let t = 0; t < seconds; t += yield); };
  if (standing) yield* play(cat, 'sitdown', 14);
  if (standing || pose === 'groom') cat.show('sit', 0);
  // She pushes her head into the hand with her eyes shut, for as long as she keeps getting petted.
  const up = cat.pose;
  do {
    pause.again = false;
    if (up === 'sit') cat.show('blink', 0);
    for (const seconds of [0.26, 0.3]) {
      pause.nod = true;
      yield* show(seconds);
      pause.nod = false;
      yield* show(0.2);
    }
  } while (pause.again);
  // Then she opens her eyes, looks up and flicks her tail before going back to what she was doing.
  cat.show(up);
  cat.stare = 0.7;
  if (up === 'sit') for (const frame of [0, 1, 2, 3, 0]) {
    cat.show(cat.pose, frame);
    yield* show(0.14);
  }
  if (standing) yield* play(cat, 'sitdown', 14, true);
  yield* turnTo(cat, sideOf(facing), view, true);
  cat.show(pose, frame);
  cat.snapTo(facing);
}

export const HEART_TIME = 1.7;
const HEART_INKS: Record<string, Rgb> = {
  r: [204, 56, 77], '#': [246, 83, 101], o: [255, 156, 148], w: [255, 236, 210],
};
type HeartCell = [x: number, y: number, rgb: Rgb];
// The pixels of a drawn heart, measured from its middle.
const heartArt = (art: string[]) => art.flatMap((row, y) => [...row].flatMap((key, x): HeartCell[] => {
  if (key === '.') return [];
  return [[x - (row.length >> 1), y - (art.length >> 1), HEART_INKS[key]]];
}));
const HEARTS = {
  small: heartArt(['o.#', '##r', '.r.']),
  full: heartArt(['.o.#.', '#w###', '####r', '.##r.', '..r..']),
  big: heartArt(['.oo.oo.', 'ow#####', '#o####r', '######r', '.####r.', '..##r..', '...r...']),
  bright: heartArt(['.w.w.', 'wwwww', 'wwwwo', '.wwo.', '..o..']),
  glint: heartArt(['w.w', 'wwo', '.o.']),
};
// The glint breaks off the left lobe first, then catches on the right.
// Leave just a pair of pink flecks hanging in the air.
const sparks = [
  ['..o....', '.owo.#.', '..o....', '.......', '......o', '..#....', '....o..'],
  ['....o....', '.w.......', '......o..', '.....owo.', '......o..', '.o.......', '....#....', '.......o.', '.........'],
  ['.....o.....', '...........', '.#.........', '........w..', '...........', '...........', '.o.........', '.......o...', '...#.......', '...........', '...........'],
  ['...........', '.....o.....', '...........', '...........', '.........#.', '...........', '...........', '...........', '...........', '...........', '...........'],
].map(heartArt);
const sleepySparks = [
  ['.w...', '....o', '.....', '.#...', '.....'],
  ['.o.....', '.......', '......w', '.......', '.......', '..#....', '.......'],
  ['.o.....', '.......', '......#', '.......', '.......', '.......', '.......'],
  ['.......', '.o.....', '.......', '.......', '.......', '.......', '.......'],
].map(heartArt);

// It pops up, drifts away, then bursts into sparkles. A cat who's asleep gets a smaller one.
export function heartAt(age: number, asleep: boolean) {
  const rise = -Math.round(eased(clamp((age - 0.16) / 0.9, 0, 1)) * 6);
  const sway = age < 0.3 || age > 1.1 ? 0 : Math.round(Math.sin((age - 0.3) * 7.8) * 0.9);
  const moved = (cells: [any,any,any][]) => cells.map(([x, y, rgb]) => [x + sway, y + rise, rgb]);
  if (age < 0.07) return moved(HEARTS.small);
  if (age < 0.17) return moved(asleep ? HEARTS.full : HEARTS.big);
  if (age < 1.1) return moved(asleep ? HEARTS.small : HEARTS.full);
  if (age < 1.18) return moved(asleep ? HEARTS.glint : HEARTS.bright);
  const stage = Math.min(3, Math.floor((age - 1.18) / 0.12));
  return moved((asleep ? sleepySparks : sparks)[stage]);
}
