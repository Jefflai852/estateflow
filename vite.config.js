import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { validateModule } from './scripts/validate-module.js'

export default defineConfig({
  plugins: [
    { name: 'validate-estateflow-config', buildStart: validateModule },
    vue(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg}'],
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
        icons: [192, 512].map((size) => ({
          src: 'icon-' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
