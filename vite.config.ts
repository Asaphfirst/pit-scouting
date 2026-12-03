import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The app lives at https://asaphfirst.github.io/pit-scouting/
export default defineConfig({
  base: '/pit-scouting/',
  plugins: [
    react(),
    VitePWA({
      // The form is saved as a draft on the phone, so an update can reload safely.
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        clientsClaim: true,
        skipWaiting: true,
      },
      manifest: {
        name: 'Pit scouting',
        short_name: 'Pit scouting',
        description: 'Pit scouting for FTC. Saves on the phone and sends to the Sheet.',
        theme_color: '#002F67',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/pit-scouting/',
        scope: '/pit-scouting/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
