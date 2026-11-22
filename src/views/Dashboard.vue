<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { EChartsCoreOption } from 'echarts/core'
import {
  User,
  ShoppingCart,
  Money,
  TrendCharts,
  PieChart,
  DataLine,
} from '@element-plus/icons-vue'
import { dashboardApi } from '@/api'
import { useThemeStore } from '@/stores/theme'
import { useUserStore } from '@/stores/user'
import Chart from '@/components/Chart.vue'
import type { DashboardStats } from '@/types/api'

const stats = ref<DashboardStats | null>(null)
const loading = ref(true)
const themeStore = useThemeStore()
const userStore = useUserStore()

onMounted(async () => {
  try {
    stats.value = await dashboardApi.stats()
  } finally {
    loading.value = false
  }
})

// ECharts 画在 canvas 上，读不到 CSS 变量，配色必须由 JS 按主题算好喂进去。
// 依赖 themeStore.mode → 切主题时下面两个 computed 重算 → Chart 组件 watch 到 option 变化重绘。
const chartColors = computed(() => {
  const dark = themeStore.isDark()
  return {
    axis: dark ? '#71837e' : '#a3b3af',
    split: dark ? '#2c3a36' : '#edf3f1',
    text: dark ? '#dfe8e5' : '#3a4a46',
    legend: dark ? '#96a7a2' : '#71827d',
    primary: dark ? '#7fd3c4' : '#5cb5a7',
    palette: ['#5cb5a7', '#8ad2c5', '#7bbf9f', '#e8ac57'],
  }
})

const trendOption = computed<EChartsCoreOption>(() => {
  const c = chartColors.value
  return {
    color: [c.primary],
    tooltip: { trigger: 'axis' },
    grid: { left: 12, right: 16, top: 20, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: stats.value?.trend.map((t) => t.date) ?? [],
      axisLine: { lineStyle: { color: c.axis } },
      axisLabel: { color: c.axis },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: c.axis },
      splitLine: { lineStyle: { color: c.split } },
    },
    series: [
      {
        name: '访问量',
        type: 'line',
        smooth: true,
        areaStyle: { opacity: 0.15 },
        data: stats.value?.trend.map((t) => t.value) ?? [],
      },
    ],
  }
})

const categoryOption = computed<EChartsCoreOption>(() => {
  const c = chartColors.value
  return {
    color: c.palette,
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: c.legend } },
    series: [
      {
        name: '来源分布',
        type: 'pie',
        radius: ['40%', '65%'],
        label: { color: c.text },
        itemStyle: { borderColor: c.split, borderWidth: 2 },
        data: stats.value?.category ?? [],
      },
    ],
  }
})
</script>

<template>
  <div v-loading="loading" class="dashboard">
    <!-- 顶部欢迎条 -->
    <div class="welcome-bar">
      <div>
        <h2>工作台</h2>
        <p>早上好，{{ userStore.userInfo?.name }}。这是今天的系统概览 👇</p>
      </div>
      <el-tag type="primary" effect="light" round size="large">
        <el-icon><TrendCharts /></el-icon>
        数据实时更新
      </el-tag>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stat-row">
      <el-col :span="8">
        <div class="stat-card stat-teal">
          <div class="stat-icon">
            <el-icon><User /></el-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">用户总数</span>
            <el-statistic
              :value="stats?.users ?? 0"
              :value-style="{ fontSize: '28px', fontWeight: 700 }"
            />
            <span class="stat-foot">较上周 <b class="up">+12.5%</b></span>
          </div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card stat-cyan">
          <div class="stat-icon">
            <el-icon><ShoppingCart /></el-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">订单数</span>
            <el-statistic
              :value="stats?.orders ?? 0"
              :value-style="{ fontSize: '28px', fontWeight: 700 }"
            />
            <span class="stat-foot">较上周 <b class="up">+8.2%</b></span>
          </div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card stat-emerald">
          <div class="stat-icon">
            <el-icon><Money /></el-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">销售额（元）</span>
            <el-statistic
              :value="stats?.sales ?? 0"
              :value-style="{ fontSize: '28px', fontWeight: 700 }"
            />
            <span class="stat-foot">较上周 <b class="up">+23.1%</b></span>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 图表区 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :span="16">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-title">
              <span class="panel-icon teal"
                ><el-icon><DataLine /></el-icon
              ></span>
              <div>
                <strong>近 7 日趋势</strong><small>访问量变化概览</small>
              </div>
            </div>
          </template>
          <Chart :option="trendOption" :theme="themeStore.mode" />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-title">
              <span class="panel-icon cyan"
                ><el-icon><PieChart /></el-icon
              ></span>
              <div><strong>来源分布</strong><small>各渠道占比</small></div>
            </div>
          </template>
          <Chart :option="categoryOption" :theme="themeStore.mode" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.dashboard {
  padding: 4px;
}

/* 欢迎条 */
.welcome-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}
.welcome-bar h2 {
  font-size: 24px;
  font-weight: 700;
  color: var(--app-text);
  margin-bottom: 4px;
}
.welcome-bar p {
  font-size: 14px;
  color: var(--app-text-secondary);
}
.welcome-bar :deep(.el-tag) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}

/* 统计卡片 */
.stat-row {
  margin-bottom: 20px;
}
.stat-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 24px;
  min-height: 132px;
  background: var(--app-surface);
  border: 1px solid var(--app-border-light);
  border-radius: var(--app-radius);
  box-shadow: var(--app-shadow-sm);
  overflow: hidden;
  transition:
    transform 0.2s,
    box-shadow 0.2s;
}
.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--app-shadow);
}
.stat-card::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  transform: translate(30%, -30%);
  opacity: 0.5;
  pointer-events: none;
}
.stat-teal::after {
  background: radial-gradient(circle, rgba(92, 181, 167, 0.1), transparent 70%);
}
.stat-cyan::after {
  background: radial-gradient(
    circle,
    rgba(106, 178, 190, 0.1),
    transparent 70%
  );
}
.stat-emerald::after {
  background: radial-gradient(circle, rgba(75, 191, 152, 0.1), transparent 70%);
}

.stat-icon {
  display: grid;
  place-items: center;
  flex: 0 0 52px;
  height: 52px;
  border-radius: 14px;
  color: #fff;
  font-size: 24px;
}
.stat-teal .stat-icon {
  background: linear-gradient(135deg, #5cb5a7, #96dcd0);
  box-shadow: 0 8px 18px rgba(92, 181, 167, 0.24);
}
.stat-cyan .stat-icon {
  background: linear-gradient(135deg, #6ab2be, #a3dce2);
  box-shadow: 0 8px 18px rgba(106, 178, 190, 0.24);
}
.stat-emerald .stat-icon {
  background: linear-gradient(135deg, #4bbf98, #8fdcc0);
  box-shadow: 0 8px 18px rgba(75, 191, 152, 0.24);
}

.stat-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stat-label {
  font-size: 13px;
  color: var(--app-text-secondary);
}
.stat-foot {
  font-size: 12px;
  color: var(--app-text-placeholder);
  margin-top: 4px;
}
.stat-foot .up {
  color: var(--app-success);
  font-weight: 600;
}

/* 图表面板 */
.panel-card {
  border: 1px solid var(--app-border-light);
  border-radius: var(--app-radius);
  box-shadow: var(--app-shadow-sm);
}
.panel-card :deep(.el-card__header) {
  padding: 18px 20px;
  border-bottom: 1px solid var(--app-border-light);
}
.panel-title {
  display: flex;
  align-items: center;
  gap: 12px;
}
.panel-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  font-size: 18px;
}
.panel-icon.teal {
  background: var(--app-gradient-soft);
  color: var(--app-primary);
}
.panel-icon.cyan {
  background: linear-gradient(135deg, #f0fbfc, #dff4f6);
  color: #5a9fab;
}
.panel-title strong {
  display: block;
  font-size: 15px;
  color: var(--app-text);
}
.panel-title small {
  display: block;
  font-size: 12px;
  color: var(--app-text-placeholder);
  margin-top: 2px;
}
</style>
