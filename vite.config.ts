import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { appPalette } from './src/theme/palette.ts'
import { copy } from './src/copy/en.ts'

const packageJson = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('./package.json', import.meta.url)),
    'utf8',
  ),
) as { version: string }

export default defineConfig({
  base: process.env.VITE_BASE ?? '/onter-tap/',
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  build: {
    sourcemap: false,
  },
  plugins: [
    {
      name: 'onter-tap-theme-tokens',
      transformIndexHtml(html) {
        return html
          .replaceAll('__APP_SURFACE_COLOR__', appPalette.surface)
          .replaceAll('__APP_MODERN_COLOR__', appPalette.modernOklch)
          .replaceAll('__APP_TITLE__', copy.appTitle)
          .replaceAll('__NOSCRIPT_MESSAGE__', copy.noscriptMessage)
          .replaceAll('__BROWSER_UPDATE_MESSAGE__', copy.browserUpdateMessage)
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        navigateFallback: 'index.html',
      },
      includeAssets: ['onter-tap-favicon.png'],
      manifest: {
        name: 'Onter Tap',
        short_name: 'Onter Tap',
        description: 'Tap. Learn. Repeat.',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        theme_color: appPalette.surface,
        background_color: appPalette.surface,
        icons: [
          {
            src: './icons/onter-tap-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: './icons/onter-tap-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: './icons/onter-tap-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
    ...(process.env.ANALYZE === '1'
      ? [
          visualizer({
            filename: 'bundle-analysis.html',
            open: false,
            gzipSize: true,
            brotliSize: true,
          }),
        ]
      : []),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['@testing-library/jest-dom/vitest', './src/test/setup.ts'],
    exclude: ['tests/e2e/**', 'playwright-report/**', 'node_modules/**', 'dist/**'],
    pool: 'vmThreads',
    maxWorkers: 2,
    coverage: {
      provider: 'v8',
      include: ['src/engine/**/*.ts'],
      reporter: ['text', 'html', 'json', 'lcov'],
      thresholds: {
        lines: 95,
        statements: 90,
      },
    },
  },
})
