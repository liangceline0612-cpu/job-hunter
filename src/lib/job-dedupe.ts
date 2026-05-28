import type { JobFormFields, JobListing } from '../types'

export type AddJobStatus = 'added' | 'updated' | 'already'

/**
 * 岗位去重指纹（公司 + 岗位名 + 城市）
 */
export function jobFingerprint(job: Pick<JobFormFields, 'company' | 'title' | 'city'>): string {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '')
  return `${norm(job.company)}|${norm(job.title)}|${norm(job.city)}`
}

/**
 * 查找列表中是否已有相同岗位
 */
export function findDuplicateJob(
  jobs: JobListing[],
  candidate: Pick<JobFormFields, 'company' | 'title' | 'city'>
): JobListing | undefined {
  const fp = jobFingerprint(candidate)
  return jobs.find((j) => jobFingerprint(j) === fp)
}

/**
 * 草稿是否已存在于候选列表
 */
export function isDraftInJobList(draft: Pick<JobFormFields, 'company' | 'title' | 'city'>, jobs: JobListing[]): boolean {
  return Boolean(findDuplicateJob(jobs, draft))
}

/**
 * 合并较长文本字段
 */
function mergeJobFields(existing: JobListing, incoming: JobListing): JobListing {
  const pickLonger = (a: string, b: string) => (b.length > a.length ? b : a)
  return {
    ...existing,
    ...incoming,
    id: existing.id,
    createdAt: existing.createdAt,
    description: pickLonger(existing.description, incoming.description),
    requirements: pickLonger(existing.requirements, incoming.requirements),
    notes: pickLonger(existing.notes, incoming.notes),
    salaryMin: incoming.salaryMin > 0 ? incoming.salaryMin : existing.salaryMin,
    salaryMax: incoming.salaryMax > 0 ? incoming.salaryMax : existing.salaryMax
  }
}

/**
 * 加入候选列表（同公司+岗位+城市不重复，仅更新内容）
 */
export function addJobToList(
  jobs: JobListing[],
  job: JobListing
): { jobs: JobListing[]; status: AddJobStatus } {
  const existing = findDuplicateJob(jobs, job)
  if (existing) {
    const merged = mergeJobFields(existing, job)
    const unchanged =
      merged.description === existing.description &&
      merged.requirements === existing.requirements &&
      merged.salaryMin === existing.salaryMin &&
      merged.salaryMax === existing.salaryMax
    return {
      jobs: jobs.map((j) => (j.id === existing.id ? merged : j)),
      status: unchanged ? 'already' : 'updated'
    }
  }
  return { jobs: [...jobs, job], status: 'added' }
}

/**
 * 整表去重（智能排序前兜底）
 */
export function dedupeJobList(jobs: JobListing[]): JobListing[] {
  const map = new Map<string, JobListing>()
  for (const job of jobs) {
    const fp = jobFingerprint(job)
    const prev = map.get(fp)
    if (!prev) map.set(fp, job)
    else map.set(fp, mergeJobFields(prev, job))
  }
  return Array.from(map.values())
}
