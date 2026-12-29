// How far forward each pixel of a room stands, from scripts/build.ts: the row of floor under it, or 0 for the floor and walls.
import wide from './near/wide.ts';
import full from './near/full.ts';
import cosy from './near/cosy.ts';
import snug from './near/snug.ts';
import small from './near/small.ts';
import type { RoomName } from './light.ts';

// Each is stored as runs: how many pixels, then the row they stand at.
const packed: Record<RoomName, number[]> = { wide, full, cosy, snug, small };
const unpacked: Partial<Record<RoomName, Uint8Array>> = {};
export function nearOf(name: RoomName) {
  return unpacked[name] ??= unpack(packed[name]);
}
function unpack(runs: number[]) {
  const rows = new Uint8Array(1088 * 128);
  for (let i = 0, at = 0; i < runs.length; at += runs[i], i += 2) rows.fill(runs[i + 1], at, at + runs[i]);
  return rows;
}
