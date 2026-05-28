import type { LlmConfig } from '../types'

/** 设置面板展示范围 */
export type LlmSettingsSection = 'all' | 'extract' | 'reasoning'

interface LlmSettingsProps {
  llm: LlmConfig
  onChange: (llm: LlmConfig) => void
  compact?: boolean
  /** 默认展示全部；extract=仅提取模型，reasoning=仅排序/建议模型 */
  section?: LlmSettingsSection
}

/**
 * 共享 LLM API 配置（提取与推理可分模型）
 */
export function LlmSettings({ llm, onChange, compact, section = 'all' }: LlmSettingsProps) {
  const showShared = section === 'all' || section === 'extract' || section === 'reasoning'
  const showExtract = section === 'all' || section === 'extract'
  const showReasoning = section === 'all' || section === 'reasoning'

  const title =
    section === 'extract'
      ? '内容提取模型（档案 / 实习岗位）'
      : section === 'reasoning'
        ? '推理模型（智能排序 / AI 建议）'
        : 'AI 接口配置'

  return (
    <div className={compact ? 'space-y-2' : 'card space-y-3'}>
      {!compact && <h3 className="text-sm font-medium">{title}</h3>}

      {showShared && (
        <>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={llm.enabled}
              onChange={(e) => onChange({ ...llm, enabled: e.target.checked })}
              className="w-4 h-4"
            />
            <span className="text-sm">已配置并启用</span>
          </label>
          <div className={compact ? 'grid grid-cols-1 gap-2' : 'space-y-3'}>
            <div>
              <label>API Base URL</label>
              <input
                value={llm.baseUrl}
                onChange={(e) => onChange({ ...llm, baseUrl: e.target.value })}
                placeholder="https://api.siliconflow.cn/v1"
              />
            </div>
            <div>
              <label>API Key</label>
              <input
                type="password"
                value={llm.apiKey}
                onChange={(e) => onChange({ ...llm, apiKey: e.target.value })}
                placeholder="sk-..."
              />
            </div>
          </div>
        </>
      )}

      {showExtract && (
        <div className="space-y-2 pt-1 border-t border-surface-border/60">
          {!compact && section === 'all' && (
            <p className="text-xs font-medium text-slate-500">内容提取（轻量、快速）</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
              <label>提取 · 文本模型</label>
              <input
                value={llm.model}
                onChange={(e) => onChange({ ...llm, model: e.target.value })}
                placeholder="deepseek-ai/DeepSeek-V3.2"
              />
            </div>
            <div>
              <label>提取 · 视觉模型</label>
              <input
                value={llm.visionModel}
                onChange={(e) => onChange({ ...llm, visionModel: e.target.value })}
                placeholder="Qwen/Qwen3-VL-32B-Instruct"
              />
            </div>
          </div>
          {showExtract && !showReasoning && (
            <p className="text-[11px] text-slate-500">
              用于简历解析、岗位截图 OCR。智能排序与 AI 建议在对应页面单独配置推理模型。
            </p>
          )}
        </div>
      )}

      {showReasoning && (
        <div className="space-y-2 pt-1 border-t border-surface-border/60">
          {!compact && section === 'all' && (
            <p className="text-xs font-medium text-slate-500">智能排序 &amp; AI 建议（强推理）</p>
          )}
          <div>
            <label>推理模型</label>
            <input
              value={llm.reasoningModel}
              onChange={(e) => onChange({ ...llm, reasoningModel: e.target.value })}
              placeholder="deepseek-ai/DeepSeek-R1"
            />
          </div>
          {showReasoning && !showExtract && (
            <p className="text-[11px] text-slate-500">
              用于岗位打分排序与求职建议。档案/截图提取仍在「我的档案」「实习岗位」页配置轻量模型。
            </p>
          )}
        </div>
      )}

      {section === 'all' && (
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Base URL：<code className="text-accent-muted">https://api.siliconflow.cn/v1</code>
          <br />
          <strong>提取</strong>推荐 V3.2 + Qwen3-VL；<strong>排序/建议</strong>推荐 DeepSeek-R1 或 R1-Distill-Qwen-32B。
          视觉模型若报 Model disabled，请到{' '}
          <a
            href="https://cloud.siliconflow.cn/models"
            target="_blank"
            rel="noreferrer"
            className="text-accent-muted underline"
          >
            模型广场
          </a>{' '}
          换可用 VL 模型。
        </p>
      )}
    </div>
  )
}
