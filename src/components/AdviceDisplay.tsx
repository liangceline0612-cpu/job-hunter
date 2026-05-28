import type { AdviceBlock, AdviceSection } from '../lib/parse-advice'

interface AdviceDisplayProps {
  sections: AdviceSection[]
}

/**
 * 渲染单个内容块
 */
function renderBlock(block: AdviceBlock, key: number) {
  if (block.type === 'paragraph') {
    return (
      <p key={key} className="text-slate-600 whitespace-pre-wrap leading-relaxed">
        {block.text}
      </p>
    )
  }
  if (block.type === 'list') {
    return (
      <ul key={key} className="space-y-2 list-none pl-0">
        {block.items.map((item, ii) => (
          <li key={ii} className="flex gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
            <span className="flex-1 text-slate-600">{item}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div
      key={key}
      className="rounded-lg border border-surface-border bg-surface-muted/40 p-4 space-y-2.5"
    >
      <h3 className="text-sm font-semibold text-accent border-b border-surface-border/80 pb-2">
        {block.title}
      </h3>
      <div className="space-y-2">{block.blocks.map((b, i) => renderBlock(b, i))}</div>
    </div>
  )
}

/**
 * 分节卡片展示 AI 求职建议
 */
export function AdviceDisplay({ sections }: AdviceDisplayProps) {
  if (sections.length === 0) return null

  return (
    <div className="space-y-4">
      {sections.map((section, index) => (
        <article key={`${section.title}-${index}`} className="card !p-0 overflow-hidden">
          <header className="flex items-center gap-3 px-5 pt-5 pb-3 border-b border-surface-border bg-surface-muted/50">
            <span className="section-badge">{String(index + 1).padStart(2, '0')}</span>
            <h2 className="text-base font-semibold text-slate-800 tracking-tight">{section.title}</h2>
          </header>
          <div className="px-5 py-4 space-y-3 text-[13px] leading-relaxed">
            {section.blocks.map((block, bi) => renderBlock(block, bi))}
          </div>
        </article>
      ))}
    </div>
  )
}

/**
 * 生成前的占位说明
 */
export function AdvicePlaceholder() {
  return (
    <div className="card border-dashed !bg-white text-center py-10">
      <p className="text-sm font-medium text-slate-700">尚未生成建议</p>
      <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
        完善档案与岗位后，点击「生成求职建议」。岗位优先级将按每个岗位分段详细解读。
      </p>
    </div>
  )
}
