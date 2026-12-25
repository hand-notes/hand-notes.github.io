import { copyFileSync } from 'node:fs'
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
    async closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist')
      await generateSitemap(path.join(distDir, 'sitemap.xml'), { ...process.env, ...env })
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
