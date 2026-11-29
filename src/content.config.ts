/* ============================================================
   Content collections — Qriosity books & chapters (design §5.4).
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

export const collections = {
  books: defineCollection({
    loader: glob({ pattern: '*/book.yaml', base: './src/content/books' }),
    schema: bookSchema,
  }),
  chapters: defineCollection({
    loader: glob({ pattern: '*/chapters/*.mdx', base: './src/content/books' }),
    schema: chapterSchema,
  }),
};
