import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PdfPreview } from '@/components/notes/PdfPreview'
import { useAuth } from '@/contexts/AuthProvider'
import { REPORT_REASONS } from '@/lib/constants'
import { formatDate, formatFileSize } from '@/lib/format'
import { fetchNoteById, fetchPdfBytes } from '@/lib/notes'
import { profilePath } from '@/lib/paths'
import { downloadBytes, safePdfName, watermarkPdf } from '@/lib/pdf'
import { requireSupabase } from '@/lib/supabase'
import type { Note } from '@/lib/types'

export function NoteDetailPage() {
  const { id } = useParams()
  const { user, configured } = useAuth()
  const [note, setNote] = useState<Note | null>(null)
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState<string>(REPORT_REASONS[0])
  const [details, setDetails] = useState('')
  const [reportMessage, setReportMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!configured || !id) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    fetchNoteById(id)
      .then(async (result) => {
        if (!active) return
        if (!result || result.status !== 'published') {
          setNote(null)
          setError('This note is not available.')
          return
        }
        setNote(result)
        const bytes = await fetchPdfBytes(result.storage_path)
        if (active) setPdfData(bytes)
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this note.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [configured, id])

  async function handleDownload() {
    if (!pdfData || !note) return
    setDownloading(true)
    try {
      const watermarked = await watermarkPdf(pdfData)
      downloadBytes(watermarked, safePdfName(note.title))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare the download.')
    } finally {
      setDownloading(false)
    }
  }

  async function handleReport() {
    if (!note) return
    if (!user) {
      setReportMessage('Sign in to report a note.')
      return
    }
    try {
      const { error: reportError } = await requireSupabase().rpc('submit_note_report', {
        p_note_id: note.id,
        p_reason: reason,
        p_details: details,
      })
      if (reportError) throw reportError
      setReportMessage('Report submitted. Thank you.')
      setReportOpen(false)
    } catch (err) {
      setReportMessage(err instanceof Error ? err.message : 'Could not submit the report.')
    }
  }

  if (!configured) return <p className="text-sm text-muted-foreground">Supabase is not configured yet.</p>
  if (loading) return <p className="text-sm text-muted-foreground">Loading note…</p>
  if (error || !note) return <p className="text-sm text-destructive">{error ?? 'Note not found.'}</p>

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
      <PdfPreview data={pdfData} />
      <aside className="space-y-5">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {note.categories?.name ? <Badge variant="secondary">{note.categories.name}</Badge> : null}
            {note.subjects?.name ? <Badge variant="outline">{note.subjects.name}</Badge> : null}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">{note.title}</h1>
          <p className="text-muted-foreground">{note.description || 'No description provided.'}</p>
        </div>
        <dl className="space-y-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Contributor</dt>
            <dd>
              <Link
                to={profilePath({
                  id: note.user_id,
                  display_name: note.profiles?.display_name ?? 'Contributor',
                })}
                className="hover:underline"
              >
                {note.profiles?.display_name ?? 'Contributor'}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Uploaded</dt>
            <dd>{formatDate(note.created_at)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">File size</dt>
            <dd>{formatFileSize(note.file_size)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void handleDownload()} disabled={downloading || !pdfData}>
            {downloading ? 'Preparing download…' : 'Download PDF'}
          </Button>
          <Dialog open={reportOpen} onOpenChange={setReportOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">Report</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Report this note</DialogTitle>
                <DialogDescription>
                  Tell us why this note should be reviewed. Duplicate open reports are blocked.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REPORT_REASONS.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="details">Details</Label>
                  <Textarea
                    id="details"
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    placeholder="Optional details"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={() => void handleReport()}>Submit report</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        {reportMessage ? <p className="text-sm text-muted-foreground">{reportMessage}</p> : null}
      </aside>
    </div>
  )
}
