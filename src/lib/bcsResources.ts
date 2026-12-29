import { bcsRoadmaps, type BcsResource } from '@/lib/bcs'
import { SITE_URL } from '@/lib/constants'
import { requireSupabase } from '@/lib/supabase'

export type BcsResourceStatus = 'pending' | 'approved'

export type BcsSharedResource = BcsResource & {
  id: string
  subtopic_id: string
  status: BcsResourceStatus
}

export type AdminBcsResource = BcsSharedResource & {
  submitter_name: string | null
  created_at: string
}

/** Returns a storable link, or null when the text is not a usable https or note link. */
export function normalizeResourceUrl(input: string) {
  const text = input.trim()
  if (!text || /\s/.test(text)) return null
  const siteHosts = [new URL(SITE_URL).host, window.location.host]
  try {
    const url = text.startsWith('/')
      ? new URL(text, SITE_URL)
      : new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`)
    // Notes on this site are kept as paths so they open on whichever host is in use.
    if (siteHosts.includes(url.host) && url.pathname.startsWith('/notes/')) return url.pathname
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) {
      return null
    }
    return url.href
  } catch {
    return null
  }
}

export async function fetchBcsResources() {
  const { data, error } = await requireSupabase().rpc('list_bcs_resources')
  if (error) throw error
  return (data ?? []) as BcsSharedResource[]
}

export async function submitBcsResource(subtopicId: string, title: string, url: string) {
  const { data, error } = await requireSupabase().rpc('submit_bcs_resource', {
    p_subtopic_id: subtopicId,
    p_title: title,
    p_url: url,
  })
  if (error) throw new Error(error.message)
  return data as BcsResourceStatus
}

export async function fetchAdminBcsResources() {
  const { data, error } = await requireSupabase().rpc('admin_list_bcs_resources')
  if (error) throw error
  return (data ?? []) as AdminBcsResource[]
}

export async function reviewBcsResource(id: string, approve: boolean) {
  const { error } = await requireSupabase().rpc('admin_review_bcs_resource', {
    p_id: id,
    p_approve: approve,
  })
  if (error) throw new Error(error.message)
}

export function findBcsSubtopicById(id: string) {
  for (const roadmap of bcsRoadmaps) {
    for (const subject of roadmap.subjects) {
      for (const topic of subject.topics) {
        const subtopic = topic.subtopics.find((item) => item.id === id)
        if (subtopic) return { roadmap, subject, topic, subtopic }
      }
    }
  }
  return null
}
