// What an apartment cat decides to do next, and the loop that has her do it.
import { explore, lounge, nap, perch, snuggle, squashOctopus, wash, zoomies } from './furniture.ts';
import { inspect, litter } from './litter-robot.ts';
import { birds, dance, flick, nibble, spoil, unplug } from './mischief.ts';
import { between, hold, open } from './moves.ts';
import { chase, greet, makeRoom } from './social.ts';
import { birdsLeft, knockable } from '../room/gadgets.ts';
import { wholeLeaves } from '../room/plant.ts';
import type { Cat } from './cat.ts';
import type { Act, Plan, RoomState } from '../types.ts';

const PRANKS: Act[] = [unplug, flick, spoil, nibble];

// 1 at that hour, falling to 0 `width` hours either side.
const around = (hour: number, at: number, width: number) => Math.max(0, 1 - Math.abs(hour - at) / width);

// A trick that would show right now, and isn't the one played last.
function pickPrank({ room }: Cat['scene'], roomState: RoomState): Act | undefined {
  const possible: [Act, boolean][] = [
    [unplug, !!room.desk && roomState.monitor.kind !== 'off'],
    [flick, roomState.dark && knockable(roomState.lamp)],
    [spoil, !!room.printer && roomState.printer.kind === 'fine'],
    [nibble, !!room.extras && wholeLeaves(roomState).length > 0],
  ];
  const showing = roomState.nextPrank > 0 ? []
    : possible.filter(([act, can]) => can && act !== roomState.lastPrank).map(([act]) => act);
  return showing[Math.floor(Math.random() * showing.length)];
}

// Does whatever it wants most. Wants depend on needs, taste, the time of day and what the other cat is up to.
function choose(cat: Cat, roomState: RoomState) {
  const { hour, rise, set } = roomState;
  const { needs, other, last } = cat, { likes } = cat.nature;
  const lively = Math.max(around(hour, rise, 2), around(hour, set, 2));
  const drowsy = Math.max(around(hour, 13, 4), hour < 5 || hour > 22 ? 1 : 0);
  const prank = pickPrank(cat.scene, roomState);
  const litterFree = cat.scene.room.extras && !roomState.cycling && !other.claims.includes('drum');
  const otherAsleepInTree = other.perch === 'top' && other.pose === 'sleep' && cat.perch !== 'top';
  // No trick may be showing, and it still takes its turn at the dice.
  const wants: [Act | undefined, number][] = [
    [nap, needs.sleepy ** 2 * likes.nap * (1 + drowsy - lively * 0.5) * 2],
    [explore, needs.curious * likes.explore],
    [wash, needs.dirty * likes.wash],
    [litter, litterFree ? needs.litter ** 3 * 3 : 0],
    [lounge, 0.45 * likes.lounge * (0.5 + needs.sleepy)],
    [squashOctopus, open(cat, 'plush') && Math.random() < 0.09 ? 1.1 * likes.lounge : 0],
    [perch, 0.4 * likes.perch * (0.5 + needs.curious)],
    [greet, other.act.calm ? needs.social * likes.greet : 0],
    [chase, other.act.calm ? needs.playful * likes.play * (1 + lively) : 0],
    [prank, prank ? 1.6 : 0],
    [dance, roomState.nextDance > 0 || other.act.doing === 'dance' ? 0 : 1.8],
    [birds, birdsLeft(roomState.monitor) > 15 ? 0.5 + needs.curious : 0],
    [inspect, roomState.cycling > 12 && last !== litter ? needs.curious * cat.nature.paws * 2 : 0],
    [snuggle, otherAsleepInTree ? needs.sleepy * 1.6 : 0],
    [zoomies, needs.playful ** 2 * likes.play * (0.4 + lively)],
  ];
  // A little noise keeps it from being predictable, and nothing twice in a row.
  const score = ([act, want]: [Act | undefined, number]) => act === last ? 0 : want * between(0.7, 1.3);
  return wants.map((want): [Act | undefined, number] => [want[0], score(want)]).reduce((a, b) => (b[1] > a[1] ? b : a))[0]!;
}

// A cat's whole life as one plan: `first` once, then whatever she's called to do or chooses, for ever.
export function* live(cat: Cat, roomState: RoomState, first: (cat: Cat) => Plan<unknown>): Plan {
  if (first) yield* first(cat);
  while (true) {
    const act = cat.next() ?? choose(cat, roomState);
    // The Debug panel and the tests read this name.
    cat.act.doing = act.name;
    cat.last = act;
    if (PRANKS.includes(act)) roomState.lastPrank = act;
    yield* act(cat, roomState);
    yield* makeRoom(cat);
    // A moment to think, which also keeps a blocked cat from spinning.
    yield* hold(cat, 'stand', between(0.3, 0.8));
  }
}
