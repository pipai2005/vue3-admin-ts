<script setup lang="ts">
// 系统设置页：只有 admin 角色能看到（权限码 system:config）
import { Setting } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
</script>

<template>
  <el-card shadow="never" class="config-card">
    <template #header>
      <div class="title-wrap">
        <span class="title-icon"
          ><el-icon><Setting /></el-icon
        ></span>
        <div>
          <strong>系统设置</strong>
          <small>仅管理员可见的高级配置</small>
        </div>
      </div>
    </template>
    <el-alert type="success" :closable="false" show-icon>
      <template #title
        >权限校验通过 · 你的权限码中包含 <code>system:config</code></template
      >
    </el-alert>
    <el-descriptions :column="1" border class="desc">
      <el-descriptions-item label="当前用户">{{
        userStore.userInfo?.name
      }}</el-descriptions-item>
      <el-descriptions-item label="角色">{{
        userStore.userInfo?.role
      }}</el-descriptions-item>
      <el-descriptions-item label="访问权限"
        >系统配置（system:config）</el-descriptions-item
      >
    </el-descriptions>
    <p class="tip">
      💡 用 viewer / editor 账号重新登录，这个页面会从菜单和路由里一起消失。
    </p>
  </el-card>
</template>

<style scoped>
.config-card {
  border: 1px solid var(--app-border-light);
  border-radius: var(--app-radius);
  box-shadow: var(--app-shadow-sm);
}
.config-card :deep(.el-card__header) {
  padding: 18px 20px;
  border-bottom: 1px solid var(--app-border-light);
}
.title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.title-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--app-gradient-soft);
  color: var(--app-primary);
  font-size: 18px;
}
.title-wrap strong {
  display: block;
  font-size: 15px;
  color: var(--app-text);
}
.title-wrap small {
  display: block;
  font-size: 12px;
  color: var(--app-text-placeholder);
  margin-top: 2px;
}
.desc {
  margin-top: 20px;
}
.desc :deep(.el-descriptions__label) {
  background: var(--app-surface-2);
  color: var(--app-text-secondary);
  font-weight: 600;
}
code {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--app-gradient-soft);
  color: var(--app-primary);
  font-family: 'SFMono-Regular', Consolas, monospace;
}
.tip {
  color: var(--app-text-secondary);
  font-size: 13px;
  margin-top: 20px;
}
</style>
