<template>
  <Dialog
    v-model="visible"
    :title="dialogTitle"
    width="760px"
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <p class="hint">按当前列表筛选条件，将化验记录按日取平均值后展示趋势。</p>
    <div class="toolbar">
      <el-radio-group v-model="metric" size="small" @change="renderChart">
        <el-radio-button label="ash">灰分</el-radio-button>
        <el-radio-button label="sulfur">硫分</el-radio-button>
        <el-radio-button v-if="dataType === 'commercial'" label="calorificValue">发热量</el-radio-button>
        <el-radio-button label="gValue">G值</el-radio-button>
        <el-radio-button label="yValue">Y值</el-radio-button>
      </el-radio-group>
    </div>
    <div v-loading="loading" ref="chartRef" class="chart-box"></div>
  </Dialog>
</template>

<script setup lang="ts">
import { Dialog } from '@/components/Dialog'
import * as echarts from 'echarts'
import { coalDashboardTrend } from '@/api/coalQuality'

const metricLabels: Record<string, string> = {
  ash: '灰分',
  sulfur: '硫分',
  calorificValue: '发热量',
  gValue: 'G值',
  yValue: 'Y值',
}

const visible = ref(false)
const loading = ref(false)
const dataType = ref<'raw' | 'commercial'>('commercial')
const dialogTitle = ref('化验趋势')
const metric = ref<'ash' | 'sulfur' | 'calorificValue' | 'gValue' | 'yValue'>('ash')
const chartRef = ref<HTMLElement | null>(null)
const points = ref<any[]>([])
let chart: echarts.ECharts | null = null

let listQuery: Record<string, unknown> = {}

function unwrap(res: any) {
  if (res?.code != null && res.code !== 200) throw new Error(res.msg || '请求失败')
  return res?.data ?? res
}

function buildTrendParams() {
  const q: Record<string, string> = {
    dataType: dataType.value,
    startDate: String(listQuery.startDate || ''),
    endDate: String(listQuery.endDate || ''),
    batchNo: String(listQuery.batchNo || ''),
  }
  if (dataType.value === 'raw') {
    q.mineName = String(listQuery.mineName || '')
  } else {
    q.productType = String(listQuery.productType || '')
    q.specification = String(listQuery.specification || '')
  }
  return q
}

function pointValue(p: Record<string, unknown>, key: string) {
  const v = p[key] ?? p[key.charAt(0).toUpperCase() + key.slice(1)]
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

function renderChart() {
  if (!chartRef.value) return
  let key = metric.value
  if (dataType.value === 'raw' && key === 'calorificValue') {
    metric.value = 'ash'
    key = 'ash'
  }
  if (!chart) chart = echarts.init(chartRef.value)
  const dates = points.value.map((p: any) => p.date)
  const seriesData = points.value.map((p: any) => pointValue(p, key))
  const name = metricLabels[key] || key
  chart.setOption(
    {
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 24, bottom: 40 },
      xAxis: { type: 'category', data: dates },
      yAxis: { type: 'value', name },
      series: [{ name, type: 'line', smooth: true, connectNulls: false, data: seriesData }],
    },
    true
  )
}

async function loadTrend() {
  loading.value = true
  try {
    const res = unwrap(await coalDashboardTrend(buildTrendParams()))
    points.value = res?.points ?? []
    await nextTick()
    renderChart()
  } finally {
    loading.value = false
  }
}

async function open(opts: {
  dataType: 'raw' | 'commercial'
  query: Record<string, unknown>
  title?: string
}) {
  dataType.value = opts.dataType
  listQuery = { ...opts.query }
  dialogTitle.value = opts.title || (opts.dataType === 'raw' ? '原煤化验趋势' : '商品煤化验趋势')
  metric.value = 'ash'
  visible.value = true
  await nextTick()
  await loadTrend()
}

function onClosed() {
  chart?.dispose()
  chart = null
  points.value = []
}

defineExpose({ open })
</script>

<style scoped>
.hint {
  font-size: 13px;
  color: #909399;
  margin: 0 0 12px;
}
.toolbar {
  margin-bottom: 12px;
}
.chart-box {
  width: 100%;
  height: 360px;
}
</style>
