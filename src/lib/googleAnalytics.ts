import { SITE_URL } from '@/lib/constants'
import { isTrackingExcluded } from '@/lib/engagement'

const GA_ID = 'G-MR6BWEXCJ0'
let loaded = false

/** Loads Google Analytics on the live site only, and never for admin browsers. */
export function loadGoogleAnalytics() {
  if (!import.meta.env.PROD) return
  if (window.location.hostname !== new URL(SITE_URL).hostname) return
  const target = window as unknown as Record<string, unknown> & { dataLayer?: unknown[] }
  if (isTrackingExcluded()) {
    // Google's opt-out switch, for an admin who signs in after Analytics has loaded.
    target[`ga-disable-${GA_ID}`] = true
    return
  }
  if (loaded) return
  // Sign-in returns can carry tokens in the address, so Analytics must not see those pages.
  if (/^\/(admin|auth|login)(\/|$)/.test(window.location.pathname)) return
  if (/token|code=/.test(window.location.hash + window.location.search)) return

  loaded = true
  const dataLayer = (target.dataLayer ??= [])
  // Google only accepts the `arguments` object here, not an array.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments)
  }
  gtag('js', new Date())
  // Later page changes are counted by the property's "browser history events" setting.
  gtag('config', GA_ID)

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(script)
}
