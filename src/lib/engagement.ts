import { requireSupabase } from '@/lib/supabase'
import type { AdminSiteStats, NoteEngagement } from '@/lib/types'

const VISIT_KEY = 'handnote-visit'
const READ_KEY_PREFIX = 'handnote-read:'
const pendingReads = new Set<string>()
let visitPending = false

export async function recordSiteVisit() {
  if (visitPending || sessionStorage.getItem(VISIT_KEY)) return
  visitPending = true
  const { error } = await requireSupabase().rpc('record_site_visit')
  visitPending = false
  if (!error) sessionStorage.setItem(VISIT_KEY, '1')
}

export async function recordNoteRead(noteId: string) {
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
    read_count: Number(row?.read_count ?? 0),
    helpful_count: Number(row?.helpful_count ?? 0),
    comment_count: Number(row?.comment_count ?? 0),
  } satisfies AdminSiteStats
}
