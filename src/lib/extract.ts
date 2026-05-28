import type { ExtractedJob, ExtractedProfile, LlmConfig, UserProfile } from '../types'
import { chatCompletion, getExtractModel, getVisionModel, parseJsonFromResponse } from './llm-client'
import {
  inferSkillsFromText,
  inferTargetRolesFromDirection,
  mergeTagLists
} from './profile-tags'
import { assertVisionModel } from './vision-model'

const PROFILE_SCHEMA = `{
  "name": "姓名",
  "homeCity": "现居或意向城市，无则空字符串",
  "education": "最高学历如本科/硕士",
  "major": "专业",
  "graduationYear": "毕业年份如2026",
  "skills": ["技能1","技能2"],
  "targetRoles": ["目标岗位1"],
  "careerDirection": "一句话职业方向",
  "projects": "项目经历合并为一段文字",
  "experience": "实习/工作经历合并为一段文字",
  "strengths": "核心优势简述",
  "gaps": "可推定的待提升点，不确定可空",
  "expectedSalaryMin": 0,
  "expectedSalaryMax": 0
}`

const JOB_SCHEMA = `{
  "title": "岗位名称",
  "company": "公司名称",
  "city": "工作城市",
  "companySize": "startup|small|medium|large|giant 之一，根据公司知名度推断",
  "salaryMin": 月薪下限数字，日薪则换算为月薪,
  "salaryMax": 月薪上限数字,
  "duration": "实习时长",
  "description": "工作内容/JD全文尽量完整",
  "requirements": "任职要求",
  "notes": "其他备注如福利、投递方式"
}`

const PROFILE_SYSTEM = `你是简历解析专家。根据简历内容提取结构化信息，只输出合法 JSON，不要其他文字。
字段说明：${PROFILE_SCHEMA}
规则：仅填写简历中明确或可合理推断的内容；薪资单位统一为人民币「元/月」。
skills、targetRoles 必须是 JSON 字符串数组，每项一个技能或岗位类型（不要合并成一条逗号字符串）。
找不到的字符串字段用空字符串，数组用 []，数字用 0。`

const JOB_VISION_SYSTEM = `你是招聘 App 截图 OCR 专家。仔细识别图中的岗位信息。
你必须只输出一个合法 JSON 对象，不要 markdown，不要其他文字。
字段说明：${JOB_SCHEMA}
规则：薪资若为「元/天」按22天/月换算；若只写一个薪资则 min=max；公司规模：知名大厂 giant/large，独角兽 medium，小公司 startup/small；看不清的字段留空或 0。`

/**
 * 从简历纯文本提取档案
 */
export async function extractProfileFromText(
  config: LlmConfig,
  resumeText: string
): Promise<ExtractedProfile> {
  const content = await chatCompletion(
    config,
    [
      { role: 'system', content: PROFILE_SYSTEM },
      {
        role: 'user',
        content: `请解析以下简历：\n\n${resumeText.slice(0, 12000)}`
      }
    ],
    { model: getExtractModel(config), jsonMode: true }
  )
  return parseJsonFromResponse<ExtractedProfile>(content)
}

/**
 * 从简历图片（扫描件）提取档案
 */
export async function extractProfileFromImage(
  config: LlmConfig,
  dataUrl: string
): Promise<ExtractedProfile> {
  const visionModel = getVisionModel(config)
  assertVisionModel(visionModel)

  const content = await chatCompletion(
    config,
    [
      { role: 'system', content: PROFILE_SYSTEM },
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: dataUrl, detail: 'low' } },
          { type: 'text', text: '请识别图片中的简历，输出 JSON 对象：' }
        ]
      }
    ],
    { model: visionModel, jsonMode: true }
  )
  return parseJsonFromResponse<ExtractedProfile>(content)
}

/**
 * 从岗位截图提取字段
 */
export async function extractJobFromScreenshot(
  config: LlmConfig,
  dataUrl: string
): Promise<ExtractedJob> {
  const visionModel = getVisionModel(config)
  assertVisionModel(visionModel)

  const messages = [
    { role: 'system' as const, content: JOB_VISION_SYSTEM },
    {
      role: 'user' as const,
      content: [
        {
          type: 'image_url' as const,
          image_url: { url: dataUrl, detail: 'low' as const }
        },
        {
          type: 'text' as const,
          text: '这是 Boss直聘/实习僧/智联等岗位详情截图。请识别图中全部字段，输出 JSON 对象：'
        }
      ]
    }
  ]

  try {
    const content = await chatCompletion(config, messages, {
      model: visionModel,
      jsonMode: true
    })
    return parseJsonFromResponse<ExtractedJob>(content)
  } catch (firstErr) {
    const msg = firstErr instanceof Error ? firstErr.message : ''
    const retryWithoutJson =
      msg.includes('400') && /json|response_format/i.test(msg)

    if (!retryWithoutJson) throw firstErr

    const content = await chatCompletion(config, messages, {
      model: visionModel,
      jsonMode: false
    })
    return parseJsonFromResponse<ExtractedJob>(content)
  }
}

/**
 * 将提取结果合并进现有档案（保留权重与偏好设置）
 */
export function mergeExtractedProfile(
  current: UserProfile,
  extracted: ExtractedProfile
): UserProfile {
  const careerDirection = (extracted.careerDirection?.trim() || current.careerDirection).trim()
  let skills = mergeTagLists(current.skills, extracted.skills)
  let targetRoles = mergeTagLists(current.targetRoles, extracted.targetRoles)

  if (!skills.length) {
    skills = inferSkillsFromText(
      extracted.projects ?? '',
      extracted.experience ?? '',
      careerDirection,
      extracted.major ?? ''
    )
  }
  if (!targetRoles.length && careerDirection) {
    targetRoles = inferTargetRolesFromDirection(careerDirection)
  }

  return {
    ...current,
    name: extracted.name?.trim() || current.name,
    homeCity: extracted.homeCity?.trim() || current.homeCity,
    education: extracted.education?.trim() || current.education,
    major: extracted.major?.trim() || current.major,
    graduationYear: extracted.graduationYear?.trim() || current.graduationYear,
    skills,
    targetRoles,
    careerDirection: careerDirection || current.careerDirection,
    projects: extracted.projects?.trim() || current.projects,
    experience: extracted.experience?.trim() || current.experience,
    strengths: extracted.strengths?.trim() || current.strengths,
    gaps: extracted.gaps?.trim() || current.gaps,
    expectedSalaryMin: extracted.expectedSalaryMin || current.expectedSalaryMin,
    expectedSalaryMax: extracted.expectedSalaryMax || current.expectedSalaryMax
  }
}

/**
 * 处理简历文件：自动选择文本或识图路径
 */
export async function extractProfileFromResumeFile(
  config: LlmConfig,
  file: File
): Promise<ExtractedProfile> {
  const { isImageFile } = await import('./document-parser')
  if (isImageFile(file)) {
    const { compressImageFile } = await import('./image-utils')
    const dataUrl = await compressImageFile(file)
    return extractProfileFromImage(config, dataUrl)
  }
  const { extractTextFromFile } = await import('./document-parser')
  const text = await extractTextFromFile(file)
  return extractProfileFromText(config, text)
}
