/** 公司规模档位 */
export type CompanySizeTier = 'startup' | 'small' | 'medium' | 'large' | 'giant'

/** 用户对公司规模的偏好 */
export type SizePreference = 'startup' | 'balanced' | 'large'

/** 外地接受度 */
export type RelocationWillingness = 'local_only' | 'nearby' | 'tier1' | 'anywhere'

/** 用户求职档案 */
export interface UserProfile {
  name: string
  homeCity: string
  education: string
  major: string
  graduationYear: string
  skills: string[]
  projects: string
  experience: string
  targetRoles: string[]
  /** 未来长期理想的就业方向（智能排序核心依据①） */
  careerDirection: string
  strengths: string
  gaps: string
  /** 补充说明：选岗偏好、禁忌、特殊情况等，供排序与建议参考 */
  supplementaryNotes: string
  expectedSalaryMin: number
  expectedSalaryMax: number
  sizePreference: SizePreference
  relocationWillingness: RelocationWillingness
  /** 各维度权重，总和应为 100 */
  weights: ScoreWeights
}

/** 评分维度权重 */
export interface ScoreWeights {
  /** ① 是否符合未来理想就业方向 */
  careerDirectionFit: number
  /** ② 真实业务 exposure 与可学到的东西 */
  businessLearning: number
  salary: number
  locationValue: number
  companySize: number
}

/** 岗位表单字段 */
export interface JobFormFields {
  title: string
  company: string
  city: string
  companySize: CompanySizeTier
  salaryMin: number
  salaryMax: number
  duration: string
  description: string
  requirements: string
  notes: string
}

/** 编辑中的岗位草稿 */
export interface JobDraft {
  id: string
  label: string
  form: JobFormFields
  /** 已上传截图数量（预览图仅存于当前会话） */
  previewCount?: number
}

/** 实习/岗位条目 */
export interface JobListing {
  id: string
  title: string
  company: string
  city: string
  companySize: CompanySizeTier
  salaryMin: number
  salaryMax: number
  duration: string
  description: string
  requirements: string
  notes: string
  createdAt: string
}

/** 单项评分明细 */
export interface ScoreBreakdown {
  careerDirectionFit: number
  businessLearning: number
  salary: number
  locationValue: number
  companySize: number
  total: number
  /** 折算到用户所在城市后的等效月薪（元） */
  equivalentSalaryAtHome: number
  /** ① 理想方向分析 */
  careerInsight: string
  /** ② 业务与成长分析 */
  learningInsight: string
  locationInsight: string
}

/** 排序后的岗位 */
export interface RankedJob {
  job: JobListing
  breakdown: ScoreBreakdown
  rank: number
}

/** LLM 配置 */
export interface LlmConfig {
  enabled: boolean
  baseUrl: string
  apiKey: string
  /** 档案/岗位内容提取：文本简历解析 */
  model: string
  /** 档案/岗位内容提取：截图识图 */
  visionModel: string
  /** 智能排序、AI 建议：推理能力强的模型 */
  reasoningModel: string
}

/** LLM 从简历解析出的档案字段（不含权重等偏好） */
export interface ExtractedProfile {
  name?: string
  homeCity?: string
  education?: string
  major?: string
  graduationYear?: string
  skills?: string[] | string
  targetRoles?: string[] | string
  careerDirection?: string
  projects?: string
  experience?: string
  strengths?: string
  gaps?: string
  expectedSalaryMin?: number
  expectedSalaryMax?: number
}

/** LLM 从截图解析出的岗位字段 */
export interface ExtractedJob {
  title?: string
  company?: string
  city?: string
  companySize?: CompanySizeTier
  salaryMin?: number
  salaryMax?: number
  duration?: string
  description?: string
  requirements?: string
  notes?: string
}

/** 主导航标签 */
export type TabId = 'profile' | 'jobs' | 'ranking' | 'advice'

/** 应用持久化状态 */
export interface AppState {
  profile: UserProfile
  jobs: JobListing[]
  /** 岗位编辑草稿（切换页面不丢失） */
  jobDrafts: JobDraft[]
  llm: LlmConfig
}
