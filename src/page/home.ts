// The homepage: the room, the cats in it, the bulletin board and the window, all lit for the time of day.
import { times } from '../scene/room/light.ts';
import { startBoard, startWindow } from '../scene/room/wall.ts';
import { startCats } from '../scene/stage.ts';
import { makeBackdrop } from './backdrop.ts';
import { startClock } from './clock.ts';
import { colorPage, params, phaseAt, phaseNow, sunNow } from './daylight.ts';
import type { Sun } from './daylight.ts';
import { loaded } from './retry.ts';
import { roomNow, roomSizes } from './rooms.ts';

const scene = document.querySelector<HTMLElement>('#scene')!;
const moving = document.querySelector<HTMLCanvasElement>('#moving')!;

const backdrop = makeBackdrop(moving, phaseNow(), params.get('chart'));
const cats = startCats(moving, params.get('egg') ?? '', roomNow());
const cork = startBoard(document.querySelector('#buttons')!, scene, roomNow);
const view = startWindow(scene, roomNow);

function light(sun: Sun) {
  const now = phaseAt(sun.hour, sun);
  backdrop.show(now);
  colorPage(now);
  cats.relight(times[now.from], times[now.to], now.mix, sun);
  cork.relight(times[now.from], times[now.to], now.mix);
  view.relight(now.from, now.to, now.mix);
}
// The hour the clock's hands have been dragged to, if they have.
let held: number | null = null;
const lightNow = () => light(held === null ? sunNow() : { ...sunNow(), hour: held });
const clock = startClock(document.querySelector('#clock')!, () => held ?? sunNow().hour, () => sunNow().hour, (hour) => {
  held = hour;
  lightNow();
});

lightNow();
if (params.has('play')) {
  const start = performance.now();
  // A day in 24 seconds, starting at six in the morning.
  requestAnimationFrame(function step(t) {
    light({ ...sunNow(), hour: (6 + Math.max(0, t - start) / 1000) % 24 });
    requestAnimationFrame(step);
  });
} else {
  setInterval(() => { lightNow(); clock.say(); }, 60_000);
  // Everything switches in the same frame. Crossing two breakpoints at once calls this twice.
  let shown = roomNow();
  for (const [, size] of roomSizes) size.addEventListener('change', () => {
    if (shown === roomNow()) return;
    shown = roomNow();
    backdrop.repaint();
    cats.move(shown);
    lightNow();
  });
}
document.querySelector('#octopus')!.addEventListener('click', () => cats.gulp());
document.querySelector('#lamp')!.addEventListener('click', () => cats.switchLamp());

// The room stays stopped across visits until it's started again.
const pause = document.querySelector<HTMLElement>('#pause')!;
// Hidden in the page itself, so it isn't a dead button without this script.
pause.hidden = false;
function setPaused(paused: boolean) {
  cats.pause(paused);
  pause.setAttribute('aria-pressed', String(paused));
  try { localStorage.setItem('paused', String(paused)); } catch {}
}
try { if (localStorage.getItem('paused') === 'true') setPaused(true); } catch {}
pause.addEventListener('click', () => setPaused(!cats.paused));

if (import.meta.env.DEV) {
  const { startDebug } = await import('../dev/debug.ts');
  startDebug({ cats, backdrop, relight: lightNow });
}

await Promise.all([
  backdrop.ready(),
  ...[...document.querySelectorAll<HTMLImageElement>('#buttons img')].map(loaded),
]);
document.body.classList.add('ready');
