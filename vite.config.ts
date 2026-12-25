import { copyFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { generateSitemap } from './scripts/generate-sitemap.ts'

function githubPagesSpaFallback(): Plugin {
  return {
    name: 'github-pages-spa-fallback',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist')
      copyFileSync(path.join(distDir, 'index.html'), path.join(distDir, '404.html'))
    },
  }
}

function sitemapPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'handnote-sitemap',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/sitemap.xml') {
          next()
          return
        }
        void generateSitemap({ ...process.env, ...env })
          .then((xml) => {
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/xml; charset=utf-8')
            res.end(xml)
          })
          .catch(() => next())
      })
    },
    async closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist')
      const xml = await generateSitemap({ ...process.env, ...env })
      writeFileSync(path.join(distDir, 'sitemap.xml'), xml)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/',
    plugins: [react(), tailwindcss(), githubPagesSpaFallback(), sitemapPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
  }
})
