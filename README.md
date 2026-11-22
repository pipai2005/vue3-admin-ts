# Vue3 Admin · 企业级中后台管理系统

> 一个基于 Vue 3 + TypeScript + Vite 构建的后台管理模板，覆盖现代前端工程完整链路：类型安全、权限控制、鉴权刷新、数据可视化、接口 Mock、构建优化。
> 无需真实后端即可完整运行，开箱演示。

## 技术栈

| 分类 | 技术 |
|---|---|
| 框架 | Vue 3.5（Composition API + `<script setup>`） |
| 语言 | TypeScript 6 |
| 构建 | Vite 8（底层 Rolldown） |
| 路由 | Vue Router 5 |
| 状态管理 | Pinia 4 |
| UI 组件 | Element Plus 2（按需自动引入） |
| 图表 | ECharts 6（按需引入） |
| HTTP | Axios（拦截器封装） |
| Mock | MSW 3（Service Worker 拦截） |
| 表格导出 | SheetJS（xlsx，动态导入） |
| 包管理 | pnpm |

## 在线演示

**[点击在线预览](https://vue3-admin-ts.app.workbuddy.host/?sharecode=5NKZE2IOAC)**

> 线上与本地一致，所有数据由浏览器端 MSW 拦截生成，无需后端。
> 演示账号：`admin` / `editor` / `viewer`，密码统一为 `058871`。

## 本地运行

```bash
# 安装依赖（需 Node.js 20.19+）
pnpm install

# 启动开发服务器
pnpm dev

# 类型检查 + 生产构建
pnpm build

# 本地预览生产产物
pnpm preview

# 接口冒烟测试（14 项断言，Node 环境跑 Mock handlers）
pnpm test:api
```

## 演示账号

登录页提供**一键填充**，也可手动输入。三个角色权限不同，用于验证动态路由与按钮级鉴权：

| 账号 | 密码 | 角色 | 可见菜单 |
|---|---|---|---|
| `admin` | `123456` | 超级管理员 | 工作台 / 用户管理 / 系统设置 |
| `editor` | `123456` | 编辑 | 工作台 / 用户管理 |
| `viewer` | `123456` | 访客 | 工作台 / 用户管理（无增删改按钮） |

## 核心功能

- **登录鉴权**：Access Token（2 分钟）+ Refresh Token（7 天）双凭证
- **无感刷新**：401 自动刷新并重放原请求；刷新锁 + 等待队列合并并发，重放标记 `_retry` 防死循环
- **动态路由**：后端返回权限码 → 本地过滤路由表 → `addRoute` 运行时注入；刷新重注入、退出 `removeRoute` 清理
- **按钮级权限**：`v-permission` 自定义指令，无权限直接从 DOM 移除
- **数据看板**：ECharts 折线图 + 环形饼图，配色随明暗主题切换
- **暗黑主题**：CSS 变量 + `html.dark` 一处开关全站生效，localStorage 持久化，首屏同步应用防闪白
- **用户管理**：分页 / 搜索 / 增删改 / Excel 导出（当前页 / 全部）
- **全局 Loading**：基于请求计数器的全屏遮罩，正确处理并发与 401 重放场景

## 项目亮点（面试可讲）

### 1. 无感刷新的并发控制
响应拦截器捕获 401 后并非各自刷新，而是用 `isRefreshing` 刷新锁 + `waitQueue` 等待队列，把同一时刻多个接口收到的 401 合并为**一次**刷新请求，拿到新 token 后统一重放。刷新请求刻意使用**裸 axios** 绕开自身拦截器，避免 refresh token 失效时的递归死循环。

### 2. 动态路由的双入口设计
首屏由 `main.ts` 在挂载前注入路由（解决首次导航匹配不到根路由的问题）；登录是运行时事件，由 `login()` 重置加载标志后交给守卫兜底注入。两个入口互补，覆盖"刷新已有 token"和"运行时登录"两种场景。

### 3. 构建体积治理
- ECharts / xlsx 改为路由级 + 函数级动态导入，从首屏彻底剥离
- 发现并修复"全量 `app.use(ElementPlus)` 与按需引入并存"导致主包 754KB 的问题，改用 `ElConfigProvider` 后主包降至 **12KB**
- Vite 8 使用 Rolldown，`manualChunks` 配置走 `build.rolldownOptions.output`

### 4. 类型安全
- 统一封装 `ApiResult<T>` / `PageData<T>` 泛型，响应拦截器与业务层类型贯通
- `RouteMeta` 模块扩展，路由权限元数据有类型约束
- 全局组件与自动导入声明文件（`components.d.ts` / `auto-imports.d.ts`）

## 目录结构

```
src/
├── api/          # 接口封装
├── components/   # 通用组件（Chart 图表封装）
├── directive/    # 自定义指令（v-permission）
├── layout/       # 整体布局（侧栏 + header）
├── mock/         # MSW handlers + 内存数据库
├── router/       # 路由表拆分 + 权限守卫
├── stores/       # Pinia（user / theme）
├── styles/       # 全局设计系统（CSS 变量）
├── types/        # 类型声明与模块扩展
├── utils/        # request 请求层 / export 导出
└── views/        # 页面（Login / Dashboard / system / NotFound）
```

## 提交规范

采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：

```
feat:     新功能
fix:      修复 bug
refactor: 重构
style:    样式调整
perf:     性能优化
docs:     文档
chore:    构建/工具配置
```

示例：`feat: 实现动态路由权限控制`
