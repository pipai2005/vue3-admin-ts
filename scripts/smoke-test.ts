/**
 * Mock 后端冒烟测试：用 MSW 的 node 端 server 跑真实 HTTP 请求，验证接口全链路。
 * 运行：pnpm test:api
 * 这个脚本本身就是简历上「接口层测试」的素材。
 */
import { setupServer } from 'msw/node'
import { handlers } from '../src/mock/handlers'
import { issueToken } from '../src/mock/db'

// Node 环境没有 localStorage，补一个最小实现供 db.ts 使用
class MemoryStorage {
  private data = new Map<string, string>()
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.data.set(k, String(v))
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
  clear() {
    this.data.clear()
  }
}
Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  writable: true,
})

const server = setupServer(...handlers)
const BASE = 'http://localhost/api'
let passed = 0
let failed = 0

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    passed++
    console.log(`  PASS  ${name}`)
  } else {
    failed++
    console.log(`  FAIL  ${name} ${detail}`)
  }
}

async function req(path: string, options: RequestInit = {}) {
  const res = await fetch(BASE + path, options)
  const json = await res.json()
  return { status: res.status, ...json }
}

const jsonHeaders = { 'Content-Type': 'application/json' }
const auth = (token: string) => ({
  ...jsonHeaders,
  Authorization: `Bearer ${token}`,
})

server.listen({ onUnhandledRequest: 'error' })

console.log('\n=== M1 接口冒烟测试 ===')

// 1. 登录成功
const login = await req('/auth/login', {
  method: 'POST',
  headers: jsonHeaders,
  body: JSON.stringify({ username: 'admin', password: '123456' }),
})
check(
  '登录成功返回 token',
  login.code === 0 && !!login.data.token,
  JSON.stringify(login),
)
const token: string = login.data.token
const refreshToken: string = login.data.refreshToken

// 2. 密码错误
const badLogin = await req('/auth/login', {
  method: 'POST',
  headers: jsonHeaders,
  body: JSON.stringify({ username: 'admin', password: 'wrong' }),
})
check('错误密码被拒绝', badLogin.code !== 0 && badLogin.status === 400)

// 3. 无 token 访问受保护接口 → 401
const noAuth = await req('/user/info')
check('无 token 返回 401', noAuth.status === 401, JSON.stringify(noAuth))

// 4. 带 token 拿到用户信息与权限码
const info = await req('/user/info', { headers: auth(token) })
check('token 有效返回用户信息', info.code === 0 && info.data.role === 'admin')
check(
  '权限码正确下发',
  Array.isArray(info.data.permissions) &&
    info.data.permissions.includes('user:delete'),
)

// 5. 过期 token → 401
const expired = issueToken('admin', 'access').slice(0, -5) + 'xxxxx'
const badToken = await req('/user/info', { headers: auth(expired) })
check('伪造/过期 token 返回 401', badToken.status === 401)

// 6. 刷新 token 换新的 access token
const refreshed = await req('/auth/refresh', {
  method: 'POST',
  headers: jsonHeaders,
  body: JSON.stringify({ refreshToken }),
})
check('refreshToken 换新 token', refreshed.code === 0 && !!refreshed.data.token)

// 7. 列表分页 + 搜索
const list = await req('/users?page=1&pageSize=5', { headers: auth(token) })
check('列表分页每页 5 条', list.code === 0 && list.data.list.length === 5)
check('返回 total 总数', list.data.total === 23, `total=${list.data.total}`)
const search = await req('/users?keyword=张', { headers: auth(token) })
check(
  '关键词搜索生效',
  search.data.list.every((u: { name: string }) => u.name.includes('张')),
)

// 8. 新增 → 编辑 → 删除
const created = await req('/users', {
  method: 'POST',
  headers: auth(token),
  body: JSON.stringify({
    name: '测试用户',
    email: 'test@example.com',
    role: 'viewer',
    status: 'active',
  }),
})
check('新增用户', created.code === 0 && created.data.id > 23)
const newId = created.data.id
const updated = await req(`/users/${newId}`, {
  method: 'PUT',
  headers: auth(token),
  body: JSON.stringify({ name: '已改名' }),
})
check('编辑用户', updated.data.name === '已改名')
const removed = await req(`/users/${newId}`, {
  method: 'DELETE',
  headers: auth(token),
})
check('删除用户', removed.code === 0)

// 9. 看板数据
const stats = await req('/dashboard/stats', { headers: auth(token) })
check('看板数据返回', stats.code === 0 && stats.data.trend.length === 7)

server.close()
console.log(`\n结果：${passed} passed, ${failed} failed\n`)
if (failed > 0) process.exit(1)
