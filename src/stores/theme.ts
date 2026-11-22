// 主题 store：管理 light/dark，切换 <html> 的 class 驱动全站样式
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark'
const STORAGE_KEY = 'app-theme'

// 在 Pinia 之外读一次初始值：main.ts 首屏可在 store 创建前就同步应用，避免闪白
export function getStoredTheme(): ThemeMode {
  return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
}

// 应用主题到 DOM：Element Plus 的暗色变量 + 我们的自定义变量都挂在 html.dark 上
export function applyTheme(theme: ThemeMode) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>(getStoredTheme())
  const isDark = () => mode.value === 'dark'

  watch(mode, (val) => {
    applyTheme(val)
    localStorage.setItem(STORAGE_KEY, val)
  })

  function toggle() {
    mode.value = isDark() ? 'light' : 'dark'
  }

  return { mode, isDark, toggle }
})
