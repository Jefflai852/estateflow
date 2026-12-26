import { prepareOcr } from './scripts/ocr-assets.js'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { validateModule } from './scripts/validate-module.js'

// 網頁版輸出至 dist 並註冊 PWA。原生版由 Capacitor 打包 dist-native，停用網頁更新機制。
export default defineConfig(({ mode }) => ({
  build: { outDir: mode === 'native' ? 'dist-native' : 'dist' },
  plugins: [
    { name: 'local-ocr-assets', configResolved: prepareOcr },
    { name: 'validate-estateflow-config', buildStart: () => validateModule() },
    vue(),
    tailwindcss(),
    VitePWA({
      disable: mode === 'native',
      registerType: 'prompt',
      workbox: {
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,png,svg,traineddata}'],
        skipWaiting: false,
        clientsClaim: false,
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'EstateFlow 香港地產行政助手',
        short_name: 'EstateFlow',
        lang: 'zh-HK',
        theme_color: '#0f766e',
        background_color: '#f5f8fa',
        display: 'standalone',
        id: '/',
        scope: '/',
        start_url: '/',
        icons: [
          ...[192, 512].map((size) => ({
            src: 'icon-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
          })),
          { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))
