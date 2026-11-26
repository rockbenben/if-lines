import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { experienceApi } from './server/experience-api.mjs';

export default defineConfig({
  base: './',
  build: {
    license: { fileName: 'THIRD-PARTY-NOTICES.txt' },
  },
  plugins: [
    vue(),
    viteSingleFile(),
    {
      name: 'similar-experiences-api',
      configureServer(server) {
        server.middlewares.use(experienceApi());
      },
      configurePreviewServer(server) {
        server.middlewares.use(experienceApi());
      },
    },
  ],
  server: {
    fs: {
      // Preserve Vite's defaults and block this repository's local-only files.
      deny: [
        '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**',
        '.zhihu-access-secret', '历史设计与资料.md',
      ],
    },
  },
});
