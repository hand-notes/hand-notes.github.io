const GIS_SRC = 'https://accounts.google.com/gsi/client'

type GoogleCredentialResponse = {
  credential?: string
}

type GooglePromptNotification = {
  isNotDisplayed: () => boolean
  isSkippedMoment: () => boolean
}

type GoogleAccountsId = {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    nonce?: string
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
    use_fedcm_for_prompt?: boolean
    context?: string
    itp_support?: boolean
  }) => void
  prompt: (listener?: (notification: GooglePromptNotification) => void) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon'
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
      width?: number
    },
  ) => void
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: GoogleAccountsId
      }
    }
  }
}

export function googleClientId() {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || ''
}

export function loadGoogleIdentityScript() {
  if (window.google?.accounts.id) return Promise.resolve()

  const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`)
  if (existing) {
    return new Promise<void>((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Could not load Google sign-in.')), {
        once: true,
      })
    })
  }

  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load Google sign-in.'))
    document.head.appendChild(script)
  })
}

async function createNonce() {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
  const encoded = new TextEncoder().encode(nonce)
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded)
  const hashedNonce = Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  return { nonce, hashedNonce }
}

function showGoogleButtonOverlay() {
  const overlay = document.createElement('div')
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-label', 'Continue with Google')
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.45);padding:16px'

  const card = document.createElement('div')
  card.style.cssText =
    'width:min(100%,360px);border-radius:16px;background:#fff;padding:20px;box-shadow:0 20px 50px rgba(15,23,42,.25);text-align:center'

  const title = document.createElement('p')
  title.textContent = 'Choose a Google account'
  title.style.cssText = 'margin:0 0 8px;font:600 18px/1.3 system-ui,sans-serif;color:#0f172a'

  const hint = document.createElement('p')
  hint.textContent = 'Sign in with the Google account you want to use.'
  hint.style.cssText = 'margin:0 0 16px;font:14px/1.4 system-ui,sans-serif;color:#64748b'

  const buttonHost = document.createElement('div')
  buttonHost.style.cssText = 'display:flex;justify-content:center'

  const cancel = document.createElement('button')
  cancel.type = 'button'
  cancel.textContent = 'Cancel'
  cancel.style.cssText =
    'margin-top:16px;border:0;background:transparent;color:#475569;font:14px system-ui,sans-serif;cursor:pointer'

  card.append(title, hint, buttonHost, cancel)
  overlay.append(card)
  document.body.append(overlay)

  return {
    buttonHost,
    close: () => overlay.remove(),
    onCancel: (handler: () => void) => {
      cancel.addEventListener('click', handler)
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) handler()
      })
    },
  }
}

export async function requestGoogleIdToken() {
  const clientId = googleClientId()
  if (!clientId) {
    throw new Error('Add VITE_GOOGLE_CLIENT_ID before using Google sign-in on this site.')
  }

  await loadGoogleIdentityScript()
  if (!window.google?.accounts.id) {
    throw new Error('Google sign-in is not available in this browser.')
  }

  const { nonce, hashedNonce } = await createNonce()

  const token = await new Promise<string>((resolve, reject) => {
    let settled = false
    let overlay: ReturnType<typeof showGoogleButtonOverlay> | null = null
    const finish = (error?: Error, credential?: string) => {
      if (settled) return
      settled = true
      overlay?.close()
      if (error) reject(error)
      else if (credential) resolve(credential)
      else reject(new Error('Google did not return a sign-in token.'))
    }

    window.google?.accounts.id.initialize({
      client_id: clientId,
      nonce: hashedNonce,
      auto_select: false,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: true,
      itp_support: true,
      context: 'signin',
      callback: (response) => finish(undefined, response.credential),
    })

    overlay = showGoogleButtonOverlay()
    overlay.onCancel(() => finish(new Error('Google sign-in was closed before it finished.')))
    window.google?.accounts.id.renderButton(overlay.buttonHost, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      width: 280,
    })
  })

  return { token, nonce }
}
