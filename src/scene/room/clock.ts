import type { Phase } from '../../page/daylight.ts';
import type { Rgb } from '../types.ts';
import { light, lightsOf, times, type RoomName } from './light.ts';

// Half-widths of the walnut case and the enamel dial, starting at the middle row.
const caseRows = [16,16,16,16,15,15,15,14,14,13,12,11,10,9,8,6,3];
const bezelRows = [15,15,15,15,14,14,13,13,12,12,11,10,9,7,5,3];
const faceRows = [13,13,13,13,12,12,11,11,10,9,8,7,5,3];
const paperRows = [12,12,12,12,11,11,10,10,9,8,7,5,3];

const letters: Record<string, string[]> = {
  B: ['1110','1001','1001','1110','1001','1001','1110'],
  e: ['0000','0000','0110','1001','1111','1000','0111'],
  r: ['000','000','101','110','100','100','100'],
  k: ['1000','1000','1001','1010','1100','1010','1001'],
  l: ['10','10','10','10','10','10','01'],
  y: ['0000','0000','1001','1001','1001','0111','0001','1110'],
  ',': ['00','00','00','00','00','00','01','10'],
  ' ': ['00'],
  C: ['0111','1000','1000','1000','1000','1000','0111'],
  A: ['0110','1001','1001','1111','1001','1001','1001'],
};

export function drawClock(dial: HTMLCanvasElement, plate: HTMLCanvasElement, hour: number,
                          phase: Phase, room: RoomName) {
  const lights = lightsOf(room);
  // Keep a little of the paper's own colour after dark, like the corkboard buttons.
  function paint(own: Rgb, keep = 0) {
    const a = light(lights, own, 35, 12, times[phase.from]);
    const b = light(lights, own, 35, 12, times[phase.to]);
    return `rgb(${own.map((v, i) => v * keep + (a[i] + (b[i] - a[i]) * phase.mix) * (1 - keep))})`;
  }
  const shadow = paint([203,175,151]);
  const edge = paint([102,52,36]);
  const wood = paint([185,101,54]);
  const honey = paint([224,146,82]);
  const rim = paint([255,203,137]);
  const paper = paint([255,246,216], 0.53);
  const brass = paint([255,181,73], 0.5);
  const ink = paint([53,43,49]);
  const vermilion = paint([207,62,29], 0.5);

  const ctx = dial.getContext('2d')!;
  ctx.clearRect(0, 0, dial.width, dial.height);
  function disk(rows: number[], colour: string, offset = 0) {
    ctx.fillStyle = colour;
    for (let y = 1 - rows.length; y < rows.length; y++) {
      const w = rows[Math.abs(y)];
      ctx.fillRect(16 - w + offset, 16 + y + offset, 2 * w + 1, 1);
    }
  }
  disk(caseRows, shadow, 2);
  disk(caseRows, edge, 1);
  disk(caseRows, wood);
  disk(bezelRows, honey);
  disk(faceRows, edge);
  disk(paperRows, paper);
  // Sun on the top-left bevel, with a darker lip under the glass.
  ctx.fillStyle = rim;
  for (const [x,y,w] of [[13,0,7],[10,1,3],[8,2,3],[7,3,2],[5,4,2],[4,5,2],[3,6,1],[2,8,1],[1,10,1]]) {
    ctx.fillRect(x,y,w,1);
  }
  ctx.fillStyle = paint([218,183,139], 0.36);
  for (let y = 4; y <= 13; y++) {
    const w = paperRows[16-y];
    ctx.fillRect(16-w, y, 1 + w - (paperRows[17-y] ?? 0), 1);
  }
  ctx.fillStyle = ink;
  for (const side of [-1,1]) {
    ctx.fillRect(16, 15 + side * 10, 1, 3);
    ctx.fillRect(15 + side * 10, 16, 3, 1);
    for (const half of [-1,1]) {
      ctx.fillRect(16 + side * 5, 16 + half * 9, 1, 1);
      ctx.fillRect(16 + side * 9, 16 + half * 5, 1, 1);
    }
  }

  // The hour hand moves between the marks as the minute hand turns.
  function hand(turns: number, length: number, radius: number, colour: string) {
    const dx = Math.sin(turns * 2 * Math.PI), dy = -Math.cos(turns * 2 * Math.PI);
    ctx.fillStyle = colour;
    for (let y = -length; y <= length; y++) {
      for (let x = -length; x <= length; x++) {
        const along = x * dx + y * dy;
        if (along >= 0 && along < length + 0.5 && Math.abs(x * dy - y * dx) <= radius) {
          ctx.fillRect(x + 16, y + 16, 1, 1);
        }
      }
    }
  }
  hand(hour / 12, 6, 1.04, ink);
  hand(hour, 9, 0.72, vermilion);
  ctx.fillStyle = ink;
  ctx.fillRect(15, 15, 3, 3);
  ctx.fillStyle = brass;
  ctx.fillRect(16, 16, 1, 1);

  const tag = plate.getContext('2d')!;
  tag.fillStyle = shadow;
  tag.fillRect(1,1,59,13);
  tag.fillStyle = edge;
  tag.fillRect(0,0,59,13);
  tag.fillStyle = honey;
  tag.fillRect(0,0,58,12);
  tag.fillStyle = paper;
  tag.fillRect(1,1,56,10);
  tag.fillStyle = ink;
  let left = 3;
  for (const letter of 'Berkeley, CA') {
    const glyph = letters[letter];
    glyph.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '1') tag.fillRect(left + x, y + 2, 1, 1);
      }
    });
    left += glyph[0].length + 1;
  }
}
