import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate, formatFileSize } from '@/lib/format'
import { noteFileName, notePath } from '@/lib/paths'
import type { Note } from '@/lib/types'

export function NoteCard({ note }: { note: Note }) {
  return (
    <Link to={notePath(note)} className="block h-full">
      <Card className="h-full transition-colors hover:bg-muted/40">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="text-base leading-snug">{note.title}</CardTitle>
            <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          </div>
          <CardDescription className="line-clamp-2">
            {note.description || noteFileName(note)}
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {note.categories?.name ? <Badge variant="secondary">{note.categories.name}</Badge> : null}
          {note.subjects?.name ? <Badge variant="outline">{note.subjects.name}</Badge> : null}
          <span>{formatFileSize(note.file_size)}</span>
          <span>{formatDate(note.created_at)}</span>
        </CardContent>
      </Card>
    </Link>
  )
}
