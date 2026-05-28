import type {
  CompanySizeTier,
  JobListing,
  RankedJob,
  ScoreBreakdown,
  SizePreference,
  UserProfile
} from '../types'
import type { LlmConfig } from '../types'
import { adjustSalaryToCity, isSameOrNearbyCity } from './city-data'
import { dedupeJobList } from './job-dedupe'
import { fetchLlmJobScores, type LlmJobScore } from './rank-with-llm'

function scoreSalary(profile: UserProfile, equivalentAtHome: number): number {
  const { expectedSalaryMin, expectedSalaryMax } = profile
  const targetMid = (expectedSalaryMin + expectedSalaryMax) / 2 || expectedSalaryMin
  if (targetMid <= 0) return 60
  const ratio = equivalentAtHome / targetMid
  if (ratio >= 1.1) return 90
  if (ratio >= 0.9) return 75
  if (ratio >= 0.75) return 55
  return 40
}

const SIZE_TIER_SCORE: Record<CompanySizeTier, Record<SizePreference, number>> = {
  startup: { startup: 95, balanced: 70, large: 40 },
  small: { startup: 80, balanced: 85, large: 55 },
  medium: { startup: 65, balanced: 90, large: 75 },
  large: { startup: 45, balanced: 80, large: 95 },
  giant: { startup: 35, balanced: 75, large: 100 }
}

function scoreCompanySize(tier: CompanySizeTier, pref: SizePreference): number {
  return SIZE_TIER_SCORE[tier][pref]
}

function scoreLocation(
  profile: UserProfile,
  job: JobListing,
  equivalentAtHome: number
): { score: number; insight: string } {
  const home = profile.homeCity
  const jobCity = job.city
  if (isSameOrNearbyCity(home, jobCity)) {
    return { score: 90, insight: `同城/邻近（${jobCity}），搬迁成本低。` }
  }
  const rawMid = (job.salaryMin + job.salaryMax) / 2
  const willingness = profile.relocationWillingness
  if (willingness === 'local_only') {
    return {
      score: 20,
      insight: `岗位在${jobCity}，与「仅本地」设置冲突；折算薪资约 ${equivalentAtHome} 元。`
    }
  }
  return {
    score: 60,
    insight: `岗位在${jobCity}，折算到${home || '家乡'}约 ${equivalentAtHome} 元/月（名义约 ${Math.round(rawMid)} 元）。`
  }
}

/**
 * 合并 LLM 主维度分与本地次要维度（薪资/地点/规模）
 */
export function mergeJobBreakdown(
  profile: UserProfile,
  job: JobListing,
  llm: LlmJobScore
): ScoreBreakdown {
  const rawMid = (job.salaryMin + job.salaryMax) / 2 || job.salaryMax || job.salaryMin
  const equivalentSalaryAtHome = adjustSalaryToCity(rawMid, job.city, profile.homeCity)

  const careerDirectionFit = llm.careerDirectionFit
  const businessLearning = llm.businessLearning
  const salary = scoreSalary(profile, equivalentSalaryAtHome)
  const { score: locationValue, insight: locationInsight } = scoreLocation(
    profile,
    job,
    equivalentSalaryAtHome
  )
  const companySize = scoreCompanySize(job.companySize, profile.sizePreference)

  const w = profile.weights
  const sumW =
    w.careerDirectionFit + w.businessLearning + w.salary + w.locationValue + w.companySize || 100
  const total = Math.round(
    (careerDirectionFit * w.careerDirectionFit +
      businessLearning * w.businessLearning +
      salary * w.salary +
      locationValue * w.locationValue +
      companySize * w.companySize) /
      sumW
  )

  return {
    careerDirectionFit,
    businessLearning,
    salary,
    locationValue,
    companySize,
    total,
    equivalentSalaryAtHome,
    careerInsight: llm.careerInsight,
    learningInsight: llm.learningInsight,
    locationInsight
  }
}

function sortRanked(items: { job: JobListing; breakdown: ScoreBreakdown }[]): RankedJob[] {
  items.sort((a, b) => {
    if (b.breakdown.total !== a.breakdown.total) return b.breakdown.total - a.breakdown.total
    if (b.breakdown.careerDirectionFit !== a.breakdown.careerDirectionFit) {
      return b.breakdown.careerDirectionFit - a.breakdown.careerDirectionFit
    }
    return b.breakdown.businessLearning - a.breakdown.businessLearning
  })
  return items.map((item, i) => ({ ...item, rank: i + 1 }))
}

/**
 * 使用大模型评估并排序（①② 由模型推理，非关键词匹配）
 */
export async function rankJobsWithLlm(
  config: LlmConfig,
  profile: UserProfile,
  jobs: JobListing[]
): Promise<RankedJob[]> {
  const unique = dedupeJobList(jobs)
  if (unique.length === 0) return []

  const llmScores = await fetchLlmJobScores(config, profile, unique)
  const scoreByJobId = new Map(llmScores.map((s) => [s.jobId, s]))

  const items = unique.map((job) => {
    const llm = scoreByJobId.get(job.id) ?? {
      jobId: job.id,
      careerDirectionFit: 50,
      careerInsight: '评分缺失',
      businessLearning: 50,
      learningInsight: '评分缺失'
    }
    return { job, breakdown: mergeJobBreakdown(profile, job, llm) }
  })

  return sortRanked(items)
}
