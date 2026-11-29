import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import {
  beachPreview,
  pageWithPreview,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  DEFAULT_TITLE,
} from './src/utils/linkPreview.js'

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

// Link previews: the home page gets site-wide preview tags, and every beach
// gets dist/beaches/<id>.html with its own title, description and photo
// (Vercel serves it for /beaches/<id> thanks to cleanUrls in vercel.json).
// Crawlers need absolute image URLs: SITE_URL, else Vercel's production domain.
const beachMeta = JSON.parse(
  fs.readFileSync(new URL('./src/data/shareMeta.json', import.meta.url), 'utf8')
)

function linkPreviews(siteUrl) {
  let outDir = 'dist'
  return {
    name: 'link-previews',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    transformIndexHtml(html) {
      return pageWithPreview(
        html,
        { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, image: DEFAULT_IMAGE, path: '/' },
        siteUrl
      )
    },
    writeBundle() {
      const index = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
      const dir = path.join(outDir, 'beaches')
      fs.mkdirSync(dir, { recursive: true })
      for (const beach of beachMeta) {
        fs.writeFileSync(
          path.join(dir, `${beach.id}.html`),
          pageWithPreview(index, beachPreview(beach), siteUrl)
        )
      }
    },
  }
}

function siteUrlFrom(env) {
  if (env.SITE_URL) return env.SITE_URL
  if (process.env.SITE_URL) return process.env.SITE_URL
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  return ''
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'SITE_URL'])
  return {
    plugins: [react(), preconnectApi(env.VITE_API_BASE_URL), linkPreviews(siteUrlFrom(env))],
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
