// Each drawing uses screen pixels. Dots leave the previous layer in place.
const WIDTH = 31, HEIGHT = 16;

import type { Rgb } from './types.ts';

/** One lit dot of the monitor, in room pixels. */
type Dot = [x: number, y: number, rgb: Rgb];
/** A whole screenful. */
type Picture = Dot[];
/** A drawing in letters, and where its corner goes on the screen. */
type Layer = [left: number, top: number, art: string];

function paint(background: Rgb, inks: Record<string, Rgb>, ...layers: Layer[]): Picture {
  const cells = Array.from({ length: WIDTH * HEIGHT }, (_, i): Dot => [
    232 + i % WIDTH, 34 + Math.floor(i / WIDTH), background,
  ]);
  for (const [left, top, art] of layers) {
    for (const [y, row] of art.trim().split('\n').entries()) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== '.') cells[(top + y) * WIDTH + left + x][2] = inks[row[x]];
      }
    }
  }
  return cells;
}

const white = [255, 255, 255];

// Kubernetes. Six drawings advance one spoke clockwise.
// White carries each line. The three blues soften the slanted edges.
const wheels = [`
.................
........#........
........#........
...s..a###a..s...
...###a.#.a###...
....##..#..##....
....#.#a#a#.#....
...sa..###..as...
...###########...
..###..###..###..
....#s.#.#.s#....
.....##s.s##.....
.....b#####b.....
.....#s...s#.....
.................
.................
`, `
.................
.........#.......
.........#.......
....#.a###a......
....a##.a#a#.sb..
....###.#b.###...
....#.a##s###....
...a#.b###s.as...
.b#########bas...
....#..##ab###...
....#s#s.#.s#s#..
.....##..###.....
.....#a####......
....sb...b#......
..........a......
.................
`, `
.................
..........a......
....sb...b#......
.....#a####......
.....##..###.....
....#s#s.#.s#s#..
....#..##ab###...
.b#########bas...
...a#.b###s.as...
....#.a##s###....
....###.#b.###...
....a##.a#a#.sb..
....#.a###a......
.........#.......
.........#.......
.................
`, `
.................
.................
.....#s...s#.....
.....b#####b.....
.....##s.s##.....
....#s.#.#.s#....
..###..###..###..
...###########...
...sa..###..as...
....#.#a#a#.#....
....##..#..##....
...###a.#.a###...
...s..a###a..s...
........#........
........#........
.................
`, `
.................
......a..........
......#b...bs....
......####a#.....
.....###..##.....
..#s#s.#.s#s#....
...###ba##..#....
...sab#########b.
...sa.s###b.#a...
....###s##a.#....
...###.b#.###....
..bs.#a#a.##a....
......a###a.#....
.......#.........
.......#.........
.................
`, `
.................
.......#.........
.......#.........
......a###a.#....
..bs.#a#a.##a....
...###.b#.###....
....###s##a.#....
...sa.s###b.#a...
...sab#########b.
...###ba##..#....
..#s#s.#.s#s#....
.....###..##.....
......####a#.....
......#b...bs....
......a..........
.................
`];
const kubernetes = wheels.map(drawing => paint(
  [50, 108, 229],
  { '#': white, a: [204, 218, 249], s: [153, 182, 242], b: [101, 145, 236] },
  [7, 0, drawing],
));

// NixOS. The two glints alternate while the six lambdas stay still.
const snowflake = `
....dd.ll...la...
....sd..ll.al....
.....dd..lll..s..
.sddddddd.ll..d..
..........ll.dd..
.....ll....l.dd..
llllll......dd...
...ll......dddddd
..ll.d....dd.....
..ll.dd..........
..l..dd.llllllla.
..a..ddd..ll.....
....ds.dd..la....
...sd...dd.ll....`;
const sparks = [
  `
...
.s.
...`, `
...
.w.
...`, `
.s.
sws
.s.`,
];
const nixos = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]].map(([left, right]) => paint(
  [23, 35, 73],
  {
    d: [88, 127, 222], l: [139, 210, 255], s: [67, 100, 170],
    a: [83, 137, 191], w: [199, 243, 255],
  },
  [7, 1, snowflake], [2, 2, sparks[left]], [26, 11, sparks[right]],
));

// OCF. Two cards, each with its own scarf flutter.
const penguin = [
  `
..kkk..
.kkkkk.
.kkkwk.
.kkkko.
.kkkkk.
.kbbyy.
.byykk.
ybkkwwk
bbkwwwk
ykkwwwk
.kwwwkk
.kkkkk.
.oo.oo.`, `
..kkk..
.kkkkk.
.kkkwk.
.kkkko.
.kkkkk.
.kbbyy.
.byykk.
ybkkwwk
bbkwwwk
.kkwwwk
.kwwwkk
.kkkkk.
.oo.oo.`, `
..kkk..
.kkkkk.
.kkkwk.
.kkkko.
.kkkkk.
.kbbyy.
ybyykk.
bbkkwwk
ykkwwwk
.kkwwwk
.kwwwkk
.kkkkk.
.oo.oo.`,
];
const captions = [
  `
#.#.###.###.###.###.##.
#.#.#.#.#....#..#...#.#
###.#.#.###..#..##..#.#
#.#.#.#...#..#..#...#.#
#.#.###.###..#..###.##.
.......................
.##..#.#...###.#.#.###.
.#.#.#.#....#..#.#.#...
.##...#.....#..###.##..
.#.#..#.....#..#.#.#...
.##...#.....#..#.#.###.`, `
..####...#####..######.
.######.######.#######.
.##..##.##.....##......
.##..##.##.....##......
.##..##.##.....######..
.##..##.##.....######..
.##..##.##.....##......
.##..##.##.....##......
.##..##.##.....##......
.######.######.##......
..####...#####.##......`,
];
// Reads "Hosted by the", then the penguin, who faces the words.
const facingLeft = (art: string) => art.trim().split('\n').map((row) => [...row].reverse().join('')).join('\n');
const ocf = captions.flatMap(text => penguin.map(bird => paint(
  [37, 80, 126],
  {
    '#': white, k: [12, 19, 33], o: [255, 161, 43], w: white,
    y: [255, 213, 35], b: [29, 143, 255], s: [165, 212, 236],
  },
  [0, 15, 'sssssssssssssssssssssssssssssss'], [1, 2, text], [24, 2, facingLeft(bird)],
)));

// Ferris. The smile stays put through the wave and the resting blink.
const shell = `
.............a.a.a.............
...........aoooooooa...........
.........a.ooooooooo.a.........
.........ooooooooooooo.........
.......aoooooooooooooooa.......
..a.....ooooooooooooooo........
o.oo..aoooooooooooooooooa......
ooooo..ooooooooooooooooo.......
.oooo.ooooooooooooooooooo......
..oo.ooooooooooooooooooooo.....
...ooooooooookoookooooooooa....
.....oo.ooooookkkoooooo.oo.....
......o..oroooooooooro..o......
......oo..o.........o..oo......
.......o...o.......o...o.......`;
const eyes = `
.wk.
wwkk
kkkk
.kk.`;
const blink = `
....
....
.kk.
k..k`;
const wave = [
  `
....a..
...oo.o
..ooooo
..oooo.
...oo..
.ooo...`, `
....a..
...oo.o
...oo.o
...oooo
....oo.
....o..
...oo..
.ooo...`, `
.....a.
...o.oo
...o.oo
...oooo
....oo.
....o..
...oo..
.ooo...`, `
..a....
..oo.o.
..oo.o.
..oooo.
...oo..
....o..
....o..
...oo..
.ooo...`, `
....a..
...oo.o
...oo.o
...oooo
...ooo.
..oo...
.oo....`,
];
function crab(...layers: Layer[]) {
  return paint(
    [20, 53, 78],
    {
      a: [255, 118, 30], o: [253, 80, 0], r: [184, 52, 7],
      k: [26, 15, 22], w: white,
      h: [255, 181, 109], c: [255, 234, 193], s: [208, 60, 30], d: [125, 40, 30],
      b: [107, 207, 255], p: [190, 214, 234], g: [114, 146, 181],
      y: [255, 220, 49], l: [238, 151, 21],
    },
    ...layers,
  );
}
function pose(claw: string, eye = eyes) {
  return crab(
    [0, 1, shell], [10, 6, eye], [17, 6, eye],
    [24, 12 - claw.trim().split('\n').length, claw],
  );
}
const ferris = [...wave.map(claw => pose(claw)), pose(wave[0], blink)];

// Only the eyes and a pincer make it over the heap.
const heap = `
ha............................h
sha.a.......................ahh
cshha....................a.hhss
dcshhaa.................ahhsscc
.ddcshhh.aa....aa..aaahhssccdd.
h..dccsshhhhhhhhhhhssshccdd..ah
shh.ddccsssssssssccccddddd.ahhs
cshhaaddcccccccccdddddd.ahhsscs
ddccsshhadddddddd.aaa.ahhssccdd
hhddccssshhhhhhhhhssshhssccddah
sshaddcccssssssssccccccdddaahhs`;
const peeking = [0, 1].map(rise => crab(
  [7, 2, `
.....a.a.a
...aoooooooa
.a.ooooooooo.a
.ooooooooooooo
aoooooooooooooa
.ooooooooooooo
ooooooooooooooo
ooooooooooooooo
ooooooooooooooo`],
  [9, 5, eyes], [16, 5, eyes],
  [22, 1 - rise, wave[1]], [0, 5, heap],
));

// Up against the glass.
const bigEye = `
..kkkkk..
.wwwkkkk.
.wwwwkkk.
kwwwwkkkk
kkwwkkkkk
kkkkkkkwk
.kkkkkkk.
.kkkkkkk.
..kkkkk..`;
const closeUp = [0, 1].map(lift => crab(
  [0, 0, `
....a.ooooooooooooooooooo.a....
.aoooooooooooooooooooooooooooa.
.ooooooooooooooooooooooooooooo.
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo
oohhhhooooooooooooooooooohhhhoo
oooooooooookoooooookooooooooooo
ooooooooooookkkkkkkoooooooooooo
ooooooooooooooooooooooooooooooo
ooooooooooooooooooooooooooooooo`],
  [3, 2 - lift, bigEye], [19, 2 - lift, bigEye],
  [0, 1, '..c\n.c\nc'], [27, 12, '...c\n..c\n.c'],
));

// A nervous grin, with lemon.
const plate = `
......wwwwwwwwwwwwwwww
...wwwppppppppppppppppwww
.wwppppppppppppppppppppppww
wppppppppppppppppppppppppppw
pwwppggggggggggggggggggppwwp
.gpwwwwwwwwwwwwwwwwwwwwwwpg
...ggppppppppppppppppppgg
......gggggggggggggggg`;
const lemon = `
....ww
...wycw
..wyycyw
.wyycyyyw
wccycycccw
lyycccyyyl
.lyyyyyyl
..llllll`;
const served = [0, 1, 2].map(fall => crab(
  [1, 8, plate],
  [1, 0, `
.........a.a.a
.......aoooooooa
.....a.ooooooooo.a
.....ooooooooooooo
...aoooooooooooooooa
.a..ooooooooooooooo
oo.o.oooooooooooooooa
oooo.ooooooooooooooo
.ooooooooooooooooooo
..oooooookokokoooooo
....o.ooookokoooo.o
...o...oooooooro...o
...o..o.........o..o`],
  [7, 4, eyes], [14, 4, eyes],
  [20, 7, lemon], [22, fall, '.b.\nbbb\nwbb\n.b.'],
));

// He turns his eyes toward the broken leg.
const snapped = `
......a
...s.ac
...cccs
..ahcss
...hcs
.ahhcs
..hcs
.ahcs
.hhcs
ahcs
hcs
cs
s`;
const holding = [0, 1].map(look => crab(
  [0, 1, `
.........a.a.a
.......aoooooooa
.....a.ooooooooo.a
.....ooooooooooooo
...aoooooooooooooooa
.a..ooooooooooooooo
oo.oooooooooooooooooa
ooooooooooooooooooooo
.oooooooooooooooooooo
..ooooooooooooooooooo
....ooooooooookkooooo
.....oo.ooooookkooo.o
......o..oroooooooo.o
......oo..o.........o
.......o...o.........o`],
  [7 + look, 6, eyes], [14 + look, 6, eyes],
  [23, 3 - look, snapped],
  [20, 9, `
...ao...o
..ooo..oo
.oooooroo
oooorrro.`],
  [21, 1, 'w..w\n.w.w'],
));

// Seen from above. Even the biggest plate can't quite fit his legs.
const platter = `
........wwwwwwwww........
.....wwwpppppppppwww.....
...wwppppwwwwwwwppppww...
..wppwwwwwwwwwwwwwwwppw..
.wppwwwwwwwwwwwwwwwwwppw.
.wpwwwwwwwwwwwwwwwwwwwpw.
wpwwwwwwwwwwwwwwwwwwwwwpw
wpwwwwwwwwwwwwwwwwwwwwwpw
wpwwwwwwwwwwwwwwwwwwwwwpw
gpwwwwwwwwwwwwwwwwwwwwwpg
.gpwwwwwwwwwwwwwwwwwwwpg.
.gppwwwwwwwwwwwwwwwwwppg.
..gppwwwwwwwwwwwwwwwppg..
...ggppppwwwwwwwppppgg...
.....gggpppppppppggg.....
........ggggggggg........`;
const legs = `
...ao......
..oo.oo....
..ooooo....
...oooo....
.a...ooo...
.oooo.ooo..
oo..roooooo
......rrroo
.aoooooooo.
oo..rrroooo
o.....oooo.
...aoooo...
..ooor.....
..o........`;
const spread = [0, 1, 0].map(stretch => crab(
  [3, 0, platter],
  [1 - stretch, 1, legs], [19 + stretch, 1, facingLeft(legs)],
  [8, 3, `
.....a.a.a
...aoooooooa
.a.ooooooooo.a
.ooooooooooooo
aoooooooooooooa
ooooooooooooooo
.ooooooooooooo
.oooookokooooo
..oooookooooo
....rooooor`],
  [10, 5, eyes], [17, 5, eyes],
));

// Two outsized claws, sticking up out of a bowl.
const pincer = `
...c....
..ho..c.
.hoo..h.
.aoo..oo
aooo.ooo
ooooooor
.ooooor.
..oooo..
...rooo.
....oooo`;
const inBowl = [0, 1, 1].map((lift, frame) => crab(
  [1, 8, `
....wwwwwwwwwwwwwwwwwwwww
.wwwwpppppppppppppppppppwwww
wppgggggggggggggggggggggggppw`],
  [0, 1 - lift, pincer], [23, 1 - lift, facingLeft(pincer)],
  [7, 3, `
......a.a.a
....aoooooooa
..aoooooooooooa
.ooooooooooooooo
.ooooooooooooooo
aoooooooooooooooa
ooooooooooooooooo
ooooooookoooooooo
.ooooookokoooooo`],
  [9 + frame, 5, eyes], [16 + frame, 5, eyes],
  [1, 10, `
ww.........................ww
pwwwwww...............wwwwwwp
.gpppppwwwwwwwwwwwwwwwpppppg
..ggpppppppppppppppppppppgg
....ggpppppppppppppppppgg
.......ggggggggggggggg`],
  [23, 10, '..wc\n.wycw\nwyycyw\nyycyyyw\nlyyyyyl\n.lllll'],
));

// A hat made of an upturned shell full of rice.
const riceHat = `
.......cc..wc
....cwwwwccwwwwc
..cwcckwcwwcwhwwcc
ahhccwwwwckwwccwchha
.ooahhhccccccchhaoo
..roooooooooooooor
....rrrrrrrrrrrr`;
const balancing = [0, 1, 0].map(tilt => crab(
  [3, 5, `
........a.aoooa.a
......aoooooooooooa
.a...ooooooooooooooo...a
oo.oaoooooooooooooooao.oo
oooo.ooooooooooooooo.oooo
.ooooooooooooooooooooooo
..ooooooooooooooooooooo
....ooooookoookoooooo
.....ooooookkkoooooo
.....o..orrrrrrro..o
....o..o.........o..o`],
  [10, 8, eyes], [17, 8, eyes],
  [5 + tilt, 0, riceHat],
  [2, 2 - tilt, '.w\nw\n.w'], [26, 1 + tilt, 'w\n.w\nw'],
));

// The last flakes are still on the plate. Ferris is on his way up.
const wing = `
ww......
pwww....
.pwwww..
..ppwwww
.wwwwwww
..ppwwww
....ppp.`;
const star = '.y.\nywy\n.y.';
const angel = [1, 2, 2].map((rise, frame) => crab(
  [0, 13, `
.....wwc.ccc........cc..wc
..cwwcccwwwwc..wc.chwccwwwwc
wwwcccwwwhccwwwwchccwwwcccwwwww`],
  [10, 2 - rise, '..yyyyyyy\nyy.......yy\n..yyyyyyy'],
  [1, 7 - rise, wing], [22, 7 - rise, facingLeft(wing)],
  [8, 6 - rise, `
.....a.a.a
...aoooooooa
.a.ooooooooo.a
.ooooooooooooo
aoooooooooooooa
ooooooooooooooo
.ooooooooooooo
..oookoookooo
..ooookkkoooo
...o.ooooo.o`],
  [10, 8 - rise, eyes], [17, 8 - rise, eyes],
  [4, 1, frame === 1 ? star : '.y.'],
  [24, 1, frame === 2 ? star : '.y.'],
));

// By the name of the photo each comes before.
const reactions: Partial<Record<PhotoName, Picture[]>> = {
  whole: spread, pile: peeking, claws: inBowl, close: closeUp,
  shell: balancing, plate: served, cracked: holding, meat: angel,
};

// Elixir. The glint slides down the left fold.
const drop = `
.....l....
....ml....
...mdml...
..lmdml...
..lmdpml..
.lmdpppml.
.lmdppppm.
.mdpppppdv
pmdppppddv
pmddppdddv
mppddddmmv
.mmvvvmmml
..mmppppl.
...mllp...`;
const reflections: [top: number, shine: string][] = [
  [0, '.'],
  [2, `
....w
...w.`],
  [3, `
...w.
..w..
..w..`],
  [5, `
..w..
.w...
.w...`],
  [8, `
.w...
.w...
.w...`],
  [11, `
.w...
..w..`],
];
const elixir = reflections.map(([top, shine]) => paint(
  [40, 21, 62],
  {
    l: [228, 186, 255], m: [184, 128, 228], p: [145, 83, 200],
    d: [105, 55, 158], v: [78, 37, 121], w: [255, 245, 255],
    s: [79, 49, 107], t: [114, 74, 149],
  },
  [0, 12, `
...ssssss............ssssss....
ssssssssssss......sssssssssssss
sssssssssssssssssssssssssssssss
ttttttttttttttttttttttttttttttt`],
  [10, 1, drop], [10, top, shine],
));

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
type PhotoName = 'whole' | 'pile' | 'claws' | 'close' | 'shell' | 'plate' | 'cracked' | 'meat';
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
