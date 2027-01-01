import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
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
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<'all' | 'new'>('new')
  const [day, setDay] = useState('')
  const [page, setPage] = useState(1)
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

  const scoped = useMemo(() => {
    return (items ?? []).filter((item) => scope !== 'new' || isRecent(item.created_at))
  }, [items, scope])

  const days = useMemo(() => uniqueDays(scoped.map((item) => item.created_at)), [scoped])

  const selectedDay = day && days.includes(day) ? day : ''

  const visible = useMemo(() => {
    return scoped.filter((item) => !selectedDay || dayKey(item.created_at) === selectedDay)
  }, [scoped, selectedDay])

  const pageCount = pageCountFor(visible.length)
  const currentPage = Math.min(page, pageCount)
  const pageItems = pageSlice(visible, currentPage)

  useEffect(() => {
    setPage(1)
  }, [scope, selectedDay])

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
    <div className="space-y-2">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-800">{notice}</p> : null}
      <AdminFold
        id="bcs-resources-heading"
        title="BCS resources"
        count={items?.length}
        newCount={items?.filter((item) => isRecent(item.created_at)).length}
        open={open}
        onOpenChange={setOpen}
      >
      <p className="text-sm text-muted-foreground">
        Newest links are shown first, five at a time. New means added in the last 7 days. Open a link
        to check it, and remove it if it should not stay. The person who added it then gets an email
        saying it violated the privacy policy.
      </p>
      {failed ? (
        <p className="text-sm text-muted-foreground">
          BCS resources could not be loaded. If this is the first time, run
          supabase/add-bcs-resources.sql and supabase/bcs-resources-go-live.sql in Supabase.
        </p>
      ) : !items ? (
        <p className="text-sm text-muted-foreground">Loading BCS resources…</p>
      ) : (
        <>
          <AdminListFilters
            id="admin-bcs-day"
            scope={scope}
            onScopeChange={setScope}
            day={selectedDay}
            onDayChange={setDay}
            days={days}
          />
          {visible.length === 0 ? (
            <p className="rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
              {items.length === 0
                ? 'No one has added a link yet.'
                : scope === 'new' && !day
                  ? 'No new links in the last 7 days. Choose All to see older links.'
                  : 'No links match that date.'}
            </p>
          ) : (
            <>
              <ul className="space-y-3">
                {pageItems.map((item) => (
                  <ResourceRow key={item.id} item={item}>
                    <Button variant="outline" disabled={busyId !== null} onClick={() => void remove(item)}>
                      Remove
                    </Button>
                  </ResourceRow>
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

function ResourceRow({ item, children }: { item: AdminBcsResource; children: React.ReactNode }) {
  const match = findBcsSubtopicById(item.subtopic_id)
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-background p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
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
