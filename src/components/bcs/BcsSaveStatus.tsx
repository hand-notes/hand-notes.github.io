import { useState } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import type { BcsSaveState } from '@/hooks/useBcsProgress'

const TEXT: Record<Exclude<BcsSaveState, 'browser'>, string> = {
  checking: 'Checking your saved progress…',
  saving: 'Saving to your account…',
  account: 'Saved to your account. Sign in on any device to continue.',
  waiting: 'Could not reach your account. Your progress is safe in this browser and will be sent later.',
}

export function BcsSaveStatus({ state }: { state: BcsSaveState }) {
  const { configured, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)

  function handleSignIn() {
    setError(null)
    void signInWithGoogle().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
    })
  }

  return (
    <div className="text-sm text-pretty text-muted-foreground">
      {state === 'browser' ? (
        <p>
          Your progress is saved in this browser only.{' '}
          {configured ? (
            <button
              type="button"
              onClick={handleSignIn}
              className="cursor-pointer rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Sign in to save it to your account
            </button>
          ) : null}
        </p>
      ) : (
        <p>{TEXT[state]}</p>
      )}
      {error ? (
        <p role="alert" className="mt-1 text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
