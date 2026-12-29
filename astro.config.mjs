import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Pages for working on the site, which the built site doesn't have.
const devPages = {
  name: 'dev-pages',
  hooks: {
    'astro:config:setup'({ command, injectRoute }) {
      if (command === 'dev') injectRoute({ pattern: '/frames', entrypoint: './src/dev/frames.astro' });
    },
  },
};

export default defineConfig({
  site: 'https://oliver.ni',
  // Every page is a folder with an index.html, so the addresses are the same as before.
  trailingSlash: 'always',
  // Styles go in the page, so the first paint needs nothing else.
  build: { inlineStylesheets: 'always' },
  // Left as written: squeezing the HTML drops the spaces before the logos in the intro.
  compressHTML: false,
  devToolbar: { enabled: false },
  integrations: [devPages],
  vite: { plugins: [tailwindcss()] },
});
