import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useBcsProgress } from '@/hooks/useBcsProgress'
import {
  bcsTopicPath,
  findBcsTopic,
  type BcsProgress,
} from '@/lib/bcs'
import { usePageMeta } from '@/lib/seo'

export function BcsTopicPage() {
  const { subjectSlug = '', topicSlug = '', subtopicSlug = '' } = useParams()
  const match = useMemo(
    () => findBcsTopic(subjectSlug, topicSlug, subtopicSlug),
    [subjectSlug, topicSlug, subtopicSlug],
  )
  const { progress, saveProgress } = useBcsProgress()

  usePageMeta(
    match
      ? `${match.subtopic.nameBn} · BCS · hand notes`
      : 'BCS topic not found · hand notes',
    match
      ? `Learn or revise ${match.subtopic.nameEn} for BCS preliminary.`
      : 'That BCS topic does not exist.',
    { path: match ? bcsTopicPath(match.subject, match.topic, match.subtopic) : '/bcs' },
  )

  if (!match) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Topic not found</h1>
        <Button asChild>
          <Link to="/bcs">Back to BCS roadmap</Link>
        </Button>
      </div>
    )
  }

  const { subject, topic, subtopic } = match
  const current = progress[subtopic.id]

  function setState(value: BcsProgress | null) {
    saveProgress(subtopic.id, value)
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="px-0">
        <Link to="/bcs">
          <ArrowLeft className="size-4" />
          BCS roadmap
        </Link>
      </Button>

      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {subject.nameBn} · {topic.nameBn}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{subtopic.nameBn}</h1>
        {subtopic.nameEn !== subtopic.nameBn ? (
          <p className="text-lg text-muted-foreground">{subtopic.nameEn}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{subject.marks} marks subject</Badge>
          {subtopic.source ? <Badge variant="outline">{subtopic.source}</Badge> : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={current === 'learn' ? 'default' : 'outline'}
          onClick={() => setState(current === 'learn' ? null : 'learn')}
        >
          Learn
        </Button>
        <Button
          type="button"
          variant={current === 'revise' ? 'default' : 'outline'}
          onClick={() => setState(current === 'revise' ? null : 'revise')}
        >
          Revise
        </Button>
        <Button
          type="button"
          variant={current === 'done' ? 'default' : 'outline'}
          onClick={() => setState(current === 'done' ? null : 'done')}
        >
          Done
        </Button>
        <Button
          type="button"
          variant={current === 'skip' ? 'default' : 'outline'}
          onClick={() => setState(current === 'skip' ? null : 'skip')}
        >
          Skip
        </Button>
      </div>

      {subtopic.appearedIn?.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Seen in BCS</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {subtopic.appearedIn.map((year) => (
              <Badge key={year} variant="secondary">
                {year}
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Resources</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {subtopic.resources.length ? (
            <ul className="space-y-2">
              {subtopic.resources.map((resource) => (
                <li key={resource.url}>
                  <a
                    href={resource.url}
                    className="inline-flex cursor-pointer items-center gap-2 underline underline-offset-4"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {resource.title}
                    <ExternalLink className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              Resource links for this subtopic will appear here. Each link will open the related
              note or study page so you can learn or revise the topic.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
