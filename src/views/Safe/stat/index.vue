<template>
  <div class="ss-page">
    <el-card shadow="never" class="page-card">
      <div class="ss-stat">
        <div class="ss-head">
          <div class="ss-head__text">
            <h2 class="ss-title">统计分析</h2>
            <p class="ss-desc">隐患趋势 · 风险分布 · 区域与类型统计</p>
          </div>
          <el-button type="primary" class="ss-refresh-btn" :loading="loading" @click="load">
            刷新
          </el-button>
        </div>

        <div class="ss-grid">
          <div class="ss-panel">
            <div class="ss-section__title">隐患趋势（近7天）</div>
            <div class="ss-chart-wrap">
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--tl"></div>
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--br"></div>
              <div ref="dangerChartRef" class="ss-chart"></div>
            </div>
          </div>

          <div class="ss-panel">
            <div class="ss-section__title">风险等级分布</div>
            <div class="ss-chart-wrap">
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--tl"></div>
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--br"></div>
              <div ref="riskChartRef" class="ss-chart"></div>
            </div>
          </div>

          <div class="ss-panel">
            <div class="ss-section__title">各区域隐患数量</div>
            <div class="ss-chart-wrap">
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--tl"></div>
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--br"></div>
              <div ref="areaChartRef" class="ss-chart"></div>
            </div>
          </div>

          <div class="ss-panel">
            <div class="ss-section__title">隐患类型分布</div>
            <div class="ss-chart-wrap">
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--tl"></div>
              <div class="ss-chart-wrap__accent ss-chart-wrap__accent--br"></div>
              <div ref="typeChartRef" class="ss-chart"></div>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts'
import {
  safeStatRiskDistribution,
  safeStatDangerByArea,
  safeStatDangerByType,
  safeDashboardTrend
} from '@/api/safeHealth'

const loading = ref(false)
const dangerChartRef = ref()
const riskChartRef = ref()
const areaChartRef = ref()
const typeChartRef = ref()
const charts = []

const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }
const PIE_COLORS = ['#1890ff', '#52c41a', '#faad14', '#ff7875', '#722ed1', '#13c2c2']

function buildAreaGradient(colorRgb) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${colorRgb}, 0.28)` },
    { offset: 1, color: `rgba(${colorRgb}, 0.02)` }
  ])
}

function baseAxisTooltip() {
  return {
    trigger: 'axis',
    backgroundColor: 'rgba(8, 32, 58, 0.92)',
    borderColor: 'rgba(0, 201, 208, 0.55)',
    borderWidth: 1,
    padding: [10, 14],
    textStyle: { color: '#e8f4ff', fontSize: 12 },
    axisPointer: {
      type: 'shadow',
      shadowStyle: { color: 'rgba(24, 144, 255, 0.08)' }
    },
    confine: true
  }
}

function baseItemTooltip() {
  return {
    trigger: 'item',
    backgroundColor: 'rgba(8, 32, 58, 0.92)',
    borderColor: 'rgba(0, 201, 208, 0.55)',
    borderWidth: 1,
    padding: [10, 14],
    textStyle: { color: '#e8f4ff', fontSize: 12 },
    confine: true
  }
}

function baseGrid() {
  return { left: 48, right: 24, top: 36, bottom: 32 }
}

function baseCategoryAxis(data) {
  return {
    type: 'category',
    data,
    axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
    axisTick: { show: false },
    axisLabel: axisLabelStyle
  }
}

function baseValueAxis() {
  return {
    type: 'value',
    minInterval: 1,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: axisLabelStyle,
    splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
  }
}

const getChart = (el) => {
  if (!el) return null
  const existing = charts.find((item) => item.el === el)
  if (existing) return existing.instance
  const instance = echarts.init(el)
  charts.push({ el, instance })
  return instance
}

const renderDangerChart = (data) => {
  const chart = getChart(dangerChartRef.value)
  if (!chart) return
  const dates = data?.dates || []
  chart.setOption(
    {
      backgroundColor: 'transparent',
      color: ['#1890ff'],
      tooltip: {
        ...baseAxisTooltip(),
        axisPointer: {
          type: 'cross',
          crossStyle: { color: 'rgba(24, 144, 255, 0.45)' },
          lineStyle: { color: 'rgba(24, 144, 255, 0.35)', type: 'dashed' }
        }
      },
      grid: baseGrid(),
      xAxis: { ...baseCategoryAxis(dates), boundaryGap: false },
      yAxis: baseValueAxis(),
      series: [
        {
          name: '隐患',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: dates.length <= 14,
          data: data?.dangerCounts || [],
          lineStyle: {
            width: 2.5,
            color: '#1890ff',
            shadowColor: 'rgba(24, 144, 255, 0.35)',
            shadowBlur: 8
          },
          itemStyle: { color: '#1890ff', borderColor: '#fff', borderWidth: 1.5 },
          areaStyle: { color: buildAreaGradient('24, 144, 255') }
        }
      ]
    },
    true
  )
}

const renderRiskChart = (data) => {
  const chart = getChart(riskChartRef.value)
  if (!chart) return
  const rd = data || {}
  chart.setOption(
    {
      backgroundColor: 'transparent',
      color: ['#52c41a', '#1890ff', '#faad14', '#ff7875'],
      tooltip: baseItemTooltip(),
      legend: {
        bottom: 0,
        left: 'center',
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: '#3d5a73', fontSize: 11 }
      },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['50%', '46%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: { color: '#3d5a73', fontSize: 11 },
          data: [
            { name: '低风险', value: rd.low || 0 },
            { name: '一般', value: rd.general || 0 },
            { name: '较大', value: rd.high || 0 },
            { name: '重大', value: rd.major || 0 }
          ]
        }
      ]
    },
    true
  )
}

const renderAreaChart = (areas) => {
  const chart = getChart(areaChartRef.value)
  if (!chart) return
  const list = areas || []
  chart.setOption(
    {
      backgroundColor: 'transparent',
      color: ['#1890ff'],
      tooltip: baseAxisTooltip(),
      grid: baseGrid(),
      xAxis: baseCategoryAxis(list.map((x) => x.areaName)),
      yAxis: baseValueAxis(),
      series: [
        {
          type: 'bar',
          barMaxWidth: 28,
          data: list.map((x) => x.count),
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#69c0ff' },
              { offset: 1, color: '#1890ff' }
            ])
          }
        }
      ]
    },
    true
  )
}

const renderTypeChart = (types) => {
  const chart = getChart(typeChartRef.value)
  if (!chart) return
  const list = types || []
  chart.setOption(
    {
      backgroundColor: 'transparent',
      color: PIE_COLORS,
      tooltip: baseItemTooltip(),
      legend: {
        bottom: 0,
        left: 'center',
        type: 'scroll',
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: '#3d5a73', fontSize: 11 }
      },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['50%', '46%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: { color: '#3d5a73', fontSize: 11 },
          data: list.map((x) => ({ name: x.type, value: x.count }))
        }
      ]
    },
    true
  )
}

const load = async () => {
  loading.value = true
  try {
    const [dashTr, risk, byArea, byType] = await Promise.all([
      safeDashboardTrend(),
      safeStatRiskDistribution(),
      safeStatDangerByArea(),
      safeStatDangerByType()
    ])
    await nextTick()
    renderDangerChart(dashTr.data || {})
    renderRiskChart(risk.data || {})
    renderAreaChart(byArea.data || [])
    renderTypeChart(byType.data || [])
    charts.forEach(({ instance }) => instance.resize())
  } finally {
    loading.value = false
  }
}

const onResize = () => charts.forEach(({ instance }) => instance.resize())

onMounted(() => {
  load()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  charts.forEach(({ instance }) => instance.dispose())
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped lang="less">
.ss-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card {
  height: 100%;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.ss-stat {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.ss-head {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  flex-wrap: wrap;
}

.ss-head__text {
  min-width: 0;
  flex: 1;
}

.ss-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
  line-height: 1.35;
}

.ss-desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.ss-refresh-btn {
  --el-button-size: max(28px, calc(32 * 100vh / var(--design-h)));
  min-height: max(28px, calc(32 * 100vh / var(--design-h)));
  padding: calc(6 * 100vh / var(--design-h)) calc(18 * 100vw / var(--design-w));
  border-radius: var(--app-filter-bar-radius);
  font-size: max(13px, calc(13 * 100vw / var(--design-w)));
  font-weight: 500;
}

.ss-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(calc(260 * 100vh / var(--design-h)), 1fr));
  gap: calc(12 * 100vw / var(--design-w));
}

.ss-panel {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.ss-section__title {
  position: relative;
  flex-shrink: 0;
  min-width: 0;
  padding-left: var(--app-section-title-padding-left);
  font-size: var(--app-section-title-font-size);
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width);
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.ss-chart-wrap {
  position: relative;
  flex: 1;
  min-height: calc(220 * 100vh / var(--design-h));
  box-sizing: border-box;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.28);
  background:
    linear-gradient(165deg, rgba(245, 250, 255, 0.98) 0%, rgba(228, 241, 252, 0.92) 100%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent calc(18 * 100vh / var(--design-h)),
      rgba(24, 144, 255, 0.035) calc(18 * 100vh / var(--design-h)),
      rgba(24, 144, 255, 0.035) calc(19 * 100vh / var(--design-h))
    );
  box-shadow:
    inset 0 0 calc(28 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.07),
    0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.1);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 42%;
    height: 55%;
    background: radial-gradient(ellipse at top right, rgba(0, 201, 208, 0.12) 0%, transparent 68%);
    pointer-events: none;
  }
}

.ss-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.ss-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.ss-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.ss-chart {
  position: relative;
  z-index: 0;
  width: 100%;
  height: 100%;
  min-height: calc(200 * 100vh / var(--design-h));
}

@media (max-width: 1200px) {
  .ss-grid {
    grid-template-columns: 1fr;
    grid-template-rows: auto;
  }
}
</style>
