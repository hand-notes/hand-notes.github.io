import { PAGE_META } from '@/lib/pageMeta'
import { usePageMeta } from '@/lib/seo'

export function TermsPage() {
  usePageMeta(PAGE_META.terms.title, PAGE_META.terms.description, { path: '/terms' })

  return (
    <article className="prose-sm mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Terms of Service</h1>
      <p className="text-muted-foreground">Last updated: 1 January 2027</p>
      <p>
        handnote is a free library for sharing handwritten study notes. By using the site, you agree
        to these terms.
      </p>
      <h2 className="text-xl font-semibold">Your uploads</h2>
      <p>
        You may upload only notes you created or have permission to share. Do not upload copyrighted
        textbook scans, leaked exam papers, or other material you do not have the right to publish.
      </p>
      <h2 className="text-xl font-semibold">Copyright</h2>
      <p>
        If you believe a note infringes your copyright, report it from the note page. Administrators
        may remove notes, stored PDF files, and BCS resource links after review. When they do, the
        person who added the item is emailed that it violated the privacy policy.
      </p>
      <h2 className="text-xl font-semibold">Acceptable use</h2>
      <p>
        Do not abuse reporting, attempt to access another user&apos;s files, or interfere with the
        service.
      </p>
      <h2 className="text-xl font-semibold">Availability</h2>
      <p>
        The service is provided as-is. Free hosting limits can change, and the site may be paused or
        upgraded if usage grows.
      </p>
    </article>
  )
}
