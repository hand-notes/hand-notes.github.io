import { compactId, parseResourceKey, slugify } from '@/lib/paths'
import { requireSupabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

export async function fetchProfileById(id: string) {
  const { data, error } = await requireSupabase().from('profiles').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return (data as Profile | null) ?? null
}

export async function fetchProfileByKey(key: string) {
  const parsed = parseResourceKey(key)
  if (parsed.fullId) return fetchProfileById(parsed.fullId)
  if (!parsed.shortId) return null

  const { data, error } = await requireSupabase().from('profiles').select('*')
  if (error) throw error

  const matches = ((data ?? []) as Profile[]).filter((profile) =>
    compactId(profile.id).startsWith(parsed.shortId ?? ''),
  )
  if (matches.length === 1) return matches[0]
  if (matches.length > 1 && parsed.slug) {
    const named = matches.filter((profile) => slugify(profile.display_name) === parsed.slug)
    if (named.length === 1) return named[0]
  }
  return null
}
