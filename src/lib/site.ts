import { getCollection, type CollectionEntry } from 'astro:content';
import type { CATEGORIES } from '../content.config';

export type Category = (typeof CATEGORIES)[number];
export type Article = CollectionEntry<'articles'>;

export const SITE_NAME = 'Daily Discover';
export const SITE_URL = 'https://dailydiscover.xyz';
export const PAGE_SIZE = 12;

export const CATEGORY_META: Record<Category, { label: string; description: string; color: string }> = {
  news: { label: 'News', description: 'Breaking stories, trending headlines and timely updates from around the world.', color: '#C41E3A' },
  'amazing-facts': { label: 'Amazing Facts', description: 'Surprising, verified facts about the world, nature and everyday life.', color: '#B8860B' },
  'technology-ai': { label: 'Technology & AI', description: 'Clear explainers on AI, gadgets and the software shaping daily life.', color: '#1F5FBF' },
  lifestyle: { label: 'Lifestyle', description: 'Ideas for living well: habits, style, wellbeing and culture.', color: '#A23B72' },
  travel: { label: 'Travel', description: 'Destinations, hidden gems and practical guides for curious travellers.', color: '#0E7C7B' },
  food: { label: 'Food', description: 'Recipes, food science and the stories behind what we eat.', color: '#C8381F' },
  science: { label: 'Science', description: 'Discoveries and ideas from physics to biology, explained plainly.', color: '#5B3FA8' },
  automotive: { label: 'Automotive', description: 'Cars, EVs and the technology that moves us.', color: '#3D4752' },
  'home-diy': { label: 'Home & DIY', description: 'Practical projects and smart ideas for a better home.', color: '#8A5A12' },
  psychology: { label: 'Psychology', description: 'How the mind works, and what it means for everyday decisions.', color: '#7A3E9D' },
  entertainment: { label: 'Entertainment', description: 'Film, TV, music and pop culture worth your time.', color: '#B3341F' },
};

export const slugOf = (a: Article) => a.id.split('/').pop()!;
export const urlOf = (a: Article) => `/${a.data.category}/${slugOf(a)}/`;
export const readingTime = (a: Article) => Math.max(1, Math.round((a.body ?? '').split(/\s+/).length / 220));
export const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export async function getArticles(): Promise<Article[]> {
  const now = new Date();
  return (await getCollection('articles', (a) => !a.data.draft && a.data.publishDate <= now))
    .sort((a, b) => +b.data.publishDate - +a.data.publishDate);
}
export async function getAuthor(id: string) {
  const all = await getCollection('authors');
  return all.find((a) => a.id === id);
}
