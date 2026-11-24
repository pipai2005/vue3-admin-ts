// 按钮级权限指令（自定义指令的深入用法展示）
//
// ⚠️ 生产环境更推荐用 v-if + permissionsLoaded 标志，原因：
// el.remove() 不可逆——若 mounted 时权限异步数据未到位，元素会被永久删除，
// 即便之后权限到达、watchEffect 重新判定为有权限，也无法把元素插回 DOM。
// 本项目 UserManage.vue 已改用 v-if 方案（见方案 A）；本文件保留作为
// "指令 + watchEffect 响应异步数据" 的写法示例，并演示 module augmentation。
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
