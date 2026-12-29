import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import { resourceTopicId, type BcsSubtopic } from '@/lib/bcs'
import { fetchBcsResources, type BcsSharedResource } from '@/lib/bcsResources'

export function useBcsResources() {
  const { configured, loading, user } = useAuth()
  const userId = user?.id ?? null
  const [shared, setShared] = useState<BcsSharedResource[]>([])
  const [loaded, setLoaded] = useState(false)

  // The built-in roadmap links still work if this request fails.
  const refresh = useCallback(async () => {
    if (!configured) return
    try {
      setShared(await fetchBcsResources())
      setLoaded(true)
    } catch {
      // Keep what is already shown.
    }
  }, [configured])

  useEffect(() => {
    if (!loading) void refresh()
  }, [loading, refresh, userId])

  const bySubtopic = useMemo(() => {
    const map = new Map<string, BcsSharedResource[]>()
    for (const item of shared) {
      map.set(item.subtopic_id, [...(map.get(item.subtopic_id) ?? []), item])
    }
    return map
  }, [shared])

  const withResources = useCallback(
    (subtopic: BcsSubtopic): BcsSubtopic => {
      const builtIn = new Set(subtopic.resources.map((resource) => resource.url))
      const added = (bySubtopic.get(resourceTopicId(subtopic)) ?? []).filter(
        (item) => item.status === 'approved' && !builtIn.has(item.url),
      )
      return added.length ? { ...subtopic, resources: [...subtopic.resources, ...added] } : subtopic
    },
    [bySubtopic],
  )

  const pendingFor = useCallback(
    (subtopic: BcsSubtopic) =>
      (bySubtopic.get(resourceTopicId(subtopic)) ?? []).filter((item) => item.status === 'pending'),
    [bySubtopic],
  )

  return { withResources, pendingFor, refresh, loaded }
}
