import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { excludeBrowserFromTracking } from '@/lib/engagement'
import { googleClientId, loadGoogleIdentityScript, requestGoogleIdToken } from '@/lib/googleIdentity'
import {
  googleAuthCallbackUrl,
  navigateGoogleSignInPopup,
  openGoogleSignInPopup,
  waitForGooglePopupSession,
} from '@/lib/googlePopup'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

type AuthContextValue = {
  configured: boolean
  loading: boolean
  session: Session | null
  user: User | null
  profile: Profile | null
  isAdmin: boolean
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function clearAuthRedirectHash() {
  const hash = window.location.hash
  if (!hash.includes('access_token') && !hash.includes('error_description') && !hash.includes('refresh_token')) {
    return
  }
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!supabase || !userId) {
      setProfile(null)
      setIsAdmin(false)
      return
    }

    const [{ data: profileData }, { data: adminData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.rpc('is_admin'),
    ])

    if (adminData) excludeBrowserFromTracking()
    setProfile((profileData as Profile | null) ?? null)
    setIsAdmin(Boolean(adminData))
  }, [])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true
    if (googleClientId()) {
      void loadGoogleIdentityScript().catch(() => undefined)
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      clearAuthRedirectHash()
      void loadProfile(data.session?.user.id).finally(() => {
        if (active) setLoading(false)
      })
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      clearAuthRedirectHash()
      void loadProfile(nextSession?.user.id)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      throw new Error('Supabase is not configured.')
    }
    const client = supabase

    if (googleClientId()) {
      const { token, nonce } = await requestGoogleIdToken()
      const { error } = await client.auth.signInWithIdToken({
        provider: 'google',
        token,
        nonce,
      })
      if (error) throw error
      return
    }

    const fallbackRedirect = `${window.location.origin}${window.location.pathname}${window.location.search}`
    const popup = openGoogleSignInPopup()
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: googleAuthCallbackUrl(),
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) {
      popup?.close()
      throw error
    }
    if (!data.url) {
      popup?.close()
      throw new Error('Could not start Google sign-in.')
    }

    if (!popup) {
      const { error: redirectError } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: fallbackRedirect,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (redirectError) throw redirectError
      return
    }

    try {
      navigateGoogleSignInPopup(popup, data.url)
    } catch {
      popup.close()
      const { error: redirectError } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: fallbackRedirect,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (redirectError) throw redirectError
      return
    }
    await waitForGooglePopupSession(popup, async () => {
      const { data: sessionData } = await client.auth.getSession()
      return Boolean(sessionData.session)
    })
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }, [])

  const refreshProfile = useCallback(async () => {
    await loadProfile(session?.user.id)
  }, [loadProfile, session?.user.id])

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      session,
      user: session?.user ?? null,
      profile,
      isAdmin,
      signInWithGoogle,
      signOut,
      refreshProfile,
    }),
    [loading, session, profile, isAdmin, signInWithGoogle, signOut, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
