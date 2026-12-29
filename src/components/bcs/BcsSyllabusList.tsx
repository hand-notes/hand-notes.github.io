import { Link } from 'react-router-dom'
import { bcsTopicPath, type BcsRoadmap, type BcsSubtopic } from '@/lib/bcs'

/** The whole syllabus as plain text, for quick reading and for search engines. */
export function BcsSyllabusList({
  roadmap,
  withResources,
}: {
  roadmap: BcsRoadmap
  withResources: (subtopic: BcsSubtopic) => BcsSubtopic
}) {
  return (
    <details className="mx-auto max-w-6xl rounded-2xl border border-black/10 bg-white p-4 sm:p-6">
      <summary className="cursor-pointer font-semibold">
        Full {roadmap.examName} syllabus as a list
      </summary>
      <div className="mt-5 gap-8 sm:columns-2 lg:columns-3">
        {roadmap.subjects.map((subject) => (
          <section key={subject.id} className="mb-8 space-y-3 text-sm">
            <h2 className="text-base font-bold">
              {subject.order}. {subject.nameBn} ({subject.nameEn}), {subject.marks} marks
            </h2>
            {subject.topics.map((topic) => (
              <div key={topic.id} className="space-y-1">
                <h3 className="font-semibold">{topic.nameBn}</h3>
                <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                  {topic.subtopics.map((subtopic) => {
                    const name =
                      subtopic.nameBn === subtopic.nameEn
                        ? subtopic.nameEn
                        : `${subtopic.nameBn} (${subtopic.nameEn})`
                    return (
                      <li key={subtopic.id}>
                        {withResources(subtopic).resources.length ? (
                          <Link
                            to={bcsTopicPath(roadmap, subject, topic, subtopic)}
                            className="text-primary underline underline-offset-4"
                          >
                            {name}
                          </Link>
                        ) : (
                          name
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </details>
  )
}
