import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * The start address in the manifest is relative, so /t/abc/app.webmanifest gives an app that opens
 * on that token. It is the same file for every token. In production the host does this rewrite.
 */
const rewriteManifest: Connect.NextHandleFunction = (req, _res, next) => {
  req.url = req.url?.replace(/^\/t\/[^/]+(?=\/app\.webmanifest)/, '');
  next();
};
const tokenManifest: Plugin = {
  name: 'token-manifest',
  configureServer: ({ middlewares }) => void middlewares.use(rewriteManifest),
  configurePreviewServer: ({ middlewares }) => void middlewares.use(rewriteManifest),
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    tokenManifest,
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      injectManifest: {
        globPatterns: ['**/*.{html,js,css,svg,woff2}'],
        // Letters that neither English nor Hindi uses. They still load when a name needs them.
        globIgnores: ['**/*-vietnamese-*', '**/*-latin-ext-*'],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    // `ws` also forwards the live connection.
    proxy: { '/api': { target: 'http://localhost:4000', ws: true } },
  },
  // Not the port of `npm run dev`, where the saved app would hide every change you make.
  preview: { port: 4173, strictPort: true },
});
