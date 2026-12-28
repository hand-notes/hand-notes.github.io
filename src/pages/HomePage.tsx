import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/SearchableSelect'
import { HowItWorksFlow } from '@/components/home/HowItWorksFlow'
import { NoteCard } from '@/components/notes/NoteCard'
import { useAuth } from '@/contexts/AuthProvider'
import { fetchPublishedNotes } from '@/lib/notes'
import { usePageMeta } from '@/lib/seo'
import { requireSupabase } from '@/lib/supabase'
import type { Category, Note } from '@/lib/types'

export function HomePage() {
  const { configured } = useAuth()
  const navigate = useNavigate()
  const [notes, setNotes] = useState<Note[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [noteQuery, setNoteQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(configured)
  const [categoriesExpanded, setCategoriesExpanded] = useState(false)
  const [categoryPreviewCount, setCategoryPreviewCount] = useState(16)

  usePageMeta(
    'hand notes · free handwritten study notes',
    'A free public library of handwritten study notes. Browse, read, and download PDFs.',
    { path: '/' },
  )

  useEffect(() => {
    if (!configured) return
    let active = true

    Promise.all([
      fetchPublishedNotes({ pageSize: 6 }),
      requireSupabase().from('categories').select('*').order('sort_order'),
    ])
      .then(([noteResult, categoryResult]) => {
        if (!active) return
        if (categoryResult.error) throw categoryResult.error
        setNotes(noteResult.notes)
        setCategories((categoryResult.data ?? []) as Category[])
      })
      .catch((err: unknown) => {
        if (!active) return
        const record = err && typeof err === 'object' ? (err as { message?: unknown }) : null
        const message =
          err instanceof Error
            ? err.message
            : typeof record?.message === 'string'
              ? record.message
              : 'Could not load the library. Run supabase/schema.sql and supabase/seed.sql in the Supabase SQL editor.'
        setError(message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [configured])

  useEffect(() => {
    const large = window.matchMedia('(min-width: 1024px)')
    const small = window.matchMedia('(min-width: 640px)')
    const updatePreviewCount = () => {
      if (large.matches) setCategoryPreviewCount(16)
      else if (small.matches) setCategoryPreviewCount(8)
      else setCategoryPreviewCount(4)
    }
    updatePreviewCount()
    large.addEventListener('change', updatePreviewCount)
    small.addEventListener('change', updatePreviewCount)
    return () => {
      large.removeEventListener('change', updatePreviewCount)
      small.removeEventListener('change', updatePreviewCount)
    }
  }, [])

  const visibleCategories = categoriesExpanded
    ? categories
    : categories.slice(0, categoryPreviewCount)
  const canExpandCategories = categories.length > categoryPreviewCount

  return (
    <div className="space-y-10">
      <section className="grid gap-6 rounded-2xl border bg-card p-6 md:grid-cols-[1.4fr_0.8fr] md:p-10">
        <div className="space-y-4">
          <p className="text-sm font-medium text-primary">Free handwritten notes</p>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight md:text-5xl">
            A public library for the notes students already write.
          </h1>
          <p className="max-w-xl text-muted-foreground">
            Browse, preview, and download study notes. Sign in with Google to share your own PDFs
            with a title, subject, and category.
          </p>
          <form
            className="flex max-w-xl flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault()
              const next = noteQuery.trim()
              navigate(next ? `/explore?q=${encodeURIComponent(next)}` : '/explore')
            }}
          >
            <Input
              value={noteQuery}
              onChange={(event) => setNoteQuery(event.target.value)}
              placeholder="Search notes, topics, or categories"
              aria-label="Search notes, topics, or categories"
            />
            <Button type="submit">Search</Button>
          </form>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/explore">Open library</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/bcs">BCS roadmap</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/upload">Upload a PDF</Link>
            </Button>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>How it works</CardTitle>
          </CardHeader>
          <CardContent>
            <HowItWorksFlow />
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">All categories</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Bangla, English, CSE, EEE, Economics, and every other subject area.
            </p>
          </div>
          <Link to="/explore" className="text-sm text-muted-foreground hover:text-foreground">
            See all notes
          </Link>
        </div>
        <div className="max-w-md">
          <SearchableSelect
            label="Find a category"
            value={categoryId}
            onValueChange={(value) => {
              setCategoryId(value)
              const category = categories.find((item) => item.id === value)
              if (category) navigate(`/explore?category=${category.slug}`)
            }}
            options={categories.map((category) => ({ value: category.id, label: category.name }))}
            placeholder="Choose a category"
            searchPlaceholder="Search categories, such as CSE or Bangla"
          />
        </div>
        {loading && categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">Loading categories…</p>
        ) : categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">No categories yet.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {visibleCategories.map((category) => (
                <Link key={category.id} to={`/explore?category=${category.slug}`}>
                  <Card className="hover:bg-muted/40">
                    <CardHeader>
                      <CardTitle>{category.name}</CardTitle>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
            {canExpandCategories ? (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCategoriesExpanded((current) => !current)}
                >
                  {categoriesExpanded ? 'Show less' : 'Expand all'}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Recent notes</h2>
        {loading ? <p className="text-sm text-muted-foreground">Loading notes…</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!loading && !error && notes.length === 0 ? (
          <div className="rounded-xl border bg-muted/30 p-8 text-sm text-muted-foreground">
            No notes yet. After setup, upload a few legitimate handwritten PDFs so the library does
            not look empty at launch.
          </div>
        ) : null}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </div>
      </section>
    </div>
  )
}
