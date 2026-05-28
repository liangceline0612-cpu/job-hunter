import { useState } from 'react'
import type { CompanySizeTier, JobDraft, JobListing, LlmConfig } from '../types'
import { LlmSettings } from './LlmSettings'
import { JobSlotCard } from './JobSlotCard'
import { saveJobDraftsImmediate } from '../lib/draft-storage'
import { dedupeJobList, isDraftInJobList, type AddJobStatus } from '../lib/job-dedupe'
import { createJobDraft, defaultJobDrafts, isDraftReady } from '../lib/job-form'

type DraftsUpdater = JobDraft[] | ((prev: JobDraft[]) => JobDraft[])

interface JobPanelProps {
  jobs: JobListing[]
  drafts: JobDraft[]
  onDraftsChange: (next: DraftsUpdater) => void
  llm: LlmConfig
  onLlmChange: (llm: LlmConfig) => void
  onAdd: (job: JobListing) => AddJobStatus
  onRemove: (id: string) => void
  onGoRanking: () => void
}

const SIZE_LABELS: Record<CompanySizeTier, string> = {
  startup: '初创',
  small: '小型',
  medium: '中型',
  large: '大型',
  giant: '巨头'
}

/**
 * 多岗位录入：岗位一/二/三…，每岗位支持多张截图合并，最后统一排序
 */
export function JobPanel({
  jobs,
  drafts,
  onDraftsChange,
  llm,
  onLlmChange,
  onAdd,
  onRemove,
  onGoRanking
}: JobPanelProps) {
  const [showSettings, setShowSettings] = useState(!llm.apiKey)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const displayJobs = dedupeJobList(jobs)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const patchDrafts = (updater: (prev: JobDraft[]) => JobDraft[]) => {
    onDraftsChange((prev) => {
      const next = updater(prev)
      saveJobDraftsImmediate(next)
      return next
    })
  }

  const updateDraft = (id: string, draft: JobDraft) => {
    patchDrafts((prev) => prev.map((x) => (x.id === id ? draft : x)))
  }

  const addSlot = () => {
    patchDrafts((prev) => [...prev, createJobDraft(prev.length)])
  }

  const removeSlot = (id: string) => {
    patchDrafts((prev) => (prev.length <= 1 ? prev : prev.filter((x) => x.id !== id)))
  }

  const buildListing = (draft: JobDraft): JobListing => ({
    ...draft.form,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString()
  })

  const toastForStatus = (label: string, status: AddJobStatus) => {
    if (status === 'added') showToast(`${label} 已加入候选列表`)
    else if (status === 'updated') showToast(`${label} 已更新到候选列表`)
    else showToast(`${label} 已在候选列表中，未重复添加`)
  }

  const confirmDraft = (draft: JobDraft) => {
    if (!isDraftReady(draft.form)) return
    const status = onAdd(buildListing(draft))
    toastForStatus(draft.label, status)
  }

  const confirmAllDrafts = () => {
    const ready = drafts.filter((d) => isDraftReady(d.form))
    if (ready.length === 0) {
      showToast('请至少填写一个岗位的公司与岗位名称')
      return
    }
    let added = 0
    let skipped = 0
    for (const d of ready) {
      const status = onAdd(buildListing(d))
      if (status === 'added' || status === 'updated') added++
      else skipped++
    }
    patchDrafts(() => defaultJobDrafts())
    const msg =
      skipped > 0
        ? `已处理 ${ready.length} 个岗位：新增/更新 ${added} 个，${skipped} 个重复已跳过`
        : `已加入 ${added} 个岗位到候选列表`
    showToast(msg)
    onGoRanking()
  }

  return (
    <div className="space-y-4">
      <div className="highlight-box">
        <p className="text-sm text-slate-600 leading-relaxed">
          为每个意向岗位上传 <strong className="text-slate-800">一张或多张</strong> 招聘截图，系统自动合并信息；填写完成后加入候选列表，最后在「智能排序」查看优先级。
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" className="btn-ghost text-xs" onClick={() => setShowSettings(!showSettings)}>
            {showSettings ? '隐藏' : 'API'} 设置
          </button>
          <button type="button" className="btn-primary text-xs" onClick={confirmAllDrafts}>
            保存全部并排优先级
          </button>
        </div>
        {toast && <p className="msg-success text-xs mt-2 py-1.5 px-2">{toast}</p>}
      </div>

      {showSettings && <LlmSettings llm={llm} onChange={onLlmChange} section="extract" />}

      {drafts.map((draft, index) => (
        <JobSlotCard
          key={draft.id}
          draft={draft}
          slotIndex={index + 1}
          llm={llm}
          addedToList={isDraftInJobList(draft.form, jobs)}
          canRemove={drafts.length > 1}
          onChange={(d) => updateDraft(draft.id, d)}
          onRemove={() => removeSlot(draft.id)}
          onConfirm={() => confirmDraft(draft)}
        />
      ))}

      <button type="button" className="btn-ghost w-full border border-dashed border-surface-border" onClick={addSlot}>
        + 添加岗位
      </button>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-slate-600">
          候选岗位列表 ({displayJobs.length}
          {displayJobs.length !== jobs.length ? `，已去重 ${jobs.length - displayJobs.length} 条` : ''})
        </h3>
        {displayJobs.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">
            确认「岗位一/二/三」后显示在这里，或点击「保存全部并排优先级」
          </p>
        ) : (
          <ul className="space-y-2">
            {displayJobs.map((job, i) => (
              <li key={job.id} className="card">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-xs text-accent-muted mr-2">#{i + 1}</span>
                    <span className="font-medium">
                      {job.company} · {job.title}
                    </span>
                    <p className="text-xs text-slate-500 mt-1">
                      {job.city} · {SIZE_LABELS[job.companySize]} · {job.salaryMin}-{job.salaryMax} 元/月
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      className="btn-ghost text-xs"
                      onClick={() => setExpanded(expanded === job.id ? null : job.id)}
                    >
                      {expanded === job.id ? '收起' : '详情'}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost text-xs text-red-600"
                      onClick={() => onRemove(job.id)}
                    >
                      删除
                    </button>
                  </div>
                </div>
                {expanded === job.id && (
                  <div className="mt-3 text-xs text-slate-600 whitespace-pre-wrap border-t border-surface-border pt-3">
                    {job.description || '（无 JD）'}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {displayJobs.length > 0 && (
          <button type="button" className="btn-primary w-full mt-2" onClick={onGoRanking}>
            查看智能排序
          </button>
        )}
      </div>
    </div>
  )
}
