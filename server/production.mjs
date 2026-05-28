/**
 * 阿里云 / 自有服务器生产环境：静态站点 + LLM 同源代理
 */
import http from 'node:http'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT) || 5174

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
}

/**
 * 读取请求体
 * @param {import('node:http').IncomingMessage} req
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

/**
 * 转发 LLM 请求
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function handleLlmProxy(req, res) {
  try {
    const body = await readBody(req)
    const baseUrl = String(req.headers['x-llm-base-url'] || 'https://api.siliconflow.cn/v1').replace(
      /\/$/,
      ''
    )
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: String(req.headers.authorization || '')
      },
      body
    })
    const text = await upstream.text()
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'application/json'
    })
    res.end(text)
  } catch {
    res.writeHead(502, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'Upstream API unreachable' } }))
  }
}

/**
 * 发送静态文件
 * @param {import('node:http').ServerResponse} res
 * @param {string} filePath
 */
async function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const data = await fsp.readFile(filePath)
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  res.end(data)
}

/**
 * 处理静态资源与 SPA 路由
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function handleStatic(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host}`)
  let rel = decodeURIComponent(url.pathname)
  if (rel === '/') rel = '/index.html'
  const filePath = path.normalize(path.join(DIST, rel))
  if (!filePath.startsWith(DIST)) {
    res.writeHead(403)
    res.end('Forbidden')
    return
  }
  try {
    const stat = await fsp.stat(filePath)
    if (stat.isFile()) {
      await sendFile(res, filePath)
      return
    }
  } catch {
    /* fallback index.html */
  }
  await sendFile(res, path.join(DIST, 'index.html'))
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/llm-proxy') {
    await handleLlmProxy(req, res)
    return
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    await handleStatic(req, res)
    return
  }
  res.writeHead(405)
  res.end('Method Not Allowed')
})

if (!fs.existsSync(DIST)) {
  console.error('[ERROR] dist/ not found. Run: npm run build')
  process.exit(1)
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Job Hunter production server`)
  console.log(`  http://0.0.0.0:${PORT}`)
  console.log(`  static: ${DIST}`)
})
