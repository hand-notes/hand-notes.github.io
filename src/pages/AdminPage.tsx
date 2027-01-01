import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RequireAuth } from '@/components/RequireAuth'
import { useAuth } from '@/contexts/AuthProvider'
import { formatDate, formatDateTime } from '@/lib/format'
import { AdminNotes } from '@/components/admin/AdminNotes'
import { BcsResourceReview } from '@/components/admin/BcsResourceReview'
import { BcsUsage } from '@/components/admin/BcsUsage'
import { NOTE_REMOVAL_REASON, notifyDeletion } from '@/lib/deletionEmail'
import {
  fetchAdminBcsStats,
  fetchAdminSiteStats,
  fetchAdminVisitDetails,
  isTrackingExcluded,
} from '@/lib/engagement'
import { deleteStoredPdf } from '@/lib/notes'
import { requireSupabase } from '@/lib/supabase'
import { usePageMeta } from '@/lib/seo'
import type {
  AdminBcsStats,
  AdminReport,
  AdminSiteStats,
  AdminVisitCount,
  AdminVisitDetails,
  ModerationLog,
} from '@/lib/types'

export function AdminPage() {
  usePageMeta('Admin · hand notes', 'Admin moderation and visitor details.', {
    path: '/admin',
    index: false,
  })
  return (
    <RequireAuth>
      <AdminDashboard />
    </RequireAuth>
  )
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  )
}

function CountList({ title, rows }: { title: string; rows: AdminVisitCount[] }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm font-medium">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {rows.map((row) => (
            <li key={`${title}-${row.label}`} className="flex items-center justify-between gap-3">
              <span className="truncate text-muted-foreground">{row.label}</span>
              <span className="font-medium">{row.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AdminDashboard() {
  const { isAdmin, loading } = useAuth()
  const [reports, setReports] = useState<AdminReport[]>([])
  const [logs, setLogs] = useState<ModerationLog[]>([])
  const [stats, setStats] = useState<AdminSiteStats | null>(null)
  const [details, setDetails] = useState<AdminVisitDetails | null>(null)
  const [bcsStats, setBcsStats] = useState<AdminBcsStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const client = requireSupabase()
    const [reportResult, logResult, statsResult, detailsResult, bcsResult] = await Promise.all([
      client.rpc('admin_list_reports'),
      client.rpc('admin_list_logs'),
      fetchAdminSiteStats().catch(() => null),
      fetchAdminVisitDetails().catch(() => null),
      fetchAdminBcsStats().catch(() => null),
    ])
    if (reportResult.error) throw reportResult.error
    if (logResult.error) throw logResult.error
    setReports((reportResult.data ?? []) as AdminReport[])
    setLogs((logResult.data ?? []) as ModerationLog[])
    setStats(statsResult)
    setDetails(detailsResult)
    setBcsStats(bcsResult)
  }

  useEffect(() => {
    if (!isAdmin) return
    void load().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load moderation data.')
    })
  }, [isAdmin])

  async function removeNote(report: AdminReport) {
    const confirmed = window.confirm(
      `Remove “${report.note_title}”? The person who added it will get an email with this reason:\n\n${NOTE_REMOVAL_REASON}`,
    )
    if (!confirmed) return
    setError(null)
    setNotice(null)
    try {
      const { data, error: removeError } = await requireSupabase().rpc('admin_remove_note', {
        p_note_id: report.note_id,
        p_reason: NOTE_REMOVAL_REASON,
      })
      if (removeError) throw removeError
      if (typeof data === 'string') {
        await deleteStoredPdf(data)
      }
      try {
        setNotice(await notifyDeletion('note', report.note_id))
      } catch (emailError) {
        setError(
          emailError instanceof Error
            ? emailError.message
            : 'The note was removed, but the email could not be sent.',
        )
      }
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the note.')
    }
  }

  async function dismissReport(report: AdminReport) {
    try {
      const { error: dismissError } = await requireSupabase().rpc('admin_dismiss_report', {
        p_report_id: report.id,
        p_reason: 'Dismissed after review',
      })
      if (dismissError) throw dismissError
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not dismiss the report.')
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Checking admin access…</p>
  if (!isAdmin) return <p className="text-sm text-destructive">Admin access is required.</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin moderation</h1>
        <p className="mt-2 text-muted-foreground">
          Review notes, BCS resources, reports, unique visitors, and the audit trail. You get an email
          when someone adds a note or BCS link. New items from the last 7 days are marked on those
          lists. When you remove a note or link, the person who added it gets an email saying it
          violated the privacy policy.
        </p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notice ? <p className="text-sm text-emerald-800">{notice}</p> : null}
      <AdminNotes onRemoved={load} />
      <BcsResourceReview />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Unique visitors" value={stats?.unique_visitor_count ?? '—'} />
        <StatCard label="Site visits" value={stats?.visit_count ?? '—'} />
        <StatCard label="Page views" value={stats?.page_view_count ?? '—'} />
        <StatCard label="Returning visitors" value={stats?.returning_visitor_count ?? '—'} />
        <StatCard label="Unique today" value={stats?.unique_today ?? '—'} />
        <StatCard label="Unique last 7 days" value={stats?.unique_7d ?? '—'} />
        <StatCard label="Unique last 30 days" value={stats?.unique_30d ?? '—'} />
        <StatCard label="PDF reads" value={stats?.read_count ?? '—'} />
        <StatCard label="Helpful marks" value={stats?.helpful_count ?? '—'} />
        <StatCard label="Comments" value={stats?.comment_count ?? '—'} />
      </div>
      <p className="text-xs text-muted-foreground">
        Visitor totals are internal and visible on this admin page only. Unique visitors use an
        anonymous browser ID. Details include page, referring site, device type, language, timezone,
        and whether the visitor was signed in.
        {isTrackingExcluded()
          ? ' Your activity in this browser is not counted, even after you sign out.'
          : ''}
      </p>
      {!details ? (
        <p className="text-sm text-muted-foreground">
          Run supabase/add-unique-visitors.sql in Supabase to show visitor details.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <CountList title="Top pages, last 30 days" rows={details.top_pages} />
            <CountList title="Referring sites" rows={details.referrers} />
            <CountList title="Devices" rows={details.devices} />
            <CountList title="Languages" rows={details.languages} />
            <CountList title="Timezones" rows={details.timezones} />
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-medium">Recent visits</p>
            {details.recent_visits.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No visits recorded yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="pb-2 pr-3 font-medium">When</th>
                      <th className="pb-2 pr-3 font-medium">Page</th>
                      <th className="pb-2 pr-3 font-medium">From</th>
                      <th className="pb-2 pr-3 font-medium">Device</th>
                      <th className="pb-2 pr-3 font-medium">Language</th>
                      <th className="pb-2 font-medium">Visitor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.recent_visits.map((visit, index) => (
                      <tr key={`${visit.created_at}-${index}`} className="border-t">
                        <td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(visit.created_at)}</td>
                        <td className="py-2 pr-3">{visit.path ?? '/'}</td>
                        <td className="py-2 pr-3">{visit.referrer_host || 'direct'}</td>
                        <td className="py-2 pr-3">{visit.device_class || 'unknown'}</td>
                        <td className="py-2 pr-3">{visit.language || 'unknown'}</td>
                        <td className="py-2">
                          {visit.signed_in ? 'Signed in' : 'Guest'}
                          {visit.new_session ? ' · new visit' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      <BcsUsage stats={bcsStats} />
      <Tabs defaultValue="reports">
        <TabsList>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="logs">Audit trail</TabsTrigger>
        </TabsList>
        <TabsContent value="reports" className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-xl border bg-muted/30 p-8 text-sm text-muted-foreground">
              No reports yet.
            </div>
          ) : null}
          {reports.map((report) => (
            <div key={report.id} className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={report.status === 'open' ? 'default' : 'secondary'}>{report.status}</Badge>
                <Badge variant="outline">{report.note_status}</Badge>
                <span className="text-sm text-muted-foreground">{formatDate(report.created_at)}</span>
              </div>
              <div>
                <Link to={`/notes/${report.note_id}`} className="font-medium hover:underline">
                  {report.note_title}
                </Link>
                <p className="mt-1 text-sm">
                  {report.reason}
                  {report.details ? ` — ${report.details}` : ''}
                </p>
                <p className="text-sm text-muted-foreground">Reported by {report.reporter_name}</p>
              </div>
              {report.status === 'open' ? (
                <div className="flex flex-wrap gap-2">
                  <Button variant="destructive" onClick={() => void removeNote(report)}>
                    Remove note and PDF
                  </Button>
                  <Button variant="outline" onClick={() => void dismissReport(report)}>
                    Dismiss report
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </TabsContent>
        <TabsContent value="logs" className="space-y-3">
          {logs.length === 0 ? (
            <div className="rounded-xl border bg-muted/30 p-8 text-sm text-muted-foreground">
              No moderation actions yet.
            </div>
          ) : null}
          {logs.map((log) => (
            <div key={log.id} className="rounded-xl border bg-card p-4 text-sm">
              <p className="font-medium">
                {log.action} by {log.actor_name}
              </p>
              <p className="text-muted-foreground">
                {formatDate(log.created_at)}
                {log.reason ? ` · ${log.reason}` : ''}
              </p>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
