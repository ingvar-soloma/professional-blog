import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

const RESORT_BUILD_ID = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
const OUT_DIR = fileURLToPath(new URL('../dist-resort', import.meta.url));

function resortPwaBuildStampPlugin(buildId: string, outDir: string): Plugin {
  return {
    name: 'resort-pwa-build-stamp',
    apply: 'build',
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (fs.existsSync(swPath)) {
        const swSource = fs.readFileSync(swPath, 'utf8');
        fs.writeFileSync(
          swPath,
          swSource.replaceAll('__RESORT_BUILD_ID__', buildId),
          'utf8',
        );
      }

      const versionPath = path.join(outDir, 'version.json');
      fs.writeFileSync(
        versionPath,
        JSON.stringify({ buildId }, null, 2) + '\n',
        'utf8',
      );
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  define: {
    __RESORT_BUILD_ID__: JSON.stringify(RESORT_BUILD_ID),
  },
  plugins: [
    vue(),
    tailwindcss(),
    resortPwaBuildStampPlugin(RESORT_BUILD_ID, OUT_DIR),
  ],
  resolve: {
    alias: {
      '@resort': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: OUT_DIR,
    emptyOutDir: true,
  },
  server: {
    port: 5176,
    strictPort: false,
  },
  preview: {
    port: 5176,
  },
});
