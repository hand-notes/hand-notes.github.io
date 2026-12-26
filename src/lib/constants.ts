export const SITE_NAME = 'handnote'
export const SITE_URL = 'https://hand-notes.github.io/'
export const STORAGE_BUCKET = 'note-pdfs'
export const MAX_PDF_BYTES = 15 * 1024 * 1024
export const LARGE_PDF_HINT_BYTES = 8 * 1024 * 1024
export const LOSSLESS_REWRITE_MAX_BYTES = 25 * 1024 * 1024
export const PDF_COMPRESS_URL = 'https://www.adobe.com/acrobat/online/compress-pdf.html'
export const MAX_COMMENT_LENGTH = 280
export const MAX_TITLE_LENGTH = 120
export const MAX_DESCRIPTION_LENGTH = 2000
export const MAX_TOPIC_LENGTH = 60
export const MAX_CATEGORY_LENGTH = 60
export const MAX_CREDITED_NAME_LENGTH = 80
export const SIGNED_URL_TTL_SECONDS = 120
export const PAGE_SIZE = 12
export const WATERMARK_TEXT = `${SITE_NAME} · ${SITE_URL}`

export const REPORT_REASONS = [
  'Copyright or textbook scan',
  'Exam paper or leaked assessment',
  'Inappropriate content',
  'Spam or misleading',
  'Other',
] as const
