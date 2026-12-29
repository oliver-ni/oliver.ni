// One clock owns both cats for this encounter. A new scene gets its own
// clock and parking position.
import { FACINGS } from '../art/matic.ts';
import { placeAt } from '../cat/body.ts';
import { between, depthOf, face, FPS, play, setAt } from '../cat/moves.ts';
import { clean, lid } from './trip.ts';
import type { Bot, Route, Trip } from './trip.ts';
import type { Cat, Plan, Point, Sky } from '../types.ts';

export type Matic = ReturnType<typeof makeMatic>;
export function makeMatic(route: Route, cats: Cat[], sky: Sky) {
  // The same choreography works from either end of a scene. Only the
  // travel across the floor changes sign, never the perspective of the room.
  const outward = route.pickup < route.dock[0] ? -1 : 1;
  const docked = () => ({
    x: route.dock[0], y: route.dock[1], view: 2, dip: 0, travel: 0, wobble: 0,
    interrupted: false, waiting: false, swiped: false, wobbled: false,
    reaction: null, touching: null, seatView: null,
  });
  const bot: Bot = {
    ...route, cats, outward, end: (outward > 0 ? route.right : route.left) ?? route.left, ...docked(),
    // Whoever is on the lid is carried by this seat, and that's the only record of who's riding.
    seat: { kind: 'riding', holds: () => [Math.round(bot.x), lid(bot), bot.y] },
    get rider() { return cats.find((cat) => cat.holder === bot.seat) ?? null; },
  };
  // Matic is out on a trip, or docked until the next one is due.
  let out: { trip: Trip; plan: Plan } | null = null;
  let next = between(110, 220);
  function reset() {
    if (out) for (const c of cats) {
      if (c.claims.includes('matic')) {
        c.act.reserved = [];
        placeAt(c, null, c.x, bot.y);
      }
      Object.assign(c.act, { going: null, doing: null });
      c.halt();
    }
    out = null;
    next = between(110, 220);
    Object.assign(bot, docked());
  }
  function start(customer: Cat, ride: boolean, demo = false) {
    const start: Point = ride ? [route.pickup - 35*outward, route.front + 1] : [route.pickup - 7*outward, route.lane];
    const trip: Trip = { customer, watcher: customer.other, ride, demo, start };
    for (const c of cats) {
      c.dismiss();
      Object.assign(c.act, { calm: false, going: null, doing: 'matic' });
      if (demo) {
        setAt(c, ...(c === customer ? start : route.lookout));
        c.snapTo(-outward);
        c.show('sit', 0);
      }
    }
    out = { trip, plan: clean(bot, trip) };
    out.plan.next();
  }

  // The trip's script keeps its working in `bot`. What it comes to is written to the sky after every change, and
  // that record is all the picture sees.
  function record() {
    const { x, y, dip, travel, touching, view, wobble } = bot;
    const at = { x, y, dip, travel, touching, facing: FACINGS[view >> 1], turning: view % 2 === 1 };
    sky.matic = !out ? { kind: 'docked' }
      : bot.rider ? { kind: 'carrying', ...at, rider: bot.rider, seatView: bot.seatView ?? view, wobble }
      : { kind: 'cleaning', ...at };
  }
  record();

  function depth(cat: Cat) {
    return cat === bot.rider || cat === bot.touching ? bot.y : depthOf(cat);
  }

  function* swipe(other: Cat): Plan {
    yield* play(other, 'bat', 13);
    other.show('sit', 0);
  }

  function* follow(other: Cat): Plan {
    yield* play(other, 'sitdown', 14, true);
    yield* face(other, -10 * other.facing, true);
    yield* play(other, 'sitdown', 14);
    other.show('sit', 0);
  }

  function update({ watcher: other, ride, demo }: Trip) {
    const cat = bot.rider;
    if (cat) {
      const view = bot.seatView ?? bot.view;
      const facing = view >= 3 && view <= 5 ? -1 : 1;
      cat.snapTo(facing);
      cat.show(view > 4 ? 'watch' : 'sit', 0);
      if (bot.wobble) bot.wobble--;
    }
    if (demo || bot.travel > 0) {
      const dx = bot.x - other.x;
      if (Math.abs(dx) < 27) other.stare = 1.1;
      if (bot.reaction) {
        if (bot.reaction.next(1/FPS).done) bot.reaction = null;
      } else if (other.pose === 'sit' && !bot.waiting) {
        if (dx*other.facing < -3) bot.reaction = follow(other);
        else if (!bot.swiped && bot.view === 4 && other.facing > 0 && dx > 8 && dx < 16 &&
          other.y > bot.y && (!ride || bot.rider)) {
          bot.swiped = true;
          bot.reaction = swipe(other);
        } else other.show(other.pose, Math.floor(bot.travel / 5) % 4);
      }
    }
  }

  return {
    get active() { return !!out; },
    get rider() { return bot.rider; },
    start(customer: Cat, ride: boolean, demo = false) {
      start(customer, ride, demo);
      record();
    },
    reset() {
      reset();
      record();
    },
    interrupt() { bot.interrupted = true; },
    step(dt: number) {
      if (!out) {
        next -= dt;
        if (next > 0 || !cats.every(c => !c.perch && !c.claims.length && !c.wanted && !c.cuddling && !c.petted &&
          !c.holder && (c.pose === 'stand' || (c.act.calm && c.pose === 'sit')))) return;
        const closer = outward * (cats[1].x - cats[0].x) < 0 ? cats[1] : cats[0];
        start(closer, Math.random() < 0.55);
      }
      const { trip, plan } = out!;
      const done = plan.next(dt).done;
      if (done) reset();
      else update(trip);
      record();
      return done;
    },
    dock: route.dock,
  };
}
