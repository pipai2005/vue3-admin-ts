// Mock 数据层：所有数据落在 localStorage，刷新页面不丢，CRUD 看起来才像真的
// 注意：这里是 mock，密码明文；真实项目后端必须哈希存储（bcrypt）
import type { UserItem, UserInfo } from '@/types/api'

const USERS_KEY = 'admin_db_users'

const rolePermissions: Record<UserItem['role'], string[]> = {
  admin: [
    'user:list',
    'user:add',
    'user:edit',
    'user:delete',
    'dashboard:view',
    'system:config',
  ],
  editor: ['user:list', 'user:add', 'user:edit', 'dashboard:view'],
  viewer: ['user:list', 'dashboard:view'],
}

// 登录账号（mock）
const accounts: Record<string, { password: string; role: UserItem['role'] }> = {
  admin: { password: '123456', role: 'admin' },
  editor: { password: '123456', role: 'editor' },
  viewer: { password: '123456', role: 'viewer' },
}

function seedUsers(): UserItem[] {
  const roles: UserItem['role'][] = ['admin', 'editor', 'viewer']
  return Array.from({ length: 23 }, (_, i) => ({
    id: i + 1,
    name:
      ['张伟', '李娜', '王强', '刘洋', '陈静', '赵磊', '孙丽', '周杰'][i % 8] +
      (i + 1),
    email: `user${i + 1}@example.com`,
    role: roles[i % 3],
    status: i % 5 === 0 ? 'disabled' : 'active',
    createdAt: new Date(2026, 0, (i % 28) + 1).toISOString().slice(0, 10),
  }))
}

export function getUsers(): UserItem[] {
  const raw = localStorage.getItem(USERS_KEY)
  if (!raw) {
    const seeded = seedUsers()
    localStorage.setItem(USERS_KEY, JSON.stringify(seeded))
    return seeded
  }
  return JSON.parse(raw) as UserItem[]
}

export function saveUsers(users: UserItem[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function verifyAccount(
  username: string,
  password: string,
): UserInfo | null {
  const acc = accounts[username]
  if (!acc || acc.password !== password) return null
  return {
    id: 1,
    name: username,
    role: acc.role,
    permissions: rolePermissions[acc.role],
  }
}

export function getUserInfoByToken(subject: string): UserInfo | null {
  if (!accounts[subject]) return null
  const role = accounts[subject].role
  return { id: 1, name: subject, role, permissions: rolePermissions[role] }
}

// ---- token 工具：payload 里带过期时间，用于模拟 401 与无感刷新 ----

interface TokenPayload {
  sub: string
  type: 'access' | 'refresh'
  exp: number
}

const TOKEN_SECRET_TAG = 'mock-token'

export function issueToken(
  subject: string,
  type: TokenPayload['type'],
): string {
  const payload: TokenPayload = {
    sub: subject,
    type,
    exp:
      Date.now() +
      (type === 'access' ? 2 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000),
  }
  return `${TOKEN_SECRET_TAG}.${btoa(JSON.stringify(payload))}`
}

export function verifyToken(
  token: string | null,
  expectType: TokenPayload['type'],
): TokenPayload | null {
  if (!token || !token.startsWith(TOKEN_SECRET_TAG + '.')) return null
  try {
    const payload = JSON.parse(
      atob(token.slice(TOKEN_SECRET_TAG.length + 1)),
    ) as TokenPayload
    if (payload.type !== expectType || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}
