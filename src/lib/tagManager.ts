import { SITE_URL } from '@/lib/constants'
import { isTrackingExcluded } from '@/lib/engagement'

// Tags for this container are managed at tagmanager.google.com. Google Analytics already loads
// from googleAnalytics.ts, so adding it to the container too would count visits twice.
const GTM_ID = 'GTM-KQZ4VRT5'
let loaded = false

/** Loads Google Tag Manager on the live site only, and never for admin browsers. */
export function loadTagManager() {
  if (loaded || !import.meta.env.PROD) return
  if (window.location.hostname !== new URL(SITE_URL).hostname) return
  if (isTrackingExcluded()) return
  // Sign-in returns can carry tokens in the address, so tags must not see those pages.
  if (/^\/(admin|auth|login)(\/|$)/.test(window.location.pathname)) return
  if (/token|code=/.test(window.location.hash + window.location.search)) return

  loaded = true
  const target = window as unknown as { dataLayer?: unknown[] }
  target.dataLayer = target.dataLayer ?? []
  target.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.appendChild(script)
}
