import { useCallback, useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  fetchAdminBcsResources,
  findBcsSubtopicById,
  reviewBcsResource,
  type AdminBcsResource,
} from '@/lib/bcsResources'
import { formatDate } from '@/lib/format'

export function BcsResourceReview() {
  const [items, setItems] = useState<AdminBcsResource[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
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

  async function review(item: AdminBcsResource, approve: boolean) {
    setBusyId(item.id)
    setError(null)
    try {
      await reviewBcsResource(item.id, approve)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the review.')
    }
    await load()
    setBusyId(null)
  }

  const pending = items?.filter((item) => item.status === 'pending') ?? []
  const approved = items?.filter((item) => item.status === 'approved') ?? []

  return (
    <section className="space-y-3" aria-labelledby="bcs-resources-heading">
      <div>
        <h2
          id="bcs-resources-heading"
          className="flex items-center gap-2 text-xl font-semibold tracking-tight"
        >
          BCS resources
          {pending.length ? <Badge>{pending.length} waiting</Badge> : null}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Links people sent for roadmap topics. Open each link before you approve it. To add your own,
          use the + button on a topic in the BCS roadmap.
        </p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {failed ? (
        <p className="text-sm text-muted-foreground">
          BCS resources could not be loaded. If this is the first time, run
          supabase/add-bcs-resources.sql in Supabase.
        </p>
      ) : !items ? (
        <p className="text-sm text-muted-foreground">Loading BCS resources…</p>
      ) : (
        <>
          {pending.length ? (
            <ul className="space-y-3">
              {pending.map((item) => (
                <ResourceRow key={item.id} item={item}>
                  <Button disabled={busyId !== null} onClick={() => void review(item, true)}>
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busyId !== null}
                    onClick={() => void review(item, false)}
                  >
                    Reject
                  </Button>
                </ResourceRow>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
              Nothing is waiting for approval.
            </p>
          )}
          {approved.length ? (
            <details className="rounded-xl border bg-card p-4">
              <summary className="cursor-pointer text-sm font-medium">
                Live resources ({approved.length})
              </summary>
              <ul className="mt-3 space-y-3">
                {approved.map((item) => (
                  <ResourceRow key={item.id} item={item}>
                    <Button
                      variant="outline"
                      disabled={busyId !== null}
                      onClick={() => void review(item, false)}
                    >
                      Remove
                    </Button>
                  </ResourceRow>
                ))}
              </ul>
            </details>
          ) : null}
        </>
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
