// The room behind the cats: a picture for each lighting, cross-faded as the day goes on.
import type { Phase } from './daylight.ts';
import { LIGHTINGS, ROOM_NAMES, TV_URL, roomNow, roomUrl, shownAt } from './rooms.ts';
import type { Lighting, RoomName } from './rooms.ts';

// The TV has a different chart on each visit. `?chart=` picks one, for checking it.
const CHARTS = 6;
const TV = { width: 62, height: 34, left: 216, top: 41, shift: { small: 14, wide: -12 } as Partial<Record<RoomName, number>> };
const ROOM = { width: 1088, height: 128 };

/** Never the chart shown last time. Private windows have no storage, so they get any. */
function nextChart() {
  let last = -1;
  try { last = Number(localStorage.getItem('chart') ?? -1); } catch {}
  const others = Array.from({ length: CHARTS }, (_, i) => i).filter((i) => i !== last);
  const next = others[Math.floor(Math.random() * others.length)];
  try { localStorage.setItem('chart', String(next)); } catch {}
  return next;
}

export type Backdrop = ReturnType<typeof makeBackdrop>;

/** Puts the room's pictures before `moving`, the canvas with the cats, and shows the ones for `first`. */
export function makeBackdrop(moving: HTMLCanvasElement, first: Phase, chosenChart: string | null) {
  const screens = Object.assign(new Image(), { src: TV_URL });
  const shownFirst = shownAt(first);
  let chart = chosenChart === null ? nextChart() : Number(chosenChart);

  // Each is a canvas, so the browser scales it exactly like the one with the cats.
  function makePicture(lighting: Lighting, row: number) {
    const canvas = Object.assign(document.createElement('canvas'), { ...ROOM, className: 'room' });
    if (lighting === 'dark') canvas.id = 'dark';
    // The image for each window size. The rest load once the page has, so crossing a breakpoint never waits.
    const images: Partial<Record<RoomName, HTMLImageElement>> = {};
    const load = (room: RoomName) => images[room] ??= Object.assign(new Image(), {
      onload: paint,
      fetchPriority: room === roomNow() && shownFirst.some((time) => time === lighting) ? 'high' : 'low',
      src: roomUrl(room, lighting),
    });
    function paint() {
      const room = roomNow(), image = load(room);
      if (!image.naturalWidth) return;
      const context = canvas.getContext('2d')!;
      context.clearRect(0, 0, ROOM.width, ROOM.height);
      context.drawImage(image, 0, 0, ROOM.width, ROOM.height);
      if (!screens.naturalWidth) return;
      const left = TV.left + (TV.shift[room] ?? 0);
      context.drawImage(screens, chart * TV.width, row * TV.height, TV.width, TV.height, left, TV.top, TV.width, TV.height);
    }
    const ready = () => Promise.all([load(roomNow()).decode(), screens.decode().catch(() => {})]).then(paint, () => {});
    screens.addEventListener('load', paint);
    moving.before(canvas);
    return { lighting, canvas, load, paint, ready };
  }
  const pictures = LIGHTINGS.map(makePicture);

  function show({ from, to, mix }: Phase) {
    for (const { lighting, canvas } of pictures) {
      // The dark room is shown by the lamp, not the time of day.
      if (lighting === 'dark') continue;
      canvas.style.zIndex = lighting === to && to !== from ? '1' : '0';
      canvas.style.opacity = String(lighting === from ? 1 : lighting === to ? mix : 0);
    }
  }
  const repaint = () => { for (const picture of pictures) picture.paint(); };

  show(first);
  for (const picture of pictures) if (shownFirst.some((time) => time === picture.lighting)) picture.load(roomNow());
  addEventListener('load', () => {
    for (const room of [roomNow(), ...ROOM_NAMES]) for (const picture of pictures) picture.load(room);
  });

  return {
    show,
    repaint,
    get chart() { return chart; },
    setChart(number: number) { chart = number; repaint(); },
    /** Settles once every picture on show has been drawn. */
    ready: () => Promise.all(pictures.filter(({ canvas }) => Number(canvas.style.opacity) > 0).map(({ ready }) => ready())),
  };
}
