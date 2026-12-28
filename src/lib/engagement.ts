import { requireSupabase } from '@/lib/supabase'
import { summarizeBcsProgress, type BcsProgress } from '@/lib/bcs'
import type { AdminBcsStats, AdminSiteStats, AdminVisitDetails, NoteEngagement } from '@/lib/types'

const BCS_SENT_KEY = 'handnote-bcs-progress-sent'
let bcsProgressTimer: number | undefined
const VISIT_KEY = 'handnote-visit'
const VISITOR_KEY = 'handnote-visitor'
const READ_KEY_PREFIX = 'handnote-read:'
const pendingReads = new Set<string>()
let visitPending = false
let lastRecordedPath = ''
const NO_TRACK_KEY = 'handnote-no-track'

/** Admin browsers stay out of every count, including after signing out. */
export function excludeBrowserFromTracking() {
  try {
    localStorage.setItem(NO_TRACK_KEY, '1')
  } catch {
    // Storage can be blocked; sign-in must still work.
  }
}

export function isTrackingExcluded() {
  try {
    return localStorage.getItem(NO_TRACK_KEY) === '1'
  } catch {
    return false
  }
}

function visitorId() {
  const existing = localStorage.getItem(VISITOR_KEY)
  if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existing)) {
    return existing
  }
  const next = crypto.randomUUID()
  localStorage.setItem(VISITOR_KEY, next)
  return next
}

function deviceClass() {
  const width = window.innerWidth
  if (width < 768) return 'mobile'
  if (width < 1024) return 'tablet'
  return 'desktop'
}

function referrerHost() {
  try {
    if (!document.referrer) return null
    const url = new URL(document.referrer)
    if (url.host === window.location.host) return null
    return url.host.slice(0, 120)
  } catch {
    return null
  }
}

function visitPayload(path: string, newSession: boolean) {
  return {
    p_visitor_id: visitorId(),
    p_path: path.startsWith('/') ? path.slice(0, 200) : '/',
    p_referrer_host: referrerHost(),
    p_device_class: deviceClass(),
    p_language: navigator.language?.slice(0, 16) || null,
    p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone?.slice(0, 64) || null,
    p_new_session: newSession,
  }
}

export async function recordSiteVisit(path = window.location.pathname) {
  if (isTrackingExcluded()) return
  const normalizedPath = path.startsWith('/') ? path : '/'
  const newSession = !sessionStorage.getItem(VISIT_KEY)
  if (visitPending) return
  if (!newSession && lastRecordedPath === normalizedPath) return
  visitPending = true
  const client = requireSupabase()
  const { error } = await client.rpc('record_site_visit', visitPayload(normalizedPath, newSession))
  let recorded = !error
  if (error && newSession) {
    const fallback = await client.rpc('record_site_visit')
    recorded = !fallback.error
  }
  visitPending = false
  if (recorded) {
    if (newSession) sessionStorage.setItem(VISIT_KEY, '1')
    lastRecordedPath = normalizedPath
  }
}

async function recordBcsProgress(progress: Record<string, BcsProgress>) {
  if (isTrackingExcluded()) return
  const { done, skip, learn, subjectDone } = summarizeBcsProgress(progress)
  const signature = JSON.stringify([done, skip, learn, subjectDone])
  const lastSent = sessionStorage.getItem(BCS_SENT_KEY)
  if (signature === lastSent) return
  // Nothing marked and nothing reported earlier, so there is no usage to count.
  if (done + skip + learn === 0 && !lastSent) return
  const { error } = await requireSupabase().rpc('record_bcs_progress', {
    p_visitor_id: visitorId(),
    p_done: done,
    p_skip: skip,
    p_learn: learn,
    p_subject_done: subjectDone,
  })
  if (!error) sessionStorage.setItem(BCS_SENT_KEY, signature)
}

/** Reports progress counts once marking settles. Keeps running if the page changes. */
export function queueBcsProgress(progress: Record<string, BcsProgress>) {
  window.clearTimeout(bcsProgressTimer)
  bcsProgressTimer = window.setTimeout(() => {
    void recordBcsProgress(progress).catch(() => undefined)
  }, 1000)
}

export async function recordNoteRead(noteId: string) {
  if (isTrackingExcluded()) return null
  const key = `${READ_KEY_PREFIX}${noteId}`
  if (pendingReads.has(noteId) || sessionStorage.getItem(key)) return null
  pendingReads.add(noteId)
  const { data, error } = await requireSupabase().rpc('record_note_read', { p_note_id: noteId })
  pendingReads.delete(noteId)
  if (error) return null
  sessionStorage.setItem(key, '1')
  return typeof data === 'number' ? data : null
}

export async function fetchNoteEngagement(noteId: string) {
  const { data, error } = await requireSupabase().rpc('get_note_engagement', { p_note_id: noteId })
  if (error) throw error
  const payload = (data ?? {}) as Partial<NoteEngagement>
  return {
    read_count: payload.read_count ?? 0,
    helpful_count: payload.helpful_count ?? 0,
    viewer_helpful: Boolean(payload.viewer_helpful),
    comments: payload.comments ?? [],
  } satisfies NoteEngagement
}

export async function toggleNoteHelpful(noteId: string) {
  const { data, error } = await requireSupabase().rpc('toggle_note_helpful', { p_note_id: noteId })
  if (error) throw error
  return typeof data === 'number' ? data : 0
}

export async function addNoteComment(noteId: string, body: string) {
  const { error } = await requireSupabase().rpc('add_note_comment', {
    p_note_id: noteId,
    p_body: body,
  })
  if (error) throw error
}

export async function deleteNoteComment(commentId: string) {
  const { error } = await requireSupabase().from('note_comments').delete().eq('id', commentId)
  if (error) throw error
}

export async function fetchAdminSiteStats() {
  const { data, error } = await requireSupabase().rpc('admin_site_stats')
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return {
    visit_count: Number(row?.visit_count ?? 0),
    unique_visitor_count: Number(row?.unique_visitor_count ?? 0),
    page_view_count: Number(row?.page_view_count ?? 0),
    returning_visitor_count: Number(row?.returning_visitor_count ?? 0),
    unique_today: Number(row?.unique_today ?? 0),
    unique_7d: Number(row?.unique_7d ?? 0),
    unique_30d: Number(row?.unique_30d ?? 0),
    read_count: Number(row?.read_count ?? 0),
    helpful_count: Number(row?.helpful_count ?? 0),
    comment_count: Number(row?.comment_count ?? 0),
  } satisfies AdminSiteStats
}

export async function fetchAdminBcsStats() {
  const { data, error } = await requireSupabase().rpc('admin_bcs_stats')
  if (error) throw error
  return data as AdminBcsStats
}

export async function fetchAdminVisitDetails() {
  const { data, error } = await requireSupabase().rpc('admin_visit_details')
  if (error) throw error
  const payload = (data ?? {}) as Partial<AdminVisitDetails>
  return {
    devices: payload.devices ?? [],
    languages: payload.languages ?? [],
    timezones: payload.timezones ?? [],
    referrers: payload.referrers ?? [],
    top_pages: payload.top_pages ?? [],
    recent_visits: payload.recent_visits ?? [],
  } satisfies AdminVisitDetails
}
