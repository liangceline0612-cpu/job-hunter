/**
 * 从上传文件中提取纯文本（PDF / Word / 纯文本）
 * @param file - 用户选择的文件
 */
export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.txt') || file.type === 'text/plain') {
    return await file.text()
  }
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return await extractPdfText(file)
  }
  if (name.endsWith('.docx') || file.type.includes('wordprocessingml')) {
    return await extractDocxText(file)
  }
  if (/\.(png|jpe?g|webp|gif)$/i.test(name) || file.type.startsWith('image/')) {
    throw new Error('图片简历请使用「上传简历」中的图片格式，将自动走识图解析')
  }
  throw new Error('暂不支持该格式，请使用 PDF、DOCX 或 TXT')
}

/**
 * PDF 文本提取
 */
async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString()

  const buffer = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: buffer }).promise
  const parts: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
    parts.push(line)
  }
  const text = parts.join('\n').trim()
  if (!text) throw new Error('PDF 中未识别到文字，可能是扫描件，请导出为图片后重新上传')
  return text
}

/**
 * DOCX 文本提取
 */
async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const buffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer: buffer })
  const text = result.value.trim()
  if (!text) throw new Error('Word 文档中未提取到文字')
  return text
}

/**
 * 判断是否为图片文件
 */
export function isImageFile(file: File): boolean {
  return (
    file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
  )
}
