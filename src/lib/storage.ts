import type { AppState, LlmConfig, UserProfile } from '../types'
import { resolveJobDrafts, saveJobDraftsImmediate } from './draft-storage'
import { DEFAULT_WEIGHTS, migrateWeights } from './weight-migrate'

const STORAGE_KEY = 'job-hunter-state-v2'

export { DEFAULT_WEIGHTS }

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  homeCity: '',
  education: '',
  major: '',
  graduationYear: '',
  skills: [],
  projects: '',
  experience: '',
  targetRoles: [],
  careerDirection: '',
  strengths: '',
  gaps: '',
  supplementaryNotes: '',
  expectedSalaryMin: 0,
  expectedSalaryMax: 0,
  sizePreference: 'balanced',
  relocationWillingness: 'nearby',
  weights: { ...DEFAULT_WEIGHTS }
}

export const DEFAULT_LLM: LlmConfig = {
  enabled: false,
  baseUrl: 'https://api.siliconflow.cn/v1',
  apiKey: '',
  model: 'deepseek-ai/DeepSeek-V3.2',
  visionModel: 'Qwen/Qwen3-VL-32B-Instruct',
  reasoningModel: 'deepseek-ai/DeepSeek-R1'
}

/**
 * 合并旧版 LLM 配置（补全 reasoningModel）
 */
function migrateLlmConfig(raw?: Partial<LlmConfig>): LlmConfig {
  const merged = { ...DEFAULT_LLM, ...raw }
  return {
    ...merged,
    visionModel: raw?.visionModel?.trim() || DEFAULT_LLM.visionModel,
    reasoningModel: raw?.reasoningModel?.trim() || DEFAULT_LLM.reasoningModel
  }
}

/**
 * 从 localStorage 加载应用状态
 */
export function loadState(): AppState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('job-hunter-state-v1')
    if (!raw) {
      return {
        profile: { ...DEFAULT_PROFILE },
        jobs: [],
        jobDrafts: resolveJobDrafts(),
        llm: { ...DEFAULT_LLM }
      }
    }
    const parsed = JSON.parse(raw) as AppState
    return {
      profile: {
        ...DEFAULT_PROFILE,
        ...parsed.profile,
        weights: migrateWeights(parsed.profile?.weights as Parameters<typeof migrateWeights>[0])
      },
      jobs: parsed.jobs ?? [],
      jobDrafts: resolveJobDrafts(parsed.jobDrafts),
      llm: migrateLlmConfig(parsed.llm)
    }
  } catch {
    return {
      profile: { ...DEFAULT_PROFILE },
      jobs: [],
      jobDrafts: resolveJobDrafts(),
      llm: { ...DEFAULT_LLM }
    }
  }
}

/**
 * 持久化应用状态
 * @param state - 完整状态
 */
export function saveState(state: AppState): void {
  saveJobDraftsImmediate(state.jobDrafts)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    const { jobDrafts: _d, ...rest } = state
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, jobDrafts: [] }))
    } catch {
      /* 仅 session 保存草稿 */
    }
  }
}
