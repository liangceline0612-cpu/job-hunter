import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { dedupeJobList } from '../lib/job-dedupe'
import {
  buildRankingCacheKey,
  clearRankingCache,
  getRankingCache,
  setRankingCache
} from '../lib/ranking-cache'
import { getReasoningModel } from '../lib/llm-client'
import { rankJobsWithLlm } from '../lib/scoring'
import type { JobListing, LlmConfig, RankedJob, UserProfile } from '../types'

interface UseLlmRankingResult {
  ranked: RankedJob[]
  loading: boolean
  error: string
  needsApiKey: boolean
  /** 当前结果是否来自缓存（未发起新请求） */
  fromCache: boolean
  refresh: () => void
}

/**
 * 档案或岗位变化时调用大模型排序；相同输入复用会话缓存，避免重复波动
 */
export function useLlmRanking(
  profile: UserProfile,
  jobs: JobListing[],
  llm: LlmConfig
): UseLlmRankingResult {
  const [ranked, setRanked] = useState<RankedJob[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fromCache, setFromCache] = useState(false)
  const [forceVersion, setForceVersion] = useState(0)
  const runIdRef = useRef(0)
  const forceNextRef = useRef(false)

  const needsApiKey = !llm.apiKey.trim()
  const uniqueJobs = useMemo(() => dedupeJobList(jobs), [jobs])
  const cacheKey = useMemo(
    () => (uniqueJobs.length > 0 ? buildRankingCacheKey(profile, uniqueJobs, llm) : ''),
    [profile, uniqueJobs, getReasoningModel(llm)]
  )

  const refresh = useCallback(() => {
    forceNextRef.current = true
    clearRankingCache()
    setForceVersion((v) => v + 1)
  }, [])

  useEffect(() => {
    if (uniqueJobs.length === 0) {
      setRanked([])
      setError('')
      setLoading(false)
      setFromCache(false)
      return
    }
    if (needsApiKey) {
      setRanked([])
      setError('')
      setLoading(false)
      setFromCache(false)
      return
    }

    const force = forceNextRef.current
    forceNextRef.current = false

    if (!force) {
      const cached = getRankingCache(cacheKey)
      if (cached?.length) {
        setRanked(cached)
        setFromCache(true)
        setError('')
        setLoading(false)
        return
      }
    }

    const debounceMs = force ? 0 : 800
    const timer = window.setTimeout(() => {
      const runId = ++runIdRef.current
      setLoading(true)
      setError('')
      setFromCache(false)

      rankJobsWithLlm(llm, profile, uniqueJobs)
        .then((result) => {
          if (runIdRef.current !== runId) return
          setRankingCache(cacheKey, result)
          setRanked(result)
        })
        .catch((e) => {
          if (runIdRef.current !== runId) return
          setRanked([])
          setError(e instanceof Error ? e.message : '智能排序失败')
        })
        .finally(() => {
          if (runIdRef.current === runId) setLoading(false)
        })
    }, debounceMs)

    return () => window.clearTimeout(timer)
  }, [cacheKey, profile, uniqueJobs, llm, needsApiKey, forceVersion])

  return { ranked, loading, error, needsApiKey, fromCache, refresh }
}
