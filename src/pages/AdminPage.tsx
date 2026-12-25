import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RequireAuth } from '@/components/RequireAuth'
import { useAuth } from '@/contexts/AuthProvider'
import { formatDate } from '@/lib/format'
import { fetchAdminSiteStats } from '@/lib/engagement'
import { deleteStoredPdf } from '@/lib/notes'
import { requireSupabase } from '@/lib/supabase'
import type { AdminReport, AdminSiteStats, ModerationLog } from '@/lib/types'

export function AdminPage() {
  return (
    <RequireAuth>
      <AdminDashboard />
    </RequireAuth>
  )
}

function AdminDashboard() {
  const { isAdmin, loading } = useAuth()
  const [reports, setReports] = useState<AdminReport[]>([])
  const [logs, setLogs] = useState<ModerationLog[]>([])
  const [stats, setStats] = useState<AdminSiteStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    const client = requireSupabase()
    const [reportResult, logResult, statsResult] = await Promise.all([
      client.rpc('admin_list_reports'),
      client.rpc('admin_list_logs'),
      fetchAdminSiteStats().catch(() => null),
    ])
    if (reportResult.error) throw reportResult.error
    if (logResult.error) throw logResult.error
    setReports((reportResult.data ?? []) as AdminReport[])
    setLogs((logResult.data ?? []) as ModerationLog[])
    setStats(statsResult)
  }

  useEffect(() => {
    if (!isAdmin) return
    void load().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load moderation data.')
    })
  }, [isAdmin])

  async function removeNote(report: AdminReport) {
    try {
      const { data, error: removeError } = await requireSupabase().rpc('admin_remove_note', {
        p_note_id: report.note_id,
        p_reason: report.reason,
      })
      if (removeError) throw removeError
      if (typeof data === 'string') {
        await deleteStoredPdf(data)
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
          Review reports, remove notes and their PDFs, and inspect the audit trail.
        </p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Site visits</p>
          <p className="mt-1 text-2xl font-semibold">{stats?.visit_count ?? '—'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">PDF reads</p>
          <p className="mt-1 text-2xl font-semibold">{stats?.read_count ?? '—'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Helpful marks</p>
          <p className="mt-1 text-2xl font-semibold">{stats?.helpful_count ?? '—'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Comments</p>
          <p className="mt-1 text-2xl font-semibold">{stats?.comment_count ?? '—'}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Visit totals are internal and visible on this admin page only.
      </p>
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
