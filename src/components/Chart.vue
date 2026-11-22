<script setup lang="ts">
// ECharts 通用封装：按需引入 + 自适应 + 主题重绘 + 卸载清理
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsCoreOption } from 'echarts/core'

// 只注册用到的图表和组件，避免整包引入（体积优化点）
echarts.use([
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  CanvasRenderer,
])

const props = defineProps<{
  option: EChartsCoreOption
  // 主题标识：业务色由父组件按主题生成写进 option；这里用 theme 作为强制重绘触发器
  theme?: string
}>()

const el = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null
let observer: ResizeObserver | null = null

function render() {
  // notMerge=true：主题切换时彻底替换旧配置，避免残留旧系列样式
  chart?.setOption(props.option, true)
}

onMounted(() => {
  if (!el.value) return
  chart = echarts.init(el.value, undefined, { renderer: 'canvas' })
  render()
  // 侧栏折叠 / 窗口缩放导致容器尺寸变化时，图表跟着自适应
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(el.value)
})

// option 或主题变化都重绘（deep 兜住 option 内部字段的响应）
watch(() => [props.option, props.theme], render, { deep: true })

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  chart?.dispose() // 必须销毁，否则路由切换后实例残留造成内存泄漏 + 重复 canvas
  chart = null
})
</script>

<template>
  <div ref="el" class="chart"></div>
</template>

<style scoped>
.chart {
  width: 100%;
  height: 300px;
}
</style>
