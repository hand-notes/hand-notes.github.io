import { requireSupabase } from '@/lib/supabase'

export const NOTE_REMOVAL_REASON =
  'Your note was deleted because it violated the privacy policy. If you think this is wrong, please reupload it or email shohanurnishad@gmail.com.'

export const RESOURCE_REMOVAL_REASON =
  'Your link was deleted because it violated the privacy policy. If you think this is wrong, please add it again or email shohanurnishad@gmail.com.'

type DeletionKind = 'note' | 'resource'

type NotifyResult = {
  ok?: boolean
  skipped?: boolean
  reason?: string
  error?: string
}

async function readFunctionError(error: unknown) {
  const context = (error as { context?: Response }).context
  if (context && typeof context.json === 'function') {
    const body = (await context.json().catch(() => null)) as NotifyResult | null
    if (body?.error) return body.error
  }
  return error instanceof Error ? error.message : 'The email could not be sent.'
}

async function invokeMail(body: Record<string, string>) {
  const { data, error } = await requireSupabase().functions.invoke('notify-deletion', { body })
  if (error) throw new Error(await readFunctionError(error))
  const result = (data ?? {}) as NotifyResult
  if (result.error) throw new Error(result.error)
  return result
}

export async function notifyNoteAdded(noteId: string) {
  await invokeMail({ action: 'added', id: noteId })
}

export async function notifyResourceAdded(subtopicId: string, title: string, url: string) {
  await invokeMail({ action: 'resource-added', subtopicId, title, url })
}

export async function notifyDeletion(kind: DeletionKind, id: string) {
  const result = await invokeMail({ kind, id })
  if (result.skipped && result.reason === 'no-account') {
    return 'Removed. That account is gone, so no email was sent.'
  }
  if (result.skipped && result.reason === 'no-email') {
    return 'Removed. That account has no email, so no email was sent.'
  }
  if (result.skipped && result.reason === 'own-item') {
    return 'Removed.'
  }
  return 'Removed. The person who added it was emailed.'
}
