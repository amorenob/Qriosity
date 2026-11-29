/* ============================================================
   Content collections — Qriosity books & chapters (design §5.4).
   Legacy per-pillar collections remain temporarily during Step 2–3
   until old pillar landing pages are removed in Step 4.
   ============================================================ */
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const bookSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  shelf: z.enum(['vision', 'engineering', 'chess']),
  accent: z.string(),
  cover: z.string().optional(),
  promise: z.string(),
  maintainer: z.string().default('owner'),
  status: z.enum(['planned', 'building', 'published']).default('planned'),
  parts: z.array(z.object({ n: z.number(), title: z.string() })).default([]),
  sources: z.array(z.string()).default([]),
});

const chapterSchema = z.object({
  title: z.string(),
  part: z.number(),
  order: z.number(),
  summary: z.string(),
  readingTime: z.string().optional(),
  depths: z.array(z.enum(['intuition', 'mechanics', 'deep'])).default(['intuition']),
  status: z.enum(['planned', 'draft', 'review', 'published']).default('planned'),
  figures: z.array(z.string()).default([]),
  sources: z.array(z.string()).default([]),
  verified: z.boolean().default(false),
});

// Legacy schema kept until Step 4 deletes old pillar pages
const legacyArticleSchema = z.object({
  title: z.string(),
  pillar: z.string(),
  summary: z.string(),
  updated: z.string().optional(),
  readingTime: z.string().optional(),
  verified: z.boolean().default(false),
  draft: z.boolean().default(false),
  depths: z.array(z.enum(['intuition', 'mechanics', 'deep'])).default(['intuition']),
  interactive: z.boolean().default(false),
  order: z.number().default(99),
});

const legacyPillar = (dir: string) =>
  defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: `./src/content/${dir}` }),
    schema: legacyArticleSchema,
  });

export const collections = {
  books: defineCollection({
    loader: glob({ pattern: '*/book.yaml', base: './src/content/books' }),
    schema: bookSchema,
  }),
  chapters: defineCollection({
    loader: glob({ pattern: '*/chapters/*.mdx', base: './src/content/books' }),
    schema: chapterSchema,
  }),
  // Temporary legacy collections (removed in Step 4)
  foundations: legacyPillar('foundations'),
  'deep-learning': legacyPillar('deep-learning'),
  architectures: legacyPillar('architectures'),
  tasks: legacyPillar('tasks'),
  deploy: legacyPillar('deploy'),
  hardware: legacyPillar('hardware'),
};
