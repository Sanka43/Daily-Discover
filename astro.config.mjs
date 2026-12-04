import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeAdSlots from './src/lib/rehype-ad-slots.mjs';

export default defineConfig({
  site: 'https://dailydiscover.xyz',
  trailingSlash: 'always',
  build: { format: 'directory' },
  markdown: { rehypePlugins: [rehypeAdSlots] },
  integrations: [sitemap({ filter: (p) => !p.includes('/search/') && !p.includes('/admin/') })],
});
