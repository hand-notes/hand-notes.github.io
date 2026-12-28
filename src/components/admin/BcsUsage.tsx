import { bcsRoadmap, countSubtopics } from '@/lib/bcs'
import { formatDateTime } from '@/lib/format'
import type { AdminBcsStats } from '@/lib/types'

const totalTopics = countSubtopics()

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function percentDone(done: number) {
  const percent = (done / totalTopics) * 100
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`
}

export function BcsUsage({ stats }: { stats: AdminBcsStats | null }) {
  return (
    <section className="space-y-4" aria-labelledby="bcs-usage-heading">
      <div>
        <h2 id="bcs-usage-heading" className="text-xl font-semibold tracking-tight">
          BCS roadmap usage
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          People who marked at least one topic done, skipped, or learning. Each browser counts as one
          person.
        </p>
      </div>
      {!stats ? (
        <p className="text-sm text-muted-foreground">
          BCS usage could not be loaded. If this is the first time, run
          supabase/add-bcs-progress-stats.sql in Supabase.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="People tracking progress"
              value={stats.users}
              hint={`${stats.signed_in_users} signed in`}
            />
            <Stat label="Opened BCS, last 30 days" value={stats.page_visitors_30d} />
            <Stat
              label="Active last 7 days"
              value={stats.active_7d}
              hint={`${stats.active_today} today · ${stats.active_30d} in 30 days`}
            />
            <Stat
              label="Topics marked done"
              value={stats.done_total}
              hint={`${stats.learn_total} learning · ${stats.skip_total} skipped`}
            />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-4">
              <h3 className="text-sm font-medium">Subjects people are finishing topics in</h3>
              {stats.subjects.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No topics marked done yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {stats.subjects.map((row) => {
                    const subject = bcsRoadmap.subjects.find((item) => item.id === row.id)
                    return (
                      <li key={row.id} className="flex items-center justify-between gap-3">
                        <span className="truncate text-muted-foreground">{subject?.nameEn ?? row.id}</span>
                        <span className="shrink-0 font-medium">
                          {row.users} {row.users === 1 ? 'person' : 'people'} · {row.done} done
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="text-sm font-medium">Recently active</h3>
              {stats.recent.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No progress recorded yet.</p>
              ) : (
                <div className="mt-3 max-h-80 overflow-auto">
                  <table className="w-full min-w-[26rem] text-left text-sm">
                    <thead className="text-muted-foreground">
                      <tr>
                        <th className="pb-2 pr-3 font-medium">Last active</th>
                        <th className="pb-2 pr-3 font-medium">Done</th>
                        <th className="pb-2 pr-3 font-medium">Learning</th>
                        <th className="pb-2 pr-3 font-medium">Skipped</th>
                        <th className="pb-2 font-medium">Visitor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent.map((row, index) => (
                        <tr key={`${row.first_seen_at}-${index}`} className="border-t">
                          <td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(row.last_seen_at)}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            {row.done} ({percentDone(row.done)})
                          </td>
                          <td className="py-2 pr-3">{row.learn}</td>
                          <td className="py-2 pr-3">{row.skip}</td>
                          <td className="py-2">{row.signed_in ? 'Signed in' : 'Guest'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
