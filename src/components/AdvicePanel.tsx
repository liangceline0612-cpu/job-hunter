import { useEffect, useMemo, useState } from 'react'
import type { LlmConfig, RankedJob, UserProfile } from '../types'
import { fetchCareerAdvice, generateLocalAdvice } from '../lib/llm'
import { loadCachedAdvice, parseAdviceMarkdown, saveCachedAdvice } from '../lib/parse-advice'
import { AdviceDisplay, AdvicePlaceholder } from './AdviceDisplay'
import { LlmSettings } from './LlmSettings'

interface AdvicePanelProps {
  profile: UserProfile
  ranked: RankedJob[]
  llm: LlmConfig
  onLlmChange: (llm: LlmConfig) => void
}

/**
 * AI / 规则建议与 LLM 设置
 */
export function AdvicePanel({ profile, ranked, llm, onLlmChange }: AdvicePanelProps) {
  const [advice, setAdvice] = useState(() => loadCachedAdvice())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showSettings, setShowSettings] = useState(false)

  const sections = useMemo(() => {
    const parsed = parseAdviceMarkdown(advice)
    if (parsed.length === 0 && advice.trim()) {
      return parseAdviceMarkdown(`## 求职建议\n${advice}`)
    }
    return parsed
  }, [advice])

  useEffect(() => {
    saveCachedAdvice(advice)
  }, [advice])

  const generate = async () => {
    setLoading(true)
    setError('')
    try {
      if (llm.enabled && llm.apiKey) {
        const text = await fetchCareerAdvice(llm, profile, ranked)
        setAdvice(text)
      } else {
        setAdvice(generateLocalAdvice(profile, ranked))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" className="btn-primary" onClick={generate} disabled={loading}>
          {loading ? '分析中…' : '生成求职建议'}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setShowSettings(!showSettings)}>
          {showSettings ? '隐藏设置' : 'API 设置'}
        </button>
        <span className="text-xs text-slate-500 w-full sm:w-auto">
          {llm.enabled && llm.apiKey
            ? `推理模型：${llm.reasoningModel || '未配置'}`
            : '未配置 API 时使用本地简要建议'}
        </span>
      </div>

      {showSettings && <LlmSettings llm={llm} onChange={onLlmChange} section="reasoning" />}

      {error && <p className="msg-error">{error}</p>}

      {loading && (
        <div className="space-y-4" aria-busy="true" aria-label="正在生成建议">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="flex gap-3 mb-4">
                <div className="h-7 w-7 rounded-full bg-slate-200" />
                <div className="h-5 flex-1 max-w-[40%] rounded bg-slate-200" />
              </div>
              <div className="space-y-2">
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-5/6 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && advice && sections.length > 0 && <AdviceDisplay sections={sections} />}

      {!loading && !advice && !error && <AdvicePlaceholder />}
    </div>
  )
}
