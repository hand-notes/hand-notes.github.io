import { useCallback, useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  fetchAdminBcsResources,
  findBcsSubtopicById,
  reviewBcsResource,
  type AdminBcsResource,
} from '@/lib/bcsResources'
import { RESOURCE_REMOVAL_REASON, notifyDeletion } from '@/lib/deletionEmail'
import { formatDate } from '@/lib/format'

export function BcsResourceReview() {
  const [items, setItems] = useState<AdminBcsResource[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setItems(await fetchAdminBcsResources())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function remove(item: AdminBcsResource) {
    const confirmed = window.confirm(
      `Remove “${item.title}”? The person who added it will get an email with this reason:\n\n${RESOURCE_REMOVAL_REASON}`,
    )
    if (!confirmed) return
    setBusyId(item.id)
    setError(null)
    setNotice(null)
    try {
      await reviewBcsResource(item.id, false)
      try {
        setNotice(await notifyDeletion('resource', item.id))
      } catch (emailError) {
        setError(
          emailError instanceof Error
            ? emailError.message
            : 'The link was removed, but the email could not be sent.',
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the link.')
    }
    await load()
    setBusyId(null)
  }

  return (
    <section className="space-y-3" aria-labelledby="bcs-resources-heading">
      <div>
        <h2
          id="bcs-resources-heading"
          className="flex items-center gap-2 text-xl font-semibold tracking-tight"
        >
          BCS resources
          {items?.length ? <Badge>{items.length} live</Badge> : null}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Links people add to roadmap topics go live right away and appear here. Open a link to check
          it, and remove it if it should not stay. The person who added it then gets an email saying
          it violated the privacy policy. To add your own, use the + button on a topic.
        </p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-800">{notice}</p> : null}
      {failed ? (
        <p className="text-sm text-muted-foreground">
          BCS resources could not be loaded. If this is the first time, run
          supabase/add-bcs-resources.sql and supabase/bcs-resources-go-live.sql in Supabase.
        </p>
      ) : !items ? (
        <p className="text-sm text-muted-foreground">Loading BCS resources…</p>
      ) : items.length ? (
        <ul className="space-y-3">
          {items.map((item) => (
            <ResourceRow key={item.id} item={item}>
              <Button variant="outline" disabled={busyId !== null} onClick={() => void remove(item)}>
                Remove
              </Button>
            </ResourceRow>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
          No one has added a link yet.
        </p>
      )}
    </section>
  )
}

function ResourceRow({ item, children }: { item: AdminBcsResource; children: React.ReactNode }) {
  const match = findBcsSubtopicById(item.subtopic_id)
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{item.title}</p>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block break-all text-primary underline underline-offset-4"
        >
          {item.url}
        </a>
        <p className="text-muted-foreground">
          {match
            ? `${match.roadmap.examName} · ${match.subject.nameEn} · ${match.topic.nameEn} · ${match.subtopic.nameBn}`
            : `Unknown topic (${item.subtopic_id})`}
        </p>
        <p className="text-muted-foreground">
          Added by {item.submitter_name ?? 'a deleted account'} on {formatDate(item.created_at)}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </li>
  )
}
