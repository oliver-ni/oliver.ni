import { getCollection } from 'astro:content';

/** The posts a visitor can read, newest first. */
export async function posts() {
  const all = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** "January 1, 2027", and the same day for a <time> element. Dates in posts have no time zone, so they're read as UTC. */
export const longDate = (date: Date) => date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
