<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import {
  User,
  Lock,
  ArrowRight,
  Sunny,
  Moon,
  Connection,
  DataLine,
  CircleCheckFilled,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { useThemeStore } from '@/stores/theme'
import type { LoginPayload } from '@/types/api'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const themeStore = useThemeStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive<LoginPayload>({ username: 'admin', password: '123456' })
const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

// 演示账号快捷填充：点一下自动填入，方便面试官/用户快速体验不同角色
const demoAccounts = [
  {
    role: '超级管理员',
    username: 'admin',
    tag: '全部权限',
    type: 'primary' as const,
  },
  {
    role: '编辑',
    username: 'editor',
    tag: '编辑权限',
    type: 'warning' as const,
  },
  { role: '访客', username: 'viewer', tag: '只读权限', type: 'info' as const },
]

function fillAccount(username: string) {
  form.username = username
  form.password = '123456'
}

const year = computed(() => new Date().getFullYear())

async function handleLogin() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await userStore.login(form)
    ElMessage.success('登录成功，欢迎回来')
    // 重定向地址来自路由守卫携带的 redirect，防止登录后丢失原目标
    router.push((route.query.redirect as string) || '/')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <!-- 左侧品牌展示区 -->
    <section class="brand">
      <div class="brand-bg-decor" aria-hidden="true">
        <span class="orb orb-1"></span>
        <span class="orb orb-2"></span>
        <span class="grid-lines"></span>
      </div>

      <div class="brand-inner">
        <div class="brand-logo">
          <span class="logo-mark"
            ><el-icon><DataLine /></el-icon
          ></span>
          <span class="logo-text">Vue3 Admin</span>
        </div>

        <div class="brand-hero">
          <h1>更优雅的<br />企业级管理体验</h1>
          <p>
            基于 Vue 3 + TypeScript 现代化技术栈打造，<br />让复杂业务变得简单、高效、可靠。
          </p>
        </div>

        <ul class="feature-list">
          <li>
            <span class="feature-icon"
              ><el-icon><CircleCheckFilled /></el-icon
            ></span>
            <div>
              <strong>精细权限控制</strong
              ><small>动态路由 + 按钮级鉴权，安全到位</small>
            </div>
          </li>
          <li>
            <span class="feature-icon"
              ><el-icon><DataLine /></el-icon
            ></span>
            <div>
              <strong>数据可视化</strong
              ><small>ECharts 图表，让数据一目了然</small>
            </div>
          </li>
          <li>
            <span class="feature-icon"
              ><el-icon><Connection /></el-icon
            ></span>
            <div>
              <strong>无感刷新鉴权</strong
              ><small>Token 自动续期，体验流畅不中断</small>
            </div>
          </li>
        </ul>

        <p class="brand-footer">
          © {{ year }} Vue3 Admin · 专注每一位开发者的效率
        </p>
      </div>
    </section>

    <!-- 右侧登录表单区 -->
    <section class="form-side">
      <el-tooltip
        :content="themeStore.isDark() ? '切换到亮色' : '切换到暗色'"
        placement="bottom"
      >
        <button class="theme-fab" type="button" @click="themeStore.toggle()">
          <el-icon
            ><component :is="themeStore.isDark() ? Sunny : Moon"
          /></el-icon>
        </button>
      </el-tooltip>

      <div class="form-wrapper">
        <div class="form-heading">
          <h2>欢迎回来 👋</h2>
          <p>请输入你的账号信息，登录管理控制台</p>
        </div>

        <div class="login-box">
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            @keyup.enter="handleLogin"
          >
            <el-form-item prop="username">
              <el-input
                v-model="form.username"
                size="large"
                placeholder="请输入账号"
                clearable
              >
                <template #prefix
                  ><el-icon class="input-icon"><User /></el-icon
                ></template>
              </el-input>
            </el-form-item>
            <el-form-item prop="password">
              <el-input
                v-model="form.password"
                type="password"
                size="large"
                show-password
                placeholder="请输入密码"
              >
                <template #prefix
                  ><el-icon class="input-icon"><Lock /></el-icon
                ></template>
              </el-input>
            </el-form-item>
            <el-form-item>
              <el-button
                class="submit-btn"
                type="primary"
                size="large"
                :loading="loading"
                @click="handleLogin"
              >
                <span>登 录</span>
                <el-icon v-if="!loading" class="submit-arrow"
                  ><ArrowRight
                /></el-icon>
              </el-button>
            </el-form-item>
          </el-form>

          <div class="divider"><span>快速体验演示账号</span></div>

          <div class="demo-grid">
            <button
              v-for="acc in demoAccounts"
              :key="acc.username"
              type="button"
              class="demo-item"
              :class="{ active: form.username === acc.username }"
              @click="fillAccount(acc.username)"
            >
              <el-tag :type="acc.type" size="small" effect="light">{{
                acc.role
              }}</el-tag>
              <strong>{{ acc.username }}</strong>
              <small>{{ acc.tag }}</small>
            </button>
          </div>
        </div>

        <p class="form-tip">演示环境 · 所有账号密码均为 <code>123456</code></p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.login-page {
  display: flex;
  min-height: 100vh;
  background: var(--app-surface);
}

/* ---------------- 左侧品牌区 ---------------- */
.brand {
  position: relative;
  flex: 0 0 46%;
  max-width: 46%;
  min-height: 100vh;
  overflow: hidden;
  background: linear-gradient(150deg, #2f6059 0%, #5cb5a7 55%, #96dcd0 100%);
  color: #fff;
}

.brand-bg-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(2px);
  opacity: 0.5;
}

.orb-1 {
  width: 420px;
  height: 420px;
  top: -140px;
  right: -120px;
  background: radial-gradient(
    circle at 30% 30%,
    rgba(198, 240, 232, 0.5),
    rgba(92, 181, 167, 0) 70%
  );
}

.orb-2 {
  width: 340px;
  height: 340px;
  bottom: -120px;
  left: -80px;
  background: radial-gradient(
    circle at 50% 50%,
    rgba(150, 220, 208, 0.32),
    rgba(92, 181, 167, 0) 70%
  );
}

.grid-lines {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.6), transparent 80%);
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.6),
    transparent 80%
  );
}

.brand-inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 48px 56px;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-mark {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: linear-gradient(135deg, #8ad2c5, #5cb5a7);
  box-shadow: 0 8px 24px rgba(92, 181, 167, 0.3);
  font-size: 22px;
}

.logo-text {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.brand-hero {
  margin-top: auto;
  margin-bottom: 40px;
}

.brand-hero h1 {
  font-size: 44px;
  line-height: 1.25;
  font-weight: 700;
  letter-spacing: -1px;
  margin-bottom: 20px;
  text-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.brand-hero p {
  font-size: 15px;
  line-height: 1.9;
  color: rgba(255, 255, 255, 0.72);
}

.feature-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 22px;
  margin-bottom: 56px;
}

.feature-list li {
  display: flex;
  align-items: center;
  gap: 14px;
}

.feature-icon {
  display: grid;
  place-items: center;
  flex: 0 0 42px;
  height: 42px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 19px;
}

.feature-list strong {
  display: block;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 3px;
}

.feature-list small {
  display: block;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.brand-footer {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
}

/* ---------------- 右侧表单区 ---------------- */
.form-side {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background: var(--app-bg);
  transition: background 0.3s ease;
}

.theme-fab {
  position: absolute;
  top: 28px;
  right: 32px;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--app-border);
  border-radius: 50%;
  background: var(--app-surface);
  color: var(--app-text-secondary);
  font-size: 18px;
  cursor: pointer;
  box-shadow: var(--app-shadow-sm);
  transition:
    color 0.2s,
    transform 0.2s,
    box-shadow 0.2s;
}

.theme-fab:hover {
  color: var(--app-primary);
  transform: translateY(-2px);
  box-shadow: var(--app-shadow);
}

.form-wrapper {
  width: 100%;
  max-width: 400px;
}

.form-heading {
  margin-bottom: 30px;
}

.form-heading h2 {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.5px;
  color: var(--app-text);
  margin-bottom: 8px;
}

.form-heading p {
  font-size: 14px;
  color: var(--app-text-secondary);
}

.login-box {
  padding: 34px 32px 28px;
  background: var(--app-surface);
  border: 1px solid var(--app-border-light);
  border-radius: var(--app-radius-lg);
  box-shadow: var(--app-shadow);
  transition:
    background 0.3s ease,
    border-color 0.3s ease;
}

.login-box :deep(.el-form-item) {
  margin-bottom: 22px;
}

.login-box :deep(.el-input__wrapper) {
  padding: 4px 14px;
  border-radius: var(--app-radius-sm);
  box-shadow: 0 0 0 1px var(--app-border) inset;
  background: var(--app-surface-2);
  transition:
    box-shadow 0.2s,
    background 0.2s;
}

.login-box :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--app-primary-light) inset;
}

.login-box :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--app-primary) inset !important;
  background: var(--app-surface);
}

.input-icon {
  color: var(--app-text-placeholder);
  font-size: 17px;
  margin-right: 4px;
}

.submit-btn {
  width: 100%;
  height: 46px;
  border: none;
  border-radius: var(--app-radius-sm);
  background: var(--app-gradient);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 4px;
  box-shadow: 0 8px 20px rgba(92, 181, 167, 0.24);
  transition:
    transform 0.2s,
    box-shadow 0.2s,
    opacity 0.2s;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 26px rgba(92, 181, 167, 0.32);
}

.submit-btn:active {
  transform: translateY(0);
}

.submit-arrow {
  position: absolute;
  right: 20px;
  letter-spacing: 0;
}

.divider {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 26px 0 20px;
  color: var(--app-text-placeholder);
  font-size: 12px;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--app-border);
}

.demo-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.demo-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 4px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-surface-2);
  cursor: pointer;
  transition:
    border-color 0.2s,
    background 0.2s,
    transform 0.2s,
    box-shadow 0.2s;
}

.demo-item:hover {
  transform: translateY(-2px);
  border-color: var(--app-primary-light);
  box-shadow: var(--app-shadow-sm);
}

.demo-item.active {
  border-color: var(--app-primary);
  background: var(--app-gradient-soft);
  box-shadow: 0 0 0 1px var(--app-primary) inset;
}

.demo-item strong {
  font-size: 13px;
  color: var(--app-text);
}

.demo-item small {
  font-size: 11px;
  color: var(--app-text-placeholder);
}

.form-tip {
  text-align: center;
  margin-top: 22px;
  font-size: 12px;
  color: var(--app-text-placeholder);
}

.form-tip code {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--app-gradient-soft);
  color: var(--app-primary);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-weight: 600;
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 960px) {
  .brand {
    display: none;
  }
  .form-side {
    flex: 1;
    max-width: 100%;
  }
}

@media (max-width: 480px) {
  .form-heading h2 {
    font-size: 26px;
  }
  .login-box {
    padding: 28px 22px 24px;
  }
}
</style>
