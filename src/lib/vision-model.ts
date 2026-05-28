/**
 * 判断模型名是否可能支持识图（启发式）
 * @param model - 模型 ID
 */
export function isLikelyVisionModel(model: string): boolean {
  const m = model.toLowerCase()
  if (/vl|vision|glm-4\.?v|ocr|multimodal|pixtral|llava/i.test(m)) return true
  if (/deepseek-vl|qwen.*vl|kimi.*vl/i.test(m)) return true
  return false
}

/**
 * 校验视觉模型配置，避免误用纯文本模型
 * @param model - 视觉模型名
 */
export function assertVisionModel(model: string): void {
  const m = model.trim()
  if (!m) {
    throw new Error('请填写「视觉模型」，截图识别不能使用纯文本模型')
  }
  if (isLikelyVisionModel(m)) return

  if (/deepseek-v3|deepseek-r1|deepseek-chat|gpt-3\.5|gpt-4o-mini$/i.test(m)) {
    throw new Error(
      `模型「${m}」不支持识图。请将视觉模型改为例如：\n` +
        'Qwen/Qwen2.5-VL-72B-Instruct\n' +
        '或 Qwen/Qwen3-VL-32B-Instruct'
    )
  }
}
