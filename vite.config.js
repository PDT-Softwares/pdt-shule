import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from '@unplugin-pwa/vite';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PDT Study',
        short_name: 'PDT Study',
        description: 'Study Smarter. Understand Better. Achieve More.',
        theme_color: '#060B16',
        background_color: '#060B16',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: '/logo.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
});
