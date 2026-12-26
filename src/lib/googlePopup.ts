const POPUP_NAME = 'handnotes-google-signin'
const POPUP_FEATURES = 'popup=yes,width=480,height=680,menubar=no,toolbar=no,status=no'

export function googleAuthCallbackUrl() {
  return `${window.location.origin}/auth/callback`
}

export function openGoogleSignInPopup() {
  const popup = window.open('about:blank', POPUP_NAME, POPUP_FEATURES)
  if (!popup) return null
  popup.focus()
  return popup
}

export function navigateGoogleSignInPopup(popup: Window, url: string) {
  popup.location.replace(url)
}

export function waitForGooglePopupSession(
  popup: Window,
  hasSession: () => Promise<boolean>,
) {
  return new Promise<void>((resolve, reject) => {
    const started = Date.now()

    const finish = (error?: Error) => {
      window.clearInterval(timer)
      window.removeEventListener('storage', onStorage)
      if (!popup.closed) popup.close()
      if (error) reject(error)
      else resolve()
    }

    const check = () => {
      void hasSession().then((signedIn) => {
        if (signedIn) {
          finish()
          return
        }
        if (popup.closed) {
          window.setTimeout(() => {
            void hasSession().then((stillSignedIn) => {
              if (stillSignedIn) finish()
              else finish(new Error('Google sign-in was closed before it finished.'))
            })
          }, 400)
          return
        }
        if (Date.now() - started > 120000) {
          finish(new Error('Google sign-in timed out. Try again.'))
        }
      })
    }

    const onStorage = () => check()
    const timer = window.setInterval(check, 400)
    window.addEventListener('storage', onStorage)
    check()
  })
}
