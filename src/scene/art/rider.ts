// A cat sat on Matic's lid, seen from every side.
import { CENTRE, coats, HEIGHT, posesFor, wideFor } from './cats.ts';
import type { Cat } from '../cat/cat.ts';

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
export function seatedCells(cat: Cat, view: number, lean: number) {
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
