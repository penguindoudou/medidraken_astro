import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const artiklar = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/artiklar' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().default('Medidraken'),
    tags: z.array(z.string()).default([]),
    heroImage: z.string().optional(),
    focusKeywords: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// Unique local copy for town pages: src/content/local/<service>/<town>.md (id "akupunktur/gnesta").
// Frontmatter holds the SEO fields and FAQ; the markdown body is the local intro text.
const local = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/local' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(170),
    h1: z.string(),
    heroSubtitle: z.string(),
    heroText: z.string(),
    introHeading: z.string(),
    faq: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  }),
});

export const collections = { artiklar, local };
