import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';
import { sharedPublicAssets } from '@repo/shared/vite/shared-public-assets.mjs';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname),
    },
  },
  plugins: [
    sharedPublicAssets(),
    tailwindcss(),
    tanstackStart({ srcDirectory: './' }),
    nitro({ serverEntry: false }),
    viteReact(),
  ],
});
