import { useRef, useState } from 'react'
import type { LlmConfig, UserProfile } from '../types'
import { extractProfileFromResumeFile, mergeExtractedProfile } from '../lib/extract'
import { assertLlmReady } from '../lib/llm-client'
import { LlmSettings } from './LlmSettings'
import { SectionTitle } from './SectionTitle'

interface ResumeUploadProps {
  profile: UserProfile
  llm: LlmConfig
  onLlmChange: (llm: LlmConfig) => void
  onProfileExtracted: (profile: UserProfile) => void
}

/**
 * 上传简历并 AI 提取档案字段
 */
export function ResumeUpload({ profile, llm, onLlmChange, onProfileExtracted }: ResumeUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showSettings, setShowSettings] = useState(!llm.apiKey)

  const handleFile = async (file: File) => {
    setError('')
    setSuccess('')
    try {
      assertLlmReady(llm)
      setLoading(true)
      const extracted = await extractProfileFromResumeFile(llm, file)
      const merged = mergeExtractedProfile(profile, extracted)
      onProfileExtracted(merged)
      setSuccess(`已从「${file.name}」提取档案，技能与目标岗位已填入标签栏，请核对。`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '解析失败')
    } finally {
      setLoading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionTitle
          badge="01"
          title="上传简历自动填档"
          description="支持 PDF、Word（.docx）、TXT；扫描件/图片简历也可识别"
        />
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost text-xs"
            onClick={() => setShowSettings(!showSettings)}
          >
            {showSettings ? '隐藏' : 'API'} 设置
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
          >
            {loading ? '解析中…' : '选择简历'}
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleFile(f)
        }}
      />

      <div
        className="upload-zone"
        onClick={() => !loading && inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const f = e.dataTransfer.files?.[0]
          if (f && !loading) void handleFile(f)
        }}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        role="button"
        tabIndex={0}
      >
        <span className="text-accent font-medium">点击或拖入文件</span>
        <span className="block text-slate-400 text-xs mt-1">简历 PDF / Word / 图片</span>
      </div>

      {showSettings && (
        <LlmSettings llm={llm} onChange={onLlmChange} compact section="extract" />
      )}
      {error && <p className="msg-error">{error}</p>}
      {success && <p className="msg-success">{success}</p>}
    </div>
  )
}
