import type { JobListing, LlmConfig, RankedJob, UserProfile } from '../types'
import { getReasoningModel } from './llm-client'

const SESSION_KEY = 'job-hunter-ranking-cache-v1'

interface RankingCacheEntry {
  key: string
  ranked: RankedJob[]
  updatedAt: number
}

/**
 * 生成排序输入指纹（档案 + 岗位 + 模型 + 权重）
 */
export function buildRankingCacheKey(
  profile: UserProfile,
  jobs: JobListing[],
  llm: LlmConfig
): string {
  const sortedJobs = [...jobs].sort((a, b) => a.id.localeCompare(b.id))
  return JSON.stringify({
    reasoningModel: getReasoningModel(llm),
    weights: profile.weights,
    profile: {
      name: profile.name,
      homeCity: profile.homeCity,
      education: profile.education,
      major: profile.major,
      graduationYear: profile.graduationYear,
      skills: [...profile.skills].sort(),
      targetRoles: [...profile.targetRoles].sort(),
      careerDirection: profile.careerDirection,
      strengths: profile.strengths,
      gaps: profile.gaps,
      supplementaryNotes: profile.supplementaryNotes,
      projects: profile.projects,
      experience: profile.experience,
      expectedSalaryMin: profile.expectedSalaryMin,
      expectedSalaryMax: profile.expectedSalaryMax,
      sizePreference: profile.sizePreference,
      relocationWillingness: profile.relocationWillingness
    },
    jobs: sortedJobs.map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company,
      city: j.city,
      companySize: j.companySize,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      duration: j.duration,
      description: j.description,
      requirements: j.requirements,
      notes: j.notes
    }))
  })
}

/**
 * 读取会话内排序缓存
 */
export function getRankingCache(key: string): RankedJob[] | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const entry = JSON.parse(raw) as RankingCacheEntry
    if (entry.key !== key) return null
    return entry.ranked
  } catch {
    return null
  }
}

/**
 * 写入会话内排序缓存
 */
export function setRankingCache(key: string, ranked: RankedJob[]): void {
  try {
    const entry: RankingCacheEntry = { key, ranked, updatedAt: Date.now() }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(entry))
  } catch {
    /* 存储满则忽略 */
  }
}

/**
 * 清除排序缓存（强制重新分析时）
 */
export function clearRankingCache(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}
