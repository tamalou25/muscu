import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/muscu/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'Muscu',
        short_name: 'Muscu',
        description: 'Ton programme de musculation, séance après séance.',
        lang: 'fr',
        start_url: '/muscu/',
        scope: '/muscu/',
        display: 'standalone',
        background_color: '#F4F4F1',
        theme_color: '#F4F4F1',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: '/muscu/index.html' },
    }),
  ],
  test: { include: ['tests/unit/**/*.test.js'], environment: 'node' },
});
