import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'manifest-st-joseph-esp.json',
          'manifest-st-joseph-led.json',
          'manifest-st-joseph-code.json',
          'manifest-st-joseph-cnc.json',
          'manifest-st-joseph-2d.json',
          'st-joseph-esp-192.png',
          'st-joseph-esp-512.png',
          'st-joseph-esp-maskable-512.png',
          'st-joseph-esp-apple.png',
          'st-joseph-led-192.png',
          'st-joseph-led-512.png',
          'st-joseph-led-maskable-512.png',
          'st-joseph-led-apple.png',
          'st-joseph-code-192.png',
          'st-joseph-code-512.png',
          'st-joseph-code-maskable-512.png',
          'st-joseph-code-apple.png',
          'st-joseph-cnc-192.png',
          'st-joseph-cnc-512.png',
          'st-joseph-cnc-maskable-512.png',
          'st-joseph-cnc-apple.png',
          'st-joseph-2d-192.png',
          'st-joseph-2d-512.png',
          'st-joseph-2d-maskable-512.png',
          'st-joseph-2d-apple.png',
          'st-joseph-photo.png',
          'assets/aistudio/default-app.cpp__2__46a3ae68.txt',
        ],
        manifest: {
          id: '/',
          name: 'Aaron Joseph Electronics',
          short_name: 'Aaron Joseph Electronics',
          description:
            'Aaron Joseph Electronics — USB, BLE & Wi-Fi Serial Hubs, electronics calculators, part finders, live Weather Station & News, example codes, and standalone apps St. Joseph ESP, St. Joseph LED & St. Joseph Code.',
          theme_color: '#FFFFFF',
          background_color: '#FFFFFF',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,txt}'],
          globIgnores: ['assets/aistudio/**/*'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallbackDenylist: [/^\/api\//, /^\/manifest-/, /^\/st-joseph-(esp|led|code|cnc|2d)/, /^\/robots\.txt$/, /^\/sitemap\.xml$/],
          runtimeCaching: [
            {
              urlPattern: /^https?:\/\/[^/]+\/st-joseph-(esp|led|code|cnc|2d)\/?(\?.*)?$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'st-joseph-standalone-pages',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 8,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/(thumb|upload)\.wikimedia\.org\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'hardware-photos-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
