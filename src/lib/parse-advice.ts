/** 建议段落块 */
export type AdviceBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  /** 岗位分段（### 三级标题） */
  | { type: 'subsection'; title: string; blocks: AdviceBlock[] }

/** 解析后的一节建议 */
export interface AdviceSection {
  title: string
  blocks: AdviceBlock[]
}

/**
 * 去掉模型常误加的 Markdown 代码块外壳，避免整页显示成「代码」
 */
export function normalizeAdviceMarkdown(raw: string): string {
  let s = raw.trim()
  const fullFence = s.match(/^```(?:markdown|md|text)?\s*([\s\S]*?)```\s*$/i)
  if (fullFence) s = fullFence[1].trim()
  s = s.replace(/^```(?:markdown|md|text)?\s*\n?/i, '').replace(/\n?```\s*$/i, '')
  return s.trim()
}

/**
 * 去除 Markdown 行内格式
 */
function stripInlineMd(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .trim()
}

/**
 * 将纯文本解析为段落与列表（不含 ###）
 */
function parsePlainBlocks(body: string): AdviceBlock[] {
  const blocks: AdviceBlock[] = []
  let listBuf: string[] = []
  let paraBuf: string[] = []

  const flushList = () => {
    if (listBuf.length) {
      blocks.push({ type: 'list', items: [...listBuf] })
      listBuf = []
    }
  }

  const flushPara = () => {
    const text = paraBuf.map(stripInlineMd).join(' ').trim()
    if (text) blocks.push({ type: 'paragraph', text })
    paraBuf = []
  }

  for (const raw of body.split('\n')) {
    const line = raw.trim()
    if (!line) {
      flushList()
      flushPara()
      continue
    }
    const listMatch = line.match(/^(?:[-*•]|\d+\.)\s+(.+)$/)
    if (listMatch) {
      flushPara()
      listBuf.push(stripInlineMd(listMatch[1]))
      continue
    }
    flushList()
    paraBuf.push(line)
  }
  flushList()
  flushPara()
  return blocks
}

/**
 * 将一节正文解析为段落、列表与岗位分段
 */
export function parseSectionBody(body: string): AdviceBlock[] {
  if (!/^###\s+/m.test(body)) {
    return parsePlainBlocks(body)
  }

  const blocks: AdviceBlock[] = []
  const segments = body.split(/^###\s+/m)
  const intro = segments[0]?.trim()
  if (intro) {
    blocks.push(...parsePlainBlocks(intro))
  }

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i]
    const nl = seg.indexOf('\n')
    const title = (nl === -1 ? seg : seg.slice(0, nl)).trim()
    const rest = nl === -1 ? '' : seg.slice(nl + 1)
    if (!title) continue
    blocks.push({
      type: 'subsection',
      title,
      blocks: parsePlainBlocks(rest)
    })
  }

  return blocks
}

/**
 * 将 AI 返回的 Markdown 拆成带标题的分节
 */
export function parseAdviceMarkdown(markdown: string): AdviceSection[] {
  const trimmed = normalizeAdviceMarkdown(markdown)
  if (!trimmed) return []

  /** 仅按二级标题分节，### 留给 parseSectionBody 作岗位分段 */
  const chunks = trimmed.split(/^##\s+/m).filter(Boolean)
  if (chunks.length <= 1 && !/^##\s+/m.test(trimmed)) {
    return [{ title: '求职建议', blocks: parseSectionBody(trimmed) }]
  }

  return chunks.map((chunk) => {
    const nl = chunk.indexOf('\n')
    let title = (nl === -1 ? chunk : chunk.slice(0, nl)).trim()
    title = title.replace(/^#+\s*/, '')
    const body = nl === -1 ? '' : chunk.slice(nl + 1)
    return { title: title || '求职建议', blocks: parseSectionBody(body) }
  })
}

const ADVICE_STORAGE_KEY = 'job-hunter-advice-text'

/**
 * 读取刷新前缓存的建议正文
 */
export function loadCachedAdvice(): string {
  try {
    return sessionStorage.getItem(ADVICE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

/**
 * 缓存建议正文（刷新页面后仍可展示）
 */
export function saveCachedAdvice(text: string): void {
  try {
    if (text.trim()) sessionStorage.setItem(ADVICE_STORAGE_KEY, text)
    else sessionStorage.removeItem(ADVICE_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
