import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react'
import { AddResourceDialog } from '@/components/bcs/AddResourceDialog'
import { BcsSaveStatus } from '@/components/bcs/BcsSaveStatus'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useBcsProgress } from '@/hooks/useBcsProgress'
import { useBcsResources } from '@/hooks/useBcsResources'
import {
  bcsTopicPath,
  findBcsTopic,
  type BcsProgress,
  type BcsRoadmap,
} from '@/lib/bcs'
import { bcsTopicMeta } from '@/lib/pageMeta'
import { usePageMeta } from '@/lib/seo'

export function BcsTopicPage({ roadmap }: { roadmap: BcsRoadmap }) {
  const { subjectSlug = '', topicSlug = '', subtopicSlug = '' } = useParams()
  const match = useMemo(
    () => findBcsTopic(roadmap, subjectSlug, topicSlug, subtopicSlug),
    [roadmap, subjectSlug, topicSlug, subtopicSlug],
  )
  const { progress, saveProgress, saveState } = useBcsProgress()
  const { withResources, pendingFor, refresh, loaded } = useBcsResources()
  const [adding, setAdding] = useState(false)

  const meta = match
    ? bcsTopicMeta({ ...match.subtopic, subjectEn: match.subject.nameEn, examName: roadmap.examName })
    : { title: 'BCS topic not found · hand notes', description: 'That BCS topic does not exist.' }
  usePageMeta(meta.title, meta.description, {
    path: match ? bcsTopicPath(roadmap, match.subject, match.topic, match.subtopic) : roadmap.basePath,
    // Topics are listed in search once they have a resource to show. A shared topic is listed
    // under 51 BCS only, so search engines do not see the same page twice.
    index: match && !match.subtopic.sharedId ? !loaded || withResources(match.subtopic).resources.length > 0 : false,
  })

  if (!match) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Topic not found</h1>
        <Button asChild>
          <Link to={roadmap.basePath}>Back to BCS roadmap</Link>
        </Button>
      </div>
    )
  }

  const { subject, topic } = match
  const subtopic = withResources(match.subtopic)
  const current = progress[subtopic.id]

  function setState(value: BcsProgress | null) {
    saveProgress(subtopic.id, value)
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="px-0">
        <Link to={roadmap.basePath}>
          <ArrowLeft className="size-4" />
          {roadmap.examName} roadmap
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
      <BcsSaveStatus state={saveState} />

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
          <Button type="button" variant="outline" onClick={() => setAdding(true)}>
            <Plus />
            Add resource
          </Button>
        </CardContent>
      </Card>

      <AddResourceDialog
        subtopic={adding ? subtopic : null}
        pending={pendingFor(subtopic)}
        onClose={() => setAdding(false)}
        onAdded={() => void refresh()}
      />
    </div>
  )
}
