import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  PAGE_META,
  bcsTopicMeta,
  noteMeta,
  profileMeta,
  type PageMeta,
} from '../src/lib/pageMeta.ts'
import {
  SITE_URL,
  notePath,
  profilePath,
  related,
  type BuildSubtopic,
  type SiteData,
} from './generate-sitemap.ts'

// GitHub Pages answers 404 for routes without a file, and search engines skip those pages.
// This writes a real HTML file per public route. The app replaces the #root content on load.

type StaticPage = {
  route: string
  meta: PageMeta
  body: string
  index?: boolean
  jsonLd?: unknown
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function replaceOnce(html: string, pattern: RegExp, value: string) {
  if (!pattern.test(html)) throw new Error(`index.html no longer matches ${pattern}`)
  return html.replace(pattern, () => value)
}

function setMeta(html: string, attribute: 'name' | 'property', key: string, value: string) {
  return replaceOnce(
    html,
    new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*/?>`),
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`,
  )
}

function renderPage(template: string, page: StaticPage) {
  const url = `${SITE_URL}${page.route}`
  const { title, description } = page.meta
  let html = replaceOnce(template, /<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
  html = replaceOnce(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
  )
  html = setMeta(html, 'name', 'description', description)
  html = setMeta(html, 'name', 'robots', page.index === false ? 'noindex,follow' : 'index,follow')
  html = setMeta(html, 'property', 'og:title', title)
  html = setMeta(html, 'property', 'og:description', description)
  html = setMeta(html, 'property', 'og:url', url)
  html = setMeta(html, 'name', 'twitter:title', title)
  html = setMeta(html, 'name', 'twitter:description', description)
  if (page.jsonLd) {
    const json = JSON.stringify(page.jsonLd).replaceAll('<', '\\u003c')
    html = replaceOnce(
      html,
      /<\/head>/,
      `<script type="application/ld+json">${json}</script>\n  </head>`,
    )
  }
  return replaceOnce(
    html,
    /<div id="root">/,
    // index.html hides #static-page while the app loads, so visitors don't see it flash.
    `<div id="root"><main id="static-page" class="mx-auto max-w-3xl space-y-4 px-4 py-8">${page.body}</main>`,
  )
}

function link(route: string, text: string) {
  return `<a href="${escapeHtml(route)}">${escapeHtml(text)}</a>`
}

function list(items: string[]) {
  return items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''
}

function heading(text: string) {
  return `<h1 class="text-3xl font-semibold">${escapeHtml(text)}</h1>`
}

function paragraph(text: string) {
  return `<p>${escapeHtml(text)}</p>`
}

function breadcrumb(items: Array<[name: string, route: string]>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, route], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: `${SITE_URL}${route}`,
    })),
  }
}

function bothNames(item: { nameBn: string; nameEn: string }) {
  return item.nameBn === item.nameEn ? item.nameEn : `${item.nameBn} (${item.nameEn})`
}

function resourceLink(resource: BuildSubtopic['resources'][number]) {
  return link(resource.url, resource.title)
}

function collectPages({ roadmaps, notes, profiles }: SiteData): StaticPage[] {
  const noteLinks = notes.map((note) => link(notePath(note), note.title))
  const roadmapLinks = roadmaps.map((roadmap) => link(roadmap.basePath, `${roadmap.examName} roadmap`))
  const siteLinks = `<p>${[link('/explore', 'Notes library'), ...roadmapLinks].join(' · ')}</p>`

  const pages: StaticPage[] = [
    {
      route: '/',
      meta: PAGE_META.home,
      body: [
        heading('A public library for the notes students already write.'),
        paragraph(PAGE_META.home.description),
        siteLinks,
        '<h2>Recent notes</h2>',
        list(noteLinks.slice(0, 30)),
      ].join(''),
    },
    {
      route: '/explore',
      meta: PAGE_META.explore,
      body: [
        heading('Handwritten notes library'),
        paragraph(PAGE_META.explore.description),
        list(noteLinks),
      ].join(''),
    },
    {
      route: '/terms',
      meta: PAGE_META.terms,
      body: heading('Terms of Service') + paragraph(PAGE_META.terms.description),
    },
    {
      route: '/privacy',
      meta: PAGE_META.privacy,
      body: heading('Privacy Policy') + paragraph(PAGE_META.privacy.description),
    },
  ]

  for (const roadmap of roadmaps) {
    const home = roadmap.basePath
    const homeName = `${roadmap.examName} roadmap`
    const syllabus: string[] = []
    for (const subject of roadmap.subjects) {
      syllabus.push(
        `<h2>${escapeHtml(`${subject.order}. ${bothNames(subject)}, ${subject.marks} marks`)}</h2>`,
      )
      for (const topic of subject.topics) {
        const items: string[] = []
        for (const subtopic of topic.subtopics) {
          const route = `${home}/${subject.slug}/${topic.slug}/${subtopic.slug}`
          const name = bothNames(subtopic)
          const hasResources = subtopic.resources.length > 0
          items.push(hasResources ? link(route, name) : escapeHtml(name))
          pages.push({
            route,
            meta: bcsTopicMeta({
              ...subtopic,
              subjectEn: subject.nameEn,
              examName: roadmap.examName,
            }),
            // A topic without a resource has nothing to show a searcher yet, and a shared topic
            // is already listed under 51 BCS.
            index: hasResources && !subtopic.sharedId,
            jsonLd: {
              '@context': 'https://schema.org',
              ...breadcrumb([
                [homeName, home],
                [subtopic.nameBn, route],
              ]),
            },
            body: [
              heading(name),
              paragraph(`${subject.nameBn} · ${topic.nameBn}`),
              subtopic.appearedIn?.length
                ? paragraph(`Seen in BCS: ${subtopic.appearedIn.join(', ')}`)
                : '',
              list(subtopic.resources.map(resourceLink)),
              `<p>${link(home, homeName)}</p>`,
            ].join(''),
          })
        }
        syllabus.push(`<h3>${escapeHtml(topic.nameBn)}</h3>`, list(items))
      }
    }
    pages.push({
      route: home,
      meta: home === '/bcs' ? PAGE_META.bcs : PAGE_META.bcs52,
      body: [
        heading(roadmap.titleBn),
        paragraph(roadmap.titleEn),
        paragraph(roadmap.summaryBn),
        siteLinks,
        ...syllabus,
      ].join(''),
    })
  }

  for (const note of notes) {
    const route = notePath(note)
    const category = related(note.categories)?.name
    const subject = related(note.subjects)?.name
    const meta = noteMeta({ title: note.title, description: note.description, category })
    pages.push({
      route,
      meta,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'LearningResource',
            name: note.title,
            description: meta.description,
            url: `${SITE_URL}${route}`,
            learningResourceType: 'Handwritten notes',
            isAccessibleForFree: true,
            ...(subject ? { about: subject } : {}),
            ...(note.created_at ? { datePublished: note.created_at } : {}),
            ...(note.updated_at ? { dateModified: note.updated_at } : {}),
          },
          breadcrumb([
            ['Notes library', '/explore'],
            [note.title, route],
          ]),
        ],
      },
      body: [
        heading(note.title),
        category || subject ? paragraph([category, subject].filter(Boolean).join(' · ')) : '',
        paragraph(note.description?.trim() || meta.description),
        siteLinks,
      ].join(''),
    })
  }

  for (const profile of profiles) {
    const meta = profileMeta(profile.display_name)
    pages.push({
      route: profilePath(profile),
      meta,
      body: [
        heading(profile.display_name),
        paragraph(meta.description),
        list(
          notes
            .filter((note) => note.user_id === profile.id && !note.hide_uploader)
            .map((note) => link(notePath(note), note.title)),
        ),
      ].join(''),
    })
  }

  return pages
}

export function writeStaticPages(outDir: string, template: string, data: SiteData) {
  const pages = collectPages(data)
  for (const page of pages) {
    const html = renderPage(template, page)
    const file = page.route === '/' ? 'index.html' : `${page.route.slice(1)}.html`
    const target = path.join(outDir, file)
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, html)
    // These routes are also folders, so cover the form with a trailing slash as well.
    if (data.roadmaps.some((roadmap) => roadmap.basePath === page.route)) {
      const folder = path.join(outDir, page.route.slice(1))
      mkdirSync(folder, { recursive: true })
      writeFileSync(path.join(folder, 'index.html'), html)
    }
  }
  console.log(`Static pages wrote ${pages.length} files.`)
}
