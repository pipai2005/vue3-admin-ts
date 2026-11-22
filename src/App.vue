<script setup lang="ts">
// 全局请求 Loading：watch 请求计数器，0→n 开遮罩，归零关闭。
// 用计数器而非布尔，是因为并发请求时不能用单个布尔判断"是否还在加载"。
import { watch, onBeforeUnmount } from 'vue'
import { ElConfigProvider, ElLoading } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { pendingCount } from '@/utils/request'

let instance: ReturnType<typeof ElLoading.service> | null = null

watch(pendingCount, (count) => {
  if (count > 0 && !instance) {
    instance = ElLoading.service({
      fullscreen: true,
      lock: true,
      text: '加载中…',
      background: 'rgba(0,0,0,0.3)',
    })
  } else if (count === 0 && instance) {
    instance.close()
    instance = null
  }
})

onBeforeUnmount(() => {
  instance?.close()
  instance = null
})
</script>

<template>
  <!-- 按需引入方案下，用 ConfigProvider 提供中文 locale，替代 main.ts 的全量 app.use(ElementPlus) -->
  <el-config-provider :locale="zhCn">
    <router-view />
  </el-config-provider>
</template>
