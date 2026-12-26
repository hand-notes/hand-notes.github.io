import type { Note } from '@/lib/types'

export function noteCredit(note: Note) {
  const credited = note.credited_name?.trim()
  if (credited) {
    return { name: credited, profile: null }
  }
  if (note.hide_uploader) {
    return { name: null, profile: null }
  }
  const name = note.profiles?.display_name?.trim() || 'Contributor'
  return {
    name,
    profile: { id: note.user_id, display_name: name },
  }
}

export function isPublicUploaderNote(note: Pick<Note, 'hide_uploader'>) {
  return !note.hide_uploader
}
