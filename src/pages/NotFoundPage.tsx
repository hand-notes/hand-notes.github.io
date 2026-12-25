import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { usePageMeta } from '@/lib/seo'

export function NotFoundPage() {
  usePageMeta('Page not found · hand notes', 'That route does not exist in hand notes.', {
    index: false,
  })

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">That route does not exist in handnote.</p>
      <Button asChild>
        <Link to="/">Back home</Link>
      </Button>
    </div>
  )
}
