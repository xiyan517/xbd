<template>
  <div v-if="hasData" class="product-yield-pie-panel">
    <div class="product-yield-pie-panel__table">
      <el-table :data="tableRows" border stripe size="small" class="product-yield-pie-panel__table-inner">
        <el-table-column prop="productName" label="产品" min-width="100" align="center" />
        <el-table-column prop="productYieldPct" label="产率%" min-width="100" align="center" />
      </el-table>
    </div>
    <div class="product-yield-pie-panel__chart-wrap">
      <div class="product-yield-pie-panel__chart-head">
        <span class="product-yield-pie-panel__chart-title">{{ chartTitle }}</span>
      </div>
      <div ref="chartRef" class="product-yield-pie-panel__chart"></div>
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

const PIE_COLORS_TWO = ['#1890ff', '#597ef7']
const PIE_COLORS_THREE = ['#1890ff', '#13c2c2', '#597ef7']

const PRODUCT_COLOR_MAP = {
  精煤: '#1890ff',
  中煤: '#13c2c2',
  矸石: '#597ef7',
  '矸石/尾煤': '#597ef7',
}

const chartTitle = computed(() => (props.isThreeProduct ? '三产品产率构成' : '二产品产率构成'))

function parseYield(val) {
  if (val === '' || val == null || val === '—') return null
  const n = Number(val)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function formatYield(val) {
  const n = parseYield(val)
  if (n == null) return '—'
  const rounded = Math.round(n * 10000) / 10000
  return String(rounded)
}

const chartRows = computed(() =>
  (props.rows || [])
    .filter((row) => !row.isTotal && row.productName !== '合计')
    .map((row) => ({
      productName: row.productName ?? row.ProductName ?? '',
      yieldPct: parseYield(row.productYieldPct ?? row.ProductYieldPct ?? row.yieldPct),
    }))
    .filter((row) => row.productName && row.yieldPct != null && row.yieldPct > 0),
)

const hasData = computed(() => chartRows.value.length > 0)

const tableRows = computed(() =>
  chartRows.value.map((row) => ({
    productName: row.productName,
    productYieldPct: formatYield(row.yieldPct),
  })),
)

function getSliceColor(name, index) {
  if (PRODUCT_COLOR_MAP[name]) return PRODUCT_COLOR_MAP[name]
  const palette = props.isThreeProduct ? PIE_COLORS_THREE : PIE_COLORS_TWO
  return palette[index % palette.length]
}

function buildChartOption() {
  const pieData = chartRows.value.map((row, index) => {
    const color = getSliceColor(row.productName, index)
    return {
      name: row.productName,
      value: row.yieldPct,
      itemStyle: {
        color,
        shadowColor: 'rgba(24, 144, 255, 0.16)',
        shadowBlur: 8,
        shadowOffsetY: 2,
      },
    }
  })

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(8, 32, 58, 0.92)',
      borderColor: 'rgba(24, 144, 255, 0.45)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      formatter: (params) => {
        const val = formatYield(params.value)
        return `${params.marker}${params.name}<br/>产率：<b>${val}%</b>`
      },
    },
    legend: {
      orient: 'horizontal',
      bottom: 4,
      left: 'center',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 18,
      icon: 'circle',
      textStyle: { color: '#606266', fontSize: 12 },
    },
    series: [
      {
        name: '产率构成',
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '46%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          formatter: '{b}\n{d}%',
          color: '#303133',
          fontSize: 11,
          lineHeight: 16,
        },
        labelLine: {
          length: 12,
          length2: 10,
          lineStyle: { color: 'rgba(24, 144, 255, 0.35)' },
        },
        emphasis: {
          scale: true,
          scaleSize: 6,
          itemStyle: {
            shadowBlur: 14,
            shadowColor: 'rgba(24, 144, 255, 0.28)',
          },
          label: {
            fontWeight: 600,
            fontSize: 12,
          },
        },
        data: pieData,
      },
    ],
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
.product-yield-pie-panel {
  display: flex;
  gap: calc(20 * 100vw / var(--design-w));
  align-items: stretch;
  flex-wrap: wrap;
}

.product-yield-pie-panel__table {
  flex: 0 0 calc(260 * 100vw / var(--design-w));
  min-width: 220px;
  max-width: 100%;
  align-self: flex-start;
}

.product-yield-pie-panel__table-inner {
  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table__header th.el-table__cell) {
    background: #e8f4ff !important;
    color: #303133;
    font-weight: 600;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.el-table__body td.el-table__cell) {
    color: #303133;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.el-table__cell) {
    background: #f4faff;
  }
}

.product-yield-pie-panel__chart-wrap {
  flex: 1;
  min-width: min(100%, 380px);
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

.product-yield-pie-panel__chart-head {
  margin-bottom: calc(4 * 100vh / var(--design-h));
}

.product-yield-pie-panel__chart-title {
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  font-weight: 600;
  color: #303133;
}

.product-yield-pie-panel__chart {
  flex: 1;
  width: 100%;
  height: calc(280 * 100vh / var(--design-h));
  min-height: 240px;
}
</style>
