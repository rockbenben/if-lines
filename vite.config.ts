import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { configuredExperienceApi } from './server/similar-experiences/api.mjs';

export default defineConfig({
  base: './',
  build: {
    license: { fileName: 'THIRD-PARTY-NOTICES.txt' },
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        format: 'iife',
        entryFileNames: 'assets/[name]-[hash:16].js',
        assetFileNames: (asset) => asset.originalFileNames.some((name) => name.startsWith('src/assets/scenes/'))
          ? 'scenes/[name]-[hash:16][extname]'
          : 'assets/[name]-[hash:16][extname]',
      },
    },
  },
  plugins: [
    vue(),
    {
      name: 'static-release-files',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'LICENSE',
          source: readFileSync(new URL('./LICENSE', import.meta.url)),
        });
        this.emitFile({
          type: 'asset',
          fileName: 'social-preview.png',
          source: readFileSync(new URL('./docs/images/social-preview.png', import.meta.url)),
        });
      },
    },
    {
      name: 'offline-entry',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // Allow the external script and stylesheet to load from file://.
          return html
            .replace('<script type="module" crossorigin src=', '<script defer src=')
            .replace('<link rel="stylesheet" crossorigin href=', '<link rel="stylesheet" href=');
        },
      },
    },
    {
      name: 'similar-experiences-api',
      configureServer(server) {
        const api = configuredExperienceApi();
        if (api) server.middlewares.use(api);
      },
      configurePreviewServer(server) {
        const api = configuredExperienceApi();
        if (api) server.middlewares.use(api);
      },
    },
  ],
  server: {
    fs: {
      // Preserve Vite's defaults and block this repository's local-only files.
      deny: [
        '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**',
        '.zhihu-access-secret', '历史设计与资料.md', '**/reference/local/**',
      ],
    },
  },
});
