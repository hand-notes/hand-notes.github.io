import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NOTE_REMOVAL_REASON, notifyDeletion } from '@/lib/deletionEmail'
import { formatDate } from '@/lib/format'
import { deleteStoredPdf } from '@/lib/notes'
import { requireSupabase } from '@/lib/supabase'

type AdminNote = {
  id: string
  title: string
  uploader_name: string | null
  created_at: string
}

export function AdminNotes({ onRemoved }: { onRemoved?: () => Promise<void> }) {
  const [notes, setNotes] = useState<AdminNote[] | null>(null)
  const [query, setQuery] = useState('')
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error: listError } = await requireSupabase().rpc('admin_list_notes')
    if (listError) throw listError
    setNotes((data ?? []) as AdminNote[])
    setFailed(false)
  }, [])

  useEffect(() => {
    void load().catch(() => setFailed(true))
  }, [load])

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text || !notes) return notes ?? []
    return notes.filter(
      (note) =>
        note.title.toLowerCase().includes(text) ||
        (note.uploader_name ?? '').toLowerCase().includes(text),
    )
  }, [notes, query])

  async function remove(note: AdminNote) {
    const confirmed = window.confirm(
      `Remove “${note.title}”? The person who added it will get an email with this reason:\n\n${NOTE_REMOVAL_REASON}`,
    )
    if (!confirmed) return
    setBusyId(note.id)
    setError(null)
    setNotice(null)
    try {
      const { data, error: removeError } = await requireSupabase().rpc('admin_remove_note', {
        p_note_id: note.id,
        p_reason: NOTE_REMOVAL_REASON,
      })
      if (removeError) throw removeError
      if (typeof data === 'string') {
        await deleteStoredPdf(data).catch(() => undefined)
      }
      try {
        setNotice(await notifyDeletion('note', note.id))
      } catch (emailError) {
        setError(
          emailError instanceof Error
            ? emailError.message
            : 'The note was removed, but the email could not be sent.',
        )
      }
      await load()
      await onRemoved?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the note.')
    }
    setBusyId(null)
  }

  return (
    <section className="space-y-3" aria-labelledby="admin-notes-heading">
      <div>
        <h2 id="admin-notes-heading" className="text-xl font-semibold tracking-tight">
          Notes
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Remove a note and its PDF. The person who added it gets an email saying it violated the
          privacy policy.
        </p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-800">{notice}</p> : null}
      {failed ? (
        <p className="text-sm text-muted-foreground">
          Notes could not be loaded. Run supabase/notify-deletions.sql in Supabase first.
        </p>
      ) : !notes ? (
        <p className="text-sm text-muted-foreground">Loading notes…</p>
      ) : (
        <>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes or uploaders"
            aria-label="Search notes"
          />
          {visible.length === 0 ? (
            <p className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
              {notes.length === 0 ? 'No published notes yet.' : 'No notes match that search.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {visible.map((note) => (
                <li
                  key={note.id}
                  className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <Link to={`/notes/${note.id}`} className="font-medium hover:underline">
                      {note.title}
                    </Link>
                    <p className="text-muted-foreground">
                      Added by {note.uploader_name ?? 'a deleted account'} on {formatDate(note.created_at)}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    disabled={busyId !== null}
                    onClick={() => void remove(note)}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
