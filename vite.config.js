import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const API_PROXY_TARGET = 'https://postafly.com.pk'

function rewriteSessionCookies(proxyRes) {
  const cookies = proxyRes.headers['set-cookie']
  if (!cookies) return

  proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
    cookie
      .replace(/;\s*Secure/gi, '')
      .replace(/;\s*Domain=[^;]*/gi, '')
  )
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@tabler/icons-react': '@tabler/icons-react/dist/esm/icons/index.mjs',
    },
  },
  server: {
    proxy: {
      '/api': {
        target: API_PROXY_TARGET,
        changeOrigin: true,
        secure: true,
        cookieDomainRewrite: 'localhost',
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('Origin', API_PROXY_TARGET)
            proxyReq.setHeader('Referer', `${API_PROXY_TARGET}/`)
          })
          proxy.on('proxyRes', rewriteSessionCookies)
        },
      },
    },
  },
})
