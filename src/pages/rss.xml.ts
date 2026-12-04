import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = 'https://dailydiscover.xyz';
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const GET: APIRoute = async () => {
  const articles = (await getCollection('articles', ({ data }) => !data.draft))
    .filter((a) => a.data.publishDate.getTime() <= Date.now())
    .sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime())
    .slice(0, 50);
  const items = articles
    .map((a) => {
      const url = `${SITE}/${a.data.category}/${a.id.split('/').pop()}/`;
      return `<item><title>${esc(a.data.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${a.data.publishDate.toUTCString()}</pubDate><category>${esc(a.data.category)}</category><description>${esc(a.data.description)}</description></item>`;
    })
    .join('');
  const last = articles[0]?.data.publishDate.toUTCString() ?? new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Daily Discover</title><link>${SITE}/</link><description>Facts, tech, travel, food, science and more, every day.</description><language>en</language><lastBuildDate>${last}</lastBuildDate><atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
