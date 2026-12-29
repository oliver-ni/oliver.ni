// Matic and its dock, seen from every side.
import type { Rgb } from '../types.ts';

/** The four ways Matic drives. */
export type Facing = 'right' | 'toward' | 'left' | 'away';
export const FACINGS: Facing[] = ['right', 'toward', 'left', 'away'];
/** What of Matic's state changes how it's drawn. */
type Drawn = { facing: Facing; turning: boolean; travel: number; dip: number };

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

export const station = `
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

export function stamp(put: (x: number, y: number, rgb: Rgb) => void, art: string, x: number, y: number, mirror = 1) {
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
export function pixels({ facing, turning, travel, dip }: Drawn, running: boolean) {
  const view = FACINGS.indexOf(facing) * 2 + Number(turning);
  const phase = Math.floor(travel / 2) % 6;
  const key = [view, phase, dip, running].join();
  if (!robots.has(key)) robots.set(key, robot(view, phase, dip, running));
  return robots.get(key);
}
