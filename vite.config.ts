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
      // as duas logos ficam em cache para o app funcionar offline
      includeAssets: [
        'brand/logo.png',
        'brand/logo-card.png',
        'apple-touch-icon.png',
        'pwa-192.png',
        'pwa-512.png',
      ],
      manifest: {
        name: 'Hits Forró Studio',
        short_name: 'Hits Forró',
        description: 'Gera os PNGs de cartão e selo da página Hits Forró.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#ececed',
        theme_color: '#0095f6',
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
