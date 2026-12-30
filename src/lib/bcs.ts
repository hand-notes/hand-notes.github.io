import roadmap52Data from '@/data/bcs-52-roadmap.json'
import roadmapData from '@/data/bcs-roadmap.json'

export type BcsResource = {
  title: string
  url: string
  kind?: string
}

export type BcsSubtopic = {
  id: string
  slug: string
  nameBn: string
  nameEn: string
  resources: BcsResource[]
  source?: string
  /** The 51 BCS topic this one matches. Resource links are kept under that ID, so both show them. */
  sharedId?: string
  appearedIn?: string[]
}

export type BcsTopic = {
  id: string
  slug: string
  nameBn: string
  nameEn: string
  marks?: number
  subtopics: BcsSubtopic[]
}

export type BcsSubject = {
  id: string
  slug: string
  order: number
  nameBn: string
  nameEn: string
  marks: number
  language: string
  sourceNote?: string
  topics: BcsTopic[]
}

export type BcsRoadmap = {
  id: string
  basePath: string
  examName: string
  titleBn: string
  titleEn: string
  summaryBn: string
  summaryEn: string
  exam: {
    nameBn: string
    nameEn: string
    marks: number
    durationMinutes: number
    negativeMark: number
    questionType: string
    syllabusFrom: string
    authority: string
  }
  sources: Array<{
    id: string
    label?: string
    title: string
    url: string
    group?: string
    author?: string
    imageCount?: number
  }>
  subjects: BcsSubject[]
}

export type BcsProgress = 'learn' | 'revise' | 'done' | 'skip'

export const bcsRoadmap = roadmapData as BcsRoadmap
export const bcs52Roadmap = roadmap52Data as BcsRoadmap
export const bcsRoadmaps = [bcsRoadmap, bcs52Roadmap]

export function bcsTopicPath(
  roadmap: BcsRoadmap,
  subject: BcsSubject,
  topic: BcsTopic,
  subtopic: BcsSubtopic,
) {
  return `${roadmap.basePath}/${subject.slug}/${topic.slug}/${subtopic.slug}`
}

export function findBcsTopic(
  roadmap: BcsRoadmap,
  subjectSlug: string,
  topicSlug: string,
  subtopicSlug: string,
) {
  const subject = roadmap.subjects.find((item) => item.slug === subjectSlug)
  if (!subject) return null
  const topic = subject.topics.find((item) => item.slug === topicSlug)
  if (!topic) return null
  const subtopic = topic.subtopics.find((item) => item.slug === subtopicSlug)
  if (!subtopic) return null
  return { subject, topic, subtopic }
}

export function resourceTopicId(subtopic: BcsSubtopic) {
  return subtopic.sharedId ?? subtopic.id
}

export function countSubtopics(subjects: BcsSubject[]) {
  return subjects.reduce(
    (sum, item) => sum + item.topics.reduce((inner, topic) => inner + topic.subtopics.length, 0),
    0,
  )
}

export function summarizeBcsProgress(progress: Record<string, BcsProgress>) {
  const summary = { done: 0, skip: 0, learn: 0, subjectDone: {} as Record<string, number> }
  for (const subject of bcsRoadmaps.flatMap((roadmap) => roadmap.subjects)) {
    for (const topic of subject.topics) {
      for (const subtopic of topic.subtopics) {
        const status = progress[subtopic.id]
        if (status === 'done') {
          summary.done += 1
          summary.subjectDone[subject.id] = (summary.subjectDone[subject.id] ?? 0) + 1
        } else if (status === 'skip') {
          summary.skip += 1
        } else if (status) {
          summary.learn += 1
        }
      }
    }
  }
  return summary
}

export function matchesBcsQuery(query: string, ...values: Array<string | undefined>) {
  // Bangla letters such as u{09DF} can be typed in two ways, so compare the normalized text.
  const needle = query.trim().toLowerCase().normalize()
  if (!needle) return true
  return values.some((value) => value?.toLowerCase().normalize().includes(needle))
}
