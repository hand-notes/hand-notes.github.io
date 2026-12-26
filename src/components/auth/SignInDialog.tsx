import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth } from '@/contexts/AuthProvider'

type SignInDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  action?: string
}

export function SignInDialog({ open, onOpenChange, action = 'continue' }: SignInDialogProps) {
  const { configured, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign in to {action}</DialogTitle>
          <DialogDescription>
            Use Google to mark a note helpful or leave a short comment. Browsing and reading stay
            open without an account.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
          <Button
            disabled={!configured}
            onClick={() => {
              setError(null)
              void signInWithGoogle()
                .then(() => onOpenChange(false))
                .catch((err: unknown) => {
                  setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
                })
            }}
          >
            Continue with Google
          </Button>
        </DialogFooter>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </DialogContent>
    </Dialog>
  )
}
