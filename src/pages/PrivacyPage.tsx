import { PAGE_META } from '@/lib/pageMeta'
import { usePageMeta } from '@/lib/seo'

export function PrivacyPage() {
  usePageMeta(PAGE_META.privacy.title, PAGE_META.privacy.description, { path: '/privacy' })

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="text-muted-foreground">Last updated: 1 January 2027</p>
      <p>
        handnote uses Google sign-in through Supabase. When you sign in, we store your account ID,
        display name, and avatar so your notes can be attributed to you. Your Google email stays with
        the sign-in service. It is not shown on the site.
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
      <h2 className="text-xl font-semibold">Google services</h2>
      <p>
        The site uses Google Analytics and Google Tag Manager to show how people find and use the
        site. Google may set cookies and process your IP address, device details, and the pages you
        open under its own{' '}
        <a
          href="https://policies.google.com/privacy"
          className="underline underline-offset-4"
          target="_blank"
          rel="noreferrer"
        >
          privacy policy
        </a>
        . You can block this with your browser settings or an ad blocker, and the site still works.
      </p>
      <h2 className="text-xl font-semibold">BCS roadmap progress</h2>
      <p>
        Without an account, the topics you mark on the BCS roadmap are saved in your browser only.
        When you sign in, they are saved to your account so you can continue on any device, and any
        marks already in that browser are added to it. Other users cannot see them. Unmark a topic
        to remove it from your account.
      </p>
      <p>
        To see how many people use the roadmap, the site separately saves how many topics were
        marked done, skipped, or learning, the number done in each subject, whether you were signed
        in, and when you first and last used it. These counts are linked to the same hashed
        anonymous visitor ID, not to your name or account, and do not include which topics you
        marked. They are shown only on the admin page.
      </p>
      <h2 className="text-xl font-semibold">What we do not do</h2>
      <p>
        We do not sell personal data. Our own visit analytics do not store IP addresses or precise
        location. Guests can browse and download without an account. Signed-in actions such as
        upload, reporting, helpful marks, comments, and links you add to the BCS roadmap are tied to
        your account. Links you add to the BCS roadmap go live right away. An admin can see your
        display name on those links and remove a link. When you add a note, we email your Google
        account to say it was added. If an admin removes a note or link you added, we email that
        account to say it violated the privacy policy, and you can reply to
        shohanurnishad@gmail.com. These emails are sent from that Gmail account.
      </p>
      <h2 className="text-xl font-semibold">Contact</h2>
      <p>
        For privacy or copyright questions, use the report flow on a note or contact the site
        maintainers through the GitHub organization.
      </p>
    </article>
  )
}
