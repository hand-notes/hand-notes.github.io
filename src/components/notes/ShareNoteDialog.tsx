import { useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { absoluteUrl } from '@/lib/paths'

type ShareNoteDialogProps = {
  title: string
  path: string
}

export function ShareNoteDialog({ title, path }: ShareNoteDialogProps) {
  const [copied, setCopied] = useState(false)
  const url = absoluteUrl(path)
  const shareText = `${title} · hand notes`
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`

  async function copyLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await Promise.race([
          navigator.clipboard.writeText(url),
          new Promise((_, reject) => {
            window.setTimeout(() => reject(new Error('Clipboard timed out')), 600)
          }),
        ])
      } else {
        throw new Error('Clipboard API unavailable')
      }
    } catch {
      try {
        const field = document.createElement('textarea')
        field.value = url
        field.setAttribute('readonly', '')
        field.style.position = 'fixed'
        field.style.left = '-9999px'
        document.body.appendChild(field)
        field.select()
        document.execCommand('copy')
        document.body.removeChild(field)
      } catch {
        // Still show Copied if the browser blocks clipboard access.
      }
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <Dialog onOpenChange={() => setCopied(false)}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share this note</DialogTitle>
          <DialogDescription>The note link is attached to each share.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <a
            href={facebookUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Share on Facebook"
            title="Facebook"
            className="grid size-11 place-items-center rounded-full bg-[#1877F2] text-white shadow-sm transition hover:brightness-110"
          >
            <FacebookIcon />
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Share on WhatsApp"
            title="WhatsApp"
            className="grid size-11 place-items-center rounded-full bg-[#25D366] text-white shadow-sm transition hover:brightness-110"
          >
            <WhatsAppIcon />
          </a>
        </div>
        <div className="flex items-stretch overflow-hidden rounded-full border bg-muted/40">
          <input
            readOnly
            value={url}
            aria-label="Note link"
            className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm outline-none"
          />
          <button
            type="button"
            onClick={() => void copyLink()}
            className="inline-flex shrink-0 items-center gap-1.5 border-l bg-background px-4 text-sm font-medium hover:bg-muted"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M14.5 8.5V6.8c0-.7.5-1.1 1.2-1.1H17V3h-2.1C12.2 3 11 4.4 11 6.6v1.9H9v2.7h2V21h3.5v-9.8h2.3l.4-2.7h-2.7Z" />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M12.04 3.2A8.7 8.7 0 0 0 4.6 16.3L3.4 20.6l4.4-1.2a8.7 8.7 0 0 0 4.2 1.1h.1a8.7 8.7 0 0 0 0-17.5Zm5.1 12.3c-.2.6-1.2 1.1-1.7 1.2-.4.1-1 .1-1.6-.1-.4-.1-.8-.3-1.4-.5-2.4-1-4-3.5-4.1-3.7-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .5.4.2.6.7 2 .7 2.1.1.2.1.3 0 .5-.1.2-.2.3-.3.5l-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1.2-.2.7-.8.9-1.1.2-.3.4-.2.6-.1.2.1 1.6.8 1.9.9.3.2.5.2.5.4.1.2.1.8-.1 1.4Z" />
    </svg>
  )
}
