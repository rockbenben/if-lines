import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import sharp from 'sharp';
import { configuredExperienceApi } from './server/similar-experiences/api.mjs';
import { artworkSizes, artworkWidth, compactArtworkWidth, resizedArtworkQuality, resizedArtworkSuffix, resizedArtworkUrl, thumbnailWidth } from './src/artworkSources.ts';
import { featuredOpeningCandidates } from './src/directory.ts';
import { getSceneArtwork } from './src/sceneVisuals.ts';

export default defineConfig({
  base: './',
  build: {
    license: { fileName: 'THIRD-PARTY-NOTICES.txt' },
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: {
      output: [
        // The same HTML launches this classic bundle only from file://.
        { format: 'iife', entryFileNames: 'assets/offline-[hash:16].js', assetFileNames },
        { format: 'es', entryFileNames: 'assets/[name]-[hash:16].js', chunkFileNames: 'assets/[name]-[hash:16].js', assetFileNames },
      ],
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
      name: 'static-entry',
      apply: 'build',
      generateBundle: {
        order: 'post',
        async handler(options, bundle) {
          const entry = bundle['index.html'];
          if (entry?.type !== 'asset' || typeof entry.source !== 'string') return;
          const app = Object.values(bundle).find(chunk => chunk.type === 'chunk' && chunk.isEntry);
          if (!app || app.type !== 'chunk') return;
          if (options.format === 'iife') {
            offlineEntry = app.fileName;
            delete bundle['index.html'];
            return;
          }
          if (!offlineEntry) throw new Error('Missing classic script for the offline entry.');

          const sceneImages = Object.values(bundle).filter(asset => asset.type === 'asset')
            .filter(asset => asset.fileName.startsWith('scenes/') && asset.fileName.endsWith('.webp'));
          for (let start = 0; start < sceneImages.length; start += 8) {
            await Promise.all(sceneImages.slice(start, start + 8).map(async asset => {
              const original = Buffer.from(asset.source);
              for (const width of [compactArtworkWidth, thumbnailWidth]) {
                const source = await sharp(original).resize({ width }).webp({ quality: resizedArtworkQuality }).toBuffer();
                this.emitFile({ type: 'asset', fileName: resizedArtworkUrl(asset.fileName, width), source });
              }
            }));
          }
          const images = new Map(sceneImages.flatMap(asset =>
            asset.originalFileNames.map(name => [name, asset.fileName] as const)));
          // Keep the build-time image URLs in the same order as the directory's candidates.
          const covers = featuredOpeningCandidates.map(({ id }) => {
            const artwork = getSceneArtwork(id);
            const file = artwork && images.get(`src/assets/scenes/${artwork.file}.webp`);
            return file?.slice('scenes/'.length, -'.webp'.length);
          });
          const bootstrap = this.emitFile({
            type: 'asset',
            name: 'startup.js',
            source: `(() => {
  if (new URLSearchParams(location.search).get('view') !== 'story') {
    const covers = ${JSON.stringify(covers)};
    const index = Math.floor(Math.random() * covers.length);
    document.documentElement.dataset.directoryOpening = String(index);
    const link = document.createElement('link');
    if (covers[index] && 'imageSrcset' in link) {
      const cover = './scenes/' + covers[index];
      link.rel = 'preload';
      link.as = 'image';
      link.type = 'image/webp';
      link.setAttribute('fetchpriority', 'high');
      link.imageSizes = ${JSON.stringify(artworkSizes)};
      link.imageSrcset = cover + '${resizedArtworkSuffix(compactArtworkWidth)} ${compactArtworkWidth}w, ' + cover + '.webp ${artworkWidth}w';
      document.head.append(link);
    }
  }
  const script = document.createElement('script');
  const offline = location.protocol === 'file:';
  if (!offline) script.type = 'module';
  script.src = offline ? './${offlineEntry}' : './${app.fileName}';
  document.head.append(script);
})();`,
          });
          entry.source = entry.source
            .replace(/<script type="module" crossorigin src="[^"]+"><\/script>/, `<script src="./${this.getFileName(bootstrap)}"></script>`)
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

let offlineEntry: string | undefined;

function assetFileNames(asset: { originalFileNames: string[] }) {
  return asset.originalFileNames.some(name => name.startsWith('src/assets/scenes/'))
    ? 'scenes/[name]-[hash:16][extname]'
    : 'assets/[name]-[hash:16][extname]';
}
