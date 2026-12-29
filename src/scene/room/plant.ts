// How long a snapped leaf spends at each stage, in seconds, until it's whole again. The blade stays on the floor meanwhile.
import type { Leaf, LeafSide, RoomState } from '../types.ts';

const FALLING: [stage: string, seconds: number][] = [['snap', 0.12], ['fall1', 0.09], ['fall2', 0.09], ['fall3', 0.1], ['fall4', 0.12]];
export const REGROWING: [stage: string, seconds: number][] = [['stub', 90], ['bud', 80], ['curl', 70], ['open', 60]];
export const LEAF_LIFE = [...FALLING, ...REGROWING].reduce((sum, [, seconds]) => sum + seconds, 0);
export function leafStage(age: number) {
  for (const [stage, seconds] of [...FALLING, ...REGROWING]) if ((age -= seconds) < 0) return stage;
}
export const LEAVES: LeafSide[] = ['left', 'front', 'right'];
const whole = (): Leaf => ({ age: null, pose: null });
export const freshLeaves = (): Record<LeafSide, Leaf> => ({ left: whole(), front: whole(), right: whole() });
export const wholeLeaves = (roomState: RoomState) => LEAVES.filter((side) => roomState.leaves[side].age === null);
