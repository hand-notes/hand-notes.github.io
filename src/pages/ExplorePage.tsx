import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { NoteCard } from '@/components/notes/NoteCard'
import { useAuth } from '@/contexts/AuthProvider'
import { PAGE_SIZE } from '@/lib/constants'
import { sanitizeSearch } from '@/lib/format'
import { fetchPublishedNotes } from '@/lib/notes'
import { requireSupabase } from '@/lib/supabase'
import type { Category, Note, Subject } from '@/lib/types'

export function ExplorePage() {
  const { configured } = useAuth()
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState<Category[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(configured)
  const [error, setError] = useState<string | null>(null)

  const query = params.get('q') ?? ''
  const categorySlug = params.get('category') ?? ''
  const subjectSlug = params.get('subject') ?? ''
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1)

  const selectedCategory = categories.find((category) => category.slug === categorySlug)
  const filteredSubjects = useMemo(
    () => subjects.filter((subject) => !selectedCategory || subject.category_id === selectedCategory.id),
    [subjects, selectedCategory],
  )
  const selectedSubject = filteredSubjects.find((subject) => subject.slug === subjectSlug)

  useEffect(() => {
    if (!configured) return
    const client = requireSupabase()
    Promise.all([
      client.from('categories').select('*').order('sort_order'),
      client.from('subjects').select('*').order('name'),
    ]).then(([categoryResult, subjectResult]) => {
      if (categoryResult.error) {
        setError(categoryResult.error.message)
        return
      }
      if (subjectResult.error) {
        setError(subjectResult.error.message)
        return
      }
      setCategories((categoryResult.data ?? []) as Category[])
      setSubjects((subjectResult.data ?? []) as Subject[])
    })
  }, [configured])

  useEffect(() => {
    if (!configured) return
    let active = true
    setLoading(true)
    fetchPublishedNotes({
      query: sanitizeSearch(query) || undefined,
      categoryId: selectedCategory?.id,
      subjectId: selectedSubject?.id,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((result) => {
        if (!active) return
        setNotes(result.notes)
        setCount(result.count)
        setError(null)
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not search notes.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [configured, query, selectedCategory?.id, selectedSubject?.id, page])

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE))

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    if (key === 'category') next.delete('subject')
    setParams(next)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Explore notes</h1>
        <p className="mt-2 text-muted-foreground">Search by title or description, then filter by category and subject.</p>
      </div>

      <div className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-3">
        <div className="space-y-2 md:col-span-3">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            value={query}
            placeholder="Search notes"
            onChange={(event) => updateParam('q', event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={categorySlug || 'all'} onValueChange={(value) => updateParam('category', value === 'all' ? '' : value)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.slug}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Subject</Label>
          <Select
            value={subjectSlug || 'all'}
            onValueChange={(value) => updateParam('subject', value === 'all' ? '' : value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All subjects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {filteredSubjects.map((subject) => (
                <SelectItem key={subject.id} value={subject.slug}>
                  {subject.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Loading notes…</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!loading && notes.length === 0 ? (
        <div className="rounded-xl border bg-muted/30 p-8 text-sm text-muted-foreground">
          No notes match these filters yet.
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <Button variant="outline" disabled={page <= 1} onClick={() => updateParam('page', String(page - 1))}>
          Previous
        </Button>
        <p className="text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </p>
        <Button
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => updateParam('page', String(page + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  )
}
