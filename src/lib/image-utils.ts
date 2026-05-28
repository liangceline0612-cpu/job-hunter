/** 截图上传前最大边长（避免 base64 过大导致 API 失败） */
const MAX_EDGE = 1600
/** JPEG 压缩质量 */
const JPEG_QUALITY = 0.82

/**
 * 压缩图片并转为 JPEG data URL，降低请求体积
 * @param file - 原始图片文件
 */
export async function compressImageFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法处理图片')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

/**
 * 若已是 data URL 则尝试再压缩（用于外部传入）
 */
export async function compressDataUrl(dataUrl: string): Promise<string> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  const file = new File([blob], 'image.jpg', { type: blob.type || 'image/jpeg' })
  return compressImageFile(file)
}
