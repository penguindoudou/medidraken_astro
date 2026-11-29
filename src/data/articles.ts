import { getCollection } from 'astro:content';

/**
 * Articles that count as published: drafts are left out of the production
 * build but still show in dev. Used by the article pages and the footer menu,
 * which hides "Artiklar" while nothing is published.
 */
export function getPublishedArticles() {
  return getCollection('artiklar', ({ data }) => (import.meta.env.PROD ? !data.draft : true));
}
