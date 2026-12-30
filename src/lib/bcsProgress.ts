import type { BcsProgress } from '@/lib/bcs'
import { requireSupabase } from '@/lib/supabase'

// Guests: marks stay in this browser.
// Signed in: the account in the database is the main copy. The browser keeps the last copy it
// loaded, plus the changes not sent yet, so the roadmap still works offline.

export type BcsMarks = Record<string, BcsProgress>
type BcsChanges = Record<string, BcsProgress | null>

const LEGACY_KEY = 'handnote-bcs-progress'
const GUEST_KEY = 'handnote-bcs-progress:guest'
const LAST_USER_KEY = 'handnote-bcs-user'
const accountKey = (userId: string) => `handnote-bcs-progress:${userId}`
const unsavedKey = (userId: string) => `handnote-bcs-unsaved:${userId}`
const syncedKey = (userId: string) => `handnote-bcs-synced:${userId}`

function readObject<T extends object>(key: string): T {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    return (parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}) as T
  } catch {
    return {} as T
  }
}

function readGuest(): BcsMarks {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      if (!localStorage.getItem(GUEST_KEY)) localStorage.setItem(GUEST_KEY, legacy)
      localStorage.removeItem(LEGACY_KEY)
    }
  } catch {
    // Storage can be blocked; the roadmap still opens.
  }
  return readObject<BcsMarks>(GUEST_KEY)
}

/** Adds marks the account does not have. A finished topic also replaces one still being learned. */
function addMissing(base: BcsMarks, extra: BcsMarks): BcsMarks {
  const next = { ...base }
  for (const [id, value] of Object.entries(extra)) {
    if (!next[id] || (value === 'done' && next[id] === 'learn')) next[id] = value
  }
  return next
}

function applyChanges(base: BcsMarks, changes: BcsChanges): BcsMarks {
  const next = { ...base }
  for (const [id, value] of Object.entries(changes)) {
    if (value) next[id] = value
    else delete next[id]
  }
  return next
}

export function readBcsProgress(userId: string | null): BcsMarks {
  const guest = readGuest()
  if (!userId) return guest
  return applyChanges(
    addMissing(readObject<BcsMarks>(accountKey(userId)), guest),
    readObject<BcsChanges>(unsavedKey(userId)),
  )
}

export function writeBcsProgress(id: string, value: BcsProgress | null, userId: string | null) {
  if (userId) {
    const unsaved = readObject<BcsChanges>(unsavedKey(userId))
    localStorage.setItem(unsavedKey(userId), JSON.stringify({ ...unsaved, [id]: value }))
  } else {
    localStorage.setItem(GUEST_KEY, JSON.stringify(applyChanges(readGuest(), { [id]: value })))
  }
  return readBcsProgress(userId)
}

export function isBcsProgressKey(key: string | null, userId: string | null) {
  if (key === null || key === GUEST_KEY) return true
  return Boolean(userId) && (key === accountKey(userId!) || key === unsavedKey(userId!))
}

/** The account last used here, so the right marks show while sign-in is still being checked. */
export function lastBcsUser() {
  try {
    return localStorage.getItem(LAST_USER_KEY)
  } catch {
    return null
  }
}

export function rememberBcsUser(userId: string | null) {
  try {
    if (userId) localStorage.setItem(LAST_USER_KEY, userId)
    else localStorage.removeItem(LAST_USER_KEY)
  } catch {
    // Only affects what shows for a moment on the next visit.
  }
}

async function syncOnce(userId: string) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_bcs_progress', { p_user_id: userId })
  if (error) throw error
  const saved = (data ?? {}) as BcsMarks

  // The first sync also brings in marks made here before accounts could save progress.
  const firstSync = !localStorage.getItem(syncedKey(userId))
  const known = firstSync ? addMissing(saved, readObject<BcsMarks>(accountKey(userId))) : saved
  const guest = localStorage.getItem(GUEST_KEY)
  const sent = readObject<BcsChanges>(unsavedKey(userId))
  const next = applyChanges(addMissing(known, readGuest()), sent)

  const changes: BcsChanges = {}
  for (const id of new Set([...Object.keys(saved), ...Object.keys(next)])) {
    if (saved[id] !== next[id]) changes[id] = next[id] ?? null
  }
  if (Object.keys(changes).length) {
    const { error: saveError } = await client.rpc('save_bcs_progress', {
      p_user_id: userId,
      p_changes: changes,
    })
    if (saveError) throw saveError
  }

  localStorage.setItem(accountKey(userId), JSON.stringify(next))
  localStorage.setItem(syncedKey(userId), '1')
  // Guest marks now belong to this account, so the next person to sign in here does not get them.
  if (localStorage.getItem(GUEST_KEY) === guest) localStorage.removeItem(GUEST_KEY)

  // Keep anything marked while the request was running.
  const unsaved = readObject<BcsChanges>(unsavedKey(userId))
  for (const [id, value] of Object.entries(sent)) {
    if (unsaved[id] === value) delete unsaved[id]
  }
  if (Object.keys(unsaved).length) localStorage.setItem(unsavedKey(userId), JSON.stringify(unsaved))
  else localStorage.removeItem(unsavedKey(userId))
}

let queue: Promise<void> = Promise.resolve()

/** Loads the account's marks and sends local changes. Runs one at a time. */
export function syncBcsProgress(userId: string) {
  const run = queue.then(() => syncOnce(userId))
  queue = run.catch(() => undefined)
  return run
}
