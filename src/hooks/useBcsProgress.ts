import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import type { BcsProgress } from '@/lib/bcs'
import {
  isBcsProgressKey,
  lastBcsUser,
  readBcsProgress,
  rememberBcsUser,
  syncBcsProgress,
  writeBcsProgress,
} from '@/lib/bcsProgress'
import { queueBcsProgress } from '@/lib/engagement'

/** Where the marks are kept: this browser only, being saved, in the account, or waiting to be sent. */
export type BcsSaveState = 'checking' | 'browser' | 'saving' | 'account' | 'waiting'

export function useBcsProgress() {
  const { user, loading } = useAuth()
  const [lastUser] = useState(lastBcsUser)
  const userId = user?.id ?? (loading ? lastUser : null)
  const [progress, setProgress] = useState(() => readBcsProgress(userId))
  const [syncState, setSyncState] = useState<'saving' | 'account' | 'waiting'>('saving')
  const timer = useRef<number | undefined>(undefined)
  const currentUser = useRef(userId)

  const sync = useCallback(async (id: string) => {
    setSyncState('saving')
    try {
      await syncBcsProgress(id)
      if (currentUser.current !== id) return
      setProgress(readBcsProgress(id))
      setSyncState('account')
    } catch {
      if (currentUser.current === id) setSyncState('waiting')
    }
  }, [])

  useEffect(() => {
    currentUser.current = userId
    setProgress(readBcsProgress(userId))
    if (loading) return
    rememberBcsUser(userId)

    function onStorage(event: StorageEvent) {
      if (isBcsProgressKey(event.key, userId)) setProgress(readBcsProgress(userId))
    }
    window.addEventListener('storage', onStorage)
    if (!userId) return () => window.removeEventListener('storage', onStorage)

    const id = userId
    void sync(id)
    // Send changes when leaving, and pick up marks from other devices when coming back.
    const refresh = () => void sync(id)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
      if (timer.current) {
        window.clearTimeout(timer.current)
        timer.current = undefined
        void syncBcsProgress(id).catch(() => undefined)
      }
    }
  }, [loading, userId, sync])

  useEffect(() => {
    // Signing out empties the guest roadmap. That is not someone clearing their marks.
    if (!loading && Object.keys(progress).length) queueBcsProgress(progress)
  }, [loading, progress])

  function saveProgress(id: string, value: BcsProgress | null) {
    const next = writeBcsProgress(id, value, userId)
    setProgress(next)
    if (!Object.keys(next).length) queueBcsProgress(next)
    if (!user) return
    setSyncState('saving')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      void sync(user.id)
    }, 600)
  }

  const saveState: BcsSaveState = loading ? 'checking' : user ? syncState : 'browser'
  return { progress, saveProgress, saveState }
}
