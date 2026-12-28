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
    title: string
    url: string
    group?: string
    author?: string
    imageCount?: number
  }>
  subjects: BcsSubject[]
}

export type BcsProgress = 'learn' | 'revise' | 'done' | 'skip'

const PROGRESS_PREFIX = 'handnote-bcs-progress'
const LEGACY_PROGRESS_KEY = 'handnote-bcs-progress'

function progressKey(userId?: string | null) {
  return `${PROGRESS_PREFIX}:${userId || 'guest'}`
}

function parseProgress(raw: string | null): Record<string, BcsProgress> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as Record<string, BcsProgress>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function migrateProgress(userId?: string | null) {
  const key = progressKey(userId)
  if (localStorage.getItem(key)) return

  const legacy = localStorage.getItem(LEGACY_PROGRESS_KEY)
  if (legacy) {
    localStorage.setItem(key, legacy)
    localStorage.removeItem(LEGACY_PROGRESS_KEY)
    return
  }

  if (userId) {
    const guest = localStorage.getItem(progressKey(null))
    if (guest) localStorage.setItem(key, guest)
  }
}

export const bcsRoadmap = roadmapData as BcsRoadmap

export function bcsSubjectPath(subject: BcsSubject) {
  return `/bcs/${subject.slug}`
}

export function bcsTopicPath(subject: BcsSubject, topic: BcsTopic, subtopic: BcsSubtopic) {
  return `/bcs/${subject.slug}/${topic.slug}/${subtopic.slug}`
}

export function findBcsSubject(subjectSlug: string) {
  return bcsRoadmap.subjects.find((subject) => subject.slug === subjectSlug) ?? null
}

export function findBcsTopic(subjectSlug: string, topicSlug: string, subtopicSlug: string) {
  const subject = findBcsSubject(subjectSlug)
  if (!subject) return null
  const topic = subject.topics.find((item) => item.slug === topicSlug)
  if (!topic) return null
  const subtopic = topic.subtopics.find((item) => item.slug === subtopicSlug)
  if (!subtopic) return null
  return { subject, topic, subtopic }
}

export function countSubtopics(subject?: BcsSubject) {
  const subjects = subject ? [subject] : bcsRoadmap.subjects
  return subjects.reduce(
    (sum, item) => sum + item.topics.reduce((inner, topic) => inner + topic.subtopics.length, 0),
    0,
  )
}

export function readBcsProgress(userId?: string | null): Record<string, BcsProgress> {
  try {
    migrateProgress(userId)
    return parseProgress(localStorage.getItem(progressKey(userId)))
  } catch {
    return {}
  }
}

export function writeBcsProgress(id: string, value: BcsProgress | null, userId?: string | null) {
  const next = readBcsProgress(userId)
  if (value) next[id] = value
  else delete next[id]
  localStorage.setItem(progressKey(userId), JSON.stringify(next))
  return next
}

export function summarizeBcsProgress(progress: Record<string, BcsProgress>) {
  const summary = { done: 0, skip: 0, learn: 0, subjectDone: {} as Record<string, number> }
  for (const subject of bcsRoadmap.subjects) {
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

export function bcsProgressStorageKey(userId?: string | null) {
  return progressKey(userId)
}

export function matchesBcsQuery(query: string, ...values: Array<string | undefined>) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return values.some((value) => value?.toLowerCase().includes(needle))
}
