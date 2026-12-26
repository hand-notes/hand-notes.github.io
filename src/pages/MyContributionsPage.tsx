import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RequireAuth } from '@/components/RequireAuth'
import { useAuth } from '@/contexts/AuthProvider'
import { MAX_CREDITED_NAME_LENGTH, MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { deleteStoredPdf, fetchNotesByUser } from '@/lib/notes'
import { notePath } from '@/lib/paths'
import { requireSupabase } from '@/lib/supabase'
import { usePageMeta } from '@/lib/seo'
import type { Note } from '@/lib/types'

export function MyContributionsPage() {
  usePageMeta('My contributions · hand notes', 'Manage the notes you uploaded.', {
    path: '/me',
    index: false,
  })
  return (
    <RequireAuth>
      <MyContributions />
    </RequireAuth>
  )
}

function MyContributions() {
  const { user, isAdmin } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [creditedName, setCreditedName] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function load() {
    if (!user) return
    const result = await fetchNotesByUser(user.id, false)
    setNotes(result)
  }

  useEffect(() => {
    void load().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load your notes.')
    })
  }, [user])

  async function save(note: Note) {
    try {
      const { error: updateError } = await requireSupabase()
        .from('notes')
        .update({
          title: title.trim().slice(0, MAX_TITLE_LENGTH),
          description: description.trim().slice(0, MAX_DESCRIPTION_LENGTH),
          ...(isAdmin && note.hide_uploader
            ? { credited_name: creditedName.trim().slice(0, MAX_CREDITED_NAME_LENGTH) || null }
            : {}),
        })
        .eq('id', note.id)
      if (updateError) throw updateError
      setEditingId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the note.')
    }
  }

  async function remove(note: Note) {
    if (!window.confirm('Delete this note and its PDF?')) return
    try {
      const { error: deleteError } = await requireSupabase().from('notes').delete().eq('id', note.id)
      if (deleteError) throw deleteError
      await deleteStoredPdf(note.storage_path)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the note.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My contributions</h1>
          <p className="mt-2 text-muted-foreground">
            Edit titles and descriptions, or delete your own notes. The PDF file stays the same.
            Delete the note and upload again if the pages need to change.
          </p>
        </div>
        <Button asChild>
          <Link to="/upload">Upload</Link>
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notes.length === 0 ? (
        <div className="rounded-xl border bg-muted/30 p-8 text-sm text-muted-foreground">
          You have not uploaded any notes yet.
        </div>
      ) : null}
      <div className="space-y-4">
        {notes.map((note) => (
          <div key={note.id} className="rounded-xl border bg-card p-4">
            {editingId === note.id ? (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor={`title-${note.id}`}>Title</Label>
                  <Input
                    id={`title-${note.id}`}
                    value={title}
                    maxLength={MAX_TITLE_LENGTH}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`description-${note.id}`}>Description</Label>
                  <Textarea
                    id={`description-${note.id}`}
                    value={description}
                    maxLength={MAX_DESCRIPTION_LENGTH}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>
                {isAdmin && note.hide_uploader ? (
                  <div className="space-y-2">
                    <Label htmlFor={`credited-${note.id}`}>Original writer</Label>
                    <Input
                      id={`credited-${note.id}`}
                      value={creditedName}
                      maxLength={MAX_CREDITED_NAME_LENGTH}
                      onChange={(event) => setCreditedName(event.target.value)}
                      placeholder="Name of the person who wrote these notes"
                    />
                  </div>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Title and description can be changed. Replacing the PDF is not available here.
                </p>
                <div className="flex gap-2">
                  <Button onClick={() => void save(note)}>Save</Button>
                  <Button variant="outline" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <Link to={notePath(note)} className="font-medium hover:underline">
                    {note.title}
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {note.status} · {formatDate(note.created_at)}
                    {note.credited_name ? ` · credited to ${note.credited_name}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditingId(note.id)
                      setTitle(note.title)
                      setDescription(note.description)
                      setCreditedName(note.credited_name ?? '')
                    }}
                    disabled={note.status !== 'published'}
                  >
                    Edit
                  </Button>
                  <Button variant="destructive" onClick={() => void remove(note)}>
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
