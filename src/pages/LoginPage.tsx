import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthProvider'
import { usePageMeta } from '@/lib/seo'

export function LoginPage() {
  usePageMeta('Sign in · hand notes', 'Sign in with Google to upload notes and manage contributions.', {
    path: '/login',
    index: false,
  })
  const { user, configured, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)

  if (user) return <Navigate to="/" replace />

  return (
    <div className="mx-auto max-w-md">
      <Card className="bg-card shadow-2xl ring-2 ring-primary">
        <CardHeader>
          <CardTitle className="text-xl">Sign in to handnote</CardTitle>
          <CardDescription>
            Use Google to upload notes, manage your contributions, and report content.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            size="lg"
            className="w-full"
            disabled={!configured}
            onClick={() => {
              setError(null)
              void signInWithGoogle().catch((err: unknown) => {
                setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
              })
            }}
          >
            Continue with Google
          </Button>
          {!configured ? (
            <p className="text-sm text-muted-foreground">
              Add your Supabase URL and anon key before signing in.
            </p>
          ) : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>
    </div>
  )
}
