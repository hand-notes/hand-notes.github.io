import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthProvider'
import { usePageMeta } from '@/lib/seo'

export function AuthCallbackPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  usePageMeta('Signing in · hand notes', 'Finish Google sign-in.', {
    path: '/auth/callback',
    index: false,
  })

  useEffect(() => {
    if (loading) return
    if (window.opener && user) {
      window.close()
      return
    }
    navigate(user ? '/' : '/login', { replace: true })
  }, [loading, navigate, user])

  return <p className="text-sm text-muted-foreground">Finishing Google sign-in…</p>
}
