import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    description: z.string().optional(),
    // Drafts show while writing (`npm run dev`) and are left out of the built site.
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
