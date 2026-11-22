import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  plugins: [
    vue(),
    AutoImport({
      imports: ['vue', 'vue-router', 'pinia'],
      resolvers: [ElementPlusResolver()],
      dts: 'src/types/auto-imports.d.ts',
    }),
    Components({
      resolvers: [ElementPlusResolver()],
      dts: 'src/types/components.d.ts',
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  preview: {
    // 部署到沙箱时需要监听所有网卡，并放行反向代理域名。
    // Vite 8 默认只认 localhost，不加这两行线上会被 "Blocked request" 拦下。
    host: '0.0.0.0',
    allowedHosts: true,
  },
  build: {
    // Vite 8 底层是 Rolldown，拆包配置走 build.rolldownOptions.output。
    // 按依赖性质分组：大库各自独立，避免单 chunk 超过 500KB 警告，
    // 同时让高频变动的业务代码与稳定的第三方库分离，利于浏览器缓存。
    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return
          // ECharts 体量大，单独成 chunk。它只被 Dashboard 路由懒加载，不进首屏；
          // 且已按需引入（core + 2 种图表 + CanvasRenderer），532KB 已是合理体积。
          // 曾尝试把 zrender 再拆一层，但 Rolldown 的 manualChunks 对 echarts 内部
          // 引用的 zrender 不生效（无独立 chunk 产出），故保留现状。
          if (id.includes('/echarts/') || id.includes('/zrender/'))
            return 'echarts'
        },
      },
    },
  },
})
