export function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="text-muted-foreground">Last updated: 26 December 2026</p>
      <p>
        handnote uses Google sign-in through Supabase. When you sign in, we store your account ID,
        display name, and avatar so your notes can be attributed to you.
      </p>
      <h2 className="text-xl font-semibold">What we store</h2>
      <p>
        Uploaded PDF files are kept in private storage. Note titles, descriptions, categories,
        subjects, reports, comments, helpful marks, read counts, and moderation logs are stored so
        the library and takedown process can work. Site visit totals are kept for the site owner.
      </p>
      <h2 className="text-xl font-semibold">What we do not do</h2>
      <p>
        We do not sell personal data. Guests can browse and download without an account. Signed-in
        actions such as upload, reporting, helpful marks, and comments are tied to your account.
      </p>
      <h2 className="text-xl font-semibold">Contact</h2>
      <p>
        For privacy or copyright questions, use the report flow on a note or contact the site
        maintainers through the GitHub organization.
      </p>
    </article>
  )
}
