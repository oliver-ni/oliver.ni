// Packs the rooms and the upscaled 88x31s as lossless WebP in public/. Skips the ones that haven't changed.
// Run from the top of the repository, after scripts/build.ts.
import { createHash } from 'node:crypto';
import { existsSync, globSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, parse } from 'node:path';
import sharp from 'sharp';

const ROOMS = ['full', 'wide', 'cosy', 'snug', 'small'];
const LIGHTINGS = ['morning', 'day', 'sunset', 'night', 'dark'];
// The rooms are packed at one pixel per pixel, like the canvas over them, so the browser scales both the same way.
const ROOM = { width: 1488, height: 128 };
/** Where the TV's screen is in the full room. */
const TV = { left: 616, top: 41, width: 62, height: 34 };
const LOSSLESS = { lossless: true, effort: 6 };

const room = (path: string) => sharp(path).resize({ ...ROOM, fit: 'fill', kernel: 'nearest' });
const isPacked = (path: string, packed: string) => existsSync(packed) && statSync(packed).mtimeMs > statSync(path).mtimeMs;

async function pack(path: string, packed: string, image: () => sharp.Sharp) {
  if (isPacked(path, packed)) return;
  mkdirSync(dirname(packed), { recursive: true });
  await image().webp(LOSSLESS).toFile(packed);
}

for (const path of globSync('art/8831/8x/*.*')) {
  await pack(path, `public/8831/${parse(path).name}.webp`, () => sharp(path, { animated: true }));
}
for (const name of ROOMS) {
  for (const lighting of LIGHTINGS) {
    const path = `.rooms/${name}/${lighting}.png`;
    await pack(path, `public/home/rooms/${name}/${lighting}.webp`, () => room(path));
  }
}

// The TV's screens in one sheet: a column per chart, a row per lighting.
const charts = ['full', ...globSync('.rooms/tv/[0-9]*').map((path) => `tv/${parse(path).base}`).sort()];
const screens = charts.flatMap((chart, column) => LIGHTINGS.map(async (lighting, row) => ({
  // Two steps: sharp crops before it scales when they're in one.
  input: await sharp(await room(`.rooms/${chart}/${lighting}.png`).png().toBuffer()).extract(TV).png().toBuffer(),
  left: TV.width * column, top: TV.height * row,
})));
await sharp({ create: { width: TV.width * charts.length, height: TV.height * LIGHTINGS.length, channels: 3, background: 'black' } })
  .composite(await Promise.all(screens)).removeAlpha().webp(LOSSLESS).toFile('public/home/tv.webp');

// The pictures keep their names, so their addresses carry a hash of them all: a browser that has an old one asks again.
const hash = createHash('sha256');
for (const path of [...globSync('public/home/rooms/*/*.webp').sort(), 'public/home/tv.webp']) hash.update(path).update(readFileSync(path));
writeFileSync('src/page/packed.ts', `// Written by scripts/webp.ts.\n/** Changes whenever a picture of the room does. */\nexport const PACKED = '${hash.digest('hex').slice(0, 8)}';\n`);
