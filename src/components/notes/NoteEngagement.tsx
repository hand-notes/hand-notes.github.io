import { useEffect, useState } from 'react'
import { MessageSquare, ThumbsUp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { SignInDialog } from '@/components/auth/SignInDialog'
import { useAuth } from '@/contexts/AuthProvider'
import { MAX_COMMENT_LENGTH } from '@/lib/constants'
import {
  addNoteComment,
  deleteNoteComment,
  fetchNoteEngagement,
  recordNoteRead,
  toggleNoteHelpful,
} from '@/lib/engagement'
import { formatDate } from '@/lib/format'
import type { NoteEngagement as Engagement } from '@/lib/types'

type NoteEngagementProps = {
  noteId: string
  commentsOpen: boolean
  onCommentsOpenChange: (open: boolean) => void
}

export function NoteEngagement({ noteId, commentsOpen, onCommentsOpenChange }: NoteEngagementProps) {
  const { user, loading } = useAuth()
  const [engagement, setEngagement] = useState<Engagement | null>(null)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const [signInAction, setSignInAction] = useState('continue')

  async function load() {
    const next = await fetchNoteEngagement(noteId)
    setEngagement(next)
  }

  useEffect(() => {
    let active = true
    setEngagement(null)
    setError(null)
    setComment('')
    // Wait for the admin check so an admin's read is not counted.
    if (loading) return

    recordNoteRead(noteId)
      .then(() => fetchNoteEngagement(noteId))
      .then((next) => {
        if (!active) return
        setEngagement(next)
      })
      .catch(() => {
        if (active) setError('Engagement features need supabase/add-engagement.sql on the database.')
      })

    return () => {
      active = false
    }
  }, [loading, noteId])

  function requireSignIn(action: string) {
    if (user) return true
    setSignInAction(action)
    setSignInOpen(true)
    return false
  }

  async function handleHelpful() {
    if (!requireSignIn('mark this note helpful')) return
    try {
      const helpfulCount = await toggleNoteHelpful(noteId)
      setEngagement((current) =>
        current
          ? {
              ...current,
              helpful_count: helpfulCount,
              viewer_helpful: !current.viewer_helpful,
            }
          : current,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update helpful.')
    }
  }

  async function handleComment() {
    if (!requireSignIn('comment')) return
    const body = comment.trim()
    if (!body) return
    setSaving(true)
    setError(null)
    try {
      await addNoteComment(noteId, body)
      setComment('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post the comment.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(commentId: string) {
    try {
      await deleteNoteComment(commentId)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the comment.')
    }
  }

  const commentsPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <p className="font-medium">Comments{engagement ? ` · ${engagement.comments.length}` : ''}</p>
        <Button
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          onClick={() => onCommentsOpenChange(false)}
          aria-label="Close comments"
        >
          <X />
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {engagement?.comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        ) : null}
        {engagement?.comments.map((item) => (
          <div key={item.id} className="rounded-lg border bg-card px-3 py-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm">
                <span className="font-medium">{item.display_name}</span>
                <span className="text-muted-foreground"> · {formatDate(item.created_at)}</span>
              </p>
              {user?.id === item.user_id ? (
                <Button variant="ghost" size="xs" onClick={() => void handleDelete(item.id)}>
                  Delete
                </Button>
              ) : null}
            </div>
            <p className="mt-1 text-sm">{item.body}</p>
          </div>
        ))}
      </div>
      <div className="space-y-2 border-t px-4 py-3">
        <Textarea
          value={comment}
          maxLength={MAX_COMMENT_LENGTH}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Short comment"
          className="min-h-16"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {comment.trim().length}/{MAX_COMMENT_LENGTH}
          </p>
          <Button size="sm" disabled={saving || !comment.trim()} onClick={() => void handleComment()}>
            {saving ? 'Posting…' : 'Post comment'}
          </Button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </div>
  )

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
        <p className="text-sm text-muted-foreground">
          {engagement ? `${engagement.read_count} reads` : 'Loading activity…'}
        </p>
        <Button
          variant={engagement?.viewer_helpful ? 'default' : 'outline'}
          size="sm"
          onClick={() => void handleHelpful()}
        >
          <ThumbsUp className="size-3.5" />
          Helpful{engagement ? ` · ${engagement.helpful_count}` : ''}
        </Button>
        <Button variant="outline" size="sm" onClick={() => onCommentsOpenChange(!commentsOpen)}>
          <MessageSquare className="size-3.5" />
          Comments{engagement ? ` · ${engagement.comments.length}` : ''}
        </Button>
        {error && !commentsOpen ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>

      {commentsOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            aria-label="Close comments"
            onClick={() => onCommentsOpenChange(false)}
          />
          <aside className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,20rem)] flex-col border-l bg-background shadow-lg lg:top-[61px] lg:z-30 lg:w-80">
            {commentsPanel}
          </aside>
        </>
      ) : null}

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} action={signInAction} />
    </>
  )
}
