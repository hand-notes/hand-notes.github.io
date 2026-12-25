const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SHORT_ID_LENGTH = 8

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'item'
}

export function noteFileName(note: { title: string; file_name?: string | null }) {
  const raw = note.file_name?.trim()
  if (raw) return raw.toLowerCase().endsWith('.pdf') ? raw : `${raw}.pdf`
  return `${note.title.trim() || 'handnote'}.pdf`
}

export function compactId(id: string) {
  return id.replace(/-/g, '').toLowerCase()
}

export function shortPublicId(id: string, length = SHORT_ID_LENGTH) {
  return compactId(id).slice(0, length)
}

export function isUuid(value: string) {
  return UUID_RE.test(value)
}

export function uuidFromCompact(value: string) {
  const compact = compactId(value)
  if (!/^[0-9a-f]{32}$/.test(compact)) return null
  return `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`
}

export function parseResourceKey(key: string) {
  const value = decodeURIComponent(key).trim()
  if (isUuid(value)) return { fullId: value.toLowerCase() }
  const compact = uuidFromCompact(value)
  if (compact) return { fullId: compact }
  const match = value.toLowerCase().match(/-([0-9a-f]{8,32})$/)
  if (!match) return {}
  return {
    shortId: match[1],
    slug: value.slice(0, value.length - match[1].length - 1),
  }
}

function noteSlug(note: { title: string; file_name?: string | null }) {
  const fromTitle = slugify(note.title)
  return fromTitle === 'item' ? slugify(noteFileName(note)) : fromTitle
}

export function noteMatchesKey(noteId: string, key: string) {
  const parsed = parseResourceKey(key)
  if (parsed.fullId) return parsed.fullId === noteId.toLowerCase()
  if (!parsed.shortId) return false
  return compactId(noteId).startsWith(parsed.shortId)
}

export function notePath(note: { id: string; title: string; file_name?: string | null }) {
  return `/notes/${noteSlug(note)}-${shortPublicId(note.id)}`
}

export function profilePath(profile: { id: string; display_name: string }) {
  return `/u/${slugify(profile.display_name)}-${shortPublicId(profile.id)}`
}

export function absoluteUrl(path: string) {
  if (typeof window === 'undefined') return path
  return new URL(path, window.location.origin).toString()
}
