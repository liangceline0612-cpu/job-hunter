import { useState } from 'react'
import type { LlmConfig, RankedJob } from '../types'
import { LlmSettings } from './LlmSettings'
import { SectionTitle } from './SectionTitle'

interface RankingPanelProps {
  ranked: RankedJob[]
  homeCity: string
  loading: boolean
  error: string
  needsApiKey: boolean
  fromCache?: boolean
  llm: LlmConfig
  onLlmChange: (llm: LlmConfig) => void
  onRefresh: () => void
}

/**
 * 岗位智能排序结果展示（核心：理想方向 + 业务成长）
 */
export function RankingPanel({
  ranked,
  homeCity,
  loading,
  error,
  needsApiKey,
  fromCache,
  llm,
  onLlmChange,
  onRefresh
}: RankingPanelProps) {
  const [showSettings, setShowSettings] = useState(false)

  if (needsApiKey) {
    return (
      <div className="space-y-4">
        <div className="highlight-box border-amber-200 bg-amber-50">
          <SectionTitle
            title="智能排序需要大模型"
            description="请配置 API Key（与简历/截图识别相同）。排序由 AI 结合档案与 JD 推理，非关键词匹配。"
          />
        </div>
        <LlmSettings llm={llm} onChange={onLlmChange} section="reasoning" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" className="btn-primary" onClick={onRefresh} disabled={loading}>
          {loading ? 'AI 分析中…' : '重新分析排序'}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setShowSettings(!showSettings)}>
          {showSettings ? '隐藏设置' : 'API 设置'}
        </button>
        <span className="text-xs text-slate-500">
          ①② 由 {llm.reasoningModel || '推理模型'} 分析
          {fromCache && !loading ? ' · 已使用会话缓存' : ''}
        </span>
      </div>

      {showSettings && <LlmSettings llm={llm} onChange={onLlmChange} compact section="reasoning" />}

      {error && <p className="msg-error">{error}</p>}

      <div className="highlight-box">
        <SectionTitle
          title="排序主要看（AI 综合判断）"
          description="① 是否符合未来理想就业方向 ② 是否能接触真实业务、学到有用技能"
        />
      </div>

      {loading && ranked.length === 0 && (
        <p className="text-slate-500 text-sm text-center py-8">正在请大模型分析各岗位，请稍候…</p>
      )}

      {!loading && ranked.length === 0 && !error && (
        <p className="text-slate-500 text-sm text-center py-12">完善档案并添加岗位后，将自动开始 AI 排序</p>
      )}

      {ranked.map((r) => (
        <article key={r.job.id} className={`card ${loading ? 'opacity-60' : ''}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="section-badge text-[10px] mr-2">#{r.rank}</span>
              <span className="font-semibold text-slate-800">
                {r.job.company} · {r.job.title}
              </span>
              <p className="text-xs text-slate-500 mt-1">
                {r.job.city} · 综合 <strong className="text-accent">{r.breakdown.total}</strong>
                <span className="text-slate-400 ml-1">分</span>
              </p>
            </div>
            <div className="text-right text-xs shrink-0 text-slate-500">
              <p>
                薪资 {r.job.salaryMin}-{r.job.salaryMax} 元
              </p>
              {homeCity && <p className="text-accent mt-0.5">折算 ≈ {r.breakdown.equivalentSalaryAtHome} 元</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            <div className="rounded-lg bg-surface-muted p-3 border border-surface-border/80">
              <p className="text-[11px] font-medium text-accent mb-1.5">① 理想方向 {r.breakdown.careerDirectionFit}</p>
              <div className="progress-track mb-2">
                <div className="progress-fill" style={{ width: `${r.breakdown.careerDirectionFit}%` }} />
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{r.breakdown.careerInsight}</p>
            </div>
            <div className="rounded-lg bg-surface-muted p-3 border border-surface-border/80">
              <p className="text-[11px] font-medium text-accent mb-1.5">② 业务成长 {r.breakdown.businessLearning}</p>
              <div className="progress-track mb-2">
                <div className="progress-fill-alt" style={{ width: `${r.breakdown.businessLearning}%` }} />
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{r.breakdown.learningInsight}</p>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 mt-3 border-t border-surface-border pt-2">
            参考：{r.breakdown.locationInsight}
          </p>
        </article>
      ))}
    </div>
  )
}
