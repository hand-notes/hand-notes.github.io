import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { NoteCard } from '@/components/notes/NoteCard'
import { fetchNotesByUser } from '@/lib/notes'
import { profilePath } from '@/lib/paths'
import { fetchProfileByKey } from '@/lib/profiles'
import { usePageMeta } from '@/lib/seo'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { Note, Profile } from '@/lib/types'

export function ProfilePage() {
  const { profileKey, id } = useParams()
  const resourceKey = profileKey ?? id
  const navigate = useNavigate()
  const location = useLocation()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!resourceKey) return
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured yet.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    fetchProfileByKey(resourceKey)
      .then(async (nextProfile) => {
        setProfile(nextProfile)
        if (!nextProfile) {
          setNotes([])
          return
        }
        setNotes(await fetchNotesByUser(nextProfile.id, true, true))
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load this profile.')
      })
      .finally(() => setLoading(false))
  }, [resourceKey])

  useEffect(() => {
    if (!profile || !resourceKey) return
    const canonical = profilePath(profile)
    if (location.pathname !== canonical) {
      navigate(canonical, { replace: true })
    }
  }, [location.pathname, navigate, profile, resourceKey])

  usePageMeta(
    profile ? `${profile.display_name} · hand notes` : 'Contributor · hand notes',
    profile
      ? `${profile.display_name} shared ${notes.length} handwritten notes on hand notes.`
      : 'Contributor profile on hand notes.',
    { path: profile ? profilePath(profile) : undefined },
  )

  if (error) return <p className="text-sm text-destructive">{error}</p>
  if (loading) return <p className="text-sm text-muted-foreground">Loading profile…</p>
  if (!profile) return <p className="text-sm text-muted-foreground">This contributor was not found.</p>

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar size="lg">
          <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{profile.display_name.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{profile.display_name}</h1>
          <p className="text-muted-foreground">{notes.length} published notes</p>
        </div>
      </div>
      {notes.length === 0 ? (
        <div className="rounded-xl border bg-muted/30 p-8 text-sm text-muted-foreground">
          This contributor has no public notes yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </div>
      )}
    </div>
  )
}
