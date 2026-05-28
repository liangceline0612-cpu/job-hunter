import { useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { normalizeTagList } from '../lib/profile-tags'

interface TagInputProps {
  label: string
  tags: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
}

/**
 * 标签输入：回车/逗号添加；粘贴自动拆分为多个标签
 */
export function TagInput({ label, tags, onChange, placeholder }: TagInputProps) {
  const [input, setInput] = useState('')

  const addTags = (raw: string) => {
    const parts = normalizeTagList(raw)
    if (parts.length === 0) return
    const merged = [...tags]
    for (const t of parts) {
      if (!merged.some((x) => x.toLowerCase() === t.toLowerCase())) merged.push(t)
    }
    onChange(merged)
    setInput('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (input.trim()) addTags(input)
    }
  }

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text')
    if (text && /[,，、;；|\n]/.test(text)) {
      e.preventDefault()
      addTags(text)
    }
  }

  return (
    <div>
      <label>{label}</label>
      <div className="flex flex-wrap gap-2 mb-2 min-h-[28px]">
        {tags.length === 0 ? (
          <span className="text-xs text-slate-400">暂无标签，上传简历后可自动填入</span>
        ) : (
          tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 bg-surface-muted text-accent border border-accent/20 px-2 py-0.5 rounded-md text-xs"
            >
              {tag}
              <button
                type="button"
                className="hover:text-accent-muted text-slate-400"
                onClick={() => onChange(tags.filter((x) => x !== tag))}
                aria-label={`移除 ${tag}`}
              >
                ×
              </button>
            </span>
          ))
        )}
      </div>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onBlur={() => input.trim() && addTags(input)}
        placeholder={placeholder ?? '输入或粘贴，逗号/顿号分隔，回车添加'}
      />
    </div>
  )
}
