// Axios 请求层：统一 token 注入、响应解包、错误处理、401 无感刷新
import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { ApiResult } from '@/types/api'

// 给 AxiosRequestConfig 扩展一个开关：登录等请求跳过全局 Loading
declare module 'axios' {
  interface AxiosRequestConfig {
    skipLoading?: boolean
  }
}

// 全局请求计数（不是布尔！并发时布尔会被先完成的请求提前关掉）。
// 每个请求 ++，成功/失败各 --，401 重放会重新走一遍拦截器自成一对，故计数永远平衡。
export const pendingCount = ref(0)

const TOKEN_KEY = 'admin_token'
const REFRESH_KEY = 'admin_refresh_token'

// 给 config 加一个标记，防止同一请求刷新后再次 401 时无限重试
type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean }

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set(token: string, refreshToken?: string) {
    localStorage.setItem(TOKEN_KEY, token)
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken)
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// 内部实例：拦截器只做横切逻辑（token / 错误 / 401），不解包数据
const instance = axios.create({ baseURL: '/api', timeout: 10000 })

instance.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  if (!config.skipLoading) pendingCount.value++
  return config
})

// ---- 无感刷新三件套：刷新锁 + 等待队列 + 原请求重放 ----
// !!! 注意：解决的是access token过期，refresh token过期仍然会跳转登录
let isRefreshing = false
let waitQueue: Array<(token: string) => void> = []

async function refreshToken(): Promise<string> {
  const refresh = tokenStore.getRefresh()
  if (!refresh) throw new Error('no refresh token')
  // 用裸 axios 调刷新接口：不能再走当前拦截器的 401 逻辑，否则递归
  // 注意 url 不重复带 baseURL 前缀：axios 会拼接，写 '/api/auth/refresh' 会变成 /api/api/auth/refresh
  const { data } = await axios.post<ApiResult<{ token: string }>>(
    '/auth/refresh',
    { refreshToken: refresh },
    { baseURL: '/api' },
  )
  if (data.code !== 0) throw new Error('refresh failed')
  tokenStore.set(data.data.token)
  return data.data.token
}

function redirectToLogin() {
  tokenStore.clear()
  ElMessage.error('登录已过期，请重新登录')
  // 动态 import 避免与 router 形成循环依赖
  import('@/router').then(({ default: router }) => router.push('/login'))
}

instance.interceptors.response.use(
  (response) => {
    if (!response.config.skipLoading) pendingCount.value--
    const res = response.data as ApiResult<unknown>
    // 防御：MSW 没拦住时拿到的是 Vite 返回的 HTML（res.code 为 undefined），
    // 直接报"请求失败"无法定位。这里把 URL 和内容类型带出来，一眼看出请求穿透。
    if (!res || typeof res.code !== 'number') {
      const url = response.config.url || ''
      const contentType = String(response.headers?.['content-type'] || '')
      console.error(
        `[请求异常] ${url} 返回的不是约定 JSON，content-type=${contentType}`,
        res,
      )
      ElMessage.error(`请求异常：${url}（未返回 JSON）`)
      return Promise.reject(new Error(`响应格式异常: ${url}`))
    }
    if (res.code !== 0) {
      ElMessage.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message))
    }
    return response // 解包交给下面的封装层，这里保持类型不变
  },
  async (error: AxiosError<ApiResult<null>>) => {
    const original = error.config as RetryConfig | undefined
    if (!original?.skipLoading) pendingCount.value--
    const status = error.response?.status
    const isRefreshCall = original?.url?.includes('/auth/refresh')

    if (status === 401 && original && !isRefreshCall) {
      // isRefreshCall：如果这个 401 本身就是刷新 token 接口 `/auth/refresh` 报的 401 → 不处理，直接跳转登录（refreshToken 也失效了）
      // original._retry：标记这个请求**已经重放过一次**，防止无限循环；重放过还 401，直接登出
      // 没有 refreshToken → 直接去登录

      if (original._retry || !tokenStore.getRefresh()) {
        redirectToLogin()
        return Promise.reject(error)
      }
      original._retry = true

      if (isRefreshing) {
        // 并发场景：排队等刷新完成，拿到新 token 后重放自己
        return new Promise((resolve, reject) => {
          waitQueue.push((token: string) => {
            if (!token) return reject(error)
            original.headers.Authorization = `Bearer ${token}`
            resolve(instance(original))
          })
        })
      }

      isRefreshing = true
      try {
        const newToken = await refreshToken()
        waitQueue.forEach((cb) => cb(newToken))
        waitQueue = []
        original.headers.Authorization = `Bearer ${newToken}`
        return instance(original) // 重放当前失败的请求
      } catch {
        // 兜底
        // 刷新失败(原因是refreshToken失效)：清掉 token，跳转登录。排队的请求也都失败
        waitQueue.forEach((cb) => cb(''))
        waitQueue = []
        redirectToLogin()
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    const msg = error.response?.data?.message || error.message || '网络异常'
    ElMessage.error(msg)
    return Promise.reject(error)
  },
)

// 类型安全的封装层：拦截器拿到的是 { code, message, data }，这里把 data 解出来
// 这样 API 层拿到的是 Promise<T> 而不是 Promise<AxiosResponse<T>>
const request = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    instance.get<ApiResult<T>>(url, config).then((res) => res.data.data),
  post: <T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig) =>
    instance.post<ApiResult<T>>(url, data, config).then((res) => res.data.data),
  put: <T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig) =>
    instance.put<ApiResult<T>>(url, data, config).then((res) => res.data.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    instance.delete<ApiResult<T>>(url, config).then((res) => res.data.data),
}

export default request
