import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// VITE_ 로 시작하지 않는 값은 브라우저 번들에 들어가지 않는다 → Nexon API 키는 서버(프록시)에만 둔다
const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '')

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      // 개발 서버: /nexon/... → https://open.api.nexon.com/... (키는 여기서 붙임)
      // 배포 서버에서는 nginx 가 같은 역할을 한다 (README 참고)
      '/nexon': {
        target: 'https://open.api.nexon.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nexon/, ''),
        headers: { 'x-nxopen-api-key': env.NEXON_API_KEY ?? '' },
      },
    },
  },
})
