// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const env = /** @type {{ process?: { env?: Record<string, string | undefined> } }} */ (
  globalThis
).process?.env ?? {};

// https://astro.build/config
export default defineConfig({
  ...(env.ASTRO_SITE ? { site: env.ASTRO_SITE } : {}),
  ...(env.ASTRO_BASE ? { base: env.ASTRO_BASE } : {}),
  integrations: [
    react(),
    mdx({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  ],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
