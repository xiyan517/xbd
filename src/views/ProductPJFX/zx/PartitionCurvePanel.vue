<template>
  <div
    v-if="hasData"
    class="partition-curve-panel"
    :class="isThreeProduct ? 'partition-curve-panel--three' : 'partition-curve-panel--two'"
  >
    <div class="partition-curve-panel__table">
      <el-table :data="tableRows" border stripe size="small" class="partition-curve-panel__table-inner">
        <el-table-column prop="densityLevel" label="密度级" min-width="100" align="center" />
        <template v-if="isThreeProduct">
          <el-table-column prop="partition1Pct" label="第一边界分配率%" min-width="130" align="center" />
          <el-table-column prop="partition2Pct" label="第二边界分配率%" min-width="130" align="center" />
        </template>
        <el-table-column v-else prop="partition1Pct" label="重产品分配率%" min-width="120" align="center" />
      </el-table>
    </div>
    <div class="partition-curve-panel__chart-wrap">
      <div class="partition-curve-panel__chart-head">
        <span class="partition-curve-panel__chart-title">{{ chartTitle }}</span>
        <span v-if="isThreeProduct" class="partition-curve-panel__chart-legend">
          <span class="legend-item legend-item--primary">第一边界</span>
          <span class="legend-item legend-item--secondary">第二边界</span>
        </span>
        <span v-else class="partition-curve-panel__chart-legend">
          <span class="legend-item legend-item--primary">重产品分配率</span>
        </span>
      </div>
      <div ref="chartRef" class="partition-curve-panel__chart"></div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  isThreeProduct: { type: Boolean, default: false },
  rows: { type: Array, default: () => [] },
})

const chartRef = ref(null)
let chartInstance = null

const CHART_AXIS_LABEL = { color: '#5b7c9d', fontSize: 11 }
const CHART_NAME_STYLE = { color: '#8c9bab', fontSize: 11 }

const SERIES_THEME = {
  primary: {
    color: '#1890ff',
    area: [
      { offset: 0, color: 'rgba(24, 144, 255, 0.22)' },
      { offset: 1, color: 'rgba(24, 144, 255, 0.02)' },
    ],
  },
  secondary: {
    color: '#13c2c2',
    area: [
      { offset: 0, color: 'rgba(19, 194, 194, 0.18)' },
      { offset: 1, color: 'rgba(19, 194, 194, 0.02)' },
    ],
  },
}

const chartTitle = computed(() => (props.isThreeProduct ? '三产品分配率曲线' : '二产品分配率曲线'))

function parsePct(val) {
  if (val === '' || val == null || val === '—') return null
  const n = Number(val)
  return Number.isFinite(n) ? n : null
}

function formatPct(val) {
  const n = parsePct(val)
  return n == null ? '—' : String(Math.round(n * 100) / 100)
}

const sourceRows = computed(() =>
  (props.rows || []).map((row) => ({
    densityLevel: row.densityLevel ?? row.DensityLevel ?? '',
    partition1: parsePct(row.partition1Pct ?? row.partition1 ?? row.Partition1Pct),
    partition2: parsePct(row.partition2Pct ?? row.partition2 ?? row.Partition2Pct),
  })),
)

const chartRows = computed(() =>
  sourceRows.value.filter((row) =>
    row.partition1 != null || (props.isThreeProduct && row.partition2 != null),
  ),
)

const hasData = computed(() => chartRows.value.length > 0)

const tableRows = computed(() =>
  chartRows.value.map((row) => ({
    densityLevel: row.densityLevel,
    partition1Pct: formatPct(row.partition1),
    partition2Pct: formatPct(row.partition2),
  })),
)

function createLineSeries(name, data, themeKey) {
  const theme = SERIES_THEME[themeKey]
  const shadowBase = themeKey === 'secondary' ? '19, 194, 194' : '24, 144, 255'
  return {
    name,
    type: 'line',
    smooth: 0.35,
    symbol: 'circle',
    symbolSize: 8,
    showSymbol: true,
    data,
    lineStyle: {
      width: 2.5,
      color: theme.color,
      shadowColor: `rgba(${shadowBase}, 0.22)`,
      shadowBlur: 8,
      shadowOffsetY: 3,
    },
    itemStyle: {
      color: theme.color,
      borderColor: '#fff',
      borderWidth: 2,
    },
    areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, theme.area),
    },
    emphasis: {
      focus: 'series',
      scale: true,
      itemStyle: {
        borderWidth: 2,
        shadowBlur: 10,
        shadowColor: `rgba(${shadowBase}, 0.35)`,
      },
    },
  }
}

function buildChartOption() {
  const categories = chartRows.value.map((row) => row.densityLevel)
  const series = []

  if (props.isThreeProduct) {
    series.push(
      createLineSeries('第一边界分配率%', chartRows.value.map((row) => row.partition1), 'primary'),
      createLineSeries('第二边界分配率%', chartRows.value.map((row) => row.partition2), 'secondary'),
    )
  } else {
    series.push(createLineSeries('重产品分配率%', chartRows.value.map((row) => row.partition1), 'primary'))
  }

  return {
    backgroundColor: 'transparent',
    color: [SERIES_THEME.primary.color, SERIES_THEME.secondary.color],
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(8, 32, 58, 0.92)',
      borderColor: 'rgba(24, 144, 255, 0.45)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12, lineHeight: 20 },
      axisPointer: {
        type: 'line',
        lineStyle: { color: 'rgba(24, 144, 255, 0.45)', width: 1, type: 'dashed' },
      },
      formatter(params) {
        if (!params?.length) return ''
        const lines = [`<span style="font-weight:600">${params[0].axisValue}</span>`]
        params.forEach((item) => {
          if (item.value != null && item.value !== '') {
            lines.push(`${item.marker}${item.seriesName}：<b>${item.value}%</b>`)
          }
        })
        return lines.join('<br/>')
      },
    },
    legend: { show: false },
    grid: {
      left: 58,
      right: 28,
      top: 16,
      bottom: 52,
      containLabel: false,
    },
    xAxis: {
      type: 'category',
      name: '密度级 (g/cm³)',
      nameLocation: 'middle',
      nameGap: 34,
      nameTextStyle: CHART_NAME_STYLE,
      data: categories,
      boundaryGap: false,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.28)' } },
      axisTick: { show: false },
      axisLabel: {
        ...CHART_AXIS_LABEL,
        rotate: categories.length > 6 ? 22 : 0,
        margin: 12,
      },
    },
    yAxis: {
      type: 'value',
      name: '分配率 (%)',
      nameTextStyle: { ...CHART_NAME_STYLE, padding: [0, 0, 0, 4] },
      min: 0,
      max: 100,
      splitNumber: 5,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        ...CHART_AXIS_LABEL,
        formatter: '{value}',
      },
      splitLine: {
        lineStyle: { color: 'rgba(24, 144, 255, 0.1)', type: 'dashed' },
      },
    },
    series,
  }
}

function renderChart() {
  if (!hasData.value) return
  nextTick(() => {
    const el = chartRef.value
    if (!el) return
    if (!chartInstance) {
      chartInstance = echarts.init(el)
    }
    chartInstance.setOption(buildChartOption(), true)
    chartInstance.resize()
  })
}

function disposeChart() {
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
  }
}

function handleResize() {
  chartInstance?.resize()
}

watch(
  () => [props.isThreeProduct, props.rows],
  () => renderChart(),
  { deep: true },
)

onMounted(() => {
  renderChart()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  disposeChart()
})

defineExpose({ renderChart, disposeChart })
</script>

<style scoped lang="less">
.partition-curve-panel {
  display: flex;
  gap: calc(20 * 100vw / var(--design-w));
  align-items: flex-start;
  flex-wrap: wrap;
}

.partition-curve-panel--two {
  .partition-curve-panel__chart-wrap {
    min-height: calc(360 * 100vh / var(--design-h));
  }

  .partition-curve-panel__chart {
    height: calc(320 * 100vh / var(--design-h));
    min-height: 280px;
  }
}

.partition-curve-panel--three {
  .partition-curve-panel__chart {
    height: calc(300 * 100vh / var(--design-h));
    min-height: 260px;
  }
}

.partition-curve-panel__table {
  flex: 0 0 calc(340 * 100vw / var(--design-w));
  min-width: 280px;
  max-width: 100%;
  align-self: flex-start;
}

.partition-curve-panel__table-inner {
  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table__header th.el-table__cell) {
    background: #f5f8fb !important;
    color: #606266;
    font-weight: 600;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.el-table__body td.el-table__cell) {
    color: #303133;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.el-table__cell) {
    background: #fafcff;
  }
}

.partition-curve-panel__chart-wrap {
  flex: 1;
  min-width: min(100%, 520px);
  display: flex;
  flex-direction: column;
  padding: calc(14 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  background: linear-gradient(180deg, #f8fbff 0%, #fff 55%);
  border: 1px solid #e8eef5;
  border-radius: calc(8 * 100vw / var(--design-w));
  box-shadow:
    0 calc(1 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.partition-curve-panel__chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
  flex-wrap: wrap;
}

.partition-curve-panel__chart-title {
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  font-weight: 600;
  color: #303133;
}

.partition-curve-panel__chart-legend {
  display: inline-flex;
  align-items: center;
  gap: calc(14 * 100vw / var(--design-w));
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #606266;

  &::before {
    content: '';
    width: calc(18 * 100vw / var(--design-w));
    height: calc(3 * 100vh / var(--design-h));
    min-width: 14px;
    min-height: 3px;
    border-radius: 2px;
  }

  &--primary::before {
    background: linear-gradient(90deg, #69b1ff, #1890ff);
  }

  &--secondary::before {
    background: linear-gradient(90deg, #5cdbd3, #13c2c2);
  }
}

.partition-curve-panel__chart {
  flex: 1;
  width: 100%;
}
</style>
