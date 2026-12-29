import { readFileSync } from 'node:fs'
import path from 'node:path'

export const SITE_URL = 'https://hand-notes.github.io'

export type BuildSubtopic = {
  id: string
  slug: string
  nameBn: string
  nameEn: string
  /** The matching 51 BCS topic. Its page is the one search engines list. */
  sharedId?: string
  appearedIn?: string[]
  resources: Array<{ title: string; url: string }>
}

export type BuildSubject = {
  slug: string
  order: number
  nameBn: string
  nameEn: string
  marks: number
  topics: Array<{ slug: string; nameBn: string; nameEn: string; subtopics: BuildSubtopic[] }>
}

export type BuildRoadmap = {
  basePath: string
  examName: string
  titleBn: string
  titleEn: string
  summaryBn: string
  subjects: BuildSubject[]
}

type Related = { name?: string | null; slug?: string | null }

export type BuildNote = {
  id: string
  title: string
  description?: string | null
  file_name?: string | null
  updated_at?: string | null
  created_at?: string | null
  user_id?: string | null
  hide_uploader?: boolean | null
  categories?: Related | Related[] | null
  subjects?: Related | Related[] | null
}

export type BuildProfile = {
  id: string
  display_name: string
  updated_at?: string | null
}

export type SiteData = {
  roadmaps: BuildRoadmap[]
  notes: BuildNote[]
  profiles: BuildProfile[]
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

function usableSlug(value: string | null | undefined) {
  const slug = value?.trim() ? slugify(value) : ''
  return slug && slug !== 'item' ? slug : ''
}

export function related(value: Related | Related[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function noteFileName(note: BuildNote) {
  const raw = note.file_name?.trim()
  if (raw) return raw.toLowerCase().endsWith('.pdf') ? raw : `${raw}.pdf`
  return `${note.title.trim() || 'handnote'}.pdf`
}

export function notePath(note: BuildNote) {
  const titleSlug = usableSlug(note.title) || usableSlug(noteFileName(note))
  const slug = [
    usableSlug(related(note.categories)?.slug),
    usableSlug(related(note.subjects)?.slug),
    titleSlug,
  ]
    .filter(Boolean)
    .join('-')
  return `/notes/${slug || 'note'}-${shortPublicId(note.id)}`
}

export function profilePath(profile: BuildProfile) {
  return `/u/${slugify(profile.display_name)}-${shortPublicId(profile.id)}`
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
      throw new Error(`Could not load ${resource.split('?')[0]} for the static pages`)
    }
    const batch = (await response.json()) as T[]
    rows.push(...batch)
    if (batch.length < pageSize) break
    from += pageSize
  }

  return rows
}

async function fetchNotes(supabaseUrl: string, apiKey: string) {
  const relations = 'categories(name,slug),subjects(name,slug)'
  // Older databases may not have every column yet.
  const selects = [
    `id,title,description,file_name,updated_at,created_at,user_id,hide_uploader,${relations}`,
    `id,title,description,updated_at,created_at,user_id,hide_uploader,${relations}`,
    `id,title,description,file_name,updated_at,created_at,user_id,${relations}`,
    `id,title,description,updated_at,created_at,user_id,${relations}`,
  ]
  let lastError: unknown
  for (const select of selects) {
    try {
      return await fetchAll<BuildNote>(
        supabaseUrl,
        apiKey,
        `notes?status=eq.published&select=${select}&order=created_at.desc`,
      )
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

export async function loadSiteData(env: Record<string, string | undefined>): Promise<SiteData> {
  const roadmaps = ['bcs-roadmap.json', 'bcs-52-roadmap.json'].map(
    (file) =>
      JSON.parse(
        readFileSync(path.resolve(import.meta.dirname, '../src/data', file), 'utf8'),
      ) as BuildRoadmap,
  )
  const data: SiteData = { roadmaps, notes: [], profiles: [] }

  const supabaseUrl = env.VITE_SUPABASE_URL
  const apiKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!supabaseUrl || !apiKey || supabaseUrl.includes('YOUR_PROJECT_REF')) return data

  try {
    data.notes = await fetchNotes(supabaseUrl, apiKey)
    const publicUserIds = new Set(
      data.notes.filter((note) => note.user_id && !note.hide_uploader).map((note) => note.user_id),
    )
    if (publicUserIds.size > 0) {
      const profiles = await fetchAll<BuildProfile>(
        supabaseUrl,
        apiKey,
        'profiles?select=id,display_name,updated_at',
      )
      data.profiles = profiles.filter((profile) => publicUserIds.has(profile.id))
    }
  } catch (error) {
    // Publishing without the notes would turn every note page into a 404, so stop the deploy
    // and leave the current site up. Local builds can carry on without them.
    if (env.CI) throw error
    console.warn(error instanceof Error ? error.message : 'Built without note pages.')
  }

  try {
    const shared = await fetchAll<{ subtopic_id: string; title: string; url: string; status: string }>(
      supabaseUrl,
      apiKey,
      'rpc/list_bcs_resources',
    )
    for (const subject of roadmaps.flatMap((roadmap) => roadmap.subjects)) {
      for (const topic of subject.topics) {
        for (const subtopic of topic.subtopics) {
          for (const item of shared) {
            if (item.subtopic_id !== (subtopic.sharedId ?? subtopic.id) || item.status !== 'approved') continue
            if (subtopic.resources.some((resource) => resource.url === item.url)) continue
            subtopic.resources.push({ title: item.title, url: item.url })
          }
        }
      }
    }
  } catch {
    console.warn('BCS resources are not set up yet, so only built-in links were used.')
  }

  return data
}

function xmlEscape(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function urlEntry(route: string, lastmod?: string | null) {
  const modified = lastmod ? `\n    <lastmod>${xmlEscape(lastmod.slice(0, 10))}</lastmod>` : ''
  return `  <url>\n    <loc>${xmlEscape(`${SITE_URL}${route}`)}</loc>${modified}\n  </url>`
}

/** Lists only pages worth indexing: BCS topics are included once they have a resource. */
export function buildSitemap({ roadmaps, notes, profiles }: SiteData) {
  const routes = ['/', '/explore', ...roadmaps.map((roadmap) => roadmap.basePath), '/terms', '/privacy']
  const entries = routes.map((route) => urlEntry(route))
  for (const roadmap of roadmaps) {
    for (const subject of roadmap.subjects) {
      for (const topic of subject.topics) {
        for (const subtopic of topic.subtopics) {
          if (!subtopic.resources.length || subtopic.sharedId) continue
          entries.push(urlEntry(`${roadmap.basePath}/${subject.slug}/${topic.slug}/${subtopic.slug}`))
        }
      }
    }
  }
  for (const note of notes) entries.push(urlEntry(notePath(note), note.updated_at || note.created_at))
  for (const profile of profiles) entries.push(urlEntry(profilePath(profile), profile.updated_at))

  console.log(`Sitemap wrote ${entries.length} URLs.`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`
}
