interface SectionTitleProps {
  /** 圆形序号，如 01 */
  badge?: string
  title: string
  description?: string
}

/**
 * 带青绿序号徽章的区块标题（对齐设计稿）
 */
export function SectionTitle({ badge, title, description }: SectionTitleProps) {
  return (
    <div className="flex items-start gap-3">
      {badge && <span className="section-badge">{badge}</span>}
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-slate-800 tracking-tight">{title}</h2>
        {description && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{description}</p>}
      </div>
    </div>
  )
}
