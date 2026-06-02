<template>
  <div class="coal-inline-trend">
    <el-radio-group
      v-if="chartMode === 'single'"
      v-model="metric"
      size="small"
      class="mb-12"
      @change="renderChart"
    >
      <el-radio-button value="ash">灰分</el-radio-button>
      <el-radio-button value="sulfur">硫分</el-radio-button>
      <el-radio-button v-if="dataType === 'commercial'" value="calorificValue">发热量</el-radio-button>
      <el-radio-button value="gValue">G值</el-radio-button>
      <el-radio-button value="yValue">Y值</el-radio-button>
    </el-radio-group>
    <section v-loading="loading" ref="chartRef" class="ct-chart"></section>
    <p v-if="chartMode !== 'single'" class="chart-hint">
      按日平均；左轴为灰分/硫分{{ dataType === 'commercial' ? '/全水分' : '' }}，右轴为 G/Y{{
        dataType === 'commercial' ? '/发热量' : ''
      }}。点击图例可隐藏曲线。
    </p>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import { coalDashboardTrend } from '@/api/coalQuality'

const props = withDefaults(
  defineProps<{
    dataType: 'raw' | 'commercial'
    query: Record<string, unknown>
    /** multi=多指标同图（原煤/商品煤列表页）；single=单指标切换 */
    chartMode?: 'multi' | 'single'
  }>(),
  { chartMode: 'multi' }
)

const metricLabels: Record<string, string> = {
  ash: '灰分',
  sulfur: '硫分',
  moisture: '全水分',
  calorificValue: '发热量',
  gValue: 'G值',
  yValue: 'Y值',
}

type MetricKey = 'ash' | 'sulfur' | 'moisture' | 'calorificValue' | 'gValue' | 'yValue'

const metric = ref<MetricKey>('ash')
const loading = ref(false)
const chartRef = ref<HTMLElement | null>(null)
const points = ref<any[]>([])
let chart: echarts.ECharts | null = null

const rawMultiSeries: { key: MetricKey; yAxisIndex: number }[] = [
  { key: 'ash', yAxisIndex: 0 },
  { key: 'sulfur', yAxisIndex: 0 },
  { key: 'gValue', yAxisIndex: 1 },
  { key: 'yValue', yAxisIndex: 1 },
]

const commercialMultiSeries: { key: MetricKey; yAxisIndex: number }[] = [
  { key: 'ash', yAxisIndex: 0 },
  { key: 'sulfur', yAxisIndex: 0 },
  { key: 'moisture', yAxisIndex: 0 },
  { key: 'calorificValue', yAxisIndex: 1 },
  { key: 'gValue', yAxisIndex: 1 },
  { key: 'yValue', yAxisIndex: 1 },
]

function unwrap(res: any) {
  if (res?.code != null && res.code !== 200) throw new Error(res.msg || '请求失败')
  return res?.data ?? res
}

function buildParams() {
  const q: Record<string, string> = {
    dataType: props.dataType,
    startDate: String(props.query.startDate || ''),
    endDate: String(props.query.endDate || ''),
    batchNo: String(props.query.batchNo || ''),
  }
  if (props.dataType === 'raw') {
    q.mineName = String(props.query.mineName || '')
  } else {
    q.productType = String(props.query.productType || '')
    q.specification = String(props.query.specification || '')
  }
  return q
}

function pointValue(p: Record<string, unknown>, key: string) {
  const v = p[key] ?? p[key.charAt(0).toUpperCase() + key.slice(1)]
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

function renderMultiChart() {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  const dates = points.value.map((p: any) => p.date)
  const defs = props.dataType === 'raw' ? rawMultiSeries : commercialMultiSeries
  const series = defs.map(({ key, yAxisIndex }) => ({
    name: metricLabels[key],
    type: 'line' as const,
    smooth: true,
    connectNulls: false,
    yAxisIndex,
    data: points.value.map((p: any) => pointValue(p, key)),
  }))
  const hasAny = series.some((s) => s.data.some((v) => v != null))
  const leftName = props.dataType === 'raw' ? '灰分/硫分' : '灰分/硫分/水分'
  const rightName = props.dataType === 'raw' ? 'G / Y' : '发热量 / G / Y'
  chart.setOption(
    {
      color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#9b59b6'],
      tooltip: { trigger: 'axis' },
      legend: { data: series.map((s) => s.name), top: 0 },
      grid: { left: 56, right: 56, bottom: 48, top: 40 },
      xAxis: { type: 'category', data: dates, axisLabel: { rotate: dates.length > 8 ? 35 : 0 } },
      yAxis: [
        { type: 'value', name: leftName, position: 'left' },
        { type: 'value', name: rightName, position: 'right' },
      ],
      series,
      graphic: hasAny
        ? []
        : [
            {
              type: 'text',
              left: 'center',
              top: 'middle',
              style: { text: '当前筛选下无有效趋势数据', fill: '#909399', fontSize: 14 },
            },
          ],
    },
    true
  )
  chart.resize()
}

function renderSingleChart() {
  if (!chartRef.value) return
  let key = metric.value
  if (props.dataType === 'raw' && key === 'calorificValue') {
    metric.value = 'ash'
    key = 'ash'
  }
  if (!chart) chart = echarts.init(chartRef.value)
  const dates = points.value.map((p: any) => p.date)
  const seriesData = points.value.map((p: any) => pointValue(p, key))
  const name = metricLabels[key] || key
  const hasData = seriesData.some((v) => v != null)
  chart.setOption(
    {
      tooltip: { trigger: 'axis' },
      legend: { data: [name] },
      grid: { left: 56, right: 32, bottom: 48, top: 40 },
      xAxis: { type: 'category', data: dates, axisLabel: { rotate: dates.length > 8 ? 35 : 0 } },
      yAxis: { type: 'value', name },
      series: [{ name, type: 'line', smooth: true, connectNulls: false, data: seriesData }],
      graphic: hasData
        ? []
        : [
            {
              type: 'text',
              left: 'center',
              top: 'middle',
              style: { text: '当前筛选下该指标无有效数据', fill: '#909399', fontSize: 14 },
            },
          ],
    },
    true
  )
  chart.resize()
}

function renderChart() {
  if (props.chartMode === 'multi') renderMultiChart()
  else renderSingleChart()
}

async function refresh() {
  loading.value = true
  try {
    const res = unwrap(await coalDashboardTrend(buildParams()))
    points.value = res?.points ?? []
    await nextTick()
    renderChart()
  } finally {
    loading.value = false
  }
}

watch(
  () => props.dataType,
  () => {
    if (props.dataType === 'raw' && metric.value === 'calorificValue') metric.value = 'ash'
    renderChart()
  }
)

watch(
  () => props.chartMode,
  () => renderChart()
)

watch(metric, () => {
  if (props.chartMode === 'single') renderChart()
})

onBeforeUnmount(() => {
  chart?.dispose()
  chart = null
})

defineExpose({ refresh })
</script>

<style scoped>
.coal-inline-trend {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.mb-12 {
  margin-bottom: 12px;
}

.chart-hint {
  flex-shrink: 0;
  margin: 0;
  font-size: 13px;
  color: #909399;
}

.ct-chart {
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 360px;
}
</style>
