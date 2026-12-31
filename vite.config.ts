import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const PWA_MANIFEST = {
  id: '/',
  name: 'Poupée Fitness - 法式复古洋娃娃健身工坊',
  short_name: 'PoupéeFit',
  description: '法式复古洋娃娃风格个人健身PWA应用与智能训练分析',
  theme_color: '#EA9CAF',
  background_color: '#F3EEF1',
  display: 'standalone' as const,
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
};

function devPwaShimPlugin(): Plugin {
  return {
    name: 'dev-pwa-shim',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        if (pathname === '/@vite-plugin-pwa/pwa-entry-point-loaded') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end('export default function registerDevSW() {}\n');
          return;
        }
        if (pathname === '/dev-sw.js' || pathname === '/sw.js') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(
            "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', (event) => event.waitUntil(self.registration.unregister()));\n",
          );
          return;
        }
        if (pathname === '/registerSW.js') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end('');
          return;
        }
        if (pathname === '/manifest.webmanifest') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.end(JSON.stringify(PWA_MANIFEST));
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({command}) => {
  const enableHmr = process.env.ENABLE_HMR === 'true';
  return {
    plugins: [
      react(),
      tailwindcss(),
      devPwaShimPlugin(),
      VitePWA({
        disable: command === 'serve',
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg'],
        manifest: PWA_MANIFEST,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          globIgnores: [
            '**/assets/aistudio/**',
            '**/assets/cards/**',
            '**/assets/tarot/timer_*.png',
            '**/assets/tarot/stamp_1.webp',
            '**/assets/tarot/stamp_3.webp',
            '**/assets/tarot/stamp_4.webp',
            '**/assets/tarot/stamp_5.webp',
            '**/assets/tarot/stamp_6.webp',
            '**/assets/tarot/stamp_7.webp',
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return;
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-recharts';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
    server: {
      allowedHosts: true as const,
      hmr: enableHmr,
      ws: enableHmr ? undefined : false,
      watch: enableHmr ? {} : null,
    },
  };
});
