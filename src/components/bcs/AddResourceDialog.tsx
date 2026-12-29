import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthProvider'
import { resourceTopicId, type BcsSubtopic } from '@/lib/bcs'
import {
  normalizeResourceUrl,
  submitBcsResource,
  type BcsResourceStatus,
  type BcsSharedResource,
} from '@/lib/bcsResources'

type AddResourceDialogProps = {
  subtopic: BcsSubtopic | null
  pending: BcsSharedResource[]
  onClose: () => void
  onAdded: () => void
}

export function AddResourceDialog({ subtopic, pending, onClose, onAdded }: AddResourceDialogProps) {
  return (
    <Dialog open={Boolean(subtopic)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {subtopic ? (
          <AddResourceForm
            key={subtopic.id}
            subtopic={subtopic}
            pending={pending}
            onClose={onClose}
            onAdded={onAdded}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function AddResourceForm({
  subtopic,
  pending,
  onClose,
  onAdded,
}: AddResourceDialogProps & { subtopic: BcsSubtopic }) {
  const { configured, user, isAdmin, signInWithGoogle } = useAuth()
  const [title, setTitle] = useState('')
  const [link, setLink] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BcsResourceStatus | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const url = normalizeResourceUrl(link)
    if (title.trim().length < 2) {
      setError('Enter a title so people know what the link is.')
      return
    }
    if (!url) {
      setError('Enter a full link that starts with https://')
      return
    }
    setSaving(true)
    setError(null)
    try {
      setResult(await submitBcsResource(resourceTopicId(subtopic), title, url))
      setTitle('')
      setLink('')
      onAdded()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the resource.')
    } finally {
      setSaving(false)
    }
  }

  function handleSignIn() {
    setError(null)
    void signInWithGoogle().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
    })
  }

  const header = (
    <DialogHeader>
      <DialogTitle className="pr-8 leading-snug">Add a resource to {subtopic.nameBn}</DialogTitle>
      <DialogDescription>
        {!user
          ? 'Sign in with Google to add a link. An admin checks it before everyone can see it.'
          : isAdmin
            ? 'You are an admin, so the link goes live right away.'
            : 'An admin checks each link before everyone can see it.'}
      </DialogDescription>
    </DialogHeader>
  )

  if (!user) {
    return (
      <>
        {header}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Not now
          </Button>
          <Button type="button" disabled={!configured} onClick={handleSignIn}>
            Continue with Google
          </Button>
        </DialogFooter>
      </>
    )
  }

  if (result) {
    return (
      <>
        {header}
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          {result === 'approved'
            ? 'Added. The link is now live on this topic.'
            : 'Thank you. Your link was sent and will appear after an admin approves it.'}
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setResult(null)}>
            Add another
          </Button>
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </>
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4" noValidate>
      {header}
      <div className="space-y-1.5">
        <Label htmlFor="bcs-resource-title">Title</Label>
        <Input
          id="bcs-resource-title"
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Preposition rules with examples"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bcs-resource-link">Link</Label>
        <Input
          id="bcs-resource-link"
          type="url"
          inputMode="url"
          value={link}
          maxLength={500}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://"
        />
        <p className="text-xs text-muted-foreground">
          Use a note from this site, a YouTube video, or any helpful page.
        </p>
      </div>
      {pending.length ? (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">Your links waiting for approval</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {pending.map((item) => (
              <li key={item.id}>{item.title}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : isAdmin ? 'Add resource' : 'Send for approval'}
        </Button>
      </DialogFooter>
    </form>
  )
}
