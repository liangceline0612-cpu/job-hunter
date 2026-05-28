/**
 * 将 LLM 返回的技能/岗位转为标签数组（支持字符串、数组、逗号分隔）
 * @param value - 原始字段
 */
export function normalizeTagList(value: unknown): string[] {
  if (value == null) return []
  if (Array.isArray(value)) {
    return [...new Set(value.flatMap((item) => normalizeTagList(item)))]
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown
        return normalizeTagList(parsed)
      } catch {
        /* 按分隔符拆 */
      }
    }
    return [
      ...new Set(
        trimmed
          .split(/[,，、;；|\n/／]/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && s.length < 40)
      )
    ]
  }
  return []
}

/**
 * 合并已有标签与新提取标签
 */
export function mergeTagLists(current: string[], incoming: unknown): string[] {
  const added = normalizeTagList(incoming)
  if (!added.length) return current
  const merged = [...current]
  for (const tag of added) {
    if (!merged.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      merged.push(tag)
    }
  }
  return merged
}

/**
 * 从职业方向推断目标岗位标签
 */
export function inferTargetRolesFromDirection(direction: string): string[] {
  const tags = normalizeTagList(direction)
  if (tags.length > 0) return tags
  const d = direction.trim()
  return d ? [d] : []
}

/**
 * 从项目/经历文本中提取常见技能关键词（简历未返回数组时的补充）
 */
export function inferSkillsFromText(...texts: string[]): string[] {
  const blob = texts.join(' ').toLowerCase()
  const keywords = [
    'Java',
    'Python',
    'JavaScript',
    'TypeScript',
    'React',
    'Vue',
    'Node.js',
    'Spring',
    'MySQL',
    'Redis',
    'Linux',
    'Git',
    'C++',
    'Go',
    'SQL',
    'HTML',
    'CSS',
    'Figma',
    '数据分析',
    '机器学习',
    '深度学习',
    '产品经理',
    '运营'
  ]
  return keywords.filter((k) => blob.includes(k.toLowerCase()))
}
