import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SearchableSelect } from '@/components/SearchableSelect'
import { useAuth } from '@/contexts/AuthProvider'
import {
  LARGE_PDF_HINT_BYTES,
  MAX_DESCRIPTION_LENGTH,
  MAX_PDF_BYTES,
  MAX_CATEGORY_LENGTH,
  MAX_CREDITED_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TOPIC_LENGTH,
  PDF_COMPRESS_URL,
  STORAGE_BUCKET,
} from '@/lib/constants'
import { formatFileSize } from '@/lib/format'
import { assertPdfFile, tryLosslessPdfRewrite } from '@/lib/pdf'
import { notifyNoteAdded } from '@/lib/deletionEmail'
import { deleteStoredPdf } from '@/lib/notes'
import { notePath } from '@/lib/paths'
import { requireSupabase } from '@/lib/supabase'
import { usePageMeta } from '@/lib/seo'
import type { Category, Subject } from '@/lib/types'

export function UploadPage() {
  const { user, loading } = useAuth()
  usePageMeta('Upload a PDF · hand notes', 'Share a handwritten study note PDF.', {
    path: '/upload',
    index: false,
  })

  if (loading) {
    return <p className="text-sm text-muted-foreground">Checking your session…</p>
  }

  if (!user) return <UploadGuestPreview />
  return <UploadForm />
}

function UploadGuestPreview() {
  const { configured, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="relative mx-auto max-w-2xl">
      <div className="pointer-events-none select-none opacity-55 blur-[1px]" aria-hidden>
        <UploadForm preview />
      </div>
      <div className="absolute inset-0 z-10 bg-background/45" />
      <div className="absolute inset-x-0 top-8 z-20 flex justify-center px-4 sm:top-14">
        <Card className="w-full max-w-md bg-card shadow-2xl ring-2 ring-primary">
          <CardHeader>
            <CardTitle className="text-xl">Sign in to upload</CardTitle>
            <CardDescription>
              Use Google to share a handwritten PDF. The upload form stays visible behind this
              prompt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              size="lg"
              className="w-full"
              disabled={!configured}
              onClick={() => {
                setError(null)
                void signInWithGoogle().catch((err: unknown) => {
                  setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
                })
              }}
            >
              Continue with Google
            </Button>
            {!configured ? (
              <p className="text-sm text-muted-foreground">
                Add your Supabase URL and anon key before signing in.
              </p>
            ) : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function UploadForm({ preview = false }: { preview?: boolean }) {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [newTopic, setNewTopic] = useState('')
  const [creditedName, setCreditedName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileHint, setFileHint] = useState<string | null>(null)
  const [rewriting, setRewriting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const tooLarge = Boolean(file && file.size > MAX_PDF_BYTES)
  const showCompressHint = Boolean(file && file.size > LARGE_PDF_HINT_BYTES)

  const filteredSubjects = useMemo(
    () => subjects.filter((subject) => subject.category_id === categoryId),
    [subjects, categoryId],
  )

  useEffect(() => {
    const client = requireSupabase()
    Promise.all([
      client.from('categories').select('*').order('sort_order'),
      client.from('subjects').select('*').order('name'),
    ]).then(([categoryResult, subjectResult]) => {
      setCategories((categoryResult.data ?? []) as Category[])
      setSubjects((subjectResult.data ?? []) as Subject[])
    })
  }, [])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (preview || !user || !file) return
    setSaving(true)
    setError(null)

    let storagePath = ''
    try {
      if (!confirmed) throw new Error('Confirm that you own this note or have permission to share it.')
      if (!title.trim()) throw new Error('Title is required.')
      if (title.trim().length > MAX_TITLE_LENGTH) {
        throw new Error(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`)
      }
      if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
        throw new Error(`Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`)
      }
      if (newCategory.trim().length > MAX_CATEGORY_LENGTH) {
        throw new Error(`Category must be ${MAX_CATEGORY_LENGTH} characters or fewer.`)
      }
      if (newTopic.trim().length > MAX_TOPIC_LENGTH) {
        throw new Error(`Topic must be ${MAX_TOPIC_LENGTH} characters or fewer.`)
      }
      if (isAdmin && creditedName.trim().length > MAX_CREDITED_NAME_LENGTH) {
        throw new Error(`Original writer name must be ${MAX_CREDITED_NAME_LENGTH} characters or fewer.`)
      }
      if (!categoryId && !newCategory.trim()) throw new Error('সঠিক ক্যাটাগরি বেছে নিন, অথবা তালিকা থেকে নতুন ক্যাটাগরি যোগ করুন।')
      if (!subjectId && !newTopic.trim()) throw new Error('সঠিক সাব-ক্যাটাগরি বেছে নিন, অথবা তালিকা থেকে নতুন সাব-ক্যাটাগরি যোগ করুন।')
      if (file.size > MAX_PDF_BYTES) {
        throw new Error('Please resize the PDF to 15 MB or smaller, then upload again.')
      }
      await assertPdfFile(file)

      const client = requireSupabase()
      let resolvedCategoryId = categoryId
      if (newCategory.trim()) {
        const { data: createdCategoryId, error: categoryError } = await client.rpc('ensure_category', {
          p_name: newCategory.trim(),
        })
        if (categoryError || !createdCategoryId) {
          throw categoryError ?? new Error('Could not create that category. Run supabase/add-custom-categories.sql first.')
        }
        resolvedCategoryId = createdCategoryId as string
      }

      let resolvedSubjectId = subjectId
      if (newTopic.trim()) {
        const { data: createdSubjectId, error: subjectError } = await client.rpc('ensure_subject', {
          p_category_id: resolvedCategoryId,
          p_name: newTopic.trim(),
        })
        if (subjectError || !createdSubjectId) {
          throw subjectError ?? new Error('Could not create that topic. Run supabase/add-custom-subjects.sql first.')
        }
        resolvedSubjectId = createdSubjectId as string
      }

      storagePath = `${user.id}/${crypto.randomUUID()}.pdf`
      const { error: uploadError } = await client.storage.from(STORAGE_BUCKET).upload(storagePath, file, {
        contentType: 'application/pdf',
        upsert: false,
      })
      if (uploadError) {
        // The storage rules reject a file once someone reaches the upload limit.
        throw /row-level security/i.test(uploadError.message)
          ? new Error('Your upload limit is reached (10 PDFs a day, 200 in total). Please try again tomorrow.')
          : uploadError
      }

      const noteRow = {
        user_id: user.id,
        title: title.trim(),
        description: description.trim(),
        category_id: resolvedCategoryId,
        subject_id: resolvedSubjectId,
        storage_path: storagePath,
        file_size: file.size,
        status: 'published' as const,
      }
      const credited = isAdmin ? creditedName.trim() : ''
      const noteSelect = 'id, title, file_name, categories(slug), subjects(slug)'
      const noteSelectWithoutFileName = 'id, title, categories(slug), subjects(slug)'
      let insertResult = await client
        .from('notes')
        .insert({
          ...noteRow,
          file_name: file.name.trim().slice(0, 120) || `${title.trim() || 'handnote'}.pdf`,
          ...(isAdmin
            ? {
                hide_uploader: true,
                credited_name: credited || null,
              }
            : {}),
        })
        .select(noteSelect)
        .single()

      if (insertResult.error?.message?.includes('file_name')) {
        insertResult = await client
          .from('notes')
          .insert({
            ...noteRow,
            ...(isAdmin
              ? {
                  hide_uploader: true,
                  credited_name: credited || null,
                }
              : {}),
          })
          .select(noteSelectWithoutFileName)
          .single()
      }

      if (
        isAdmin &&
        (insertResult.error?.message?.includes('credited_name') ||
          insertResult.error?.message?.includes('hide_uploader'))
      ) {
        await deleteStoredPdf(storagePath)
        throw new Error('Run supabase/add-credited-contributor.sql in the Supabase SQL editor first.')
      }

      if (insertResult.error || !insertResult.data) {
        await deleteStoredPdf(storagePath)
        throw insertResult.error ?? new Error('Could not save the note.')
      }

      const data = insertResult.data
      await notifyNoteAdded(data.id).catch(() => undefined)

      navigate(
        notePath({
          id: data.id,
          title: data.title ?? title,
          file_name: data.file_name ?? file?.name ?? null,
          categories: data.categories,
          subjects: data.subjects,
        }),
        { state: { noteAdded: true } },
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Upload notes</h1>
        <p className="mt-2 text-muted-foreground">
          PDF only, up to 15 MB. If a scan is larger, resize it first. Notes publish immediately.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          required
          disabled={preview}
        />
      </div>
      {isAdmin && !preview ? (
        <div className="space-y-2 rounded-xl border bg-muted/30 p-4">
          <Label htmlFor="credited-name">Original writer</Label>
          <Input
            id="credited-name"
            value={creditedName}
            maxLength={MAX_CREDITED_NAME_LENGTH}
            onChange={(event) => setCreditedName(event.target.value)}
            placeholder="Name of the person who wrote these notes"
          />
          <p className="text-xs text-muted-foreground">
            Optional. Use this when you collected notes from someone who is not on hand notes. Your
            admin name stays hidden. If you leave this blank, the note is published without a
            contributor name.
          </p>
        </div>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          maxLength={MAX_DESCRIPTION_LENGTH}
          onChange={(event) => setDescription(event.target.value)}
          disabled={preview}
        />
      </div>
      <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm leading-6">
        <p className="font-medium text-foreground">ক্যাটাগরি ও সাব-ক্যাটাগরি</p>
        <p className="mt-1 text-muted-foreground">
          নোট আপলোডের সময় সঠিক ক্যাটাগরি এবং সাব-ক্যাটাগরি বেছে নিন। তালিকায় না থাকলে নতুন নাম
          শুদ্ধ বাংলায় লিখে যোগ করুন। যেমন: বাংলা → সন্ধি, বাংলা → কারক। ইংরেজি বিষয়ের নাম ইংরেজিতে
          লিখুন, যেমন Tense বা Verb।
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect
          label="Category"
          value={categoryId}
          onValueChange={(value) => {
            setCategoryId(value)
            if (!value.startsWith('custom:')) setNewCategory('')
            setSubjectId('')
            setNewTopic('')
          }}
          options={[
            ...categories.map((category) => ({ value: category.id, label: category.name })),
            ...(newCategory ? [{ value: `custom:${newCategory}`, label: newCategory }] : []),
          ]}
          placeholder="Choose a category"
          searchPlaceholder="Search categories, such as Bangla or English"
          disabled={preview}
          onCreate={(name) => {
            setNewCategory(name)
            setCategoryId(`custom:${name}`)
            setSubjectId('')
            setNewTopic('')
          }}
        />
        <SearchableSelect
          label="Sub-category"
          value={subjectId}
          onValueChange={(value) => {
            setSubjectId(value)
            if (!value.startsWith('custom:')) setNewTopic('')
          }}
          options={[
            ...filteredSubjects.map((subject) => ({ value: subject.id, label: subject.name })),
            ...(newTopic ? [{ value: `custom:${newTopic}`, label: newTopic }] : []),
          ]}
          placeholder="Choose a sub-category"
          searchPlaceholder="Search sub-categories, such as সন্ধি or Tense"
          disabled={preview || !categoryId}
          onCreate={(name) => {
            setNewTopic(name)
            setSubjectId(`custom:${name}`)
          }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="file">PDF file</Label>
        <Input
          id="file"
          type="file"
          accept="application/pdf,.pdf"
          disabled={preview}
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null
            setFile(next)
            setFileHint(null)
            setError(null)
          }}
        />
        {file ? (
          <p className="text-xs text-muted-foreground">Selected file: {formatFileSize(file.size)}</p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Maximum size {Math.round(MAX_PDF_BYTES / (1024 * 1024))} MB. The file signature is checked,
          not only the extension.
        </p>
        {showCompressHint ? (
          <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
            <p>
              {tooLarge
                ? 'This PDF is over 15 MB. Please resize it, then choose the smaller file.'
                : 'This PDF is large. A lossless cleanup can sometimes shrink unused PDF data without changing the pages.'}
            </p>
            <p className="text-muted-foreground">
              For a trusted compressor, use{' '}
              <a
                href={PDF_COMPRESS_URL}
                target="_blank"
                rel="noreferrer"
                className="text-foreground underline underline-offset-2"
              >
                Adobe Acrobat online compress
              </a>
              . Keep handwritten pages readable, then upload the result.
            </p>
            {file && file.size <= 25 * 1024 * 1024 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={rewriting}
                onClick={() => {
                  if (!file) return
                  setRewriting(true)
                  void tryLosslessPdfRewrite(file)
                    .then((result) => {
                      setFile(result.file)
                      setFileHint(
                        result.changed
                          ? `Lossless cleanup reduced the file to ${formatFileSize(result.file.size)}.`
                          : 'Lossless cleanup could not shrink this file. Please resize the PDF if it is still too large.',
                      )
                    })
                    .finally(() => setRewriting(false))
                }}
              >
                {rewriting ? 'Trying cleanup…' : 'Try lossless cleanup'}
              </Button>
            ) : null}
            {fileHint ? <p className="text-xs text-muted-foreground">{fileHint}</p> : null}
          </div>
        ) : null}
      </div>
      <label className="flex items-start gap-3 text-sm">
        <Checkbox
          checked={confirmed}
          disabled={preview}
          onCheckedChange={(value) => setConfirmed(value === true)}
        />
        <span>
          I own this handwritten note or have permission to share it. I understand copyrighted
          textbook scans and exam papers may be removed.
        </span>
      </label>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" disabled={preview || saving || tooLarge}>
        {saving ? 'Uploading…' : 'Publish note'}
      </Button>
    </form>
  )
}
