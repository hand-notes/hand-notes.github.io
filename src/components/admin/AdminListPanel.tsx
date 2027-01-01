import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/format'

export const ADMIN_PAGE_SIZE = 5
const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

export function dayKey(value: string) {
  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isRecent(value: string) {
  return Date.now() - new Date(value).getTime() <= NEW_WINDOW_MS
}

export function uniqueDays(values: string[]) {
  return [...new Set(values.map(dayKey))].sort((a, b) => b.localeCompare(a))
}

export function AdminFold({
  id,
  title,
  count,
  newCount,
  open,
  onOpenChange,
  children,
}: {
  id: string
  title: string
  count?: number
  newCount?: number
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border bg-card" aria-labelledby={id}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => onOpenChange(!open)}
      >
        <span id={id} className="text-xl font-semibold tracking-tight">
          {title}
          {typeof count === 'number' ? (
            <span className="ml-2 text-sm font-normal text-muted-foreground">{count}</span>
          ) : null}
          {newCount ? (
            <span className="ml-2 text-sm font-normal text-emerald-800">{newCount} new</span>
          ) : null}
        </span>
        <ChevronDown className={`size-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div id={`${id}-panel`} className="space-y-3 border-t px-4 py-3">
          {children}
        </div>
      ) : null}
    </section>
  )
}

export function AdminListFilters({
  id,
  scope,
  onScopeChange,
  day,
  onDayChange,
  days,
}: {
  id: string
  scope: 'all' | 'new'
  onScopeChange: (scope: 'all' | 'new') => void
  day: string
  onDayChange: (day: string) => void
  days: string[]
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={scope === 'new' ? 'default' : 'outline'}
        onClick={() => onScopeChange('new')}
      >
        New
      </Button>
      <Button
        type="button"
        size="sm"
        variant={scope === 'all' ? 'default' : 'outline'}
        onClick={() => onScopeChange('all')}
      >
        All
      </Button>
      <label className="sr-only" htmlFor={id}>
        Show by date
      </label>
      <select
        id={id}
        className="h-7 rounded-lg border bg-background px-2 text-sm"
        value={day}
        onChange={(event) => onDayChange(event.target.value)}
      >
        <option value="">Any date</option>
        {days.map((value) => (
          <option key={value} value={value}>
            {formatDate(`${value}T12:00:00`)}
          </option>
        ))}
      </select>
    </div>
  )
}

export function AdminPager({
  page,
  pageCount,
  onPageChange,
}: {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}) {
  if (pageCount <= 1) return null
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span className="text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </div>
  )
}

export function pageSlice<T>(items: T[], page: number) {
  const start = (page - 1) * ADMIN_PAGE_SIZE
  return items.slice(start, start + ADMIN_PAGE_SIZE)
}

export function pageCountFor(total: number) {
  return Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
}
