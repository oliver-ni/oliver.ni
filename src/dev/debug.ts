// The Debug panel, in `npm run dev` only. It shows the scene's own values and calls the scene's own operations.
import type { MaticState } from '../scene/matic/state.ts';
import type { Cats } from '../scene/stage.ts';
import type { Cat } from '../scene/cat/cat.ts';
import './debug.css';
import { params, sunNow } from '../page/daylight.ts';
import type { Backdrop } from '../page/backdrop.ts';

// In the order they're in scripts/charts.ts.
const CHARTS = ['Deca Dance S18', 'Pneumono S16', 'Euphorianic S16', 'Beethoven S17', 'DUEL D14', 'Amor Fati S15'];
const NAMES = ['Stack', 'Heap'];

type Debugged = { cats: Cats; backdrop: Backdrop; relight: () => void };

const button = (textContent: string, onclick: () => void) =>
  Object.assign(document.createElement('button'), { type: 'button', textContent, onclick });
const press = (buttons: HTMLElement[], chosen: number) =>
  buttons.forEach((each, i) => each.setAttribute('aria-pressed', String(i === chosen)));

/** One value as the model has it: its kind, then its other fields, with a value inside it written the same way. */
function written(value: object): string {
  const fields = Object.entries(value).flatMap(([key, field]) => {
    if (key === 'kind' || field === null || field === undefined || typeof field === 'function') return [];
    if (typeof field === 'number') return [`${key} ${Math.round(field * 10) / 10}`];
    if (Array.isArray(field)) return typeof field[0] === 'number' ? [`${key} ${field.map(Math.round).join(' ')}`] : [];
    if (typeof field === 'object') return 'kind' in field ? [`${key} (${written(field)})`] : [];
    return [`${key} ${field}`];
  });
  const kind = 'kind' in value ? [String(value.kind)] : [];
  return [...kind, ...fields].join(', ');
}

/** A cat as the model has her: her body, then what she's doing alone or what's between her and the other cat. */
function maticWritten(matic: MaticState, names: Map<Cat, string>) {
  if (matic.kind === 'docked') return 'docked';
  const where = `x ${Math.round(matic.x)}, y ${Math.round(matic.y)}, facing ${matic.facing}${matic.turning ? ', turning' : ''}`;
  return matic.kind === 'carrying' ? `carrying ${names.get(matic.rider)} (${where})` : `cleaning (${where})`;
}

function catWritten(cat: Cat, names: Map<Cat, string>) {
  const { body } = cat;
  const where = body.kind === 'carried' ? `carried by (${written(body.by)})`
    : `onHerOwn, place (${written(body.place)})${body.petting ? ', petting' : ''}`;
  const { together } = cat.pair;
  const role = together && Object.entries(together).find(([, who]) => who === cat)?.[0];
  const doing = body.kind === 'carried' ? ''
    : together && role ? `\n  together: ${together.kind}, ${role}`
    : `\n  alone: ${cat.act.doing || (cat.act.plan ? 'an unnamed act' : 'nothing')}${cat.act.reserved.length ? `, reserved ${cat.act.reserved.join(' ')}` : ''}`;
  return `${names.get(cat)}: ${where}${doing}`;
}

export function startDebug({ cats, backdrop, relight }: Debugged) {
  const panel = document.createElement('details');
  panel.id = 'debug';
  panel.open = innerWidth >= 900;
  panel.innerHTML = '<summary>Debug</summary>';
  const fieldset = (label: string, className: string) => {
    const group = Object.assign(document.createElement('fieldset'), { className });
    group.innerHTML = `<legend>${label}</legend>`;
    panel.append(group);
    return group;
  };

  let chosen = 0;
  const pickers = NAMES.map((name, i) => button(name, () => {
    chosen = i;
    showActs();
  }));
  fieldset('Cat', 'who').append(...pickers);

  const state = Object.assign(document.createElement('pre'), { className: 'state' });
  panel.append(state);
  // The gadgets' transitions, each with the kinds it starts from.
  const changes: [label: string, from: () => boolean, change: () => void][] = [
    ['monitor → birds', () => !!cats.home.room.desk && cats.roomState.monitor.kind !== 'off', () => cats.playBirds(30)],
    ['monitor → off', () => !!cats.home.room.desk && cats.roomState.monitor.kind !== 'off', () => cats.smackMonitor(20)],
    ['printer → tangled', () => !!cats.home.room.printer && cats.roomState.printer.kind === 'fine', () => cats.tanglePrinter(20)],
    ['lamp → knocked', () => ['follows', 'on'].includes(cats.roomState.lamp.kind), () => cats.knockLamp()],
    ['lamp → on / off', () => true, () => cats.switchLamp()],
    ['octopus → swallowing', () => cats.roomState.octopus.kind === 'resting', () => cats.gulp()],
  ];
  const changeButtons = changes.map(([label, , change]) => button(label, change));
  const showState = () => {
    // A new room has new cats, so their names are looked up each time.
    const names = new Map(cats.cats.map((cat, i) => [cat, NAMES[i]]));
    const { monitor, printer, lamp, octopus, matic } = cats.roomState;
    state.textContent = [
      ...cats.cats.map((cat) => catWritten(cat, names)),
      `monitor: ${written(monitor)}`,
      `printer: ${written(printer)}`,
      `lamp: ${written(lamp)}`,
      `octopus: ${octopus.kind === 'resting' && cats.cats.some((cat) => cat.perch === 'plush') ? 'resting, squashed' : octopus.kind}`,
      `matic: ${maticWritten(matic, names)}`,
    ].join('\n');
    changes.forEach(([, from], i) => { changeButtons[i].disabled = !from(); });
  };

  const actButtons = cats.asks().map(({ name }) => button(name, () => cats.ask(name, chosen)));
  fieldset('Make her', 'acts').append(...actButtons);
  fieldset('Room', 'acts').append(...changeButtons);
  // Rooms without the furniture for something leave it out, and the lamp is only on at night.
  function showActs() {
    press(pickers, chosen);
    cats.asks().forEach(({ name, fits, night, ready, only }, i) => {
      actButtons[i].hidden = !fits;
      // Grayed out for the other cat, so the buttons stay put when switching.
      actButtons[i].disabled = !ready || (only ?? chosen) !== chosen;
      actButtons[i].textContent = night && !ready ? `${name} (night)` : name;
    });
    showState();
  }
  setInterval(showActs, 250);
  showActs();

  const chartButtons = CHARTS.map((name, i) => button(name, () => {
    backdrop.setChart(i);
    press(chartButtons, backdrop.chart);
  }));
  press(chartButtons, backdrop.chart);
  fieldset('Chart', 'charts').append(...chartButtons);

  const time = document.createElement('div');
  time.innerHTML = '<label for="hour">Time</label><input id="hour" type="range" min="0" max="23.95" step="0.05">'
    + '<output for="hour"></output><button type="button" id="now">Now</button>';
  const slider = time.querySelector('input')!, clock = time.querySelector('output')!;
  const showTime = () => {
    const { hour } = sunNow();
    slider.value = String(hour);
    clock.value = new Date(2000, 0, 1, 0, Math.round(hour * 60)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    slider.setAttribute('aria-valuetext', clock.value);
  };
  // The hour is kept where `?hour=` is read from, so the whole page sees it.
  const setHour = (hour: string | null) => {
    if (hour === null) params.delete('hour');
    else params.set('hour', hour);
    relight();
    showTime();
  };
  slider.oninput = () => setHour(slider.value);
  time.querySelector('button')!.onclick = () => setHour(null);
  setInterval(showTime, 60_000);
  showTime();
  panel.append(time);

  const browse = Object.assign(document.createElement('a'), { href: '/frames/', textContent: 'Browse every animation' });
  browse.style.cssText = 'display: block; margin-top: 10px; color: inherit; text-decoration: underline';
  panel.append(browse);
  document.body.append(panel);
}
