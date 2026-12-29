// What the room's gadgets are up to. Each is one value of one kind, and the functions here are the only ways it
// changes: each takes the kinds it can start from and returns the next.
import type { Lamp, Monitor, Octopus, Printer, SteadyLamp } from '../types.ts';

// ── The monitor shows its slideshow, plays the birds, or has been smacked off ───────────────────────────────────

export const slideshow: Monitor = { kind: 'slideshow' };
export const playBirds = (seconds: number): Monitor => ({ kind: 'birds', left: seconds });
export const smackOff = (seconds: number): Monitor => ({ kind: 'off', since: 0, lasts: seconds });

export function monitorAfter(monitor: Monitor, dt: number): Monitor {
  switch (monitor.kind) {
    case 'slideshow': return monitor;
    case 'birds': return monitor.left - dt > 0 ? playBirds(monitor.left - dt) : slideshow;
    case 'off': return monitor.since + dt > monitor.lasts ? slideshow : { ...monitor, since: monitor.since + dt };
  }
}

export const birdsLeft = (monitor: Monitor) => monitor.kind === 'birds' ? monitor.left : 0;

// ── The printer is fine, or tangled for a while ─────────────────────────────────────────────────────────────────

export const fine: Printer = { kind: 'fine' };
export const tangle = (seconds: number): Printer => ({ kind: 'tangled', since: 0, lasts: seconds });

export function printerAfter(printer: Printer, dt: number): Printer {
  if (printer.kind === 'fine' || printer.since + dt > printer.lasts) return fine;
  return { ...printer, since: printer.since + dt };
}

// ── The lamp follows the time of day until the visitor sets it, and a cat can knock it off for a while ──────────

export const follows: SteadyLamp = { kind: 'follows' };
export const setLamp = (on: boolean): Lamp => ({ kind: on ? 'on' : 'off' });

/** What the lamp goes back to when the cat's knock wears off. */
export const unknocked = (lamp: Lamp) => lamp.kind === 'knocked' ? lamp.under : lamp;

/** A lamp the visitor turned off can't be knocked off, so it stays as it is. */
export function knockOff(lamp: Lamp): Lamp {
  const under = unknocked(lamp);
  return under.kind === 'off' ? under : { kind: 'knocked', under };
}

export const knockable = (lamp: Lamp) => unknocked(lamp).kind !== 'off';

/** At dawn and dusk the visitor's choice lapses, but a cat's knock doesn't. */
export const lampAtTurn = (lamp: Lamp): Lamp => lamp.kind === 'knocked' ? { kind: 'knocked', under: follows } : follows;

export function lampLit(lamp: Lamp, glowing: boolean) {
  switch (lamp.kind) {
    case 'follows': return glowing;
    case 'on': return true;
    case 'off': case 'knocked': return false;
  }
}

// ── The octopus ──

export const resting: Octopus = { kind: 'resting' };
