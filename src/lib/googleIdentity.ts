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
  }) => void
  prompt: (listener?: (notification: GooglePromptNotification) => void) => void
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
    window.google?.accounts.id.initialize({
      client_id: clientId,
      nonce: hashedNonce,
      auto_select: false,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: true,
      context: 'signin',
      callback: (response) => {
        if (!response.credential) {
          reject(new Error('Google did not return a sign-in token.'))
          return
        }
        resolve(response.credential)
      },
    })

    window.google?.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed()) {
        reject(new Error('GOOGLE_PROMPT_UNAVAILABLE'))
        return
      }
      if (notification.isSkippedMoment()) {
        reject(new Error('Google sign-in was closed before it finished.'))
      }
    })
  })

  return { token, nonce }
}
