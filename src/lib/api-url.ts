import type { LlmConfig } from '../types'

/**
 * 公网部署（非本机）时走同源 API 代理
 */
function shouldUseHostedProxy(): boolean {
  if (import.meta.env.DEV) return false
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host !== 'localhost' && host !== '127.0.0.1' && !/^192\.168\./.test(host)
}

/**
 * 获取 chat/completions 请求地址
 */
export function getChatCompletionsUrl(config: LlmConfig): string {
  if (import.meta.env.DEV) {
    return '/llm-proxy/chat/completions'
  }
  if (shouldUseHostedProxy()) {
    return '/api/llm-proxy'
  }
  return `${config.baseUrl.replace(/\/$/, '')}/chat/completions`
}

/**
 * 构建 LLM 请求头
 */
export function buildLlmHeaders(config: LlmConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${config.apiKey}`
  }
  if (import.meta.env.DEV || shouldUseHostedProxy()) {
    headers['X-LLM-Base-Url'] = config.baseUrl.trim().replace(/\/$/, '')
  }
  return headers
}

/**
 * 将 fetch 网络错误转为可读提示
 */
export function wrapFetchError(err: unknown): Error {
  if (err instanceof Error && err.message.startsWith('API ')) return err
  if (err instanceof TypeError || (err instanceof Error && /fetch/i.test(err.message))) {
    return new Error(
      '网络请求失败（Failed to fetch）。请确认：\n' +
        '1. 本机使用 run-dev.bat 启动；公网版需已部署到阿里云等服务器\n' +
        '2. Base URL 为 https://api.siliconflow.cn/v1\n' +
        '3. API Key 正确且有余额\n' +
        '4. 网络可访问 api.siliconflow.cn'
    )
  }
  return err instanceof Error ? err : new Error(String(err))
}
