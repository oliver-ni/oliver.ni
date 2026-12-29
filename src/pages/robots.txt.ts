import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nDisallow: /resume\nAllow: /\nSitemap: ${new URL('sitemap.xml', site)}\n`);
