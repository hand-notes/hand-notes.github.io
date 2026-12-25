import { useEffect, useMemo, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { matchesSearch } from '@/lib/format'

type SearchableSelectOption = {
  value: string
  label: string
}

type SearchableSelectProps = {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: SearchableSelectOption[]
  placeholder: string
  searchPlaceholder: string
  disabled?: boolean
  onCreate?: (name: string) => void
}

export function SearchableSelect({
  label,
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder,
  disabled,
  onCreate,
}: SearchableSelectProps) {
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const filtered = useMemo(
    () => options.filter((option) => matchesSearch(query, option.label)),
    [options, query],
  )
  const createName = query.trim()
  const canCreate = Boolean(
    onCreate &&
      createName.length >= 2 &&
      createName.length <= 60 &&
      !options.some((option) => option.label.toLowerCase() === createName.toLowerCase()),
  )

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }
    const timer = window.setTimeout(() => searchRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open])

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select
        value={value}
        onValueChange={onValueChange}
        open={open}
        onOpenChange={setOpen}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent
          position="popper"
          align="start"
          className="w-[var(--radix-select-trigger-width)]"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <div
            className="sticky top-0 z-10 bg-popover p-1"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <Input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </div>
          {filtered.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
          {canCreate ? (
            <button
              type="button"
              className="flex w-full rounded-md px-2 py-1.5 text-left text-sm font-medium hover:bg-accent"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                onCreate?.(createName)
                setOpen(false)
              }}
            >
              Add “{createName}”
            </button>
          ) : null}
          {filtered.length === 0 && !canCreate ? (
            <p className="px-2 py-2 text-xs text-muted-foreground">No matches.</p>
          ) : null}
        </SelectContent>
      </Select>
    </div>
  )
}
