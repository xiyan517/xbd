<template>
  <div class="process-coal-inline-trend">
    <div v-if="coalNames.length > 1" class="pc-trend-tabs">
      <button
        v-for="name in coalNames"
        :key="name"
        type="button"
        class="pc-trend-tab"
        :class="{ 'pc-trend-tab--active': activeCoal === name }"
        :title="name"
        @click="switchCoal(name)"
      >
        {{ name }}
      </button>
    </div>
    <section v-loading="loading" ref="chartRef" class="ct-chart"></section>
    <p class="chart-hint">当前筛选区间；按检测时间点展示灰分、水分、浮沉指标。点击图例可隐藏曲线。</p>
  </div>
</template>

<script setup>
import * as echarts from 'echarts'
import moment from 'moment'
import { GetQualityProcessCoalPage, parseQualityProcessCoalPage } from '@/api/quality'

const props = defineProps({
  query: {
    type: Object,
    default: () => ({}),
  },
})

const loading = ref(false)
const chartRef = ref(null)
const grouped = ref({})
const coalNames = ref([])
const activeCoal = ref('')
let chart = null

const seriesDefs = [
  { key: 'Hf', name: '灰分' },
  { key: 'Sf', name: '水分' },
  { key: 'Fw', name: '浮物' },
  { key: 'Zjw', name: '中间物' },
  { key: 'Cw', name: '沉物' },
]

function designBaseW() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--design-w').trim()
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 1920
}

function scaleArtboardPx(px, floor) {
  const base = designBaseW()
  const w = window.innerWidth
  return Math.max(floor ?? Math.round(px * 0.65), Math.round((px * w) / base))
}

function chartLayout() {
  return {
    fontSize: scaleArtboardPx(12, 11),
    titleSize: scaleArtboardPx(13, 12),
    emptySize: scaleArtboardPx(14, 12),
    grid: {
      left: scaleArtboardPx(56, 44),
      right: scaleArtboardPx(32, 24),
      bottom: scaleArtboardPx(48, 36),
      top: scaleArtboardPx(40, 32),
    },
  }
}

function pointLabel(row) {
  const d = moment(row.Date).format('MM-DD')
  const t = String(row.Time || '').trim()
  return t ? `${d} ${t}` : d
}

function sortRows(rows) {
  return [...rows].sort((a, b) => {
    const da = moment(a.Date).valueOf() - moment(b.Date).valueOf()
    if (da !== 0) return da
    return String(a.Time || '').localeCompare(String(b.Time || ''))
  })
}

function numVal(v) {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

async function fetchAllRows() {
  const all = []
  let pageIndex = 1
  const pageSize = 500
  while (true) {
    const r = await GetQualityProcessCoalPage({
      CoalName: props.query.coalName || '',
      DateRange: [props.query.startDate, props.query.endDate],
      PageIndex: pageIndex,
      PageSize: pageSize,
    })
    const page = parseQualityProcessCoalPage(r)
    all.push(...page.rows)
    if (all.length >= page.total || page.rows.length < pageSize) break
    pageIndex++
  }
  return all
}

function buildGrouped(rows) {
  const map = {}
  rows.forEach((row) => {
    const name = String(row.CoalName || '').trim() || '未命名'
    if (!map[name]) map[name] = []
    map[name].push(row)
  })
  Object.keys(map).forEach((k) => {
    map[k] = sortRows(map[k])
  })
  return map
}

function switchCoal(name) {
  if (activeCoal.value === name) return
  activeCoal.value = name
  renderChart()
}

function renderChart() {
  if (!chartRef.value) return
  const name = activeCoal.value || coalNames.value[0] || ''
  const list = grouped.value[name] || []
  if (!chart) chart = echarts.init(chartRef.value)
  const xData = list.map(pointLabel)
  const layout = chartLayout()
  const series = seriesDefs.map(({ key, name: sName }) => ({
    name: sName,
    type: 'line',
    smooth: true,
    connectNulls: false,
    data: list.map((row) => numVal(row[key])),
  }))
  const hasAny = series.some((s) => s.data.some((v) => v != null))
  chart.setOption(
    {
      color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399'],
      tooltip: {
        trigger: 'axis',
        textStyle: { fontSize: layout.fontSize },
      },
      legend: {
        data: series.map((s) => s.name),
        top: 0,
        textStyle: { fontSize: layout.fontSize },
      },
      grid: layout.grid,
      xAxis: {
        type: 'category',
        data: xData,
        axisLabel: {
          rotate: xData.length > 8 ? 35 : 0,
          fontSize: layout.fontSize,
        },
      },
      yAxis: {
        type: 'value',
        name: '指标值',
        nameTextStyle: { fontSize: layout.fontSize },
        axisLabel: { fontSize: layout.fontSize },
      },
      series,
      // title:
      //   coalNames.value.length === 1
      //     ? undefined
      //     : {
      //         text: name,
      //         left: 'center',
      //         top: 4,
      //         textStyle: { fontSize: layout.titleSize },
      //       },
      graphic: hasAny
        ? []
        : [
            {
              type: 'text',
              left: 'center',
              top: 'middle',
              style: {
                text: '当前筛选下无有效趋势数据',
                fill: '#909399',
                fontSize: layout.emptySize,
              },
            },
          ],
    },
    true
  )
  chart.resize()
}

function handleResize() {
  if (!chart) return
  renderChart()
}

async function refresh() {
  loading.value = true
  try {
    const rows = await fetchAllRows()
    grouped.value = buildGrouped(rows)
    coalNames.value = Object.keys(grouped.value).sort()
    if (!coalNames.value.includes(activeCoal.value)) {
      activeCoal.value = coalNames.value[0] || ''
    }
    await nextTick()
    renderChart()
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.query.startDate, props.query.endDate, props.query.coalName],
  () => refresh()
)

onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
  chart = null
})

defineExpose({ refresh })
</script>

<style scoped lang="less">
.process-coal-inline-trend {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.pc-trend-tabs {
  display: inline-flex;
  align-items: stretch;
  flex-shrink: 0;
  align-self: flex-start;
  max-width: 100%;
  margin-bottom: calc(8 * 100vh / var(--design-h));
  box-sizing: border-box;
  padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
  border: 1px solid #e4e7ed;
  border-radius: calc(4 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
}

.pc-trend-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 1 auto;
  min-width: calc(88 * 100vw / var(--design-w));
  max-width: calc(160 * 100vw / var(--design-w));
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(20 * 100vw / var(--design-w));
  border: none;
  border-radius: 0;
  background: transparent;
  font-size: max(13px, var(--app-filter-control-font-size));
  font-weight: 400;
  line-height: 1.4;
  color: #909399;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 0.2s, color 0.2s;

  &:hover:not(.pc-trend-tab--active) {
    color: #606266;
  }
}

.pc-trend-tab--active {
  background: #e8f4ff;
  color: #1890ff;
  font-weight: 500;

  &:first-child {
    border-radius: calc(3 * 100vw / var(--design-w)) 0 0 calc(3 * 100vw / var(--design-w));
  }

  &:last-child {
    border-radius: 0 calc(3 * 100vw / var(--design-w)) calc(3 * 100vw / var(--design-w)) 0;
  }
}

.ct-chart {
  flex: 1;
  min-height: calc(160 * 100vh / var(--design-h));
  width: 100%;
  height: 100%;
}

.chart-hint {
  flex-shrink: 0;
  margin: calc(4 * 100vh / var(--design-h)) 0 0;
  padding: 0 calc(12 * 100vw / var(--design-w));
  font-size: max(10px, calc(11 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.35;
  text-align: center;
}
</style>
