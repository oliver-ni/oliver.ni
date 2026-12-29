// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// Coordinates here are for full. leafArt shifts every layer and the cat anchors
// together for wide. Use the same material keys as the baked room, including
// the two floor shadows (their shade at night depends on the material).
const ink = {
  y: [213,212,117], L: [161,190,108], g: [125,169,76], G: [86,132,60],
  h: [59,88,50], m: [188,161,140], n: [148,118,101],
};

function stamp(x: number, y: number, art: string) {
  const cells = [];
  for (const [j, row] of art.trim().split('\n').entries()) {
    for (const [i, key] of [...row].entries()) {
      if (key !== '.') cells.push([x + i, y + j, key]);
    }
  }
  return cells;
}

// One x or inclusive span per scanline, starting at y.
function rows(key: string, y: number, ...lines: (number|number[])[]) {
  const cells = [];
  for (const [j, line] of lines.entries()) {
    const [left, right = left] = Array.isArray(line) ? line : [line];
    for (let x = left; x <= right; x++) cells.push([x, y + j, key]);
  }
  return cells;
}

const left = stamp(259,64,`
.....ggg...gg
...ggGGGg.gGGg
..gGGGGGGgGGGGg
.gGGGGGggGGGGGG
gGGGGGGgGGGggGh
GGggGGLGGh
....GgGGGh
.gGGGgGGGGGGgh
.GGGgGGGGGGGh
.GGGgG...GGh
.hGgGGh..Gh
..GgGGh
..gGGh
.GGGh
.Ghh
.h
`);

const front = stamp(278,66,`
..LL..gg
.LLLg.ggg
LggggLgggG
ggggLgggGG
gggLggggG
GggLgggGG
GgggggGG
GggggGG
GgggGG
GggGG
GggG
GgG
GG
`);

// The split blade curls in over its own shadow, clear of the dock.
const right = stamp(288,67,`
...ggg...ggg
..gGGGg.gGGGg
.gGGGGgGGGGGGg
.gGGGGLGGGGGGh
.ggGGGGgGGGgh
..hggGGgGGh
....hGGgG
..ggGGGgGGg
.gGGGGGgGGh
.hGGGGGGgGh
..GGG.GGgGh
..hh..GGgG
.....hGGgG
....hGGGgG
....hhGGgG
......hGGG
.......GGG
.......hGG
........GG
.........h
`);

const whole = {
  left: {
    shadow: rows('n', 88, [263,264], [261,264], [260,263], [261,262]),
    stem: rows('G', 64,
      [269,271], [272,273], [274,275], [275,276], 276, 277, 277, 278, 278, 278, 279, 279, 279, 279, 280, 280, 280),
    leaf: left,
  },
  front: {
    shadow: rows('n', 81, [278,280], [279,280]),
    stem: rows('G', 66, 281, 282, 282, 283, 283, 283, 283, 283, 283, 283, 282, 282, 282, 282, 282),
    leaf: front,
  },
  right: {
    shadow: rows('m', 90, [292,295], [292,297], [294,298], [296,298]),
    stem: rows('G', 68, [292,294], [290,291], [289,290], 289, 288, 288, 287, 287, 286, 286, 285, 285, 284),
    leaf: right,
  },
};

const tips = { left: [260,79], front: [279,78], right: [297,86] };

function move(cells: any[][], dx: number, dy: number) {
  return cells.map(([x, y, key]) => [x + dx, y + dy, key]);
}

// The root stays in the soil. Bend the petiole, then move the entire
// blade as one piece so the slots in its edges stay open.
function flex({ leaf, shadow }: { shadow: any[][]; stem: any[][]; leaf: any[][]; }, dx: number, dy: number, stem: any[][]) {
  return { leaf: move(leaf, dx, dy), shadow: move(shadow, Math.sign(dx), 0), stem };
}

// Each break leaves a pale cut above the soil. Give the loose blade a
// short tail of its own as it rolls edge-on and turns over on the way down.
const leftFrames = {
  pull: flex(whole.left, -2, 1, rows('G', 65,
    [267,269], [270,271], [272,273], [273,274], 275, 276, 276, 277, 277, 278, 278, 279, 279, 280, 280, 280)),
  lift: flex(whole.left, 1, -1, rows('G', 63,
    [270,272], [273,274], [275,276], 277, 277, 278, 278, 278, 278, 279, 279, 279, 279, 279, 279, 280, 280, 280)),
  settle: flex(whole.left, -1, 0, rows('G', 64,
    [268,270], [271,272], [273,274], [274,275], 275, 276, 276, 277, 278, 278, 279, 279, 279, 279, 280, 280, 280)),
  stub: { stem: stamp(278, 75, `
L
.G
.G
..G
..G
..G`) },
  snap: {
    stem: stamp(271, 67, `
GG
..G
...G
....G
.....G..y
...y.L
.......y
....y`),
    leaf: move(left, -2, 2),
    shadow: move(whole.left.shadow, -1, 0),
  },
  fall1: {
    stem: stamp(269, 70, `
GG
..GG
....G
.....G
.....L`),
    leaf: move(left, -1, 6),
    shadow: rows('n', 90, [262,264], [260,265], [260,263]),
  },
  fall2: {
    stem: stamp(267, 73, `
...L
..G
.G
G`),
    leaf: stamp(261, 76, `
.....gg
..gggGGg
.gGGGgGGg
gGGGgGGGh
GGGgGGh
..GgGGGGg
.gGgGGGGh
.GgGGhGh
.GgGh
.GgGh
.gGh
gGh
Gh
h`),
    shadow: rows('n', 94, [263,267], [261,268], [262,266]),
  },
  fall3: {
    stem: stamp(269, 83, `
...gL
.GG
G`),
    leaf: stamp(258, 84, `
......gggg..gg
....ggLLggggGGg
...ggggggLgGGGh
..gggggLLggggGh
.....gLgggGGh
.gggLLgggGGGgg
.gLLgggG..GGGh
gLgggGGh...hh
ggGGhh
Ghh`),
    shadow: rows('m', 97, [263,269], [259,272], [260,270]),
  },
  fall4: {
    stem: stamp(271, 92, `
....L
..GG
GG`),
    leaf: stamp(259, 93, `
........ggg
...gggggGGGg.gg
..gGGGGGGGGggGGg
....GGGGGggGGGGh
..gggggggGGGGhh
ggGGGGGh..GGGGg
GhhhGGh....hhh
....hh`),
    shadow: rows('m', 100, [262,272], [259,275], [260,273], [267,271]),
  },
  floor: {
    stem: stamp(272, 99, `
..GgL
GG`),
    leaf: stamp(259, 98, `
......ggggg
...gggGGGGGg.gg
.....GGGGGGggGGg
..gggggggggGGGGh
ggGGGGGGh.GGGGh
hhhGGGGh..hhGGG
....hhh.....hhh`),
    shadow: rows('n', 102, [261,273], [260,275], [262,274], [265,269], 267),
  },
  bud: {
    stem: rows('G', 75, 278, 279, 279, 280, 280, 280),
    leaf: stamp(275, 71, `
y
LL
.gL
..gG
...G`),
  },
  curl: {
    stem: rows('G', 69, 275, 276, 277, 278, 278, 279, 279, 279, 279, 280, 280, 280),
    leaf: stamp(269, 68, `
...LLg
..LyLgG
.LLLgg
.LggG
LgGG
ggG
GG
G`),
    shadow: rows('n', 87, [264,265], 265),
  },
  open: {
    stem: rows('G', 66, [272,273], 274, 275, 276, 277, 278, 278, 278, 279, 279, 279, 279, 280, 280, 280),
    leaf: stamp(263, 66, `
....ggg..gg
..ggLLg.gGGg
.ggLgggLggGG
ggggggLggGGh
...ggLggG
.gggLggGGGg
.ggLggG.GGh
.gLggG...h
.gggG
.ggG
.GG
.G`),
    shadow: rows('n', 88, [263,265], [262,264], 263),
  },
};

const frontFrames = {
  pull: flex(whole.front, -2, 1, rows('G', 67,
    279, 280, 280, 281, 281, 281, 281, 281, 282, 282, 282, 282, 282, 282)),
  lift: flex(whole.front, 1, -1, rows('G', 65,
    282, 283, 283, 284, 284, 284, 284, 284, 284, 283, 283, 283, 283, 282, 282, 282)),
  settle: flex(whole.front, -1, 0, rows('G', 66,
    280, 281, 281, 282, 282, 282, 282, 283, 283, 283, 282, 282, 282, 282, 282)),
  stub: { stem: stamp(282, 75, `
.y
.g
.G
G
G
G`) },
  snap: {
    stem: stamp(281, 71, `
......y
....yy
...L
.....y
......y`),
    leaf: move(front, -2, 2),
    shadow: move(whole.front.shadow, -1, 0),
  },
  fall1: {
    stem: stamp(283, 70, `
..L
.G
G`),
    leaf: move(front, -2, 6),
    shadow: rows('n', 84, [277,280], [277,279]),
  },
  fall2: {
    stem: stamp(277, 75, `
L
.G
..G`),
    leaf: stamp(277, 77, `
.g.gL
gLLggg
gLLggG
ggLggG
gggLgG
.GgLgG
.GggLG
..GggG
...GgG
....GG
.....G`),
    shadow: rows('n', 89, [278,281], [279,282]),
  },
  fall3: {
    stem: stamp(275, 85, `
Lgg
...G`),
    leaf: stamp(277, 84, `
...ggg
..gLLggg
.gggLLggg
ggggggLLgg
GggggggggLL
.GGgggggGGGg
..GGGGGGhh`),
    shadow: rows('m', 95, [279,285], [277,287], [280,286]),
  },
  fall4: {
    stem: stamp(275, 93, `
LgG`),
    leaf: stamp(277, 91, `
..gggg
.gLLgggg
ggggLLgggg
GgggggLLgggg
.GGgggggGGGh
...GGGGh`),
    shadow: rows('m', 98, [278,286], [276,289], [279,287]),
  },
  floor: {
    stem: stamp(275, 97, `
Lg
..G`),
    leaf: stamp(277, 96, `
..ggggg
.gLLggggg
.ggLLLLgggg
gggggggLLgggg
.GGggggggGGGh
...GGGGGhh`),
    shadow: rows('n', 99, [278,286], [277,290], [278,288], [281,285]),
  },
  bud: {
    stem: rows('G', 76, 283, 283, 282, 282, 282),
    leaf: stamp(282, 72, `
.y
.Lg
.Lg
gG
G`),
  },
  curl: {
    stem: rows('G', 72, 284, 284, 284, 283, 283, 283, 282, 282, 282),
    leaf: stamp(280, 69, `
..yy
.LLLg
.LgLg
LggG
LgG
gG
G`),
    shadow: rows('n', 81, [280,281]),
  },
  open: {
    stem: whole.front.stem.filter(([, y]) => y >= 68),
    leaf: stamp(279, 67, `
..LL.g
.LLLgLg
LgggLggG
gggLgggG
ggLgggG
ggLggG
gLggG
gggG
ggG
gG
G`),
    shadow: rows('n', 81, [279,280], 280),
  },
};

const rightFrames = {
  pull: flex(whole.right, -2, 1, rows('G', 69,
    [290,292], [288,289], 287, 287, 286, 286, 286, 285, 285, 285, 284, 284)),
  lift: flex(whole.right, 1, -1, rows('G', 67,
    [293,295], [291,292], [290,291], 290, 289, 289, 288, 288, 287, 286, 286, 285, 285, 284)),
  settle: flex(whole.right, -1, 0, rows('G', 68,
    [291,293], [289,290], [288,289], 288, 287, 287, 287, 287, 286, 286, 285, 285, 284)),
  stub: { stem: stamp(284, 76, `
..L
..G
.G
.G
G`) },
  snap: {
    stem: stamp(284, 71, `
....GG
...G
y..L
.....y
.y`),
    leaf: move(right, -3, 2),
    shadow: move(whole.right.shadow, -1, 0),
  },
  fall1: {
    stem: stamp(286, 74, `
....GG
..GG
.G
L`),
    leaf: move(right, -4, 6),
    shadow: rows('m', 94, [291,295], [292,297], [295,297]),
  },
  fall2: {
    stem: stamp(287, 78, `
L
.G
..G
...G`),
    leaf: stamp(289, 81, `
.ggg..gg
gGGGggGGg
gGGGgGGGG
hGGGgGGGh
...GGgGGh
.gGGGgGG
.hGGGGgGg
..Gh.GgGG
.....hGgG
......GgG
......hGh
.......GG
.......hGh
........h`),
    shadow: rows('m', 97, [291,295], [290,298], [293,299]),
  },
  fall3: {
    stem: stamp(286, 86, `
Lgg
...G
....G`),
    leaf: stamp(287, 87, `
..ggg..ggg
.gLLggggggg
ggggLLggggG
GgggggLggGh
...GgggLggg
.gggggggLgg
.hGGG..ggLLggg
...h....GggLLgg
.........hGGggg
............hGGh`),
    shadow: rows('m', 100, [290,297], [288,301], [292,301]),
  },
  fall4: {
    stem: stamp(286, 96, `
Lgg
...G`),
    leaf: stamp(289, 95, `
....ggg
.gg.gGGGgg
gGGggGGGGGggg
GGGGGgggGGGGh
.hGGGGGGggg
.GGGGh.GGGGgggg
..hhh..hGGGGGGGh
.........hhhhhhh`),
    shadow: rows('m', 104, [291,302], [289,304], [293,303]),
  },
  floor: {
    stem: stamp(287, 102, `
Lg
..GG`),
    leaf: stamp(289, 101, `
....ggggg
.gg.gGGGGgggg
gGGggGGGGGGGh
GGGGGggggGG
.hGGGGGGGgggggg
.GGGGh.GGGGGGGGh
..hhh...hhhhhhhh`),
    shadow: rows('n', 105, [290,302], [289,304], [290,304], [296,303]),
  },
  bud: {
    stem: rows('G', 76, 286, 286, 285, 285, 284),
    leaf: stamp(286, 72, `
...y
..LL
.Lg
.gG
G`),
  },
  curl: {
    stem: rows('G', 72, 289, 288, 287, 287, 286, 286, 285, 285, 284),
    leaf: stamp(289, 71, `
.LLg
gLyLg
.gLLg
..gLgG
...ggG
....gG
.....G`),
    shadow: rows('m', 90, [294,295], 295),
  },
  open: {
    stem: rows('G', 70, [290,291], 289, 288, 288, 287, 287, 286, 286, 285, 285, 284),
    leaf: stamp(289, 70, `
.gg...gg
gLLg.gggg
ggggLggggG
gggggLgggG
...ggLggG
.gggggLggg
.Ggg..gLgG
..G...GgLG
.......GgG
.......Ggg
........GG
........G`),
    shadow: rows('m', 90, [293,296], [294,297], [296,297]),
  },
};

// floor is independent: paint it alongside stub or any growth stage,
// so the fallen blade can stay put while its replacement unfurls.
function drawings(side: number) {
  const plant = whole[side];
  const frames = { left: leftFrames, front: frontFrames, right: rightFrames }[side];
  const art = {
    whole: plant,
    missing: {},
    ...frames,
  };
  for (const name of ['snap', 'fall1', 'fall2', 'fall3', 'fall4']) {
    art[name] = { ...frames[name], stem: [...frames.stub.stem, ...frames[name].stem] };
  }
  return art;
}

// Call once when furnishing a room. Each cell is [x, y, rgb, material].
// For each side, paint shadow, stem, leaf in order with
// dab(x, y, rgb, undefined, material), before the cat. Use left, front,
// right order. Paint any floor frames last, just before cat shadows.
// The paws anchor is the cat's centre and ground row. For example,
// leafArt(ROOMS.wide).left.whole.leaf covers the desk leg.
/** The monstera's two breakable leaves: where a cat stands to reach each, and its drawings by stage. */
export type LeafArt = Record<string, { paws: { x: number; y: number; facing: number } } & Record<string, any>>;
export function leafArt(room: { extras?: boolean; plantIn?: number }): LeafArt {
  if (!room.extras) return {};
  const cells = (layer = []) => layer.map(([x, y, key]) => [x + room.plantIn, y, ink[key], key]);
  const art = {};
  for (const [side, [x, y]] of Object.entries(tips)) {
    const paws = { x: x + room.plantIn - 14, y: y + 24, facing: 1 };
    art[side] = { paws };
    for (const [name, { shadow, stem, leaf }] of Object.entries(drawings(side))) {
      art[side][name] = { shadow: cells(shadow), stem: cells(stem), leaf: cells(leaf) };
    }
  }
  return art;
}
