import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@kit': new URL('./src/kit', import.meta.url).pathname,
      '@lib': new URL('./src/lib', import.meta.url).pathname,
      '@figures': new URL('./src/figures', import.meta.url).pathname,
    },
  },
  test: {
    include: ['src/lib/**/*.test.ts'],
    environment: 'node',
  },
});
