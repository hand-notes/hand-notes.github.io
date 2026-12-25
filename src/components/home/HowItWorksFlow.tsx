import { useEffect, useState } from 'react'
import { BookOpen, Download, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

const STEPS = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'read', label: 'Read', icon: BookOpen },
  { id: 'download', label: 'Download', icon: Download },
] as const

export function HowItWorksFlow() {
  const [active, setActive] = useState(0)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduceMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (reduceMotion) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % STEPS.length)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [reduceMotion])

  return (
    <ol className="space-y-2">
      {STEPS.map((step, index) => {
        const Icon = step.icon
        const isActive = reduceMotion || active === index
        return (
          <li
            key={step.id}
            className={cn(
              'flex items-center gap-3 rounded-xl border px-3 py-2 transition-all duration-500',
              isActive ? 'border-primary/40 bg-background shadow-sm' : 'border-transparent bg-muted/40 opacity-70',
            )}
          >
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
              )}
            >
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Icon className={cn('size-3.5', isActive ? 'text-primary' : 'text-muted-foreground')} />
                <span className="text-sm font-medium">{step.label}</span>
              </div>
            </div>
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-muted/70">
              {step.id === 'upload' ? <UploadScene active={isActive && !reduceMotion} /> : null}
              {step.id === 'read' ? <ReadScene active={isActive && !reduceMotion} /> : null}
              {step.id === 'download' ? <DownloadScene active={isActive && !reduceMotion} /> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function UploadScene({ active }: { active: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1">
      <div
        className={cn(
          'flex h-5 w-8 items-center justify-center rounded-sm border bg-card text-[8px] font-semibold text-primary',
          active && 'animate-[flow-upload-in_1.4s_ease-in-out_infinite] motion-reduce:animate-none',
        )}
      >
        PDF
      </div>
      <div className="h-3 w-10 rounded-sm border border-dashed border-primary/40 bg-background/80" />
    </div>
  )
}

function ReadScene({ active }: { active: boolean }) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="relative h-9 w-8 overflow-hidden rounded-sm border bg-card">
        <div className="space-y-0.5 p-1">
          <div className="h-0.5 w-4 rounded bg-primary/30" />
          <div className="h-0.5 w-5 rounded bg-foreground/15" />
          <div className="h-0.5 w-4 rounded bg-foreground/15" />
          <div className="h-0.5 w-5 rounded bg-foreground/15" />
        </div>
        <div
          className={cn(
            'absolute inset-x-0 top-0 h-2.5 bg-primary/20',
            active && 'animate-[flow-read-scan_1.8s_ease-in-out_infinite] motion-reduce:animate-none',
          )}
        />
      </div>
    </div>
  )
}

function DownloadScene({ active }: { active: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-0.5">
      <div className="flex h-5 w-8 items-center justify-center rounded-sm border bg-card text-[8px] font-semibold text-primary">
        PDF
      </div>
      <Download
        className={cn(
          'size-3.5 text-primary',
          active && 'animate-[flow-download-drop_1.2s_ease-in-out_infinite] motion-reduce:animate-none',
        )}
      />
    </div>
  )
}
