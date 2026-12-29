import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { buildSitemap, loadSiteData } from './scripts/generate-sitemap.ts'
import { writeStaticPages } from './scripts/prerender.ts'

function staticPagesPlugin(env: Record<string, string>): Plugin {
  let outDir = 'dist'
  return {
    name: 'handnote-static-pages',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const template = readFileSync(path.join(outDir, 'index.html'), 'utf8')
      // Any route without its own file still loads the app through 404.html.
      writeFileSync(path.join(outDir, '404.html'), template)
      const data = await loadSiteData({ ...process.env, ...env })
      writeStaticPages(outDir, template, data)
      writeFileSync(path.join(outDir, 'sitemap.xml'), buildSitemap(data))
    },
  }
}

function devSitemapPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'handnote-dev-sitemap',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/sitemap.xml') {
          next()
          return
        }
        void loadSiteData({ ...process.env, ...env })
          .then((data) => {
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/xml; charset=utf-8')
            res.end(buildSitemap(data))
          })
          .catch(() => next())
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/',
    plugins: [react(), tailwindcss(), staticPagesPlugin(env), devSitemapPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
  }
})
