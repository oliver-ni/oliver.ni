// Which room a window gets, and where its pictures are.
import type { RoomName } from '../scene/room/light.ts';
import type { Phase, TimeOfDay } from './daylight.ts';

export type { RoomName };
/** A picture of the room: the four times of day, and with the lamp off at night. */
export type Lighting = TimeOfDay | 'dark';
export const LIGHTINGS: Lighting[] = ['morning', 'day', 'sunset', 'night', 'dark'];

// The first that matches. Anything else gets the full room.
const ROOM_AT: [RoomName, string][] = [
  ['small', '(max-width: 639px)'],
  ['snug', '(max-width: 849px)'],
  ['cosy', '(max-width: 1099px)'],
  ['wide', '(min-width: 1100px) and (min-aspect-ratio: 3 / 2)'],
];
export const ROOM_NAMES: RoomName[] = [...ROOM_AT.map(([name]) => name), 'full'];
export const roomSizes = ROOM_AT.map(([name, media]) => [name, matchMedia(media)] as const);
export const roomNow = (): RoomName => roomSizes.find(([, { matches }]) => matches)?.[0] ?? 'full';

export const roomUrl = (room: RoomName, lighting: Lighting) => `/home/rooms/${room}/${lighting}.webp`;
/** A sheet of the TV's screens: a column for each chart and a row for each lighting. */
export const TV_URL = '/home/tv.webp';

/** The one or two pictures a time of day shows. */
export const shownAt = ({ from, to, mix }: Phase): TimeOfDay[] => [from, ...(mix > 0 ? [to] : [])];
