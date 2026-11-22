// 按钮级权限指令：无权限直接从 DOM 移除元素，比 v-if 更彻底
import { watchEffect, type Directive } from 'vue'
import { useUserStore } from '@/stores/user'

export const permission: Directive<HTMLElement, string | string[]> = {
  mounted(el, binding) {
    const store = useUserStore()
    // 用 watchEffect 而非一次性判断：权限数据异步回来后也能正确响应
    watchEffect(() => {
      const codes = Array.isArray(binding.value)
        ? binding.value
        : [binding.value]
      const allowed = codes.some((c) => store.permissions.includes(c))
      if (!allowed) el.remove()
    })
  },
}

// 让 vue-tsc 认识 v-permission
declare module 'vue' {
  export interface GlobalDirectives {
    vPermission: typeof permission
  }
}
