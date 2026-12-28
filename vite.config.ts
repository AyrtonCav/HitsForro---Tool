import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['brand/logo.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Hits Forró Studio',
        short_name: 'Hits Forró',
        description: 'Gera os PNGs de cartão e selo da página Hits Forró.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#f2f3f7',
        theme_color: '#1d4ed8',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: {
    target: 'es2022',
  },
});
