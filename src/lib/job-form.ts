import type { CompanySizeTier, ExtractedJob, JobDraft, JobFormFields } from '../types'

/** @deprecated 使用 JobFormFields */
export type JobFormState = JobFormFields

export type { JobDraft }

export const EMPTY_JOB_FORM: JobFormFields = {
  title: '',
  company: '',
  city: '',
  companySize: 'medium',
  salaryMin: 0,
  salaryMax: 0,
  duration: '',
  description: '',
  requirements: '',
  notes: ''
}

/**
 * 创建空草稿
 * @param index - 从 0 起，用于生成「岗位一」
 */
export function createJobDraft(index: number): JobDraft {
  const n = index + 1
  const labels = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  const label = n <= 10 ? `岗位${labels[n - 1]}` : `岗位${n}`
  return {
    id: crypto.randomUUID(),
    label,
    form: { ...EMPTY_JOB_FORM }
  }
}

export function defaultJobDrafts(): JobDraft[] {
  return [createJobDraft(0), createJobDraft(1), createJobDraft(2)]
}

function pickField(current: string, incoming?: string): string {
  const v = incoming?.trim()
  if (v) return v
  return current
}

function joinBlocks(current: string, incoming?: string): string {
  const v = incoming?.trim()
  if (!v) return current
  if (!current.trim()) return v
  if (current.includes(v)) return current
  return `${current.trim()}\n\n---\n\n${v}`
}

/**
 * 将单次截图识别结果合并进已有表单（支持多张截图累积）
 */
export function mergeExtractedIntoForm(
  current: JobFormFields,
  extracted: ExtractedJob
): JobFormFields {
  const sizes: CompanySizeTier[] = ['startup', 'small', 'medium', 'large', 'giant']
  const size =
    extracted.companySize && sizes.includes(extracted.companySize)
      ? extracted.companySize
      : current.companySize

  const mins = [current.salaryMin, extracted.salaryMin ?? 0].filter((x) => x > 0)
  const maxs = [current.salaryMax, extracted.salaryMax ?? 0].filter((x) => x > 0)

  return {
    title: pickField(current.title, extracted.title),
    company: pickField(current.company, extracted.company),
    city: pickField(current.city, extracted.city),
    companySize: size,
    salaryMin: mins.length ? Math.min(...mins) : 0,
    salaryMax: maxs.length ? Math.max(...maxs) : 0,
    duration: pickField(current.duration, extracted.duration),
    description: joinBlocks(current.description, extracted.description),
    requirements: joinBlocks(current.requirements, extracted.requirements),
    notes: joinBlocks(current.notes, extracted.notes)
  }
}

/**
 * 草稿是否满足加入候选列表
 */
export function isDraftReady(form: JobFormFields): boolean {
  return Boolean(form.title.trim() && form.company.trim())
}
