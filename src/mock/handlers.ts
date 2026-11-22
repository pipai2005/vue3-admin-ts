// MSW handlers：模拟真实后端路由。业务代码照常发 axios 请求，网络层被这里拦截
import { http, HttpResponse, delay } from 'msw'
import type {
  ApiResult,
  UserItem,
  LoginPayload,
  LoginData,
  PageData,
  DashboardStats,
} from '@/types/api'
import {
  getUsers,
  saveUsers,
  verifyAccount,
  getUserInfoByToken,
  issueToken,
  verifyToken,
} from './db'

const ok = <T>(data: T, message = 'success'): ApiResult<T> => ({
  code: 0,
  message,
  data,
})
const fail = (message: string, code = 1): ApiResult<null> => ({
  code,
  message,
  data: null,
})

// 从请求头取 access token 并校验；失效返回 null，由各 handler 决定返回 401
function auth(request: Request): ReturnType<typeof getUserInfoByToken> {
  const header = request.headers.get('Authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  const payload = verifyToken(token, 'access')
  if (!payload) return null
  return getUserInfoByToken(payload.sub)
}

const UNAUTHORIZED = () =>
  HttpResponse.json(fail('登录已过期', 401), { status: 401 })

export const handlers = [
  // 1. 登录
  http.post('*/api/auth/login', async ({ request }) => {
    await delay(300)
    const { username, password } = (await request.json()) as LoginPayload
    const user = verifyAccount(username, password)
    if (!user) return HttpResponse.json(fail('账号或密码错误'), { status: 400 })
    const data: LoginData = {
      token: issueToken(username, 'access'),
      refreshToken: issueToken(username, 'refresh'),
    }
    return HttpResponse.json(ok(data))
  }),

  // 2. 刷新 token（无感刷新的关键：只认 refreshToken，不认过期的 accessToken）
  http.post('*/api/auth/refresh', async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { refreshToken: string }
    const payload = verifyToken(body.refreshToken, 'refresh')
    if (!payload)
      return HttpResponse.json(fail('refreshToken 无效', 401), { status: 401 })
    return HttpResponse.json(ok({ token: issueToken(payload.sub, 'access') }))
  }),

  // 3. 当前用户信息（用于权限与动态路由）
  http.get('*/api/user/info', async ({ request }) => {
    const user = auth(request)
    if (!user) return UNAUTHORIZED()
    return HttpResponse.json(ok(user))
  }),

  // 4. 用户列表（分页 + 搜索 + 状态筛选）
  http.get('*/api/users', async ({ request }) => {
    if (!auth(request)) return UNAUTHORIZED()
    await delay(200)
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') || 1)
    const pageSize = Number(url.searchParams.get('pageSize') || 10)
    const keyword = url.searchParams.get('keyword') || ''
    const status = url.searchParams.get('status') || ''
    let list = getUsers()
    if (keyword) {
      const kw = keyword.toLowerCase()
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(kw) ||
          u.email.toLowerCase().includes(kw),
      )
    }
    if (status) list = list.filter((u) => u.status === status)
    const total = list.length
    const paged = list.slice((page - 1) * pageSize, page * pageSize)
    const data: PageData<UserItem> = { list: paged, total }
    return HttpResponse.json(ok(data))
  }),

  // 5. 新增用户
  http.post('*/api/users', async ({ request }) => {
    if (!auth(request)) return UNAUTHORIZED()
    const body = (await request.json()) as Omit<UserItem, 'id' | 'createdAt'>
    const users = getUsers()
    const item: UserItem = {
      ...body,
      id: Math.max(0, ...users.map((u) => u.id)) + 1,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    saveUsers([item, ...users])
    return HttpResponse.json(ok(item))
  }),

  // 6. 编辑 / 删除用户（同一个路径，method 区分）
  http.put('*/api/users/:id', async ({ request, params }) => {
    if (!auth(request)) return UNAUTHORIZED()
    const body = (await request.json()) as Partial<UserItem>
    const users = getUsers()
    const id = Number(params.id)
    const index = users.findIndex((u) => u.id === id)
    if (index === -1)
      return HttpResponse.json(fail('用户不存在'), { status: 404 })
    users[index] = { ...users[index], ...body, id }
    saveUsers(users)
    return HttpResponse.json(ok(users[index]))
  }),

  http.delete('*/api/users/:id', async ({ request, params }) => {
    if (!auth(request)) return UNAUTHORIZED()
    const users = getUsers()
    const id = Number(params.id)
    saveUsers(users.filter((u) => u.id !== id))
    return HttpResponse.json(ok(null))
  }),

  // 7. 看板数据
  http.get('*/api/dashboard/stats', async ({ request }) => {
    if (!auth(request)) return UNAUTHORIZED()
    await delay(200)
    const users = getUsers()
    const data: DashboardStats = {
      users: users.length,
      orders: 1286,
      sales: 98560,
      trend: Array.from({ length: 7 }, (_, i) => ({
        date: `11-${String(13 + i).padStart(2, '0')}`,
        value: Math.floor(Math.random() * 800) + 200,
      })),
      category: [
        { name: '直接访问', value: 335 },
        { name: '搜索引擎', value: 310 },
        { name: '社交媒体', value: 234 },
        { name: '其他', value: 147 },
      ],
    }
    return HttpResponse.json(ok(data))
  }),
]
