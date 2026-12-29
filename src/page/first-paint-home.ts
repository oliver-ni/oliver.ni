// Runs in the homepage's head, before anything is drawn: the right time of day, and an early start on the room.
import { colorPage, phaseNow } from './daylight.ts';
import { retryPage } from './retry.ts';
import { TV_URL, roomNow, roomUrl, shownAt } from './rooms.ts';

retryPage();
const phase = phaseNow();
colorPage(phase);

const density = () => document.documentElement.style.setProperty('--density', String(devicePixelRatio));
density();
addEventListener('resize', density);

// The pictures are fetched now and found already loaded when the page's script asks for them.
for (const src of [...shownAt(phase).map((time) => roomUrl(roomNow(), time)), TV_URL]) {
  Object.assign(new Image(), { fetchPriority: 'high', src });
}
