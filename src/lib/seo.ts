import { useEffect } from 'react'
import { SITE_URL } from '@/lib/constants'

const DEFAULT_DESCRIPTION = 'handnote is a free public library of handwritten study notes.'
const DEFAULT_IMAGE = `${SITE_URL.replace(/\/$/, '')}/logo.jpg`

type PageMetaOptions = {
  path?: string
  index?: boolean
  image?: string
  /** Leave the current tags alone, for example while the page data is loading. */
  skip?: boolean
}

function upsertMeta(selector: string, attributes: Record<string, string>) {
  let tag = document.querySelector(selector)
  if (!tag) {
    tag = document.createElement('meta')
    document.head.appendChild(tag)
  }
  for (const [name, value] of Object.entries(attributes)) {
    tag.setAttribute(name, value)
  }
}

function upsertLink(rel: string, href: string) {
  let tag = document.querySelector(`link[rel="${rel}"]`)
  if (!tag) {
    tag = document.createElement('link')
    tag.setAttribute('rel', rel)
    document.head.appendChild(tag)
  }
  tag.setAttribute('href', href)
}

function absoluteUrl(path: string) {
  const origin = SITE_URL.replace(/\/$/, '')
  if (!path || path === '/') return `${origin}/`
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`
}

export function usePageMeta(title: string, description?: string, options?: PageMetaOptions) {
  const pageDescription = description || DEFAULT_DESCRIPTION
  const pagePath = options?.path
  const index = options?.index ?? true
  const image = options?.image ?? DEFAULT_IMAGE
  const skip = options?.skip ?? false

  useEffect(() => {
    if (skip) return
    const path = pagePath ?? window.location.pathname
    const url = absoluteUrl(path)
    document.title = title
    upsertMeta('meta[name="description"]', { name: 'description', content: pageDescription })
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: index ? 'index,follow' : 'noindex,nofollow',
    })
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: pageDescription,
    })
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image })
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: pageDescription,
    })
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
    upsertLink('canonical', url)
  }, [title, pageDescription, pagePath, index, image, skip])
}
