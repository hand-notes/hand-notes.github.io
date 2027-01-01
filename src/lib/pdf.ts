import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions, type PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { LOSSLESS_REWRITE_MAX_BYTES, MAX_PDF_BYTES, WATERMARK_TEXT } from '@/lib/constants'

GlobalWorkerOptions.workerSrc = workerUrl

export async function assertPdfFile(file: File) {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF must be 15 MB or smaller.')
  }

  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer())
  const signature = String.fromCharCode(...header)
  if (!signature.startsWith('%PDF')) {
    throw new Error('Only real PDF files are allowed.')
  }
}

export async function tryLosslessPdfRewrite(file: File) {
  if (file.size > LOSSLESS_REWRITE_MAX_BYTES) {
    return { file, changed: false }
  }

  try {
    const pdf = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false })
    const saved = await pdf.save({ useObjectStreams: true })
    if (saved.byteLength >= file.size) {
      return { file, changed: false }
    }
    const copy = new Uint8Array(saved.byteLength)
    copy.set(saved)
    return {
      file: new File([copy], file.name, { type: 'application/pdf' }),
      changed: true,
    }
  } catch {
    return { file, changed: false }
  }
}

export function openPdfDocument(data: ArrayBuffer) {
  return getDocument({ data: data.slice(0) })
}

// Phones show 2 to 3 real pixels per layout pixel, so a page drawn at layout size looks blurry.
// High-density screens also get a minimum width, so pinch zoom stays readable.
const MIN_SHARP_WIDTH = 1600
// Safari on iPhone shows a blank canvas above about 16.7 million pixels.
const MAX_CANVAS_PIXELS = 12_000_000

/** Draws a page for display at `width` layout pixels, at the sharpness of the screen. */
export function renderPdfPage(page: PDFPageProxy, canvas: HTMLCanvasElement, width: number) {
  const density = Math.min(window.devicePixelRatio || 1, 3)
  const size = page.getViewport({ scale: 1 })
  // Match the screen's real pixels. On phones, also draw extra detail so pinch zoom stays readable.
  const wanted = density > 1 ? Math.max(width * density, MIN_SHARP_WIDTH) : width * density
  const largest = Math.sqrt((MAX_CANVAS_PIXELS * size.width) / size.height)
  const viewport = page.getViewport({ scale: Math.min(wanted, largest) / size.width })

  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Could not create a preview canvas.')
  }
  return page.render({ canvas, canvasContext: context, viewport })
}

export async function watermarkPdf(data: ArrayBuffer) {
  const pdf = await PDFDocument.load(data.slice(0))
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const pages = pdf.getPages()

  for (const page of pages) {
    const { width } = page.getSize()
    const fontSize = Math.max(9, Math.min(12, width / 55))
    const textWidth = font.widthOfTextAtSize(WATERMARK_TEXT, fontSize)
    page.drawText(WATERMARK_TEXT, {
      x: Math.max(16, width - textWidth - 18),
      y: 16,
      size: fontSize,
      font,
      color: rgb(0.35, 0.38, 0.42),
      opacity: 0.45,
    })
  }

  return pdf.save()
}

export function downloadBytes(bytes: Uint8Array, filename: string) {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function safePdfName(title: string) {
  const cleaned = title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-')
  return `${cleaned || 'handnote'}.pdf`
}
