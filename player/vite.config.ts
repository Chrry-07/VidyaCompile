import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg'],
      manifest: {
        name: 'VidyaCompile — Offline Inclusive Learning',
        short_name: 'VidyaCompile',
        description:
          'Offline-first learning compiler & player for any subject in Hindi, Hinglish, and English.',
        theme_color: '#272C42',
        background_color: '#F9F6F0',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        lang: 'hi',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        globIgnores: ['samples/**'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ request }) =>
              request.destination === 'font' ||
              request.destination === 'style' ||
              request.destination === 'script',
            handler: 'CacheFirst',
            options: {
              cacheName: 'vidyacompile-static-v2',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
