/**
 * Vercel Edge：公网访问时转发 LLM 请求，避免访客浏览器 CORS 失败
 */
export const config = {
  runtime: 'edge'
}

/**
 * @param {Request} request
 */
export default async function handler(request) {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const baseHeader = request.headers.get('x-llm-base-url')?.trim()
  const baseUrl = (baseHeader || 'https://api.siliconflow.cn/v1').replace(/\/$/, '')
  const auth = request.headers.get('authorization') || ''
  const body = await request.text()

  let upstream
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: auth
      },
      body
    })
  } catch {
    return new Response(JSON.stringify({ error: { message: 'Upstream API unreachable' } }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const text = await upstream.text()
  return new Response(text, {
    status: upstream.status,
    headers: { 'Content-Type': upstream.headers.get('content-type') || 'application/json' }
  })
}
