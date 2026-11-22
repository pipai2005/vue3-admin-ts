// 全局 API 类型：所有接口的响应统一包一层，前端请求层直接取 data
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

export interface UserItem {
  id: number
  name: string
  email: string
  role: 'admin' | 'editor' | 'viewer'
  status: 'active' | 'disabled'
  createdAt: string
}

export interface PageData<T> {
  list: T[]
  total: number
}

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginData {
  token: string
  refreshToken: string
}

export interface UserInfo {
  id: number
  name: string
  role: UserItem['role']
  permissions: string[]
}

export interface DashboardStats {
  users: number
  orders: number
  sales: number
  trend: { date: string; value: number }[]
  category: { name: string; value: number }[]
}
