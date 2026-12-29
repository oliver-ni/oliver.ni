// Which way a cat is turned and how she's drawn, worked out from her stance.
import type { PoseName } from '../art/cats.ts';
import type { Gait, Stance } from '../types.ts';

// The eight ways a walking cat is drawn, clockwise from screen right: the suffix of the pose for each.
export const views = ['', 'FrontAngle', 'Toward', 'FrontAngle', '', 'BackAngle', 'Away', 'BackAngle'] as const;
/** The drawing of a gait from one of the eight views. A stalk is only drawn side on, so it borrows the walk. */
export function gaitPose(gait: Gait, view: number): PoseName {
  const suffix = views[view];
  return suffix ? `${gait === 'stalk' ? 'walk' : gait}${suffix}` : gait;
}
export const facingOf = (view: number) => view > 2 && view < 6 ? -1 : 1;

// Headings are twentieths of a circle, clockwise from screen right, so 5 looks at us and 15 away.
const HEADING_OF_VIEW = [0, 3, 5, 7, 10, 13, 15, 17];
const LOOKS: Record<string, number> = { jumpAway: 15, hopAway: 15, jumpToward: 5, hopToward: 5 };
export const mirrored = (heading: number) => (30 - heading) % 20;

// The drawing of a cat standing turned to a heading. The two steps nearest side-on from behind show one eye, so they
// borrow the full face from the matching front turn.
function turnDrawing(heading: number): [pose: PoseName, frame: number] {
  if (heading <= 10) return ['turnFront', heading];
  const frame = 20 - heading;
  return [frame === 1 || frame === 9 ? 'turnFront' : 'turnBack', frame];
}

/** The drawing a stance shows. */
export type Drawn = { pose: PoseName; frame: number; facing: number; heading: number };

export function drawn(stance: Stance): Drawn {
  switch (stance.kind) {
    // Held in one drawing of a pose, as drawn or mirrored.
    case 'posed': {
      const { pose, frame, mirror } = stance;
      return { pose, frame, facing: mirror, heading: LOOKS[pose] ?? (mirror > 0 ? 0 : 10) };
    }
    // Standing still, part of the way round. Each heading has two drawings, one the mirror of the other heading's;
    // `flipped` picks the mirrored one, so a turn begun facing left keeps the drawings it began with.
    case 'turned': {
      const { heading, flipped } = stance;
      const [pose, frame] = turnDrawing(flipped ? mirrored(heading) : heading);
      return { pose, frame, facing: flipped ? -1 : 1, heading };
    }
    case 'walking': {
      const { gait, view, frame } = stance;
      return { pose: gaitPose(gait, view), frame, facing: facingOf(view), heading: HEADING_OF_VIEW[view] };
    }
  }
}
