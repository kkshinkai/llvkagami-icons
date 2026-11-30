import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  trailingSlash: 'always',
  integrations: [react()],
  devToolbar: {
    enabled: false,
  },
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
});
