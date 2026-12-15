import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PDT Study',
        short_name: 'PDT Study',
        description: 'Study Smarter. Understand Better. Achieve More.',
        theme_color: '#09090B',
        background_color: '#09090B',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: '/pdt-study.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pdt-study.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
});