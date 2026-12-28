import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import {
  bcsProgressStorageKey,
  readBcsProgress,
  writeBcsProgress,
  type BcsProgress,
} from '@/lib/bcs'

export function useBcsProgress() {
  const { user, loading } = useAuth()
  const userId = user?.id ?? null
  const [progress, setProgress] = useState<Record<string, BcsProgress>>(() => readBcsProgress(null))

  useEffect(() => {
    if (loading) return
    setProgress(readBcsProgress(userId))

    function onStorage(event: StorageEvent) {
      if (event.key === bcsProgressStorageKey(userId)) {
        setProgress(readBcsProgress(userId))
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [loading, userId])

  function saveProgress(id: string, value: BcsProgress | null) {
    const next = writeBcsProgress(id, value, userId)
    setProgress(next)
    return next
  }

  return { progress, saveProgress }
}
