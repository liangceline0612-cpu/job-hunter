import { useRef, useState } from 'react'
import type { CompanySizeTier, LlmConfig } from '../types'
import { extractJobFromScreenshot } from '../lib/extract'
import { compressImageFile } from '../lib/image-utils'
import { assertLlmReady } from '../lib/llm-client'
import { EMPTY_JOB_FORM, mergeExtractedIntoForm } from '../lib/job-form'
import type { JobDraft, JobFormFields } from '../types'

const SIZE_LABELS: Record<CompanySizeTier, string> = {
  startup: '初创 (<50人)',
  small: '小型 (50-500)',
  medium: '中型 (500-5000)',
  large: '大型 (5000+)',
  giant: '巨头/头部'
}

interface JobSlotCardProps {
  draft: JobDraft
  /** 展示用序号 1、2、3… */
  slotIndex: number
  llm: LlmConfig
  /** 该岗位已在候选列表中（公司+岗位名+城市相同） */
  addedToList: boolean
  canRemove: boolean
  onChange: (draft: JobDraft) => void
  onRemove: () => void
  onConfirm: () => void
}

/**
 * 单个岗位槽：多张截图识别 + 表单编辑
 */
export function JobSlotCard({
  draft,
  slotIndex,
  llm,
  addedToList,
  canRemove,
  onChange,
  onRemove,
  onConfirm
}: JobSlotCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [previews, setPreviews] = useState<string[]>([])

  /** 切换标签页后恢复「已上传 N 张」提示 */
  const uploadedHint =
    previews.length > 0
      ? `已上传 ${previews.length} 张截图`
      : draft.previewCount
        ? `已上传 ${draft.previewCount} 张截图（切换页面后缩略图不保留，表单内容已保存）`
        : ''

  const setForm = (form: JobFormFields) => {
    onChange({ ...draft, form })
  }

  const handleFiles = async (files: FileList | File[]) => {
    setError('')
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (list.length === 0) {
      setError('请选择 PNG / JPG / WebP 图片')
      return
    }
    try {
      assertLlmReady(llm)
      setLoading(true)
      let form = draft.form
      const newPreviews: string[] = [...previews]

      for (let i = 0; i < list.length; i++) {
        setProgress(`识别截图 ${i + 1} / ${list.length}…`)
        const dataUrl = await compressImageFile(list[i])
        newPreviews.push(dataUrl)
        const extracted = await extractJobFromScreenshot(llm, dataUrl)
        form = mergeExtractedIntoForm(form, extracted)
      }

      setPreviews(newPreviews)
      onChange({ ...draft, form, previewCount: newPreviews.length })
      setProgress('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '识别失败')
    } finally {
      setLoading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const { form } = draft

  return (
    <div className="card space-y-3 border-l-4 border-l-accent">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="section-badge text-[10px]">{slotIndex}</span>
          <h3 className="text-sm font-semibold text-slate-800">{draft.label}</h3>
          {addedToList && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              已加入候选列表
            </span>
          )}
        </div>
        {canRemove && (
          <button type="button" className="btn-ghost text-xs text-red-600" onClick={onRemove}>
            移除此岗位
          </button>
        )}
      </div>

      <div
        className="upload-zone py-4"
        onClick={() => !loading && inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (!loading && e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files)
        }}
        role="button"
        tabIndex={0}
      >
        <p className="text-sm text-accent font-medium">
          {loading ? progress || '识别中…' : '点击或拖入截图（可多选）'}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">同一岗位可上传多张，信息会自动合并</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void handleFiles(e.target.files)
        }}
      />

      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((src, i) => (
            <img
              key={`${i}-${src.slice(0, 32)}`}
              src={src}
              alt={`截图 ${i + 1}`}
              className="w-16 h-16 object-cover rounded border border-surface-border"
            />
          ))}
        </div>
      )}

      {error && <p className="msg-error whitespace-pre-wrap">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label>岗位名称 *</label>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="示例：Java 后端开发实习"
          />
        </div>
        <div>
          <label>公司 *</label>
          <input
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder="示例：字节跳动"
          />
        </div>
        <div>
          <label>工作城市</label>
          <input
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            placeholder="示例：上海"
          />
        </div>
        <div>
          <label>公司规模</label>
          <select
            value={form.companySize}
            onChange={(e) => setForm({ ...form, companySize: e.target.value as CompanySizeTier })}
          >
            {Object.entries(SIZE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>月薪下限（元）</label>
          <input
            type="number"
            value={form.salaryMin || ''}
            onChange={(e) => setForm({ ...form, salaryMin: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label>月薪上限（元）</label>
          <input
            type="number"
            value={form.salaryMax || ''}
            onChange={(e) => setForm({ ...form, salaryMax: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label>实习时长</label>
          <input
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            placeholder="示例：3-6 个月"
          />
        </div>
      </div>

      <div>
        <label>工作内容（JD）</label>
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="示例：粘贴或识别得到的岗位职责…"
        />
      </div>
      <div>
        <label>任职要求</label>
        <textarea
          rows={2}
          value={form.requirements}
          onChange={(e) => setForm({ ...form, requirements: e.target.value })}
          placeholder="示例：本科及以上学历，熟悉 Java…"
        />
      </div>

      {uploadedHint && !loading && (
        <p className="text-xs text-emerald-700">{uploadedHint}</p>
      )}

      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          className={addedToList ? 'btn-ghost border border-emerald-300 text-emerald-700' : 'btn-primary'}
          disabled={!form.title.trim() || !form.company.trim()}
          onClick={onConfirm}
        >
          {addedToList ? '已加入候选列表 · 点击更新' : '确认加入候选列表'}
        </button>
        <button
          type="button"
          className="btn-ghost text-xs"
          onClick={() => {
            setPreviews([])
            onChange({ ...draft, form: { ...EMPTY_JOB_FORM }, previewCount: 0 })
          }}
        >
          清空截图与 JD 文本
        </button>
      </div>
    </div>
  )
}
