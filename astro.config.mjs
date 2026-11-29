// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// https://astro.build/config
export default defineConfig({
  redirects: {
    // Legacy Foundations pillar -> Seeing in Numbers (image-processing)
    '/foundations': '/image-processing/',
    '/foundations/digital-images': '/image-processing/digital-images',
    '/foundations/image-formation': '/image-processing/image-formation',
    '/foundations/sampling-and-resampling': '/image-processing/sampling-and-resampling',
    '/foundations/point-operations': '/image-processing/point-operations',
    '/foundations/convolution-and-correlation': '/image-processing/convolution-and-correlation',
    '/foundations/morphological-filtering': '/image-processing/morphological-filtering',
    '/foundations/frequency-domain': '/image-processing/frequency-domain',
    '/foundations/edges-lines-corners': '/image-processing/edges-lines-corners',
    '/foundations/classic-features-matching': '/image-processing/classic-features-matching',
    '/foundations/math-toolkit': '/image-processing/math-toolkit',

    // Legacy Deep Learning pillar -> Machines That Learn to See (deep-learning-vision)
    '/deep-learning': '/deep-learning-vision/',
    '/deep-learning/neurons-to-networks': '/deep-learning-vision/neurons-to-networks',
    '/deep-learning/activation-functions': '/deep-learning-vision/activation-functions',
    '/deep-learning/conv-building-blocks': '/deep-learning-vision/conv-building-blocks',
    '/deep-learning/backpropagation': '/deep-learning-vision/backpropagation',
    '/deep-learning/optimization-and-training': '/deep-learning-vision/optimization-and-training',
    '/deep-learning/loss-functions': '/deep-learning-vision/loss-functions',
    '/deep-learning/normalization': '/deep-learning-vision/normalization',
    '/deep-learning/regularization': '/deep-learning-vision/regularization',
    '/deep-learning/data-augmentation': '/deep-learning-vision/data-augmentation',
    '/deep-learning/training-dynamics-transfer': '/deep-learning-vision/training-dynamics-transfer',

    // Other legacy pillar landings & layout showcases
    '/architectures': '/deep-learning-vision/',
    '/tasks': '/vision-practice/',
    '/deploy': '/vision-practice/',
    '/hardware': '/vision-practice/',
    '/layouts-index': '/',
    '/layouts-showcase': '/',
  },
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
