import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    {
      // Cloudflare Rocket Loader rewrites script tags on this domain; this attribute opts ours out.
      name: 'skip-rocket-loader',
      transformIndexHtml: { order: 'post', handler: (html) => html.replaceAll('<script type="module"', '<script data-cfasync="false" type="module"') },
    },
  ],
  // The three.js chunk is lazy-loaded after first paint, so its size is expected.
  build: { chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'he/index.html'] } },
})
