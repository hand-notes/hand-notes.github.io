import { usePageMeta } from '@/lib/seo'

export function PrivacyPage() {
  usePageMeta(
    'Privacy Policy · hand notes',
    'How hand notes stores account details, notes, and anonymous visit analytics.',
    { path: '/privacy' },
  )

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="text-muted-foreground">Last updated: 29 December 2026</p>
      <p>
        handnote uses Google sign-in through Supabase. When you sign in, we store your account ID,
        display name, and avatar so your notes can be attributed to you.
      </p>
      <h2 className="text-xl font-semibold">What we store</h2>
      <p>
        Uploaded PDF files are kept in private storage. Note titles, descriptions, categories,
        subjects, reports, comments, helpful marks, read counts, and moderation logs are stored so
        the library and takedown process can work. If an administrator uploads collected notes, they
        may add the original writer’s name so that person can be credited even without an account.
        Site visit totals are kept for the site owner.
      </p>
      <h2 className="text-xl font-semibold">Visit analytics</h2>
      <p>
        To understand how the library is used, the site stores an anonymous visitor ID in your
        browser, then saves a hashed copy with coarse visit details: page path, referring site,
        device type, language, timezone, whether you were signed in, and visit times. These details
        are shown only on the admin page. Visit event details are kept for 90 days.
      </p>
      <h2 className="text-xl font-semibold">BCS roadmap progress</h2>
      <p>
        The topics you mark on the BCS roadmap are saved in your browser. To see how many people use
        the roadmap, the site also saves how many topics you marked done, skipped, or learning, the
        number done in each subject, whether you were signed in, and when you first and last used it.
        These counts are linked to the same hashed anonymous visitor ID, not to your name or account,
        and do not include which topics you marked. They are shown only on the admin page.
      </p>
      <h2 className="text-xl font-semibold">What we do not do</h2>
      <p>
        We do not sell personal data. We do not store IP addresses or precise location for visit
        analytics. Guests can browse and download without an account. Signed-in actions such as
        upload, reporting, helpful marks, and comments are tied to your account.
      </p>
      <h2 className="text-xl font-semibold">Contact</h2>
      <p>
        For privacy or copyright questions, use the report flow on a note or contact the site
        maintainers through the GitHub organization.
      </p>
    </article>
  )
}
