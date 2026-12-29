import type { Dab } from '../types.ts';

// Local scene cells. The last column and row include the wall shadow.
// Offset the cells to the wall position before calling light().
const highlight = [246,182,117];
const walnut = [198,123,75];
const bevel = [173,106,69];
const edge = [116,58,36];
const shadow = [203,175,151];
const cork = [212,165,115];
const grain = [197,148,102];
const fleck = [226,180,129];

// Keep each fleck in the same place when the frame changes size.
function corkAt(x: number, y: number) {
  let seed = Math.imul(x + 17, 374761393) + Math.imul(y + 31, 668265263);
  seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
  const value = (seed ^ (seed >>> 16)) & 255;
  if (value < 13) return grain;
  if (value < 22) return fleck;
  return cork;
}

export function board(width: number, height: number) {
  const cells: Dab[] = [];
  const right = width - 2;
  const bottom = height - 2;
  for (let y = 0; y <= bottom; y++) {
    for (let x = 0; x <= right; x++) {
      let colour;
      if (x === right || y === bottom) colour = edge;
      else if (y === 0 || x === 0) colour = highlight;
      else if (x === 1 || y === 1) colour = bevel;
      else if (x === right-1 || y === bottom-1) colour = walnut;
      else if (x === 2 || y === 2) colour = grain;
      else colour = corkAt(x,y);
      cells.push([x,y,colour]);
    }
  }
  for (let x = 1; x <= right+1; x++) cells.push([x,bottom+1,shadow]);
  for (let y = 1; y <= bottom; y++) cells.push([right+1,y,shadow]);
  return cells;
}

export type PinColour = 'orange' | 'yellow' | 'green' | 'blue';
const pins: Record<PinColour, [face: number[], rim: number[]]> = {
  orange: [[245,78,40], [197,65,32]],
  yellow: [[246,207,118], [196,128,60]],
  green: [[125,169,76], [86,132,60]],
  blue: [[82,150,216], [52,95,137]],
};

// A three-pixel head centred on (1,1), casting one pixel of shade.
export function pin(colour: PinColour): Dab[] {
  const [face, rim] = pins[colour];
  return [
    [1,0,[255,248,229]],
    [0,1,face], [1,1,face], [2,1,rim],
    [1,2,rim], [2,2,bevel],
  ];
}
