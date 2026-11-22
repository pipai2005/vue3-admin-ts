// API 层：业务组件只调这里，不直接碰 axios
import request from '@/utils/request'
import type {
  LoginPayload,
  LoginData,
  UserInfo,
  UserItem,
  PageData,
  DashboardStats,
} from '@/types/api'

export const authApi = {
  // 登录跳过全局 Loading：登录按钮自带 loading，且随后要跳转，遮罩会挡住交互
  login: (data: LoginPayload) =>
    request.post<LoginData>('/auth/login', data, { skipLoading: true }),
  getUserInfo: () => request.get<UserInfo>('/user/info'),
}

export const userApi = {
  list: (params: {
    page: number
    pageSize: number
    keyword?: string
    status?: string
  }) => request.get<PageData<UserItem>>('/users', { params }),
  // 导出全部：用一个足够大的 pageSize 拉全量（mock 端 slice 到末尾即全部）
  exportAll: (params: { keyword?: string; status?: string } = {}) =>
    request.get<PageData<UserItem>>('/users', {
      params: { page: 1, pageSize: 9999, ...params },
    }),
  create: (data: Omit<UserItem, 'id' | 'createdAt'>) =>
    request.post<UserItem>('/users', data),
  update: (id: number, data: Partial<UserItem>) =>
    request.put<UserItem>(`/users/${id}`, data),
  remove: (id: number) => request.delete<null>(`/users/${id}`),
}

export const dashboardApi = {
  stats: () => request.get<DashboardStats>('/dashboard/stats'),
}
