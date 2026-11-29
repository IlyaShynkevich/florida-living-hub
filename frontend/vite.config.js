import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Opens the connection to the backend while the page is still loading, so the
// first API call skips the DNS + TLS handshake (about 100-300 ms on phones).
function preconnectApi(apiOrigin) {
  return {
    name: 'preconnect-api',
    transformIndexHtml() {
      if (!apiOrigin) return []
      return [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: apiOrigin, crossorigin: '' },
          injectTo: 'head',
        },
      ]
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), preconnectApi(env.VITE_API_BASE_URL)],
    build: {
      rollupOptions: {
        output: {
          // React and the router change rarely: keep them in their own file so
          // returning visitors reuse it from cache after a site update.
          manualChunks(id) {
            if (
              /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)
            ) {
              return 'vendor'
            }
          },
        },
      },
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
    // Component tests (Vitest + Testing Library). Run with: npm test
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}'],
      css: { modules: { classNameStrategy: 'non-scoped' } },
      restoreMocks: true,
      // Tests answer this URL with a fake snapshot (see src/test/utils.jsx).
      env: { VITE_SNAPSHOT_URL: '/test-snapshot/beaches-api.json' },
    },
  }
})
