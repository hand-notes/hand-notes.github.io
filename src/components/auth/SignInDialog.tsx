import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type SignInDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  action?: string
}

export function SignInDialog({ open, onOpenChange, action = 'continue' }: SignInDialogProps) {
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
          <Button asChild>
            <Link to="/login">Continue with Google</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
