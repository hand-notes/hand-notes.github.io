import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  SkipForward,
} from 'lucide-react'
import { AddResourceDialog } from '@/components/bcs/AddResourceDialog'
import { BcsSaveStatus } from '@/components/bcs/BcsSaveStatus'
import { BcsSyllabusList } from '@/components/bcs/BcsSyllabusList'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useBcsProgress } from '@/hooks/useBcsProgress'
import { useBcsResources } from '@/hooks/useBcsResources'
import {
  bcs52Roadmap,
  bcsRoadmap,
  countSubtopics,
  matchesBcsQuery,
  type BcsProgress,
  type BcsRoadmap,
  type BcsSubject,
  type BcsSubtopic,
  type BcsTopic,
} from '@/lib/bcs'
import { PAGE_META } from '@/lib/pageMeta'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/utils'

// One base colour per subject. Each keeps white text readable; every tint below derives from it.
const SUBJECT_COLORS = [
  '#b45309',
  '#0369a1',
  '#047857',
  '#6d28d9',
  '#0f766e',
  '#be123c',
  '#4338ca',
  '#c2410c',
  '#a21caf',
  '#4d7c0f',
]

function subjectColor(subject: BcsSubject) {
  return SUBJECT_COLORS[(subject.order - 1) % SUBJECT_COLORS.length]
}

function subjectTheme(subject: BcsSubject) {
  const color = subjectColor(subject)
  return {
    '--c': color,
    '--c-ink': `color-mix(in oklab, ${color} 60%, black)`,
    '--c-line': `color-mix(in oklab, ${color} 60%, white)`,
    '--c-soft': `color-mix(in oklab, ${color} 22%, white)`,
    '--c-tint': `color-mix(in oklab, ${color} 8%, white)`,
  } as CSSProperties
}

// Subtopics branch off a centre spine: two columns on phones, four on large screens.
const BRANCH_SLOTS = [
  { cell: 'col-start-1 lg:col-start-1', line: 'left-full w-3 lg:w-4' },
  { cell: 'col-start-3 lg:col-start-3', line: 'right-full w-3 lg:right-auto lg:left-full lg:w-6' },
  { cell: 'col-start-1 lg:col-start-5', line: 'left-full w-3 lg:left-auto lg:right-full lg:w-6' },
  { cell: 'col-start-3 lg:col-start-7', line: 'right-full w-3 lg:w-4' },
]

const STATUS = {
  done: { label: 'Done', icon: Check, chip: 'bg-emerald-600 text-white' },
  skip: { label: 'Skipped', icon: SkipForward, chip: 'bg-zinc-500 text-white' },
  learn: { label: 'Learning', icon: BookOpen, chip: 'bg-sky-700 text-white' },
  revise: { label: 'Revise', icon: RotateCcw, chip: 'bg-amber-700 text-white' },
} satisfies Record<BcsProgress, unknown>

function openInNewTab(url: string) {
  window.open(new URL(url, window.location.origin).href, '_blank', 'noopener,noreferrer')
}

function countDone(ids: string[], progress: Record<string, BcsProgress>) {
  return ids.filter((id) => progress[id] === 'done').length
}

function formatPercent(done: number, total: number) {
  const percent = total ? (done / total) * 100 : 0
  if (percent === 0) return '0%'
  return percent < 1 ? `${percent.toFixed(1)}%` : `${Math.round(percent)}%`
}

function fillStyle(done: number, total: number): CSSProperties {
  return {
    width: `${total ? (done / total) * 100 : 0}%`,
    minWidth: done > 0 ? '0.4rem' : undefined,
  }
}

const TABS = [
  { label: '51 BCS', roadmap: bcsRoadmap },
  { label: '52 BCS', roadmap: bcs52Roadmap },
]

export function BcsPage({ roadmap }: { roadmap: BcsRoadmap }) {
  const [query, setQuery] = useState('')
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({})
  const [openTopics, setOpenTopics] = useState<Record<string, boolean>>({})
  const { progress, saveProgress, saveState } = useBcsProgress()
  const [activeSubtopic, setActiveSubtopic] = useState<string | null>(null)
  const [resourceTopic, setResourceTopic] = useState<BcsSubtopic | null>(null)
  const [addTopic, setAddTopic] = useState<BcsSubtopic | null>(null)
  const { withResources, pendingFor, refresh } = useBcsResources()

  const meta = roadmap === bcs52Roadmap ? PAGE_META.bcs52 : PAGE_META.bcs
  usePageMeta(meta.title, meta.description, { path: roadmap.basePath })

  const searching = Boolean(query.trim())

  const filtered = useMemo(() => {
    return roadmap.subjects
      .map((subject) => {
        const topics = subject.topics
          .map((topic) => {
            const subtopics = topic.subtopics
              .filter((subtopic) =>
                matchesBcsQuery(
                  query,
                  subject.nameBn,
                  subject.nameEn,
                  topic.nameBn,
                  topic.nameEn,
                  subtopic.nameBn,
                  subtopic.nameEn,
                ),
              )
              .map(withResources)
            return { ...topic, subtopics }
          })
          .filter((topic) => topic.subtopics.length > 0)
        return { ...subject, topics }
      })
      .filter((subject) => subject.topics.length > 0)
  }, [query, roadmap, withResources])

  // Both exams are saved together, so count only the topics on this roadmap.
  const ids = roadmap.subjects.flatMap(subjectIds)
  const doneCount = countDone(ids, progress)
  const skipCount = ids.filter((id) => progress[id] === 'skip').length
  const total = ids.length

  function expandAll() {
    const subjects: Record<string, boolean> = {}
    const topics: Record<string, boolean> = {}
    for (const subject of roadmap.subjects) {
      subjects[subject.id] = true
      for (const topic of subject.topics) topics[topic.id] = true
    }
    setOpenSubjects(subjects)
    setOpenTopics(topics)
  }

  function collapseAll() {
    setOpenSubjects({})
    setOpenTopics({})
    setActiveSubtopic(null)
  }

  function jumpTo(subject: BcsSubject) {
    setQuery('')
    setOpenSubjects((current) => ({ ...current, [subject.id]: true }))
    window.setTimeout(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document
        .getElementById(subject.slug)
        ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    }, 50)
  }

  function mark(id: string, value: BcsProgress) {
    saveProgress(id, progress[id] === value ? null : value)
  }

  function learn(subtopic: BcsSubtopic) {
    if (!subtopic.resources.length) return
    if (progress[subtopic.id] !== 'learn') saveProgress(subtopic.id, 'learn')
    if (subtopic.resources.length === 1) {
      openInNewTab(subtopic.resources[0].url)
      return
    }
    setResourceTopic(subtopic)
  }

  return (
    <div className="space-y-6">
      <section className="mx-auto max-w-3xl space-y-5 text-center">
        <nav
          className="mx-auto inline-flex rounded-full border border-black/10 bg-white p-1 shadow-sm"
          aria-label="BCS exam"
        >
          {TABS.map((tab) => {
            const current = tab.roadmap === roadmap
            return (
              <Link
                key={tab.label}
                to={tab.roadmap.basePath}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'rounded-full px-5 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  current
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>

        <div className="space-y-2">
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl sm:leading-tight">
            {roadmap.titleBn}
          </h1>
          <p className="text-base font-medium text-muted-foreground sm:text-lg">{roadmap.titleEn}</p>
          <p className="mx-auto max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
            {roadmap.summaryBn}
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-black/10 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant="secondary">{roadmap.exam.marks} marks</Badge>
            <Badge variant="secondary">{roadmap.exam.durationMinutes} minutes</Badge>
            <Badge variant="secondary">-{roadmap.exam.negativeMark} negative</Badge>
            <Badge variant="outline">
              {doneCount}/{total} done
            </Badge>
            <Badge variant="outline">{skipCount} skipped</Badge>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">Overall progress</span>
              <span className="font-semibold tabular-nums">{formatPercent(doneCount, total)}</span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Overall progress"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={doneCount}
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width] duration-300"
                style={fillStyle(doneCount, total)}
              />
            </div>
          </div>
          <BcsSaveStatus state={saveState} />
        </div>
      </section>

      <section className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search subject, topic, or subtopic"
            aria-label="Search BCS roadmap"
            className="h-10 bg-white pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button type="button" variant="outline" className="h-10 bg-white" onClick={expandAll}>
            <ChevronsUpDown />
            Expand all
          </Button>
          <Button type="button" variant="outline" className="h-10 bg-white" onClick={collapseAll}>
            <ChevronsDownUp />
            Collapse all
          </Button>
        </div>
      </section>

      <p className="text-center text-sm text-muted-foreground">
        Know a good note or video? Hover over a topic, or tap it on a phone, and press{' '}
        <Plus aria-label="plus" className="inline size-4 align-text-bottom" /> to add the link.
      </p>

      <nav
        aria-label="Jump to subject"
        className="sticky top-[4.5rem] z-30 mx-auto flex w-full max-w-md items-center justify-between gap-1 rounded-full border border-black/10 bg-white/95 p-1.5 shadow-md backdrop-blur"
      >
        {roadmap.subjects.map((subject) => {
          const complete = countDone(subjectIds(subject), progress) === countSubtopics([subject])
          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => jumpTo(subject)}
              title={`${subject.nameBn} · ${subject.nameEn}`}
              aria-label={`Go to step ${subject.order}: ${subject.nameEn}`}
              style={subjectTheme(subject)}
              className={cn(
                'flex size-7 cursor-pointer items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors sm:size-8',
                openSubjects[subject.id] || complete
                  ? 'bg-(--c) text-white'
                  : 'bg-(--c-soft) text-(--c-ink) hover:bg-(--c) hover:text-white',
              )}
            >
              {complete ? <Check className="size-4" /> : subject.order}
            </button>
          )
        })}
      </nav>

      <section
        aria-label="Roadmap"
        className="mx-auto max-w-6xl rounded-3xl border border-black/10 bg-[#fffefa] bg-[radial-gradient(rgba(15,23,42,0.09)_1px,transparent_1px)] bg-size-[20px_20px] px-3 py-8 sm:px-6 sm:py-12"
      >
        {filtered.length ? (
          filtered.map((subject, index) => {
            const subjectOpen = searching || Boolean(openSubjects[subject.id])
            const next = filtered[index + 1]
            return (
              <SubjectBranch
                key={subject.id}
                subject={subject}
                fullSubject={roadmap.subjects.find((item) => item.id === subject.id) ?? subject}
                nextColor={next ? subjectColor(next) : null}
                open={subjectOpen}
                openTopics={openTopics}
                searching={searching}
                progress={progress}
                activeSubtopic={activeSubtopic}
                onToggleSubject={() =>
                  setOpenSubjects((current) => ({ ...current, [subject.id]: !subjectOpen }))
                }
                onToggleTopic={(topicId, topicOpen) =>
                  setOpenTopics((current) => ({ ...current, [topicId]: !topicOpen }))
                }
                onActivateSubtopic={setActiveSubtopic}
                onMark={mark}
                onLearn={learn}
                onAdd={setAddTopic}
              />
            )
          })
        ) : (
          <div className="space-y-3 py-10 text-center">
            <p className="font-medium">No topic matches “{query.trim()}”.</p>
            <Button type="button" variant="outline" className="bg-white" onClick={() => setQuery('')}>
              Clear search
            </Button>
          </div>
        )}
      </section>

      <BcsSyllabusList roadmap={roadmap} withResources={withResources} />

      <p className="text-center text-sm text-muted-foreground">
        {roadmap.sources[1]?.label}{' '}
        <a
          href={roadmap.sources[1]?.url}
          className="underline underline-offset-4"
          target="_blank"
          rel="noreferrer"
        >
          {roadmap.sources[1]?.title}
        </a>
      </p>

      <AddResourceDialog
        subtopic={addTopic}
        pending={addTopic ? pendingFor(addTopic) : []}
        onClose={() => setAddTopic(null)}
        onAdded={() => void refresh()}
      />

      <Dialog open={Boolean(resourceTopic)} onOpenChange={(open) => !open && setResourceTopic(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{resourceTopic?.nameBn}</DialogTitle>
            <DialogDescription>
              {resourceTopic?.nameEn !== resourceTopic?.nameBn ? resourceTopic?.nameEn : 'Resources'}
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {resourceTopic?.resources.map((resource) => (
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
        </DialogContent>
      </Dialog>
    </div>
  )
}

function subjectIds(subject: BcsSubject) {
  return subject.topics.flatMap((topic) => topic.subtopics.map((subtopic) => subtopic.id))
}

function SubjectBranch({
  subject,
  fullSubject,
  nextColor,
  open,
  openTopics,
  searching,
  progress,
  activeSubtopic,
  onToggleSubject,
  onToggleTopic,
  onActivateSubtopic,
  onMark,
  onLearn,
  onAdd,
}: {
  subject: BcsSubject
  fullSubject: BcsSubject
  nextColor: string | null
  open: boolean
  openTopics: Record<string, boolean>
  searching: boolean
  progress: Record<string, BcsProgress>
  activeSubtopic: string | null
  onToggleSubject: () => void
  onToggleTopic: (topicId: string, topicOpen: boolean) => void
  onActivateSubtopic: (id: string | null) => void
  onMark: (id: string, value: BcsProgress) => void
  onLearn: (subtopic: BcsSubtopic) => void
  onAdd: (subtopic: BcsSubtopic) => void
}) {
  // Search narrows the visible topics, but progress always covers the whole subject.
  const total = countSubtopics([fullSubject])
  const done = countDone(subjectIds(fullSubject), progress)

  return (
    <article id={subject.slug} style={subjectTheme(subject)} className="scroll-mt-32">
      <div className="relative mx-auto max-w-lg pt-6">
        <button
          type="button"
          onClick={onToggleSubject}
          aria-expanded={open}
          className="group/subject relative w-full cursor-pointer rounded-2xl bg-(--c) px-5 pt-9 pb-4 text-center text-white shadow-lg shadow-black/10 transition-[filter,box-shadow] outline-none hover:shadow-xl hover:brightness-110 focus-visible:ring-4 focus-visible:ring-(--c-line)"
        >
          <span className="absolute -top-6 left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full border-4 border-(--c) bg-white text-lg font-bold text-(--c) tabular-nums">
            <span className="sr-only">Step </span>
            {subject.order}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              'absolute top-4 right-4 size-5 transition-transform duration-200',
              open && 'rotate-180',
            )}
          />
          <h2 className="text-lg leading-snug font-bold text-balance sm:text-xl">{subject.nameBn}</h2>
          <p className="text-sm text-white/90">{subject.nameEn}</p>
          {subject.sourceNote ? (
            <p className="mx-auto mt-1.5 max-w-sm text-xs text-white/85">{subject.sourceNote}</p>
          ) : null}
          <span className="mt-3 flex items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="shrink-0">{subject.marks} marks</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/25" aria-hidden>
              <span
                className="block h-full rounded-full bg-white transition-[width] duration-300"
                style={fillStyle(done, total)}
              />
            </span>
            <span className="shrink-0">
              {done}/{total} done
            </span>
          </span>
        </button>
      </div>

      {open ? (
        <div className="relative space-y-6 pt-7 pb-2">
          <span aria-hidden className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-(--c-line)" />
          {subject.topics.map((topic) => {
            const topicOpen = searching || Boolean(openTopics[topic.id])
            return (
              <TopicBranch
                key={topic.id}
                topic={topic}
                open={topicOpen}
                progress={progress}
                activeSubtopic={activeSubtopic}
                onToggle={() => onToggleTopic(topic.id, topicOpen)}
                onActivateSubtopic={onActivateSubtopic}
                onMark={onMark}
                onLearn={onLearn}
                onAdd={onAdd}
              />
            )
          })}
        </div>
      ) : null}

      {nextColor ? (
        <div
          aria-hidden
          className="mx-auto h-10 w-[3px]"
          style={{
            backgroundImage: `linear-gradient(var(--c-line), color-mix(in oklab, ${nextColor} 60%, white))`,
          }}
        />
      ) : null}
    </article>
  )
}

function TopicBranch({
  topic,
  open,
  progress,
  activeSubtopic,
  onToggle,
  onActivateSubtopic,
  onMark,
  onLearn,
  onAdd,
}: {
  topic: BcsTopic
  open: boolean
  progress: Record<string, BcsProgress>
  activeSubtopic: string | null
  onToggle: () => void
  onActivateSubtopic: (id: string | null) => void
  onMark: (id: string, value: BcsProgress) => void
  onLearn: (subtopic: BcsSubtopic) => void
  onAdd: (subtopic: BcsSubtopic) => void
}) {
  const done = countDone(
    topic.subtopics.map((subtopic) => subtopic.id),
    progress,
  )

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="relative z-10 mx-auto flex w-fit max-w-[min(100%,22rem)] min-w-56 cursor-pointer items-center gap-3 rounded-xl border-2 border-(--c) bg-(--c-soft) py-2.5 pr-3 pl-4 text-left text-(--c-ink) shadow-sm transition-shadow outline-none hover:shadow-md focus-visible:ring-4 focus-visible:ring-(--c-line)"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm leading-snug font-bold sm:text-base">{topic.nameBn}</span>
          {topic.nameEn !== topic.nameBn ? (
            <span className="block text-xs">{topic.nameEn}</span>
          ) : null}
        </span>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums">
          {done}/{topic.subtopics.length}
        </span>
        <ChevronDown
          aria-hidden
          className={cn('size-4 shrink-0 transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open ? (
        <ul className="relative grid grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] gap-y-4 pt-8 pb-2 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in lg:grid-cols-[minmax(0,1fr)_1rem_minmax(0,1fr)_3rem_minmax(0,1fr)_1rem_minmax(0,1fr)]">
          {topic.subtopics.map((subtopic, index) => (
            <SubtopicNode
              key={subtopic.id}
              subtopic={subtopic}
              slot={BRANCH_SLOTS[index % BRANCH_SLOTS.length]}
              status={progress[subtopic.id]}
              active={activeSubtopic === subtopic.id}
              onActivate={() =>
                onActivateSubtopic(activeSubtopic === subtopic.id ? null : subtopic.id)
              }
              onMark={onMark}
              onLearn={onLearn}
              onAdd={onAdd}
            />
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function SubtopicNode({
  subtopic,
  slot,
  status,
  active,
  onActivate,
  onMark,
  onLearn,
  onAdd,
}: {
  subtopic: BcsSubtopic
  slot: (typeof BRANCH_SLOTS)[number]
  status?: BcsProgress
  active: boolean
  onActivate: () => void
  onMark: (id: string, value: BcsProgress) => void
  onLearn: (subtopic: BcsSubtopic) => void
  onAdd: (subtopic: BcsSubtopic) => void
}) {
  const resourceCount = subtopic.resources.length
  const hasResources = resourceCount > 0
  const statusInfo = status ? STATUS[status] : null
  const StatusIcon = statusInfo?.icon

  return (
    <li className={cn('group relative hover:z-20 has-[:focus-visible]:z-20', active && 'z-20', slot.cell)}>
      <span
        aria-hidden
        className={cn('absolute top-1/2 border-t-2 border-dotted border-(--c)', slot.line)}
      />

      <button
        type="button"
        onClick={() => {
          const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
          if (!canHover) onActivate()
          else if (hasResources) onLearn(subtopic)
        }}
        className={cn(
          'relative flex h-full min-h-[4.75rem] w-full flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center text-(--c-ink) transition-[box-shadow,border-color] outline-none group-hover:border-(--c) group-hover:shadow-md focus-visible:ring-3 focus-visible:ring-(--c-line) sm:px-3',
          hasResources
            ? 'cursor-pointer border-2 border-(--c) bg-white shadow-sm'
            : 'cursor-default border-(--c-line) bg-(--c-tint)',
          status === 'done' && 'border-emerald-600 bg-emerald-100 text-emerald-950',
          status === 'skip' && 'border-dashed border-zinc-400 bg-zinc-100 text-zinc-600',
        )}
      >
        <span
          className={cn(
            'line-clamp-2 text-[13px] leading-snug font-semibold sm:text-sm',
            status === 'skip' && 'line-through',
          )}
        >
          {subtopic.nameBn}
        </span>
        {subtopic.nameEn !== subtopic.nameBn ? (
          <span className="mt-0.5 line-clamp-1 text-[11px] leading-snug sm:text-xs">{subtopic.nameEn}</span>
        ) : null}
        <span className="mt-1.5 flex flex-wrap items-center justify-center gap-1 text-[11px] leading-none">
          {statusInfo && StatusIcon ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-1.5 py-1 font-semibold',
                statusInfo.chip,
              )}
            >
              <StatusIcon className="size-3" />
              {statusInfo.label}
            </span>
          ) : null}
          {hasResources ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-(--c) px-1.5 py-1 font-semibold text-white">
              {resourceCount} {resourceCount === 1 ? 'resource' : 'resources'}
              <ExternalLink className="size-3" />
            </span>
          ) : statusInfo ? null : (
            <span className="text-muted-foreground">No resource</span>
          )}
        </span>
      </button>

      {/* Overlaps the box edge slightly so the pointer never crosses a gap on its way up. */}
      <div
        className={cn(
          'absolute bottom-[calc(100%-0.375rem)] left-1/2 z-20 hidden -translate-x-1/2 items-center gap-0.5 rounded-full bg-zinc-900 p-1 shadow-lg group-hover:flex group-has-[:focus-visible]:flex',
          active && 'flex',
        )}
      >
        <ActionButton
          label="Done"
          pressed={status === 'done'}
          className="hover:bg-emerald-600 aria-pressed:bg-emerald-600"
          onClick={() => onMark(subtopic.id, 'done')}
        />
        <ActionButton
          label="Skip"
          pressed={status === 'skip'}
          className="hover:bg-zinc-600 aria-pressed:bg-zinc-600"
          onClick={() => onMark(subtopic.id, 'skip')}
        />
        <ActionButton
          label="Learn"
          pressed={status === 'learn'}
          disabled={!hasResources}
          className="hover:bg-sky-700 aria-pressed:bg-sky-700"
          onClick={() => onLearn(subtopic)}
        />
        <button
          type="button"
          aria-label={`Add a resource to ${subtopic.nameEn}`}
          title="Add resource"
          onClick={() => onAdd(subtopic)}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </li>
  )
}

function ActionButton({
  label,
  pressed,
  disabled = false,
  className,
  onClick,
}: {
  label: string
  pressed: boolean
  disabled?: boolean
  className: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      title={disabled ? 'No resource yet' : undefined}
      onClick={onClick}
      className={cn(
        'rounded-full px-2.5 py-1.5 text-xs leading-none font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-white',
        disabled ? 'cursor-not-allowed text-white/40' : cn('cursor-pointer', className),
      )}
    >
      {label}
    </button>
  )
}
