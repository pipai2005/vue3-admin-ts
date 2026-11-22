<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="not-found">
    <div class="nf-illustration">
      <span class="nf-number">404</span>
      <span class="nf-ring ring-1"></span>
      <span class="nf-ring ring-2"></span>
    </div>
    <h2>页面走丢了</h2>
    <p>你访问的页面不存在，或者当前账号没有访问权限</p>
    <el-button type="primary" round @click="router.push('/')"
      >返回首页</el-button
    >
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: var(--app-bg);
  text-align: center;
}

.nf-illustration {
  position: relative;
  display: grid;
  place-items: center;
  width: 240px;
  height: 180px;
  margin-bottom: 8px;
}

.nf-number {
  position: relative;
  z-index: 1;
  font-size: 96px;
  font-weight: 800;
  letter-spacing: -4px;
  line-height: 1;
  background: var(--app-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.nf-ring {
  position: absolute;
  border-radius: 50%;
  border: 2px dashed var(--app-primary-light);
  opacity: 0.4;
}
.ring-1 {
  width: 220px;
  height: 140px;
  transform: rotate(-18deg);
}
.ring-2 {
  width: 180px;
  height: 180px;
  transform: rotate(24deg);
}

.not-found h2 {
  font-size: 24px;
  color: var(--app-text);
}

.not-found p {
  font-size: 14px;
  color: var(--app-text-secondary);
  margin-bottom: 8px;
}

.not-found :deep(.el-button) {
  height: 42px;
  padding: 0 28px;
  border: none;
  background: var(--app-gradient);
  box-shadow: 0 8px 20px rgba(92, 181, 167, 0.22);
  font-weight: 600;
}
</style>
