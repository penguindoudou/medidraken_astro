import { getCollection } from 'astro:content';

export function getPublishedArticles() {
  return getCollection('artiklar', ({ data }) => (import.meta.env.PROD ? !data.draft : true));
}
