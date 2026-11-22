// 路由表拆分：常量路由人人可见；动态路由按权限码过滤后再 addRoute
import type { RouteRecordRaw } from 'vue-router'

// ---- 常量路由：不依赖权限 ----
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '404', public: true },
  },
]

// ---- 动态路由：meta.permissions 声明访问所需的权限码（满足其一即可）----
// 注意 path 用完整路径，addRoute 时逐个注入到根 router，避免嵌套 addRoute 的心智负担
export const asyncRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layout/index.vue'),
    redirect: '/dashboard',
    meta: { title: '首页' },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: {
          title: '工作台',
          icon: 'Odometer',
          permissions: ['dashboard:view'],
        },
      },
      {
        path: 'system/users',
        name: 'UserManage',
        component: () => import('@/views/system/UserManage.vue'),
        meta: { title: '用户管理', icon: 'User', permissions: ['user:list'] },
      },
      {
        path: 'system/config',
        name: 'SystemConfig',
        component: () => import('@/views/system/SystemConfig.vue'),
        meta: {
          title: '系统设置',
          icon: 'Setting',
          permissions: ['system:config'],
        },
      },
    ],
  },
]

/**
 * 按权限码过滤路由树：
 * - 无 permissions 声明 → 默认可见
 * - 有声明 → 用户权限与之有交集才可见
 * - 父路由若所有 children 都被过滤掉，父路由也不该留下（否则菜单空壳）
 */
export function filterRoutes(
  routes: RouteRecordRaw[],
  permissions: string[],
): RouteRecordRaw[] {
  const result: RouteRecordRaw[] = []

  for (const route of routes) {
    const current = { ...route }
    if (route.children?.length) {
      current.children = filterRoutes(route.children, permissions)
      if (!current.children.length) continue // 子路由全被过滤 → 丢弃父路由
    }

    const required = route.meta?.permissions
    if (!required?.length || required.some((p) => permissions.includes(p))) {
      result.push(current)
    }
  }

  return result
}
