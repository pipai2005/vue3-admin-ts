<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Odometer,
  User,
  Setting,
  Fold,
  Expand,
  SwitchButton,
  Sunny,
  Moon,
  DataLine,
  Location,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { useThemeStore } from '@/stores/theme'
import { asyncRoutes, filterRoutes } from '@/router/routes'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const themeStore = useThemeStore()
const collapsed = ref(false)

const iconMap: Record<string, typeof Odometer> = { Odometer, User, Setting }

// el-menu 的 background-color/text-color 是 prop，收具体色值而非 CSS 变量。
// 依赖 themeStore.mode → 切主题时重算，菜单配色跟随（不能读 getComputedStyle，那不在响应式系统里）。
const sidebarBg = computed(() => (themeStore.isDark() ? '#142c28' : '#2f6059'))
const sidebarText = computed(() => '#c2e4dc')

// 菜单由「过滤后的动态路由」生成：路由和菜单共用同一份权限判定，不会错位
const menuRoutes = computed(() => {
  const [layout] = filterRoutes(asyncRoutes, userStore.permissions)
  return layout?.children?.filter((r) => !r.meta?.hidden) ?? []
})

// 用户名首字母做头像兜底
const avatarText = computed(
  () => userStore.userInfo?.name?.charAt(0).toUpperCase() || 'U',
)

async function logout() {
  await userStore.logout() // 内部会移除动态路由，防止换账号残留旧菜单
  router.push('/login')
}
</script>

<template>
  <el-container class="layout">
    <el-aside :width="collapsed ? '72px' : '230px'" class="aside">
      <!-- 品牌头 -->
      <div class="brand-header" :class="{ collapsed }">
        <span class="brand-mark"
          ><el-icon><DataLine /></el-icon
        ></span>
        <span v-if="!collapsed" class="brand-name">Vue3 Admin</span>
      </div>

      <el-menu
        :default-active="route.path"
        :collapse="collapsed"
        :collapse-transition="false"
        router
        :background-color="sidebarBg"
        :text-color="sidebarText"
        active-text-color="#ffffff"
        class="side-menu"
      >
        <el-menu-item
          v-for="item in menuRoutes"
          :key="String(item.name)"
          :index="`/${item.path}`"
        >
          <el-icon v-if="item.meta?.icon"
            ><component :is="iconMap[item.meta.icon]"
          /></el-icon>
          <template #title>{{ item.meta?.title }}</template>
        </el-menu-item>
      </el-menu>

      <div class="collapse-btn" @click="collapsed = !collapsed">
        <el-icon><component :is="collapsed ? Expand : Fold" /></el-icon>
        <span v-if="!collapsed">收起菜单</span>
      </div>
    </el-aside>

    <el-container class="content-wrap">
      <el-header class="header">
        <div class="breadcrumb">
          <el-icon><Location /></el-icon>
          <span class="crumb-label">当前位置</span>
          <span class="crumb-sep">/</span>
          <span class="crumb-current">{{ route.meta.title || '-' }}</span>
        </div>

        <div class="user-info">
          <el-tooltip
            :content="themeStore.isDark() ? '切换到亮色' : '切换到暗色'"
            placement="bottom"
          >
            <button class="icon-btn" type="button" @click="themeStore.toggle()">
              <el-icon
                ><component :is="themeStore.isDark() ? Sunny : Moon"
              /></el-icon>
            </button>
          </el-tooltip>

          <span class="divider-v"></span>

          <div class="header-user-card">
            <span class="avatar">{{ avatarText }}</span>
            <div class="user-meta">
              <strong>{{ userStore.userInfo?.name }}</strong>
              <el-tag size="small" effect="light" type="primary">{{
                userStore.userInfo?.role
              }}</el-tag>
            </div>
          </div>

          <el-tooltip content="退出登录" placement="bottom">
            <button class="icon-btn logout-btn" type="button" @click="logout">
              <el-icon><SwitchButton /></el-icon>
            </button>
          </el-tooltip>
        </div>
      </el-header>

      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout {
  height: 100vh;
}

/* ---------- 侧栏 ---------- */
.aside {
  display: flex;
  flex-direction: column;
  background: var(--app-sidebar-bg);
  border-right: 1px solid rgba(255, 255, 255, 0.04);
  transition:
    width 0.25s ease,
    background 0.3s ease;
}

.brand-header {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 68px;
  padding: 0 20px;
  overflow: hidden;
  white-space: nowrap;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.brand-header.collapsed {
  padding: 0 15px;
}

.brand-mark {
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #8ad2c5, #5cb5a7);
  color: #fff;
  font-size: 20px;
  box-shadow: 0 6px 16px rgba(92, 181, 167, 0.32);
}

.brand-name {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.5px;
}

.side-menu {
  flex: 1;
  border-right: none;
  padding: 12px 8px;
}

.side-menu :deep(.el-menu-item) {
  height: 46px;
  line-height: 46px;
  margin-bottom: 6px;
  border-radius: var(--app-radius-sm);
  font-weight: 500;
  transition: background 0.2s;
}

.side-menu :deep(.el-menu-item.is-active) {
  background: linear-gradient(135deg, #5cb5a7, #3e9385) !important;
  box-shadow: 0 6px 16px rgba(92, 181, 167, 0.3);
}

.side-menu :deep(.el-menu-item .el-icon) {
  font-size: 18px;
}

.collapse-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 50px;
  color: var(--app-sidebar-text);
  font-size: 13px;
  cursor: pointer;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  transition:
    color 0.2s,
    background 0.2s;
}

.collapse-btn:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.05);
}

/* ---------- 主内容 ---------- */
.content-wrap {
  min-width: 0;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 68px;
  padding: 0 28px;
  background: var(--app-surface);
  border-bottom: 1px solid var(--app-border);
  transition:
    background 0.3s ease,
    border-color 0.3s ease;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.breadcrumb > .el-icon {
  color: var(--app-primary);
  font-size: 17px;
}

.crumb-label,
.crumb-sep {
  color: var(--app-text-placeholder);
}

.crumb-current {
  color: var(--app-text);
  font-weight: 600;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface-2);
  color: var(--app-text-secondary);
  font-size: 17px;
  cursor: pointer;
  transition:
    color 0.2s,
    border-color 0.2s,
    background 0.2s,
    transform 0.2s;
}

.icon-btn:hover {
  color: var(--app-primary);
  border-color: var(--app-primary-light);
  transform: translateY(-1px);
}

.logout-btn:hover {
  color: var(--app-danger);
  border-color: var(--app-danger);
}

.divider-v {
  width: 1px;
  height: 22px;
  background: var(--app-border);
}

.header-user-card {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--app-gradient);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  box-shadow: 0 4px 12px rgba(92, 181, 167, 0.26);
}

.user-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  line-height: 1.2;
}

.user-meta strong {
  font-size: 13px;
  color: var(--app-text);
}

.main {
  padding: 24px;
  background: var(--app-bg);
  overflow-y: auto;
  transition: background 0.3s ease;
}
</style>
