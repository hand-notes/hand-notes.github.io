import { useEffect, useRef, useState, type RefObject } from 'react'
import { Minus, Plus } from 'lucide-react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { Button } from '@/components/ui/button'
import { openPdfDocument, renderPdfPage } from '@/lib/pdf'

type PdfPreviewProps = {
  data: ArrayBuffer | null
  loading?: boolean
  error?: string | null
  onScrollDirection?: (direction: 'up' | 'down' | 'top' | 'end') => void
}

const ZOOM_STEPS = [0.75, 1, 1.25, 1.5, 2]

export function PdfPreview({ data, loading, error, onScrollDirection }: PdfPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const lastScrollTop = useRef(0)
  const onScrollDirectionRef = useRef(onScrollDirection)
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [width, setWidth] = useState(720)
  const [zoom, setZoom] = useState(1)

  onScrollDirectionRef.current = onScrollDirection

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const update = () => setWidth(Math.max(240, node.clientWidth - 32))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [data, loading, error, renderError])

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    lastScrollTop.current = node.scrollTop

    function handleScroll() {
      const scroller = containerRef.current
      const notify = onScrollDirectionRef.current
      if (!scroller || !notify) return
      const { scrollTop, clientHeight, scrollHeight } = scroller
      const atTop = scrollTop <= 8
      const atEnd = scrollTop + clientHeight >= scrollHeight - 24
      if (atTop) notify('top')
      else if (atEnd) notify('end')
      else if (scrollTop > lastScrollTop.current + 6) notify('down')
      else if (scrollTop < lastScrollTop.current - 6) notify('up')
      lastScrollTop.current = scrollTop
    }

    node.addEventListener('scroll', handleScroll, { passive: true })
    return () => node.removeEventListener('scroll', handleScroll)
  }, [data, loading, error, renderError, pdf])

  useEffect(() => {
    let cancelled = false
    setPdf(null)
    setPageCount(0)
    setRenderError(null)
    setZoom(1)
    if (!data) return

    const loadingTask = openPdfDocument(data)
    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          void loadingTask.destroy()
          return
        }
        setPdf(doc)
        setPageCount(doc.numPages)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Could not preview this PDF.')
        }
      })

    return () => {
      cancelled = true
      void loadingTask.destroy()
    }
  }, [data])

  function changeZoom(direction: -1 | 1) {
    setZoom((current) => {
      const index = ZOOM_STEPS.findIndex((step) => step === current)
      const nextIndex = Math.min(ZOOM_STEPS.length - 1, Math.max(0, (index === -1 ? 1 : index) + direction))
      return ZOOM_STEPS[nextIndex]
    })
  }

  if (loading) {
    return <div className="p-8 text-sm text-muted-foreground">Loading preview…</div>
  }

  if (error || renderError) {
    return <div className="p-8 text-sm text-destructive">{error || renderError}</div>
  }

  if (!data) {
    return <div className="p-8 text-sm text-muted-foreground">Select a note from the left to read it here.</div>
  }

  const pageWidth = Math.round(width * zoom)

  return (
    <div className="relative h-full min-h-0">
      <div
        ref={containerRef}
        tabIndex={0}
        aria-label="PDF pages"
        className="h-full overflow-auto scroll-smooth bg-[#ece7dc] px-4 py-6 pb-20 outline-none"
      >
        <div className="mx-auto flex flex-col gap-4" style={{ width: pageWidth, maxWidth: 'none' }}>
          {pdf
            ? Array.from({ length: pageCount }, (_, index) => (
                <PdfPageCanvas
                  key={`${pageCount}-${index + 1}-${pageWidth}`}
                  pdf={pdf}
                  pageNumber={index + 1}
                  width={pageWidth}
                  scrollerRef={containerRef}
                />
              ))
            : (
              <p className="text-sm text-muted-foreground">Opening PDF…</p>
            )}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border bg-background/95 px-2 py-1 shadow-lg ring-1 ring-black/5 backdrop-blur">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => changeZoom(-1)}
            disabled={zoom <= ZOOM_STEPS[0]}
            aria-label="Zoom out"
          >
            <Minus />
          </Button>
          <span className="min-w-12 text-center text-sm font-medium">{Math.round(zoom * 100)}%</span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => changeZoom(1)}
            disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
            aria-label="Zoom in"
          >
            <Plus />
          </Button>
          <span className="mx-1 h-4 w-px bg-border" />
          <Button variant="ghost" size="sm" onClick={() => setZoom(1)}>
            Fit
          </Button>
        </div>
      </div>
    </div>
  )
}

function PdfPageCanvas({
  pdf,
  pageNumber,
  width,
  scrollerRef,
}: {
  pdf: PDFDocumentProxy
  pageNumber: number
  width: number
  scrollerRef: RefObject<HTMLDivElement | null>
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [near, setNear] = useState(false)
  // A4 until the real page size is known, so the page keeps its place while loading.
  const [ratio, setRatio] = useState(1 / Math.SQRT2)

  // Sharp pages use a lot of memory, so only the pages close to the screen are drawn.
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new IntersectionObserver(
      (entries) => setNear(entries[entries.length - 1].isIntersecting),
      { root: scrollerRef.current, rootMargin: '100% 0px' },
    )
    observer.observe(frame)
    return () => observer.disconnect()
  }, [scrollerRef])

  useEffect(() => {
    let cancelled = false
    pdf
      .getPage(pageNumber)
      .then((page) => {
        const size = page.getViewport({ scale: 1 })
        if (!cancelled) setRatio(size.width / size.height)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [pdf, pageNumber])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !near) return
    let cancelled = false
    let task: RenderTask | null = null

    pdf
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return
        task = renderPdfPage(page, canvas, width)
        return task.promise
      })
      .catch((err: unknown) => {
        if (!cancelled) console.error(err)
      })

    return () => {
      cancelled = true
      task?.cancel()
      // Frees the memory of a page that has scrolled away.
      canvas.width = 0
      canvas.height = 0
    }
  }, [near, pdf, pageNumber, width])

  return (
    <figure className="overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-black/5">
      <div ref={frameRef} style={{ aspectRatio: ratio }}>
        <canvas ref={canvasRef} className="block size-full" />
      </div>
      <figcaption className="border-t px-3 py-1 text-center text-xs text-muted-foreground">
        Page {pageNumber}
      </figcaption>
    </figure>
  )
}
