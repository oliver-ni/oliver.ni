// The wall clock's hands can be dragged to another time of day. A little after they're let go, they run back to
// Berkeley's.
const WAIT = 15_000, RETURN = 1200;
const TURN = 2 * Math.PI;
const wrap = (hour: number) => ((hour % 24) + 24) % 24;
/** The shortest way round from one angle or hour to another, on a circle of `size`. */
const around = (from: number, to: number, size: number) => ((((to - from) % size) + size * 1.5) % size) - size / 2;

/**
 * `shown` is the hour on the clock and `real` the hour in Berkeley. `set` is called with each hour the hands are
 * moved to, and with null once they are back.
 */
export function startClock(clock: HTMLElement, shown: () => number, real: () => number, set: (hour: number | null) => void) {
  let returning = 0, waiting = 0;

  function say() {
    const minutes = Math.round(shown() * 60) % 1440, hours = Math.floor(minutes / 60);
    clock.ariaValueText = `${hours % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
    clock.ariaValueNow = String(minutes);
  }
  function move(hour: number) {
    set(wrap(hour));
    say();
  }
  function hold() {
    clearTimeout(waiting);
    cancelAnimationFrame(returning);
  }
  function letGo() {
    hold();
    waiting = window.setTimeout(() => {
      const from = shown(), start = performance.now();
      returning = requestAnimationFrame(function step(t) {
        const along = Math.min(1, (t - start) / RETURN);
        if (along === 1) {
          set(null);
          say();
          return;
        }
        // Eases in and out.
        move(from + around(from, real(), 24) * (along * along * (3 - 2 * along)));
        returning = requestAnimationFrame(step);
      });
    }, WAIT);
  }

  const angleTo = ({ clientX, clientY }: PointerEvent) => {
    const box = clock.getBoundingClientRect();
    return Math.atan2(clientX - (box.left + box.right) / 2, (box.top + box.bottom) / 2 - clientY);
  };
  // The hand that's nearer is the one picked up, and the picture fades the other one.
  const nearer = (angle: number) => {
    const hour = shown();
    const toMinute = Math.abs(around((hour % 1) * TURN, angle, TURN)), toHour = Math.abs(around((hour / 12) * TURN, angle, TURN));
    return toMinute < toHour ? 'minute' : 'hour';
  };
  // An hour for each turn of the minute hand, twelve for the hour hand.
  let last = 0, hoursPerTurn = 12;
  clock.addEventListener('pointerdown', (event) => {
    hold();
    clock.setPointerCapture(event.pointerId);
    last = angleTo(event);
    hoursPerTurn = (clock.dataset.hand = nearer(last)) === 'minute' ? 1 : 12;
    event.preventDefault();
  });
  clock.addEventListener('pointermove', (event) => {
    const angle = angleTo(event);
    if (!clock.hasPointerCapture(event.pointerId)) {
      clock.dataset.hand = nearer(angle);
      return;
    }
    move(shown() + (around(last, angle, TURN) / TURN) * hoursPerTurn);
    last = angle;
  });
  for (const type of ['pointerup', 'pointercancel']) clock.addEventListener(type, letGo);
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    clock.addEventListener(type, (event) => {
      // A mouse that's still over the clock keeps its hand picked out.
      if (type !== 'pointerup' || (event as PointerEvent).pointerType !== 'mouse') delete clock.dataset.hand;
    });
  }

  const KEYS: Record<string, number> = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 1, PageDown: -1 };
  clock.addEventListener('keydown', (event) => {
    if (!(event.key in KEYS)) return;
    event.preventDefault();
    hold();
    move(shown() + KEYS[event.key]);
    letGo();
  });
  say();
  return { say };
}
