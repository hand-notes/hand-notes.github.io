import { SIGNED_URL_TTL_SECONDS, STORAGE_BUCKET } from '@/lib/constants'
import { sanitizeSearch } from '@/lib/format'
import { compactId, notePath, parseResourceKey } from '@/lib/paths'
import { requireSupabase } from '@/lib/supabase'
import type { Note } from '@/lib/types'

const NOTE_SELECT =
  '*, categories(name, slug), subjects(name, slug), profiles!notes_user_id_fkey(display_name, avatar_url)'

export async function fetchPublishedNotes(options: {
  query?: string
  categoryId?: string
  subjectId?: string
  page?: number
  pageSize?: number
}) {
  const client = requireSupabase()
  const page = options.page ?? 1
  const pageSize = options.pageSize ?? 12
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let request = client
    .from('notes')
    .select(NOTE_SELECT, { count: 'exact' })
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .range(from, to)

  if (options.categoryId) {
    request = request.eq('category_id', options.categoryId)
  }
  if (options.subjectId) {
    request = request.eq('subject_id', options.subjectId)
  }
  const query = options.query ? sanitizeSearch(options.query) : ''
  if (query) {
    request = request.or(
      `title.ilike.%${query}%,description.ilike.%${query}%,credited_name.ilike.%${query}%`,
    )
  }

  let { data, error, count } = await request
  if (error?.message?.includes('credited_name') && query) {
    let fallback = client
      .from('notes')
      .select(NOTE_SELECT, { count: 'exact' })
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .range(from, to)
    if (options.categoryId) fallback = fallback.eq('category_id', options.categoryId)
    if (options.subjectId) fallback = fallback.eq('subject_id', options.subjectId)
    fallback = fallback.or(`title.ilike.%${query}%,description.ilike.%${query}%`)
    const retry = await fallback
    data = retry.data
    error = retry.error
    count = retry.count
  }
  if (error) throw error
  return { notes: (data ?? []) as Note[], count: count ?? 0 }
}

export async function fetchNoteById(id: string) {
  const client = requireSupabase()
  const { data, error } = await client.from('notes').select(NOTE_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return (data as Note | null) ?? null
}

export async function fetchNoteByKey(key: string) {
  const parsed = parseResourceKey(key)
  if (parsed.fullId) return fetchNoteById(parsed.fullId)
  if (!parsed.shortId) return null

  const client = requireSupabase()
  const { data, error } = await client
    .from('notes')
    .select('id, title, categories(slug), subjects(slug)')
    .eq('status', 'published')
  if (error) throw error

  const matches = ((data ?? []) as unknown as Note[]).filter((note) =>
    compactId(note.id).startsWith(parsed.shortId ?? ''),
  )
  if (matches.length === 1) return fetchNoteById(matches[0].id)
  if (matches.length > 1 && parsed.slug) {
    const titled = matches.filter((note) => notePath(note).endsWith(`/${parsed.slug}-${parsed.shortId}`))
    if (titled.length === 1) return fetchNoteById(titled[0].id)
  }
  return null
}

export async function fetchNotesByUser(
  userId: string,
  publishedOnly = true,
  publicOnly = false,
) {
  const client = requireSupabase()
  let request = client
    .from('notes')
    .select(NOTE_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (publishedOnly) {
    request = request.eq('status', 'published')
  }
  if (publicOnly) {
    request = request.eq('hide_uploader', false)
  }

  const { data, error } = await request
  if (error?.message?.includes('hide_uploader') && publicOnly) {
    return fetchNotesByUser(userId, publishedOnly, false)
  }
  if (error) throw error
  const notes = (data ?? []) as Note[]
  return publicOnly ? notes.filter((note) => !note.hide_uploader) : notes
}

export async function getSignedNoteUrl(storagePath: string) {
  const client = requireSupabase()
  const { data, error } = await client.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)
  if (error || !data?.signedUrl) {
    throw error ?? new Error('Could not create a temporary file URL.')
  }
  return data.signedUrl
}

export async function fetchPdfBytes(storagePath: string) {
  const signedUrl = await getSignedNoteUrl(storagePath)
  const response = await fetch(signedUrl)
  if (!response.ok) {
    throw new Error('Could not load the PDF.')
  }
  return response.arrayBuffer()
}

export async function deleteStoredPdf(storagePath: string) {
  const client = requireSupabase()
  const { error } = await client.storage.from(STORAGE_BUCKET).remove([storagePath])
  if (error) throw error
}
