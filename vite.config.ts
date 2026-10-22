import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Local dev: browser hits /api → Vite proxies to this host (no CORS)
  const proxyTarget =
    env.VITE_API_PROXY_TARGET?.replace(/\/+$/, '') ||
    'http://188.121.112.17';

  try {
    const logoSrc = path.resolve(__dirname, 'src/assets/images/fitopia_logo_1781635521671.jpg');
    const publicIconsDir = path.resolve(__dirname, 'public/icons');
    if (!fs.existsSync(publicIconsDir)) {
      fs.mkdirSync(publicIconsDir, { recursive: true });
    }
    if (fs.existsSync(logoSrc)) {
      fs.copyFileSync(logoSrc, path.join(publicIconsDir, 'icon-512.png'));
      fs.copyFileSync(logoSrc, path.join(publicIconsDir, 'icon-192.png'));
    }
  } catch (err) {
    console.warn('PWA asset pre-sync warning:', err);
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        devOptions: {
          enabled: false,
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        },
        manifest: {
          name: 'FITOPIA',
          short_name: 'FITOPIA',
          description: 'FITOPIA - پلتفرم ورزشی هوشمند',
          start_url: '/home',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#07070A',
          theme_color: '#FF6A00',
          lang: 'fa-IR',
          dir: 'rtl',
          icons: [
            { src: 'icons/icon.svg', sizes: '192x192 512x512', type: 'image/svg+xml', purpose: 'any' },
            { src: 'icons/maskable-icon.svg', sizes: '192x192 512x512', type: 'image/svg+xml', purpose: 'maskable' },
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
