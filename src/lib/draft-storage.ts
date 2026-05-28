import type { JobDraft } from '../types'
import { defaultJobDrafts } from './job-form'

const DRAFTS_SESSION_KEY = 'job-hunter-job-drafts-v1'

/**
 * 草稿是否含有用户填写/识别过的内容
 */
export function hasDraftContent(drafts: JobDraft[]): boolean {
  return drafts.some(
    (d) =>
      d.form.title.trim() ||
      d.form.company.trim() ||
      d.form.description.trim() ||
      d.form.requirements.trim()
  )
}

/**
 * 立即写入 sessionStorage（切换标签前也能保住）
 */
export function saveJobDraftsImmediate(drafts: JobDraft[]): void {
  try {
    sessionStorage.setItem(DRAFTS_SESSION_KEY, JSON.stringify(drafts))
  } catch {
    /* 忽略容量错误 */
  }
}

/**
 * 从 sessionStorage 读取岗位草稿
 */
export function loadJobDraftsFromSession(): JobDraft[] | null {
  try {
    const raw = sessionStorage.getItem(DRAFTS_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as JobDraft[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
  } catch {
    return null
  }
}

/**
 * 合并加载：优先有内容的 session，其次 localStorage，最后默认三槽
 */
export function resolveJobDrafts(fromLocal?: JobDraft[]): JobDraft[] {
  const fromSession = loadJobDraftsFromSession()
  if (fromSession && hasDraftContent(fromSession)) return fromSession
  if (fromLocal?.length && hasDraftContent(fromLocal)) return fromLocal
  if (fromSession?.length) return fromSession
  if (fromLocal?.length) return fromLocal
  return defaultJobDrafts()
}
