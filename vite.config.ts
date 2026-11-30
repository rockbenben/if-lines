import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { configuredExperienceApi } from './server/similar-experiences/api.mjs';
import { openingCandidates } from './src/directory.ts';
import { getSceneArtwork } from './src/sceneVisuals.ts';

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
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const entry = bundle['index.html'];
          if (entry?.type !== 'asset' || typeof entry.source !== 'string') return;

          const images = new Map(Object.values(bundle).flatMap(asset => asset.type === 'asset'
            ? asset.originalFileNames.map(name => [name, asset.fileName] as const)
            : []));
          // Keep the build-time image URLs in the same order as the directory's candidates.
          const covers = openingCandidates.map(({ id }) => {
            const artwork = getSceneArtwork(id);
            return artwork ? images.get(`src/assets/scenes/${artwork.file}.webp`) : undefined;
          });
          const bootstrap = this.emitFile({
            type: 'asset',
            name: 'directory-cover.js',
            source: `(() => {
  if (new URLSearchParams(location.search).get('view') === 'story') return;
  const covers = ${JSON.stringify(covers)};
  const index = Math.floor(Math.random() * covers.length);
  document.documentElement.dataset.directoryOpening = String(index);
  if (!covers[index]) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.type = 'image/webp';
  link.setAttribute('fetchpriority', 'high');
  link.href = './' + covers[index];
  document.head.append(link);
})();`,
          });
          entry.source = entry.source.replace('<script defer src=', `<script src="./${this.getFileName(bootstrap)}"></script>\n    <script defer src=`);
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
