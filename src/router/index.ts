// 路由层：常量路由起步，动态路由按权限过滤后注入，刷新时重新注入
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { tokenStore } from '@/utils/request'
import { asyncRoutes, constantRoutes, filterRoutes } from './routes'

const router = createRouter({
  history: createWebHistory(),
  routes: constantRoutes,
})

const WHITE_LIST = ['/login', '/404']

/**
 * 注入动态路由：拉用户信息 → 按权限码过滤 → addRoute → 标记已加载。
 * 由 main.ts 在首次导航前调用，避免访问 / 时路由表还没有根路由而报警告。
 */
export async function injectDynamicRoutes() {
  const userStore = useUserStore()
  if (userStore.isRoutesLoaded) return

  const info = await userStore.fetchUserInfo()
  const accessible = filterRoutes(asyncRoutes, info.permissions)

  const names: string[] = []
  accessible.forEach((route) => {
    if (route.name) {
      router.addRoute(route)
      names.push(String(route.name))
    }
  })

  // 兜底路由必须最后注入，否则刷新未知路径会先匹配到 404
  router.addRoute({
    path: '/:pathMatch(.*)*',
    name: 'NotFoundCatchAll',
    redirect: '/404',
  })
  names.push('NotFoundCatchAll')

  userStore.markRoutesLoaded(names)
}

router.beforeEach(async (to) => {
  const hasToken = !!tokenStore.get()

  // 已登录别回头再登录；未登录访问登录页放行
  if (to.path === '/login') return hasToken ? { path: '/' } : true
  if (WHITE_LIST.includes(to.path)) return true

  // 未登录访问受保护页面：记下原目标，登录后可跳回
  if (!hasToken) return { path: '/login', query: { redirect: to.fullPath } }

  // 有 token 但路由还没注入（如刚登录）→ 兜底注入一次
  const userStore = useUserStore()
  if (!userStore.isRoutesLoaded) {
    try {
      await injectDynamicRoutes()
    } catch {
      await userStore.logout()
      return { path: '/login', query: { redirect: to.fullPath } }
    }
    return { path: to.path, query: to.query, hash: to.hash, replace: true }
  }
})

export default router
