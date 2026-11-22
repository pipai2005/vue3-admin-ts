// 用户 store：token、用户信息、权限码、动态路由加载状态
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/api'
import { tokenStore } from '@/utils/request'
import type { LoginPayload, UserInfo } from '@/types/api'

export const useUserStore = defineStore('user', () => {
  const token = ref(tokenStore.get() || '')
  const userInfo = ref<UserInfo | null>(null)
  // 动态路由是否已注入：刷新页面后内存状态丢失，会重新走注入流程
  const isRoutesLoaded = ref(false)
  // 记录 addRoute 用过的 name，退出登录时逐个移除，防止换账号残留旧路由
  const addedRouteNames = ref<string[]>([])

  const permissions = computed(() => userInfo.value?.permissions ?? [])

  const hasPermission = (code: string | string[]) => {
    const codes = Array.isArray(code) ? code : [code]
    return codes.some((c) => permissions.value.includes(c))
  }

  async function login(payload: LoginPayload) {
    const data = await authApi.login(payload)
    token.value = data.token
    tokenStore.set(data.token, data.refreshToken)
    // 登录成功后清掉旧用户信息，强制守卫重新拉取权限、重新注入路由
    userInfo.value = null
    isRoutesLoaded.value = false
    return data
  }

  async function fetchUserInfo() {
    if (!userInfo.value) userInfo.value = await authApi.getUserInfo()
    return userInfo.value
  }

  function markRoutesLoaded(names: string[]) {
    addedRouteNames.value = names
    isRoutesLoaded.value = true
  }

  // 动态 import 避免 user store ↔ router 循环依赖
  async function resetRoutes() {
    if (addedRouteNames.value.length) {
      const { default: router } = await import('@/router')
      addedRouteNames.value.forEach((name) => router.removeRoute(name))
    }
    addedRouteNames.value = []
    isRoutesLoaded.value = false
  }

  async function logout() {
    token.value = ''
    userInfo.value = null
    tokenStore.clear()
    await resetRoutes()
  }

  return {
    token,
    userInfo,
    permissions,
    isRoutesLoaded,
    addedRouteNames,
    hasPermission,
    login,
    fetchUserInfo,
    markRoutesLoaded,
    resetRoutes,
    logout,
  }
})
