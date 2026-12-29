// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
import { coats, HEIGHT, posesFor, shared, WIDTH } from '../src/scene/art/cats.ts';
import type { Rgb } from '../src/scene/types.ts';
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.ts';

// Labels use a small 3 x 5 alphabet so the sheet builds with just Node.
const glyphs = {
  A:'25755', B:'65656', C:'34443', D:'65556', E:'74647', F:'74644',
  G:'34553', H:'55755', I:'72227', J:'11152', K:'55655', L:'44447',
  M:'57755', N:'57775', O:'25552', P:'65644', Q:'25573', R:'65655',
  S:'34216', T:'72222', U:'55557', V:'55552', W:'55775', X:'55255',
  Y:'55222', Z:'71247', 0:'75557', 1:'26227', 2:'61647', 3:'61216',
  4:'55711', 5:'74616', 6:'24752', 7:'71122', 8:'25252', 9:'25712',
};
const rows = [
  ['yawn','peer'], ['watch','pawUp'],
  ['run'], ['stalk'], ['wiggle','pounce'],
  ['loaf','loafing','sniff'], ['rub','bat'], ['lie','lying'],
  ['walk'], ['turnFront','stand'], ['turnBack'], ['sitBack'], ['leap'], ['drop','sitdown','blink'],
  ['stretch','curl'], ['sit','groom','sleep'],
];
const width = 12 * WIDTH + 16;
const rowHeight = HEIGHT + 14;
const section = rows.length * rowHeight + 18;
const height = 2 * section + 6;
const pixels = new Uint8Array(width * height * 4);
function paint(x: number, y: number, rgb: Rgb) {
  pixels.set([...rgb,255], (y * width + x) * 4);
}
function label(text: string, left: number, top: number) {
  for (const [i, letter] of [...text.toUpperCase()].entries()) {
    if (letter === ' ') continue;
    for (const [y, mask] of [...glyphs[letter]].entries()) {
      for (let x = 0; x < 3; x++) {
        if (Number(mask) & (4 >> x)) paint(left + i * 4 + x, top + y, [75,52,43]);
      }
    }
  }
}
for (let i = 0; i < width * height; i++) pixels.set([255,250,241,255], i * 4);
for (const [c, coat] of [coats.tabby, coats.gray].entries()) {
  const poses = { ...posesFor(coat), shared };
  const offset = c * section;
  label(c === 0 ? 'Stack' : 'Heap', 8, offset + 7);
  for (const [r, groups] of rows.entries()) {
    const top = offset + 16 + r * rowHeight;
    let left = 8;
    const names = c === 1 && groups.includes('pawUp') ? [...groups, 'shared'] : groups;
    for (const name of names) {
      for (const [i, cells] of poses[name].entries()) {
        for (let y = 0; y < HEIGHT + 3; y++) {
          for (let x = 0; x < WIDTH - 1; x++) paint(left + x, top + y, [238,213,185]);
        }
        for (const [x,y,key] of cells) paint(left + x, top + y, name === 'shared' ? key : coat[key]);
        const text = name + ' ' + i;
        label(text, left + Math.floor(WIDTH / 2) - text.length * 2, top + HEIGHT + 5);
        left += WIDTH;
      }
    }
  }
}
writeFileSync(process.argv[2] ?? 'cat-poses.png', encodePng(width, height, pixels, 5));
