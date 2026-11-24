import { createApp } from 'vue'
import { createPinia } from 'pinia'
// 不再 app.use(ElementPlus) 全量注册：组件已由 unplugin-vue-components 按需引入，
// 中文 locale 改由 App.vue 的 ElConfigProvider 提供，避免把整个 UI 库打进主包, css样式也由组件按需引入
// import 'element-plus/dist/index.css'
// Element Plus 暗色变量：挂在 html.dark 下，与我们的 --app-* 变量同一开关
import 'element-plus/theme-chalk/dark/css-vars.css'
import { useUserStore } from './stores/user'
import { applyTheme, getStoredTheme } from './stores/theme'
import { permission } from './directive/permission'
import './styles/index.css'
import App from './App.vue'

// 首屏同步应用主题，早于 app.mount，避免刷新时先闪一下白再变暗
applyTheme(getStoredTheme())

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.directive('permission', permission)

// 先启动 MSW，再按需注入动态路由，最后安装 router 并挂载。
// 关键：app.use(router) 会触发首次导航，必须等路由表补齐后再调用，
// 否则访问 / 时匹配不到根路由，报 "[Vue Router warn]: No match found for location with path '/'"。
async function bootstrap() {
  const [
    { worker },
    { HttpNetworkFrame },
    { default: router, injectDynamicRoutes },
  ] = await Promise.all([
    import('./mock/browser'),
    import('msw/experimental'),
    import('./router'),
  ])
  // 只让 /api/* 的未匹配请求告警（那才是需要关注的 mock 穿透），
  // Vite dev 的 .vue/.js/.css 模块、favicon 等静态资源静默放行。
  // 关键：回调里对非 API 请求"什么都不做"即等于 passthrough（defaults 没有 bypass 方法）。
  await worker.start({
    onUnhandledFrame({ frame, defaults }) {
      if (frame instanceof HttpNetworkFrame) {
        const url = new URL(frame.data.request.url)
        if (url.pathname.startsWith('/api/')) {
          defaults.warn()
        }
      }
    },
  })

  // 有 token 时，先拉用户信息并注入动态路由，再让 router 接管首次导航
  const userStore = useUserStore(pinia)
  if (userStore.token) {
    try {
      await injectDynamicRoutes()
    } catch {
      // token 已失效且刷新失败，清理状态，让守卫把用户送去登录页
      await userStore.logout()
    }
  }

  app.use(router)
  app.mount('#app')
}

bootstrap()
