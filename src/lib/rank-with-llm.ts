import type { JobListing, LlmConfig, UserProfile } from '../types'
import { chatCompletion, getReasoningModel, parseJsonFromResponse } from './llm-client'

/** 单岗位 LLM 评分 */
export interface LlmJobScore {
  jobId: string
  careerDirectionFit: number
  careerInsight: string
  businessLearning: number
  learningInsight: string
}

interface LlmRankingPayload {
  evaluations: Array<{
    jobId: string
    careerDirectionFit?: number
    careerInsight?: string
    businessLearning?: number
    learningInsight?: string
  }>
}

const RANKING_SYSTEM = `你是资深校招/实习求职顾问。请根据候选人完整档案（含「补充说明」中的个人偏好与约束），对每个实习岗位做深度判断。

若补充说明与 JD 存在冲突（如明确排除某类岗位），应在评分与 insight 中体现。

评分原则（禁止用关键词命中率、标签匹配率或简单数词频打分）：
① careerDirectionFit (0-100)：该实习是否有助于候选人走向其「未来理想就业方向」；考虑岗位内容、成长路径、行业与职能，而非 JD 是否出现相同字眼。
② businessLearning (0-100)：候选人能否接触真实业务、承担有含金量的工作、学到可迁移能力；警惕描述空泛、偏打杂、纯辅助的事务型岗位。

careerInsight / learningInsight：各 2-3 句中文，写清推理理由与主要风险，不要写「命中了某某关键词」。

稳定性：在输入不变时，各岗位分数与排序应保持一致；分数差异须有明确依据，勿随意波动。

只输出合法 JSON，格式：
{"evaluations":[{"jobId":"...","careerDirectionFit":0,"careerInsight":"...","businessLearning":0,"learningInsight":"..."}]}`

/**
 * 构建排序用的用户提示
 */
function buildRankingUserPrompt(profile: UserProfile, jobs: JobListing[]): string {
  const profileBlock = `
【候选人档案】
姓名：${profile.name || '未填'}
所在城市：${profile.homeCity}
学历：${profile.education} ${profile.major} (${profile.graduationYear})
技能：${profile.skills.join('、') || '未填'}
目标岗位类型：${profile.targetRoles.join('、') || '未填'}
未来理想就业方向：${profile.careerDirection || '未填'}
优势：${profile.strengths || '未填'}
待提升：${profile.gaps || '未填'}
项目：${profile.projects || '无'}
经历：${profile.experience || '无'}
补充说明：${profile.supplementaryNotes?.trim() || '无'}
`

  const sorted = [...jobs].sort((a, b) => a.id.localeCompare(b.id))
  const jobsBlock = sorted
    .map(
      (j, i) => `
--- 岗位 ${i + 1} ---
jobId: ${j.id}
公司：${j.company}
职位：${j.title}
城市：${j.city}
规模：${j.companySize}
薪资：${j.salaryMin}-${j.salaryMax} 元/月
时长：${j.duration || '未填'}
描述：${j.description || '无'}
要求：${j.requirements || '无'}
备注：${j.notes || '无'}
`
    )
    .join('\n')

  return `${profileBlock}\n【待评估岗位】\n${jobsBlock}\n请对以上每个 jobId 输出 evaluations 数组中的一项。`
}

/**
 * 将分数限制在 0-100
 */
function clampScore(n: unknown, fallback = 50): number {
  const v = typeof n === 'number' ? n : Number(n)
  if (!Number.isFinite(v)) return fallback
  return Math.min(100, Math.max(0, Math.round(v)))
}

/**
 * 调用大模型批量评估岗位（理想方向 + 业务成长）
 */
export async function fetchLlmJobScores(
  config: LlmConfig,
  profile: UserProfile,
  jobs: JobListing[]
): Promise<LlmJobScore[]> {
  if (jobs.length === 0) return []

  const raw = await chatCompletion(
    config,
    [
      { role: 'system', content: RANKING_SYSTEM },
      { role: 'user', content: buildRankingUserPrompt(profile, jobs) }
    ],
    { model: getReasoningModel(config), temperature: 0, jsonMode: true }
  )

  let parsed: LlmRankingPayload
  try {
    parsed = parseJsonFromResponse<LlmRankingPayload>(raw)
  } catch {
    throw new Error('模型返回的排序结果不是有效 JSON，请重试')
  }

  const list = parsed.evaluations ?? []
  const byId = new Map<string, LlmJobScore>()

  for (const item of list) {
    if (!item.jobId) continue
    byId.set(item.jobId, {
      jobId: item.jobId,
      careerDirectionFit: clampScore(item.careerDirectionFit),
      careerInsight: (item.careerInsight ?? '').trim() || '（模型未给出说明）',
      businessLearning: clampScore(item.businessLearning),
      learningInsight: (item.learningInsight ?? '').trim() || '（模型未给出说明）'
    })
  }

  return jobs.map((job) => {
    const hit = byId.get(job.id)
    if (hit) return hit
    return {
      jobId: job.id,
      careerDirectionFit: 50,
      careerInsight: '模型未返回该岗位评分，请点击「重新分析」重试。',
      businessLearning: 50,
      learningInsight: '模型未返回该岗位评分，请点击「重新分析」重试。'
    }
  })
}
