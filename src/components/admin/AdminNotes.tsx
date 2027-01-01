import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AdminFold,
  AdminListFilters,
  AdminPager,
  dayKey,
  isRecent,
  pageCountFor,
  pageSlice,
  uniqueDays,
} from '@/components/admin/AdminListPanel'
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
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<'all' | 'new'>('new')
  const [day, setDay] = useState('')
  const [page, setPage] = useState(1)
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

  const searched = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!notes) return []
    if (!text) return notes
    return notes.filter(
      (note) =>
        note.title.toLowerCase().includes(text) ||
        (note.uploader_name ?? '').toLowerCase().includes(text),
    )
  }, [notes, query])

  const scoped = useMemo(() => {
    return searched.filter((note) => scope !== 'new' || isRecent(note.created_at))
  }, [searched, scope])

  const days = useMemo(() => uniqueDays(scoped.map((note) => note.created_at)), [scoped])

  const selectedDay = day && days.includes(day) ? day : ''

  const visible = useMemo(() => {
    return scoped.filter((note) => !selectedDay || dayKey(note.created_at) === selectedDay)
  }, [scoped, selectedDay])

  const pageCount = pageCountFor(visible.length)
  const currentPage = Math.min(page, pageCount)
  const pageItems = pageSlice(visible, currentPage)

  useEffect(() => {
    setPage(1)
  }, [query, scope, selectedDay])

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
    <div className="space-y-2">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-800">{notice}</p> : null}
      <AdminFold
        id="admin-notes-heading"
        title="Notes"
        count={notes?.length}
        newCount={notes?.filter((note) => isRecent(note.created_at)).length}
        open={open}
        onOpenChange={setOpen}
      >
      <p className="text-sm text-muted-foreground">
        Newest notes are shown first, five at a time. New means added in the last 7 days. Remove a
        note and its PDF. The person who added it gets an email saying it violated the privacy policy.
      </p>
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
          <AdminListFilters
            id="admin-notes-day"
            scope={scope}
            onScopeChange={setScope}
            day={selectedDay}
            onDayChange={setDay}
            days={days}
          />
          {visible.length === 0 ? (
            <p className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
              {notes.length === 0
                ? 'No published notes yet.'
                : scope === 'new' && !query && !day
                  ? 'No new notes in the last 7 days. Choose All to see older notes.'
                  : 'No notes match that filter.'}
            </p>
          ) : (
            <>
              <ul className="space-y-3">
                {pageItems.map((note) => (
                  <li
                    key={note.id}
                    className="flex flex-col gap-3 rounded-xl border bg-background p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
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
              <AdminPager page={currentPage} pageCount={pageCount} onPageChange={setPage} />
            </>
          )}
        </>
      )}
      </AdminFold>
    </div>
  )
}
