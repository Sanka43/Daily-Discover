import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = 'https://dailydiscover.xyz';
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const GET: APIRoute = async () => {
  const now = Date.now();
  const recent = (await getCollection('articles', ({ data }) => !data.draft)).filter((a) => {
    const t = a.data.publishDate.getTime();
    return t <= now && now - t <= 48 * 3600 * 1000;
  });
  const urls = recent
    .map((a) => {
      const url = `${SITE}/${a.data.category}/${a.id.split('/').pop()}/`;
      return `<url><loc>${url}</loc><news:news><news:publication><news:name>Daily Discover</news:name><news:language>en</news:language></news:publication><news:publication_date>${a.data.publishDate.toISOString()}</news:publication_date><news:title>${esc(a.data.title)}</news:title></news:news></url>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
