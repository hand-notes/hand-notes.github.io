import { ChevronRight, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { matchesSearch } from '@/lib/format'
import { notePath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import type { Category, Note, Subject } from '@/lib/types'

type LibrarySidebarProps = {
  categories: Category[]
  subjects: Subject[]
  notes: Note[]
  query: string
  activeNoteId?: string
  openCategoryIds: string[]
  onQueryChange: (value: string) => void
  onToggleCategory: (categoryId: string) => void
  onOpenNote?: () => void
}

export function LibrarySidebar({
  categories,
  subjects,
  notes,
  query,
  activeNoteId,
  openCategoryIds,
  onQueryChange,
  onToggleCategory,
  onOpenNote,
}: LibrarySidebarProps) {
  const searching = Boolean(query.trim())

  return (
    <div className="flex h-full flex-col">
      <div className="border-b p-3">
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search notes, topics, or categories"
          aria-label="Search notes, topics, or categories"
        />
      </div>
      <nav className="flex-1 overflow-y-auto p-2" aria-label="Note library">
        {categories.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">No categories yet.</p>
        ) : null}
        {categories.map((category) => {
          const categorySubjects = subjects.filter((subject) => subject.category_id === category.id)
          const categoryNotes = notes.filter((note) => note.category_id === category.id)
          const categoryMatches = matchesSearch(query, category.name)
          const visibleSubjects = categorySubjects.filter((subject) => {
            const subjectNotes = categoryNotes.filter((note) => note.subject_id === subject.id)
            if (subjectNotes.length === 0) return false
            if (!searching || categoryMatches) return true
            if (matchesSearch(query, subject.name)) return true
            return subjectNotes.some((note) => matchesSearch(query, note.title, note.description))
          })
          const visibleNotes = categoryNotes.filter((note) => {
            if (!searching || categoryMatches) return true
            const subject = subjects.find((item) => item.id === note.subject_id)
            return matchesSearch(query, note.title, note.description, subject?.name)
          })
          const open = openCategoryIds.includes(category.id) || searching

          if (visibleNotes.length === 0) return null

          return (
            <div key={category.id} className="mb-1">
              <button
                type="button"
                onClick={() => onToggleCategory(category.id)}
                className="flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-left text-sm font-medium hover:bg-background"
              >
                <ChevronRight className={cn('size-4 shrink-0 transition-transform', open && 'rotate-90')} />
                <span className="flex-1">{category.name}</span>
                <span className="text-xs text-muted-foreground">{visibleNotes.length}</span>
              </button>
              {open ? (
                <div className="ml-3 border-l pl-2">
                  {visibleSubjects.map((subject) => {
                    const subjectMatches = matchesSearch(query, subject.name, category.name)
                    const subjectNotes = visibleNotes.filter((note) => {
                      if (note.subject_id !== subject.id) return false
                      if (!searching || subjectMatches) return true
                      return matchesSearch(query, note.title, note.description)
                    })
                    if (subjectNotes.length === 0) return null
                    return (
                      <div key={subject.id} className="py-1">
                        <p className="px-2 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                          {subject.name}
                        </p>
                        {subjectNotes.map((note) => (
                          <Link
                            key={note.id}
                            to={notePath(note)}
                            onClick={onOpenNote}
                            className={cn(
                              'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-background hover:text-foreground',
                              activeNoteId === note.id && 'bg-background font-medium text-foreground',
                            )}
                          >
                            <FileText className="size-3.5 shrink-0" />
                            <span className="truncate">{note.title}</span>
                          </Link>
                        ))}
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </div>
          )
        })}
      </nav>
    </div>
  )
}
