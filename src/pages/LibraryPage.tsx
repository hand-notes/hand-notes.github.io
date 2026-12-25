import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Menu } from 'lucide-react'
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
import { LibrarySidebar } from '@/components/library/LibrarySidebar'
import { NoteEngagement } from '@/components/notes/NoteEngagement'
import { PdfPreview } from '@/components/notes/PdfPreview'
import { ShareNoteDialog } from '@/components/notes/ShareNoteDialog'
import { useAuth } from '@/contexts/AuthProvider'
import { REPORT_REASONS } from '@/lib/constants'
import { formatDate, formatFileSize, matchesSearch } from '@/lib/format'
import { fetchNoteByKey, fetchPdfBytes, fetchPublishedNotes } from '@/lib/notes'
import { noteFileName, noteMatchesKey, notePath, profilePath } from '@/lib/paths'
import { downloadBytes, safePdfName, watermarkPdf } from '@/lib/pdf'
import { usePageMeta } from '@/lib/seo'
import { requireSupabase } from '@/lib/supabase'
import type { Category, Note, Subject } from '@/lib/types'

export function LibraryPage() {
  const { noteKey, id } = useParams()
  const resourceKey = noteKey ?? id
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const { user, configured } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [openCategoryIds, setOpenCategoryIds] = useState<string[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [note, setNote] = useState<Note | null>(null)
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null)
  const [loadingNote, setLoadingNote] = useState(Boolean(resourceKey))
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState<string>(REPORT_REASONS[0])
  const [details, setDetails] = useState('')
  const [reportMessage, setReportMessage] = useState<string | null>(null)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [readerChromeHidden, setReaderChromeHidden] = useState(false)
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const chromeLockUntil = useRef(0)

  const categorySlug = params.get('category') ?? ''

  useEffect(() => {
    if (!configured) return
    const client = requireSupabase()
    Promise.all([
      client.from('categories').select('*').order('sort_order'),
      client.from('subjects').select('*').order('name'),
      fetchPublishedNotes({ pageSize: 500 }),
    ])
      .then(([categoryResult, subjectResult, noteResult]) => {
        if (categoryResult.error) throw categoryResult.error
        if (subjectResult.error) throw subjectResult.error
        const nextCategories = (categoryResult.data ?? []) as Category[]
        setCategories(nextCategories)
        setSubjects((subjectResult.data ?? []) as Subject[])
        setNotes(noteResult.notes)
        const selected = nextCategories.find((category) => category.slug === categorySlug)
        if (selected) {
          setOpenCategoryIds((current) =>
            current.includes(selected.id) ? current : [...current, selected.id],
          )
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load the library.')
      })
  }, [configured, categorySlug])

  useEffect(() => {
    if (!configured || !resourceKey) {
      setNote(null)
      setPdfData(null)
      setLoadingNote(false)
      setError(null)
      setReaderChromeHidden(false)
      return
    }

    let active = true
    setLoadingNote(true)
    setNote(null)
    setPdfData(null)
    setError(null)
    setReaderChromeHidden(false)
    setDescriptionOpen(false)
    fetchNoteByKey(resourceKey)
      .then(async (result) => {
        if (!active) return
        if (!result || result.status !== 'published') {
          setNote(null)
          setError('This note is not available.')
          return
        }
        setNote(result)
        setOpenCategoryIds((current) =>
          current.includes(result.category_id) ? current : [...current, result.category_id],
        )
        const bytes = await fetchPdfBytes(result.storage_path)
        if (active) setPdfData(bytes)
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this note.')
      })
      .finally(() => {
        if (active) setLoadingNote(false)
      })

    return () => {
      active = false
    }
  }, [configured, resourceKey, navigate])

  const visibleNotes = useMemo(() => {
    if (!query.trim()) return notes
    return notes.filter((item) =>
      matchesSearch(
        query,
        item.title,
        item.description,
        item.categories?.name,
        item.subjects?.name,
      ),
    )
  }, [notes, query])

  function toggleCategory(categoryId: string) {
    setOpenCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((value) => value !== categoryId)
        : [...current, categoryId],
    )
    const category = categories.find((item) => item.id === categoryId)
    if (category) {
      const next = new URLSearchParams(params)
      next.set('category', category.slug)
      setParams(next, { replace: true })
    }
  }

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

  useEffect(() => {
    if (!note || !resourceKey || !noteMatchesKey(note.id, resourceKey)) return
    const canonical = notePath(note)
    if (location.pathname !== canonical) {
      navigate(canonical, { replace: true })
    }
  }, [location.pathname, navigate, note, resourceKey])

  usePageMeta(
    note
      ? `${note.title} (${noteFileName(note)}) · hand notes`
      : 'Handwritten notes library · hand notes',
    note?.description || 'Browse and read free handwritten study notes.',
  )

  const sidebar = (
    <LibrarySidebar
      categories={categories}
      subjects={subjects}
      notes={visibleNotes}
      query={query}
      activeNoteId={note?.id}
      openCategoryIds={openCategoryIds}
      onQueryChange={setQuery}
      onToggleCategory={toggleCategory}
      onOpenNote={() => setSidebarOpen(false)}
    />
  )

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
      <aside className="hidden w-72 shrink-0 border-r bg-muted/40 md:block">{sidebar}</aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/30"
            aria-label="Close library menu"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative h-full w-72 bg-background shadow-lg">{sidebar}</div>
        </div>
      ) : null}

      <section className="flex min-w-0 flex-1 flex-col">
        <div
          className={`flex items-center gap-2 border-b px-3 py-2 md:hidden ${
            resourceKey && readerChromeHidden ? 'hidden' : ''
          }`}
        >
          <Button variant="outline" size="sm" onClick={() => setSidebarOpen(true)}>
            <Menu className="size-4" />
            Library
          </Button>
          <p className="truncate text-sm text-muted-foreground">{note?.title ?? 'Browse notes'}</p>
        </div>

        {resourceKey ? (
          <>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                readerChromeHidden ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
              }`}
            >
            <div className="min-h-0 overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap gap-2">
                  {note?.categories?.name ? <Badge variant="secondary">{note.categories.name}</Badge> : null}
                  {note?.subjects?.name ? <Badge variant="outline">{note.subjects.name}</Badge> : null}
                </div>
                <h1 className="truncate text-lg font-semibold">{note?.title ?? 'Loading note…'}</h1>
                {note ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {noteFileName(note)}
                    {' · by '}
                    <Link
                      key={note.id}
                      to={profilePath({
                        id: note.user_id,
                        display_name: note.profiles?.display_name ?? 'Contributor',
                      })}
                      className="font-medium text-foreground hover:underline"
                    >
                      {note.profiles?.display_name ?? 'Contributor'}
                    </Link>
                    {` · ${formatFileSize(note.file_size)} · ${formatDate(note.created_at)}`}
                  </p>
                ) : null}
                {note?.description ? (
                  <p className="flex items-baseline gap-1 text-sm text-muted-foreground">
                    <span className={descriptionOpen ? '' : 'line-clamp-1 min-w-0'}>{note.description}</span>
                    {note.description.length > 72 ? (
                      <button
                        type="button"
                        className="shrink-0 font-medium text-foreground hover:underline"
                        onClick={() => setDescriptionOpen((open) => !open)}
                      >
                        {descriptionOpen ? 'less' : '…'}
                      </button>
                    ) : null}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void handleDownload()} disabled={downloading || !pdfData}>
                  {downloading ? 'Preparing…' : 'Download PDF'}
                </Button>
                {note ? <ShareNoteDialog title={note.title} path={notePath(note)} /> : null}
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
            </div>
            {reportMessage ? <p className="px-4 py-2 text-sm text-muted-foreground">{reportMessage}</p> : null}
            {note ? (
              <NoteEngagement
                noteId={note.id}
                commentsOpen={commentsOpen}
                onCommentsOpenChange={setCommentsOpen}
              />
            ) : null}
            </div>
            </div>
            {readerChromeHidden ? (
              <div className="flex items-center gap-2 border-b px-3 py-1.5 md:hidden">
                <Button variant="outline" size="sm" onClick={() => setSidebarOpen(true)}>
                  <Menu className="size-4" />
                  Library
                </Button>
                <p className="truncate text-xs text-muted-foreground">{note?.title ?? 'Reading'}</p>
              </div>
            ) : null}
            <div className={`relative min-h-0 flex-1 ${commentsOpen ? 'lg:pr-80' : ''}`}>
              <PdfPreview
                data={pdfData}
                loading={loadingNote}
                error={error}
                onScrollDirection={(direction) => {
                  if (Date.now() < chromeLockUntil.current) return
                  if (direction === 'down') {
                    chromeLockUntil.current = Date.now() + 280
                    setReaderChromeHidden(true)
                  }
                  if (direction === 'up' || direction === 'top' || direction === 'end') {
                    chromeLockUntil.current = Date.now() + 280
                    setReaderChromeHidden(false)
                  }
                }}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-auto px-6 py-10">
            <div className="mx-auto max-w-2xl space-y-4">
              <h1 className="text-3xl font-semibold tracking-tight">Handwritten notes library</h1>
              <p className="text-muted-foreground">
                Open a category on the left to see its subjects and files. Click a note to read the
                PDF here.
              </p>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <div className="space-y-2">
                {visibleNotes.slice(0, 8).map((item) => (
                  <Link
                    key={item.id}
                    to={notePath(item)}
                    className="block rounded-lg border bg-card px-4 py-3 hover:bg-muted/40"
                  >
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.categories?.name} · {item.subjects?.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
