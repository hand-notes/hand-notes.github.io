import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Maximize2, Menu, Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { ContributorCredit } from '@/components/notes/ContributorCredit'
import { NoteEngagement } from '@/components/notes/NoteEngagement'
import { PdfPreview } from '@/components/notes/PdfPreview'
import { ShareNoteDialog } from '@/components/notes/ShareNoteDialog'
import { useAuth } from '@/contexts/AuthProvider'
import { REPORT_REASONS } from '@/lib/constants'
import { noteCredit } from '@/lib/credit'
import { formatFileSize, formatShortDate, matchesSearch } from '@/lib/format'
import { fetchNoteByKey, fetchPdfBytes, fetchPublishedNotes } from '@/lib/notes'
import { noteMatchesKey, notePath } from '@/lib/paths'
import { downloadBytes, safePdfName, watermarkPdf } from '@/lib/pdf'
import { PAGE_META, noteMeta as notePageMeta } from '@/lib/pageMeta'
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
  const [focusMode, setFocusMode] = useState(false)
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
      setFocusMode(false)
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
        noteCredit(item).name,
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
      navigate(canonical, { replace: true, state: location.state })
    }
  }, [location.pathname, location.state, navigate, note, resourceKey])

  useEffect(() => {
    document.documentElement.toggleAttribute('data-pdf-focus', Boolean(resourceKey && focusMode))
    return () => document.documentElement.removeAttribute('data-pdf-focus')
  }, [focusMode, resourceKey])

  useEffect(() => {
    if (!focusMode) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setFocusMode(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [focusMode])

  const creditName = note ? noteCredit(note).name : null
  const noteMeta = note
    ? `${creditName ? `by ${creditName} · ` : ''}${formatFileSize(note.file_size)} · ${formatShortDate(note.created_at)}`
    : ''

  const pageMeta = note
    ? notePageMeta({
        title: note.title,
        description: note.description,
        category: note.categories?.name,
      })
    : PAGE_META.explore
  usePageMeta(pageMeta.title, pageMeta.description, {
    path: note ? notePath(note) : '/explore',
    skip: Boolean(resourceKey) && !note,
  })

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
      {focusMode ? null : (
        <aside className="hidden w-72 shrink-0 border-r bg-muted/40 md:block">{sidebar}</aside>
      )}

      {!focusMode && sidebarOpen ? (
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
            focusMode || (resourceKey && readerChromeHidden) ? 'hidden' : ''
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
            {(location.state as { noteAdded?: boolean } | null)?.noteAdded ? (
              <p role="status" className="border-b bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
                Your note was added.
              </p>
            ) : null}
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                focusMode
                  ? 'hidden'
                  : readerChromeHidden
                    ? 'grid-rows-[0fr] opacity-0'
                    : 'grid-rows-[1fr] opacity-100'
              }`}
            >
            <div className="min-h-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b px-4 py-2">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-baseline gap-3">
                  <h1 className="truncate text-lg font-semibold">{note?.title ?? 'Loading note…'}</h1>
                  {note ? (
                    <p className="hidden min-w-0 truncate text-xs text-muted-foreground sm:block">
                      {creditName ? (
                        <>
                          by{' '}
                          <ContributorCredit
                            key={note.id}
                            note={note}
                            className="font-medium text-foreground"
                          />
                          {` · `}
                        </>
                      ) : null}
                      {`${formatFileSize(note.file_size)} · ${formatShortDate(note.created_at)}`}
                    </p>
                  ) : null}
                </div>
                {note ? (
                  <p className="truncate text-xs text-muted-foreground sm:hidden">{noteMeta}</p>
                ) : null}
                {note?.description ? (
                  <p className="mt-0.5 flex items-baseline gap-1 text-sm text-muted-foreground">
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
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCommentsOpen(false)
                    setSidebarOpen(false)
                    setFocusMode(true)
                  }}
                  disabled={!pdfData}
                >
                  <Maximize2 />
                  Focus
                </Button>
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
            {readerChromeHidden && !focusMode ? (
              <div className="flex items-center gap-2 border-b px-3 py-1.5 md:hidden">
                <Button variant="outline" size="sm" onClick={() => setSidebarOpen(true)}>
                  <Menu className="size-4" />
                  Library
                </Button>
                <p className="truncate text-xs text-muted-foreground">{note?.title ?? 'Reading'}</p>
              </div>
            ) : null}
            <div className={`relative min-h-0 flex-1 ${commentsOpen && !focusMode ? 'lg:pr-80' : ''}`}>
              {focusMode ? (
                <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3">
                  <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-3 rounded-full border bg-background/95 px-3 py-1.5 shadow-lg ring-1 ring-black/5 backdrop-blur">
                    <p className="min-w-0 truncate text-sm font-medium">{note?.title ?? 'Reading'}</p>
                    {note ? (
                      <p className="hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block">{noteMeta}</p>
                    ) : null}
                    <Button className="shrink-0" variant="outline" size="sm" onClick={() => setFocusMode(false)}>
                      <Minimize2 />
                      Exit
                    </Button>
                  </div>
                </div>
              ) : null}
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
                Search notes, topics, or categories, then open a file to read the PDF here.
              </p>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              {query.trim() && visibleNotes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No notes match that search.</p>
              ) : null}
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
