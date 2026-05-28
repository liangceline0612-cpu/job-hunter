import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** 开发环境 LLM 代理，解决浏览器直连 API 的 CORS（Failed to fetch） */
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5174,
    strictPort: true,
    open: false,
    proxy: {
      '/llm-proxy': {
        target: 'https://api.siliconflow.cn',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/llm-proxy/, '/v1'),
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq, req) => {
            const base = req.headers['x-llm-base-url']
            if (typeof base === 'string' && base) {
              try {
                const host = base.trim().replace(/\/$/, '')
                const normalized = host.endsWith('/v1') ? host.slice(0, -3) : host
                const u = new URL(normalized)
                ;(proxyReq as { protocol?: string }).protocol = u.protocol
                proxyReq.setHeader('host', u.host)
              } catch {
                /* 使用默认 target */
              }
            }
          })
        },
        router: (req) => {
          const base = req.headers['x-llm-base-url']
          if (typeof base === 'string' && base.trim()) {
            try {
              const host = base.trim().replace(/\/$/, '')
              const normalized = host.endsWith('/v1') ? host.slice(0, -3) : host
              const u = new URL(normalized)
              return `${u.protocol}//${u.host}`
            } catch {
              /* fallback */
            }
          }
          return 'https://api.siliconflow.cn'
        }
      }
    }
  },
  preview: {
    host: true,
    port: 5174,
    proxy: {
      '/llm-proxy': {
        target: 'https://api.siliconflow.cn',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/llm-proxy/, '/v1'),
        router: (req) => {
          const base = req.headers['x-llm-base-url']
          if (typeof base === 'string' && base.trim()) {
            try {
              const host = base.trim().replace(/\/$/, '')
              const normalized = host.endsWith('/v1') ? host.slice(0, -3) : host
              const u = new URL(normalized)
              return `${u.protocol}//${u.host}`
            } catch {
              /* fallback */
            }
          }
          return 'https://api.siliconflow.cn'
        }
      }
    }
  }
})
