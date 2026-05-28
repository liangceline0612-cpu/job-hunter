import type { LlmConfig } from '../types'
import { buildLlmHeaders, getChatCompletionsUrl, wrapFetchError } from './api-url'

/**
 * 解析 API 错误正文
 */
async function readApiErrorBody(res: Response): Promise<string> {
  const text = await res.text()
  try {
    const j = JSON.parse(text) as { error?: { message?: string }; message?: string }
    return j.error?.message ?? j.message ?? text
  } catch {
    return text.slice(0, 500)
  }
}

/**
 * 根据状态码补充说明
 */
function enrichApiError(status: number, detail: string): string {
  if (status === 401) return `API Key 无效或未填写：${detail}`
  if (status === 402 || status === 403) {
    if (/model disabled|disabled/i.test(detail)) {
      return (
        `视觉模型已被平台停用（Model disabled），与余额无关。请在硅基流动「模型广场」筛选「视觉」标签，换一个可用模型填到「视觉模型」栏，例如：\n` +
        'Qwen/Qwen3-VL-32B-Instruct\n' +
        'Qwen/Qwen3-VL-30B-A3B-Instruct\n' +
        'Pro/Qwen/Qwen2.5-VL-72B-Instruct'
      )
    }
    return `账户余额不足或无权访问该模型：${detail}`
  }
  if (status === 400) {
    if (/image|vision|multimodal|vl|picture/i.test(detail)) {
      return `当前模型不支持识图，请更换视觉模型（如 Qwen/Qwen2.5-VL-72B-Instruct）：${detail}`
    }
    if (/size|too large|payload|length/i.test(detail)) {
      return `图片或请求过大，已自动压缩；若仍失败请换较小截图：${detail}`
    }
    if (/json|response_format/i.test(detail)) {
      return `JSON 输出格式不兼容，将自动重试：${detail}`
    }
  }
  if (status === 429) return `请求过于频繁，请稍后再试：${detail}`
  if (status === 503 || status === 502) return `模型服务繁忙：${detail}`
  return detail
}

type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | {
      role: 'user'
      content: Array<
        | { type: 'text'; text: string }
        | { type: 'image_url'; image_url: { url: string; detail?: 'auto' | 'low' | 'high' } }
      >
    }

/**
 * 校验 LLM 是否可用于提取
 * @param config - LLM 配置
 */
export function assertLlmReady(config: LlmConfig): void {
  if (!config.apiKey.trim()) {
    throw new Error('请先在下方或「AI 建议」页配置 API Key')
  }
}

/**
 * 获取内容提取用文本模型
 */
export function getExtractModel(config: LlmConfig): string {
  return config.model.trim() || DEFAULT_EXTRACT_MODEL
}

/**
 * 获取视觉模型名称
 */
export function getVisionModel(config: LlmConfig): string {
  return config.visionModel.trim() || getExtractModel(config)
}

/**
 * 获取智能排序 / AI 建议用推理模型
 */
export function getReasoningModel(config: LlmConfig): string {
  return config.reasoningModel.trim() || DEFAULT_REASONING_MODEL
}

const DEFAULT_EXTRACT_MODEL = 'deepseek-ai/DeepSeek-V3.2'
const DEFAULT_REASONING_MODEL = 'deepseek-ai/DeepSeek-R1'

/**
 * 从模型回复中解析 JSON（容忍 markdown 代码块）
 * @param raw - 原始文本
 */
export function parseJsonFromResponse<T>(raw: string): T {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const jsonStr = fenced ? fenced[1].trim() : trimmed
  return JSON.parse(jsonStr) as T
}

/**
 * OpenAI 兼容 Chat Completions
 */
export async function chatCompletion(
  config: LlmConfig,
  messages: ChatMessage[],
  options?: { model?: string; temperature?: number; jsonMode?: boolean; maxTokens?: number }
): Promise<string> {
  assertLlmReady(config)
  const url = getChatCompletionsUrl(config)
  const body: Record<string, unknown> = {
    model: options?.model ?? config.model,
    messages,
    temperature: options?.temperature ?? 0.2
  }
  if (options?.maxTokens) {
    body.max_tokens = options.maxTokens
  }
  if (options?.jsonMode) {
    body.response_format = { type: 'json_object' }
  }

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: buildLlmHeaders(config),
      body: JSON.stringify(body)
    })
  } catch (e) {
    throw wrapFetchError(e)
  }

  if (!res.ok) {
    const detail = enrichApiError(res.status, await readApiErrorBody(res))
    throw new Error(`API 请求失败 (${res.status}): ${detail}`)
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('API 返回内容为空')
  return content
}

/**
 * 将 File 转为 data URL
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}
