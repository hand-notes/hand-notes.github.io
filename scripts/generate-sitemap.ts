import { readFileSync } from 'node:fs'
import path from 'node:path'

const SITE_URL = 'https://hand-notes.github.io'

type BcsSitemap = {
  subjects: Array<{
    slug: string
    topics: Array<{
      slug: string
      subtopics: Array<{ slug: string }>
    }>
  }>
}

const bcsRoadmap = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, '../src/data/bcs-roadmap.json'), 'utf8'),
) as BcsSitemap

type SitemapNote = {
  id: string
  title: string
  file_name?: string | null
  updated_at?: string | null
  created_at?: string | null
  user_id?: string | null
  hide_uploader?: boolean | null
  categories?: { slug?: string | null } | { slug?: string | null }[] | null
  subjects?: { slug?: string | null } | { slug?: string | null }[] | null
}

type SitemapProfile = {
  id: string
  display_name: string
  updated_at?: string | null
}

type SitemapCategory = {
  slug?: string | null
}

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'item'
}

function shortPublicId(id: string) {
  return id.replace(/-/g, '').toLowerCase().slice(0, 8)
}

function relatedSlug(
  value: { slug?: string | null } | { slug?: string | null }[] | null | undefined,
) {
  const row = Array.isArray(value) ? value[0] : value
  const slug = row?.slug?.trim() ? slugify(row.slug) : ''
  return slug && slug !== 'item' ? slug : ''
}

function usableSlug(value: string | null | undefined) {
  const slug = value?.trim() ? slugify(value) : ''
  return slug && slug !== 'item' ? slug : ''
}

function noteFileName(note: SitemapNote) {
  const raw = note.file_name?.trim()
  if (raw) return raw.toLowerCase().endsWith('.pdf') ? raw : `${raw}.pdf`
  return `${note.title.trim() || 'handnote'}.pdf`
}

function notePath(note: SitemapNote) {
  const titleSlug = usableSlug(note.title) || usableSlug(noteFileName(note))
  const slug = [relatedSlug(note.categories), relatedSlug(note.subjects), titleSlug]
    .filter(Boolean)
    .join('-')
  return `/notes/${slug || 'note'}-${shortPublicId(note.id)}`
}

function profilePath(profile: SitemapProfile) {
  return `/u/${slugify(profile.display_name)}-${shortPublicId(profile.id)}`
}

function xmlEscape(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function urlEntry(loc: string, lastmod: string | null, changefreq: string, priority: string) {
  return [
    '  <url>',
    `    <loc>${xmlEscape(loc)}</loc>`,
    lastmod ? `    <lastmod>${xmlEscape(lastmod.slice(0, 10))}</lastmod>` : null,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n')
}

async function fetchAll<T>(supabaseUrl: string, apiKey: string, resource: string) {
  const rows: T[] = []
  const pageSize = 1000
  let from = 0

  while (true) {
    const response = await fetch(`${supabaseUrl}/rest/v1/${resource}`, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        Range: `${from}-${from + pageSize - 1}`,
      },
    })
    if (!response.ok) {
      throw new Error(`Could not load ${resource.split('?')[0]} for the sitemap`)
    }
    const batch = (await response.json()) as T[]
    rows.push(...batch)
    if (batch.length < pageSize) break
    from += pageSize
  }

  return rows
}

export async function generateSitemap(env: Record<string, string | undefined>) {
  const supabaseUrl = env.VITE_SUPABASE_URL
  const apiKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY
  const entries = [
    urlEntry(`${SITE_URL}/`, null, 'daily', '1.0'),
    urlEntry(`${SITE_URL}/explore`, null, 'daily', '0.9'),
    urlEntry(`${SITE_URL}/bcs`, null, 'weekly', '0.8'),
    urlEntry(`${SITE_URL}/terms`, null, 'monthly', '0.3'),
    urlEntry(`${SITE_URL}/privacy`, null, 'monthly', '0.3'),
  ]

  for (const subject of bcsRoadmap.subjects) {
    for (const topic of subject.topics) {
      for (const subtopic of topic.subtopics) {
        entries.push(
          urlEntry(
            `${SITE_URL}/bcs/${subject.slug}/${topic.slug}/${subtopic.slug}`,
            null,
            'monthly',
            '0.5',
          ),
        )
      }
    }
  }

  if (supabaseUrl && apiKey && !supabaseUrl.includes('YOUR_PROJECT_REF')) {
    try {
      const categories = await fetchAll<SitemapCategory>(
        supabaseUrl,
        apiKey,
        'categories?select=slug&order=sort_order.asc',
      )
      for (const category of categories) {
        if (!category.slug) continue
        entries.push(
          urlEntry(
            `${SITE_URL}/explore?category=${encodeURIComponent(category.slug)}`,
            null,
            'weekly',
            '0.7',
          ),
        )
      }

      const noteSelects = [
        'id,title,file_name,updated_at,created_at,user_id,hide_uploader,categories(slug),subjects(slug)',
        'id,title,updated_at,created_at,user_id,hide_uploader,categories(slug),subjects(slug)',
        'id,title,file_name,updated_at,created_at,user_id,categories(slug),subjects(slug)',
        'id,title,updated_at,created_at,user_id,categories(slug),subjects(slug)',
        'id,title,file_name,updated_at,created_at,user_id',
        'id,title,updated_at,created_at,user_id',
      ]
      let notes: SitemapNote[] | null = null
      let lastError: unknown
      for (const select of noteSelects) {
        try {
          notes = await fetchAll<SitemapNote>(
            supabaseUrl,
            apiKey,
            `notes?status=eq.published&select=${select}&order=created_at.desc`,
          )
          break
        } catch (error) {
          lastError = error
        }
      }
      if (!notes) throw lastError ?? new Error('Could not load notes for the sitemap')

      const profileIds = new Set<string>()
      for (const note of notes) {
        entries.push(
          urlEntry(
            `${SITE_URL}${notePath(note)}`,
            note.updated_at || note.created_at || null,
            'weekly',
            '0.8',
          ),
        )
        if (note.user_id && !note.hide_uploader) profileIds.add(note.user_id)
      }

      if (profileIds.size > 0) {
        const profiles = await fetchAll<SitemapProfile>(
          supabaseUrl,
          apiKey,
          'profiles?select=id,display_name,updated_at',
        )
        for (const profile of profiles) {
          if (!profileIds.has(profile.id)) continue
          entries.push(
            urlEntry(`${SITE_URL}${profilePath(profile)}`, profile.updated_at || null, 'weekly', '0.5'),
          )
        }
      }
    } catch (error) {
      console.warn(error instanceof Error ? error.message : 'Sitemap used static pages only.')
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`
  console.log(`Sitemap wrote ${entries.length} URLs.`)
  return xml
}
