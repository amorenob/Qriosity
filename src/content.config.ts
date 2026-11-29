/* ============================================================
   Content collections — one per pillar (scaffold).
   Establishes the MDX authoring pipeline the design doc calls for
   (cvexps/project/uploads/CV-Knowledgebase-Design.md §3). Articles
   carry layered depth + benchmark-friendly frontmatter; richer
   interactive articles can render via React islands as needed.
   ============================================================ */
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articleSchema = z.object({
  title: z.string(),
  pillar: z.string(),
  summary: z.string(),
  updated: z.string().optional(),
  readingTime: z.string().optional(),
  verified: z.boolean().default(false),
  draft: z.boolean().default(false),
  /** which depth layers exist for progressive disclosure */
  depths: z.array(z.enum(['intuition', 'mechanics', 'deep'])).default(['intuition']),
  interactive: z.boolean().default(false),
  /** ordering within the pillar landing page (lower = earlier) */
  order: z.number().default(99),
});

const pillar = (dir: string) =>
  defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: `./src/content/${dir}` }),
    schema: articleSchema,
  });

export const collections = {
  foundations: pillar('foundations'),
  'deep-learning': pillar('deep-learning'),
  architectures: pillar('architectures'),
  tasks: pillar('tasks'),
  deploy: pillar('deploy'),
  hardware: pillar('hardware'),
};
