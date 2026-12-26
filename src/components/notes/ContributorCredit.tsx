import { Link } from 'react-router-dom'
import { noteCredit } from '@/lib/credit'
import { profilePath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import type { Note } from '@/lib/types'

export function ContributorCredit({
  note,
  className,
}: {
  note: Note
  className?: string
}) {
  const credit = noteCredit(note)
  if (!credit.name) return null
  if (!credit.profile) {
    return <span className={className}>{credit.name}</span>
  }
  return (
    <Link to={profilePath(credit.profile)} className={cn('hover:underline', className)}>
      {credit.name}
    </Link>
  )
}
