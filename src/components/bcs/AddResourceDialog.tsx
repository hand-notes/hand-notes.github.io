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
import { normalizeResourceUrl, submitBcsResource } from '@/lib/bcsResources'
import { notifyResourceAdded } from '@/lib/deletionEmail'

type AddResourceDialogProps = {
  subtopic: BcsSubtopic | null
  onClose: () => void
  onAdded: () => void
}

export function AddResourceDialog({ subtopic, onClose, onAdded }: AddResourceDialogProps) {
  return (
    <Dialog open={Boolean(subtopic)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {subtopic ? (
          <AddResourceForm key={subtopic.id} subtopic={subtopic} onClose={onClose} onAdded={onAdded} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function AddResourceForm({
  subtopic,
  onClose,
  onAdded,
}: AddResourceDialogProps & { subtopic: BcsSubtopic }) {
  const { configured, user, signInWithGoogle } = useAuth()
  const [title, setTitle] = useState('')
  const [link, setLink] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState(false)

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
      const topicId = resourceTopicId(subtopic)
      const cleanTitle = title.trim()
      await submitBcsResource(topicId, cleanTitle, url)
      await notifyResourceAdded(topicId, cleanTitle, url).catch(() => undefined)
      setTitle('')
      setLink('')
      setAdded(true)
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
        {user
          ? 'The link goes live on this topic as soon as you add it.'
          : 'Sign in with Google to add a link. It goes live on this topic right away.'}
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

  if (added) {
    return (
      <>
        {header}
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          Added. The link is now live on this topic.
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setAdded(false)}>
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
          {saving ? 'Saving…' : 'Add resource'}
        </Button>
      </DialogFooter>
    </form>
  )
}
