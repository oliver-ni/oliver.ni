// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// What's on the TV: moments from real Pump It Up charts, each over a faint drawing from its song's video.
// `taps` are [lane, row on the screen] and `holds` [lane, from, to]. Lanes run 0 to 4 on the left pad and 5 to 9 on the right.
const both = (cells: [any,...any[]][]|number[][]) => [...cells, ...cells.map(([lane, ...rest]) => [lane + 5, ...rest])];
const steps = (first: number, pitch: number, rows: any[]) => rows.flatMap((lanes: any[], i: number) => lanes.map((lane: any) => [lane, first + Math.floor(i * pitch)]));

// The drawings are 62 x 34, with their first 4 rows above row 0. Later strokes cover earlier ones.
function sketch(draw: { ({ oval,limb,dots }: { oval: any; limb: any; dots: any; }): void; ({ put,oval,dots }: { put: any; oval: any; dots: any; }): void; ({ oval,limb,dots }: { oval: any; limb: any; dots: any; }): void; ({ put,oval,limb,dots }: { put: any; oval: any; limb: any; dots: any; }): void; ({ put,oval,limb,dots }: { put: any; oval: any; limb: any; dots: any; }): void; (arg0: { put: (x: number,y: number,ink: any) => void; oval: (cx: any,cy: any,rx: any,ry: any,ink: any) => void; limb: ([x0,y0,r0]: [any,any,any],[x1,y1,r1]: [any,any,any],ink: any) => void; dots: (ink: any,...at: any[]) => void; }): void; }) {
  const cells = new Map();
  const put = (x: number, y: number, ink: any) => { if (x >= 0 && x < 62 && y >= -4 && y < 30) cells.set(`${x},${y}`, [x, y + 4, ink]); };
  const oval = (cx: number, cy: number, rx: number, ry: number, ink: any) => {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(x, y, ink);
  };
  // A limb that goes from one thickness to another.
  const limb = ([x0, y0, r0]: any, [x1, y1, r1]: any, ink: any) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 0; i <= n; i++) { const u = i / n, r = r0 + (r1 - r0) * u; oval(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, r, ink); }
  };
  const dots = (ink: any, ...at: any[]) => at.forEach(([x, y]) => put(x, y, ink));
  draw({ put, oval, limb, dots });
  return [...cells.values()];
}

const dancer = `
...................................rrr
.............rrrr................rrrrr
...........rppprrr............rrrrrrrr
..........gpppprrrr.........rrrdrrrrr.
..........ggpppprrr......grrrrrdrrr...
..........rpppprrrg...ggggrrrdrr......
...........rpprrrggrggggggrrr.........
.............rrrrrrrgggggggr..........
..rrr.....rrrprrprrrrggggg............
.rrrrrrrdrrprrprrprrrrggg.............
rrrdrrrddrprrprrrprrrrrg..............
rrrdrrrdrrrrprrprrrrrrrr..............
.rrgrrr..rrrrrprrrrrrrrr..............
..rrr.....rrrrrrrrrrrrrrr.............
...........rrrrrrrrrrrdrrr............
...........rrrrrrrrrrrddrrr...........
............rrrrrrrrrrrddrgg..........
............rgggggrr.rrrdggggg........
............rgggggrr..rrrgggggg.......
............rrggggrr...rrddgggg.......
............rrrprrrr....rrdrrrrr......
............rrprrrrr.....rrppppr......
............rrprrdrr.....rppppppr.....
............rrrprrrr.....rrpppppr.....
............rrrrrrrr......rrpppr......
............rrprrrdr.......rrrr.......
............rrrrrrrr..................
............rrgrrrrr..................
...........rrrrrgrrrr.................
...........rrrrrrrrrr.................`.trim().split('\n');

export const charts = [
  {
    // In the 7th measure: one foot holds the upper left while the other brackets the center and upper right, then the
    // same with the lower right, lower left and center. The spacing is squeezed so both ends of each hold fit.
    song: 'Deca Dance S18',
    holds: both([[1, 42, 53], [4, 57, 69]]),
    taps: both([[2, 49], [3, 49], [0, 65], [2, 65]]),
    faint: 0.22,
    // The furry dancer, one leg kicked out.
    art: dancer.flatMap((row, y) => [...row].flatMap((key, x) => key === '.' ? [] : [[12 + x, y + 4, { r: 'R', p: 'p', d: 'Z', g: 'd' }[key]]])),
  },
  {
    // In the 20th measure: jumps that zigzag between two pairs of corners.
    song: 'Pneumonoultramicroscopicsilicovolcanoconiosis S16',
    taps: both(steps(50, 6, [[0, 3], [1, 4], [0, 3], [1, 4]])),
    faint: 0.24,
    // The masked singer, arms spread wide, flowers in the hair.
    art: sketch(({ oval, limb, dots }) => {
      for (const side of [-1, 1]) {
        limb([31 + side * 6, 17, 3], [31 + side * 18, 15, 2], 'f');
        limb([31 + side * 18, 15, 1.6], [31 + side * 25, 13, 1.6], 'steel');
        for (const [dx, y] of [[30, 10], [30, 13], [29, 15.5]]) limb([31 + side * 25, 13, 1.2], [31 + side * dx, y, 0.6], 'steel');
      }
      limb([31, 18, 7], [31, 29, 6], 'f');
      limb([31, 16, 2], [31, 29, 2], 'pewter');
      oval(31, 8, 9, 9, 'f');
      oval(31, 10, 5, 6, 'steel');
      oval(31, 4, 7, 4, 'f');
      limb([26, 8, 1.2], [36, 8, 1.2], 'F');
      for (const [x, y] of [[22, 5], [24, 1], [40, 5], [38, 1], [21, 10], [41, 10]]) { oval(x, y, 2, 2, 'silver'); dots('f', [x, y]); }
      dots('F', [30, 13], [31, 13], [32, 13]);
    }),
  },
  {
    // In the 6th measure: a string of jumps, each to a different pair.
    song: 'Euphorianic S16',
    taps: both(steps(50, 6, [[0, 3], [1, 2], [1, 3], [2, 3]])),
    faint: 0.3,
    // The planet with its ring, and stars.
    art: sketch(({ put, oval, dots }) => {
      for (let y = -4; y < 30; y++) for (let x = 0; x < 62; x++) put(x, y, 'plum');
      const ring = (front: boolean) => {
        for (let a = 0; a < 720; a++) for (const r of [20, 21, 22]) {
          const [c, s] = [Math.cos(a * Math.PI / 360) * r, Math.sin(a * Math.PI / 360) * r * 0.24];
          if (s > 0 === front) put(Math.round(31 + c * 0.96 + s * 0.28), Math.round(15 - c * 0.28 + s), 'U');
        }
      };
      ring(false);
      oval(31, 15, 12, 12, 'orchid');
      oval(28, 12, 8, 7, 'p');
      for (const [x, y, r] of [[25, 9, 2], [33, 8, 1.5], [36, 19, 2.5], [27, 21, 1.5]]) oval(x, y, r, r, 'orchid');
      ring(true);
      for (const [x, y] of [[6, 5], [54, 23], [51, 4], [9, 24]]) dots('U', [x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
      dots('i', [15, 3], [3, 15], [58, 12], [46, 27], [18, 27], [44, 2]);
    }),
  },
  {
    // In the 65th measure: the spin, once around the center. The gap after its first arrow is closed up to fit, and the next note is still coming in.
    song: 'Beethoven Virus S17',
    taps: both(steps(48, 3.5, [[4], [2], [3], [2], [1], [2], [0], [2]])),
    faint: 0.3,
    // Beethoven himself, scowling under all that hair.
    art: sketch(({ oval, limb, dots }) => {
      limb([31, 28, 5], [16, 30, 6], 'F');
      limb([31, 28, 5], [46, 30, 6], 'F');
      for (const [x, y, r] of [[22, 6, 4], [27, 3, 4], [34, 3, 4], [40, 6, 4], [43, 11, 4], [19, 11, 4], [20, 16, 3], [42, 16, 3]]) oval(x, y, r, r, 'N');
      for (const [x, y, r] of [[24, 5, 2], [31, 2, 2], [38, 4, 2], [19, 10, 2], [43, 10, 2]]) oval(x, y, r, r, 'M');
      oval(31, 13, 8, 10, 'A');
      limb([29, 24, 3], [33, 24, 3], 'i');
      limb([31, 25, 1], [31, 29, 2], 'P');
      limb([25, 9.5, 0.7], [29, 11, 0.7], 'D');
      limb([37, 9.5, 0.7], [33, 11, 0.7], 'D');
      dots('@', [26, 12], [27, 12], [28, 12], [34, 12], [35, 12], [36, 12]);
      dots('o', [31, 13], [31, 14], [32, 15], [31, 16], [30, 16]);
      limb([28, 19, 0.6], [34, 19, 0.6], 'D');
      dots('D', [27, 20], [35, 20]);
    }),
  },
  {
    // In the 15th measure: runs of four that each start further right, crossing from one pad to the other.
    song: 'DUEL D14',
    taps: steps(49, 3.2, [[2], [3], [5], [6], [3], [4], [6], [7]]),
    faint: 0.32,
    // The violin and the grand piano that fight it out.
    art: sketch(({ put, oval, limb, dots }) => {
      limb([17, 10, 1], [23, -3, 1], 'N');
      oval(24, -3, 1.6, 1.6, 'N');
      oval(10, 23, 7, 5.5, 'U');
      oval(16, 11, 5.5, 4.5, 'U');
      limb([11, 20, 3.4], [15, 13, 3.4], 'U');
      limb([12, 21, 0.8], [19, 6, 0.8], 'N');
      limb([8, 25, 1], [10, 22, 1], 'N');
      for (const [x, y] of [[8, 16], [16, 20]]) limb([x, y, 0.5], [x - 1, y + 4, 0.5], 'D');
      limb([10, 18.5, 0.5], [15, 20.5, 0.5], 'i');
      for (let x = 37; x < 58; x++) for (let y = Math.round(9 - (x - 37) * 0.55); y < 11; y++) put(x, y, 'steel');
      limb([37, 9, 0.7], [57, -2, 0.7], 'silver');
      limb([51, 11, 0.5], [54, 1, 0.5], 'silver');
      for (let x = 34; x < 59; x++) for (let y = 11; y < 17; y++) put(x, y, y === 11 ? 'silver' : 'pewter');
      for (let x = 32; x < 41; x++) { put(x, 15, x % 2 ? 'i' : 'F'); put(x, 16, 'i'); put(x, 17, 'silver'); }
      for (const x of [36, 47, 56]) { limb([x, 17, 1.2], [x, 26, 0.6], 'pewter'); dots('U', [x, 27]); }
    }),
  },
  {
    // From the 1st measure: the left foot stays down on one long hold while the right one runs around it.
    song: 'Amor Fati S15',
    taps: both(steps(49, 4.5, [[2], [3], [2], [4]])),
    holds: both([[0, 42, 80], [3, 67, 76]]),
    faint: 0.24,
    // The blue roses in Yeon Ja Kim's hair and on the shoulder of her dress.
    art: sketch(({ put, oval, limb, dots }) => {
      for (let y = -4; y < 30; y++) for (let x = 0; x < 62; x++) put(x, y, 'V');
      oval(12, 8, 20, 16, 'a');
      oval(30, 4, 9, 9, 'plum');
      oval(32, 2, 7, 6, 'K');
      oval(28, 6, 8, 9, 'K');
      limb([31, 13, 3], [31, 19, 4], 'A');
      limb([23, 19, 4], [37, 21, 4], 'c');
      limb([23, 19, 4], [17, 30, 3], 'c');
      oval(31.5, 8, 5.5, 6, 's');
      oval(32, 8, 4.5, 5, 'c');
      limb([27, 3, 2], [33, 1, 1], 'K');
      dots('@', [29, 6], [30, 6], [33, 6], [34, 6]);
      dots('R', [30, 9], [31, 10], [32, 10], [33, 9]);
      limb([27, 27, 6], [36, 28, 6], 'blueTile');
      for (const [x, y] of [[23, 5], [26, 2], [22, 17], [25, 20], [28, 23]]) {
        oval(x, y, 3, 3, 'blueTile');
        oval(x, y, 2, 1.5, 'v');
        dots('b', [x - 1, y - 1], [x, y]);
      }
      dots('blueTile', [28, 15], [29, 17], [31, 18], [33, 19], [35, 18], [35, 16]);
    }),
  },
];
