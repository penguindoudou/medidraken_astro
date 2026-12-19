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

// Town page copy: src/content/local/<service>/<town>.md (id "akupunktur/gnesta"); the body is the local intro.
const local = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/local' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(170),
    h1: z.string(),
    heroSubtitle: z.string(),
    heroText: z.string(),
    introHeading: z.string(),
    /** Third reassurance point in the hero, e.g. the parking. */
    trustPoint: z.string().optional(),
    /** One line under the address on the hero's clinic card. */
    clinicNote: z.string().optional(),
    faq: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  }),
});

export const collections = { artiklar, local };
