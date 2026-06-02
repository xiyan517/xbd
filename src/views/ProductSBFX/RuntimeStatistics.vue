<template>
  <div class="rs-page" v-loading="loading">
    <div class="rs-header">
      <SearchBox
        class="rs-header__search"
        :search-list="searchList"
        @search="search"
        @reset="search"
      />
    </div>
    <div v-if="summary || fusionFeeder.summary" class="rs-kpi-row">
      <div class="rs-kpi-card rs-kpi-card--blue">
        <div class="rs-kpi-card__icon">
          <el-icon><Timer /></el-icon>
        </div>
        <div class="rs-kpi-card__content">
          <div class="rs-kpi-card__label">运行时间合计</div>
          <div class="rs-kpi-card__value">
            {{ summary ? (summary.totalRunningMinutes / 60).toFixed(1) : '0' }}
            <span class="rs-kpi-card__unit">h</span>
          </div>
        </div>
      </div>
      <div class="rs-kpi-card rs-kpi-card--green">
        <div class="rs-kpi-card__icon">
          <el-icon><Document /></el-icon>
        </div>
        <div class="rs-kpi-card__content">
          <div class="rs-kpi-card__label">日汇总记录条数</div>
          <div class="rs-kpi-card__value">{{ summary?.recordCount ?? 0 }}</div>
        </div>
      </div>
      <div class="rs-kpi-card rs-kpi-card--purple">
        <div class="rs-kpi-card__icon">
          <el-icon><SetUp /></el-icon>
        </div>
        <div class="rs-kpi-card__content">
          <div class="rs-kpi-card__label">给煤机运行（融合）</div>
          <div class="rs-kpi-card__value">
            {{ feederHours }}
            <span class="rs-kpi-card__unit">h</span>
          </div>
        </div>
      </div>
      <div class="rs-kpi-card rs-kpi-card--gold">
        <div class="rs-kpi-card__icon">
          <el-icon><Tools /></el-icon>
        </div>
        <div class="rs-kpi-card__content">
          <div class="rs-kpi-card__label">检修计划 / 已完成</div>
          <div class="rs-kpi-card__value">
            {{ fusionMaint.summary?.rowCount ?? 0 }}
            <span class="rs-kpi-card__sep">/</span>
            {{ fusionMaint.summary?.completedCount ?? 0 }}
          </div>
        </div>
      </div>
    </div>
    <section class="rs-section rs-section--trend">
      <div class="rs-section__head">
        <span class="rs-section__accent rs-section__accent--blue" aria-hidden="true"></span>
        <h3 class="rs-section__title">
          <el-icon><TrendCharts /></el-icon>
          运行时间趋势
        </h3>
      </div>
      <div class="rs-panel rs-panel--chart rs-panel--trend">
        <div class="rs-chart-wrap rs-chart-wrap--blue rs-chart-wrap--large">
          <span class="rs-chart-wrap__accent rs-chart-wrap__accent--tl" aria-hidden="true"></span>
          <span class="rs-chart-wrap__accent rs-chart-wrap__accent--br" aria-hidden="true"></span>
          <div class="rs-chart-body">
            <div ref="trendChartRef" class="rs-chart-dom rs-chart-dom--large"></div>
          </div>
        </div>
      </div>
    </section>


    <section class="rs-section rs-section--fusion">
      <div class="rs-section__head">
        <span class="rs-section__accent rs-section__accent--purple" aria-hidden="true"></span>
        <h3 class="rs-section__title">
          <el-icon><Grid /></el-icon>
          融合数据对比
        </h3>
      </div>
      <div class="rs-fusion-row">
        <div class="rs-panel rs-panel--table rs-panel--feeder">
          <div class="rs-panel__title rs-panel__title--purple">给煤机运行时长（同周期）</div>
          <div class="rs-table-wrap rs-table-wrap--feeder">
            <TablePage
              ref="feederTableRef"
              class="rs-table-page"
              :table-height="0"
              :table-params="feederTableParams"
            />
          </div>
        </div>
        <div class="rs-panel rs-panel--table rs-panel--maint">
          <div class="rs-panel__title rs-panel__title--gold">设备检修计划（同周期）</div>
          <div class="rs-table-wrap rs-table-wrap--maint">
            <TablePage
              ref="maintTableRef"
              class="rs-table-page"
              :table-height="0"
              :table-params="maintTableParams"
            />
          </div>
        </div>
        <div class="rs-panel rs-panel--table rs-panel--report">
          <div class="rs-panel__title rs-panel__title--blue">运行时间统计</div>
          <div class="rs-table-wrap rs-table-wrap--report">
            <TablePage
              ref="reportTableRef"
              class="rs-table-page"
              :table-height="0"
              :table-params="reportTableParams"
            />
          </div>
        </div>
      </div>
    </section>
    
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { TrendCharts, Grid, Timer, Document, SetUp, Tools } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { GetEquipmentList } from '@/api/equipment'
import { eqOpRuntimeStatistics, eqOpRuntimeTrend } from '@/api/equipmentOperation'
import { feederStatistics } from '@/api/feederOperation'
import { plantMaintStatistics, plantMaintList } from '@/api/plantMaintenance'
import {
  unwrapApi,
  defaultDateRange,
  emptyChart,
  disposeCharts,
  loadEquBaseEquipmentOptions,
  SBFX_CHART_FONT
} from './eqOpShared'

function feederDisplayName(x) {
  return [x.feederType, x.feederNo].filter(Boolean).join('-') || x.feederNo || '给煤机'
}

const loading = ref(false)
const equipmentOptions = ref([])
const summary = ref(null)
const reportData = ref([])
const fusionFeeder = ref({ summary: null, rankByFeeder: [] })
const fusionMaint = ref({ summary: null })
const feederRankRows = ref([])
const maintRows = ref([])

const feederTableRef = ref(null)
const maintTableRef = ref(null)
const reportTableRef = ref(null)
const fusionTableWrapHeight = 'calc(400 * 100vh / var(--design-h))'
const trendChartHeight = 'calc(340 * 100vh / var(--design-h))'

const feederTableParams = computed(() => ({
  rowNumber: false,
  rows: feederRankRows.value,
  toolbar: [],
  columns: [
    { name: '给煤机', key: 'name', width: '' },
    { name: '运行(h)', key: 'hours', width: '100', align: 'right' }
  ]
}))

const maintTableParams = computed(() => ({
  rowNumber: false,
  rows: maintRows.value,
  toolbar: [],
  columns: [
    { name: '日期', key: 'planDate', width: '110' },
    { name: '车间', key: 'workshop', width: '90' },
    { name: '内容', key: 'content', width: '' },
    { name: '状态', key: 'completionStatus', width: '80' }
  ]
}))

const reportTableParams = computed(() => {
  const rows = reportData.value
  const tableRows = rows.map((row) => ({ ...row }))
  if (rows.length) {
    const total = rows.reduce((sum, row) => sum + Number(row.runningHours || 0), 0)
    tableRows.push({
      period: '合计',
      equipmentName: '—',
      runningHours: total.toFixed(2),
      bgClass: 'rs-table-summary-row'
    })
  }
  return {
    rowNumber: false,
    rows: tableRows,
    toolbar: [],
    columns: [
      { name: '日期', key: 'period', width: '120' },
      { name: '设备名称', key: 'equipmentName', width: '' },
      { name: '运行(h)', key: 'runningHours', width: '100', align: 'right' }
    ]
  }
})

function reloadFusionTables() {
  nextTick(() => {
    feederTableRef.value?.reloadTable?.()
    maintTableRef.value?.reloadTable?.()
    reportTableRef.value?.reloadTable?.()
  })
}

const feederHours = computed(() => {
  const min = fusionFeeder.value.summary?.totalMinutes || 0
  return (min / 60).toFixed(1)
})

const filters = ref({
  equipmentName: '',
  dateRange: defaultDateRange()
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'select',
      label: '设备名称',
      key: 'equipmentName',
      placeholder: '请选择设备',
      isclarable: true,
      default: '',
      options: equipmentOptions.value.map((item) => ({
        label: item.equipmentName,
        value: item.equipmentName
      }))
    },
    {
      type: 'timepick',
      label: '日期',
      key: 'dateRange',
      default: defaultDateRange(),
      isclarable: false
    }
  ]
}))

const trendChartRef = ref(null)
const chartInstances = []

/** 运行时间趋势 — 多设备折线配色（与页面蓝/紫/绿/青/橙主题一致） */
const RUNTIME_TREND_PALETTE = [
  { line: '#1890ff', rgb: '24, 144, 255' },
  { line: '#722ed1', rgb: '114, 46, 209' },
  { line: '#52c41a', rgb: '82, 196, 26' },
  { line: '#13c2c2', rgb: '19, 194, 194' },
  { line: '#fa8c16', rgb: '250, 140, 22' },
  { line: '#597ef7', rgb: '89, 126, 247' },
  { line: '#eb2f96', rgb: '235, 47, 150' },
  { line: '#2f54eb', rgb: '47, 84, 235' }
]

function buildRuntimeAreaGradient(rgb) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${rgb}, 0.28)` },
    { offset: 1, color: `rgba(${rgb}, 0.03)` }
  ])
}

function buildRuntimeTrendSeries(rawSeries) {
  const singleSeries = rawSeries.length === 1
  return rawSeries.map((s, i) => {
    const theme = RUNTIME_TREND_PALETTE[i % RUNTIME_TREND_PALETTE.length]
    const pointCount = (s.data || []).length
    return {
      name: s.equipmentName,
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: pointCount > 0 && pointCount <= 20,
      data: (s.data || []).map((m) => Math.round((Number(m) / 60) * 100) / 100),
      lineStyle: {
        width: 2.5,
        color: theme.line,
        shadowColor: `rgba(${theme.rgb}, 0.28)`,
        shadowBlur: 6
      },
      itemStyle: {
        color: theme.line,
        borderColor: '#fff',
        borderWidth: 2
      },
      ...(singleSeries ? { areaStyle: { color: buildRuntimeAreaGradient(theme.rgb) } } : {})
    }
  })
}

function buildRuntimeTrendOption(d, rawSeries) {
  const axisLabel = { color: '#8c9bab', fontSize: SBFX_CHART_FONT.axis }
  return {
    color: RUNTIME_TREND_PALETTE.map((t) => t.line),
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.98)',
      borderColor: '#e8eef4',
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: '#303133', fontSize: SBFX_CHART_FONT.legend },
      axisPointer: {
        type: 'line',
        lineStyle: { color: 'rgba(24, 144, 255, 0.35)', width: 1 }
      }
    },
    legend: {
      type: 'scroll',
      top: 0,
      textStyle: { color: '#606266', fontSize: SBFX_CHART_FONT.legend },
      pageIconColor: '#1890ff',
      pageTextStyle: { color: '#909399' }
    },
    grid: { left: '2%', right: '3%', top: '18%', bottom: '8%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: d.labels || [],
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.25)' } },
      axisTick: { show: false },
      axisLabel
    },
    yAxis: {
      type: 'value',
      name: '小时',
      nameTextStyle: { color: '#5b7c9d', fontSize: SBFX_CHART_FONT.name, padding: [0, 0, 0, 4] },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel,
      splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.08)', type: 'dashed' } }
    },
    series: buildRuntimeTrendSeries(rawSeries)
  }
}

function rangeParams() {
  const dr = filters.value.dateRange || []
  return { startDate: dr[0], endDate: dr[1], equipmentName: filters.value.equipmentName || undefined }
}

function mapReportRows(rows) {
  return (rows || []).map((r) => ({
    period: r.period,
    equipmentName: r.equipmentName,
    runningHours: ((r.runningMinutes || 0) / 60).toFixed(2)
  }))
}

function search(data) {
  const range = data?.dateRange
  filters.value = {
    equipmentName: data?.equipmentName || '',
    dateRange:
      Array.isArray(range) && range.length >= 2 ? [range[0], range[1]] : defaultDateRange()
  }
  loadAll()
}

async function loadOptions() {
  try {
    equipmentOptions.value = await loadEquBaseEquipmentOptions(GetEquipmentList)
  } catch {
    equipmentOptions.value = []
  }
}

async function loadReport() {
  try {
    const p = rangeParams()
    const res = await eqOpRuntimeStatistics({ ...p, reportType: 'day' })
    const d = unwrapApi(res) || {}
    summary.value = d.summary
    reportData.value = mapReportRows(d.rows)
    reloadFusionTables()
  } catch (e) {
    ElMessage.error(e?.message || '报表加载失败')
    reportData.value = []
    reloadFusionTables()
  }
}

async function loadTrend() {
  await nextTick()
  await new Promise((r) => setTimeout(r, 150))
  try {
    const p = rangeParams()
    const trendParams = {
      ...p,
      equipmentNames: filters.value.equipmentName || undefined
    }
    const res = await eqOpRuntimeTrend(trendParams)
    const d = unwrapApi(res) || {}
    disposeCharts(chartInstances)
    if (!trendChartRef.value) return
    const chart = echarts.init(trendChartRef.value)
    chartInstances.push(chart)
    const rawSeries = d.series || []
    const hasPoints = rawSeries.some((s) => (s.data || []).some((m) => Number(m) > 0))
    chart.setOption(
      hasPoints ? buildRuntimeTrendOption(d, rawSeries) : emptyChart('该周期暂无运行时间趋势数据')
    )
    chart.resize()
  } catch (e) {
    disposeCharts(chartInstances)
    console.error('运行时间趋势加载失败', e)
  }
}

async function loadFusion() {
  try {
    const p = rangeParams()
    const [feederRes, maintRes, maintListRes] = await Promise.all([
      feederStatistics(p),
      plantMaintStatistics(p),
      plantMaintList({ ...p, pageNo: 1, pageSize: 50 })
    ])
    const fb = unwrapApi(feederRes) || {}
    fusionFeeder.value = fb
    fusionMaint.value = unwrapApi(maintRes) || {}
    feederRankRows.value = (fb.rankByFeeder || []).map((x) => ({
      name: feederDisplayName(x),
      hours: ((x.minutes || 0) / 60).toFixed(2)
    }))
    maintRows.value = unwrapApi(maintListRes)?.records || []
    reloadFusionTables()
  } catch {
    fusionFeeder.value = { summary: null, rankByFeeder: [] }
    fusionMaint.value = { summary: null }
    feederRankRows.value = []
    maintRows.value = []
    reloadFusionTables()
  }
}

async function loadAll() {
  loading.value = true
  await Promise.all([loadReport(), loadTrend(), loadFusion()])
  loading.value = false
}

function onResize() {
  chartInstances.forEach((c) => c?.resize())
}

onMounted(async () => {
  await loadOptions()
  loadAll()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeCharts(chartInstances)
})
</script>

<style scoped lang="less">
@import './sbfx-typography.less';

.rs-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  min-height: 100%;
  padding-bottom: calc(8 * 100vh / var(--design-h));
}

.rs-header {
  flex-shrink: 0;
  width: 100%;

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }
}

.rs-section {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;

  &__head {
    display: flex;
    align-items: center;
    gap: calc(10 * 100vw / var(--design-w));
    flex-shrink: 0;
    min-width: 0;
  }

  &__accent {
    flex-shrink: 0;
    width: calc(3 * 100vw / var(--design-w));
    height: calc(16 * 100vh / var(--design-h));
    border-radius: calc(2 * 100vw / var(--design-w));

    &--blue {
      background: linear-gradient(180deg, #69b1ff 0%, #1890ff 100%);
    }

    &--purple {
      background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    }
  }

  &__title {
    display: inline-flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    margin: 0;
    font-size: var(--sbfx-font-section);
    font-weight: 600;
    line-height: 1.4;
    color: #303133;

    .el-icon {
      flex-shrink: 0;
      font-size: var(--sbfx-font-section-icon);
    }
  }

  &--trend .rs-section__title .el-icon {
    color: #1890ff;
  }

  &--fusion .rs-section__title .el-icon {
    color: #722ed1;
  }

  &--report .rs-section__title .el-icon {
    color: #1890ff;
  }
}

.rs-panel {
  min-width: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;

  &--chart {
    border-color: rgba(24, 144, 255, 0.14);
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
  }

  &--trend {
    border-color: rgba(24, 144, 255, 0.14);
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }

  &--feeder {
    border-color: rgba(114, 46, 209, 0.12);
    background: linear-gradient(180deg, #faf8fc 0%, #fff 100%);
  }

  &--maint {
    border-color: rgba(250, 140, 22, 0.14);
    background: linear-gradient(180deg, #fffdf8 0%, #fff 100%);
  }

  &--report {
    border-color: rgba(24, 144, 255, 0.12);
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
  }

  &--table {
    display: flex;
    flex-direction: column;
    border-color: rgba(24, 144, 255, 0.1);
  }

  &__title {
    margin-bottom: calc(10 * 100vh / var(--design-h));
    font-size: var(--sbfx-font-panel);
    font-weight: 600;
    line-height: 1.4;
    color: #303133;

    &--purple {
      color: #531dab;
    }

    &--gold {
      color: #d48806;
    }

    &--blue {
      color: #096dd9;
    }
  }
}

.rs-chart-wrap {
  position: relative;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 42%;
    height: 55%;
    pointer-events: none;
  }

  &--blue {
    border-color: rgba(24, 144, 255, 0.14);
    background: linear-gradient(165deg, #f7fbff 0%, #f0f7ff 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(105, 177, 255, 0.16) 0%, transparent 70%);
    }

    .rs-chart-wrap__accent {
      border-color: rgba(24, 144, 255, 0.42);
    }
  }

  &--large {
    padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  }

  &__accent {
    position: absolute;
    width: calc(12 * 100vw / var(--design-w));
    height: calc(12 * 100vw / var(--design-w));
    pointer-events: none;
    border-style: solid;
    z-index: 2;
    opacity: 0.85;

    &--tl {
      top: calc(6 * 100vh / var(--design-h));
      left: calc(6 * 100vw / var(--design-w));
      border-width: 2px 0 0 2px;
    }

    &--br {
      right: calc(6 * 100vw / var(--design-w));
      bottom: calc(6 * 100vh / var(--design-h));
      border-width: 0 2px 2px 0;
    }
  }
}

.rs-chart-body {
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.55);
  box-sizing: border-box;
}

.rs-chart-dom {
  width: 100%;

  &--large {
    min-height: max(280px, v-bind(trendChartHeight));
    height: max(280px, v-bind(trendChartHeight));
  }
}

.rs-kpi-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
}

.rs-kpi-card {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid transparent;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.06);

  &::after {
    content: '';
    position: absolute;
    top: -28%;
    right: -12%;
    width: 58%;
    height: 85%;
    pointer-events: none;
  }

  &__icon {
    position: relative;
    z-index: 1;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: calc(44 * 100vw / var(--design-w));
    height: calc(44 * 100vw / var(--design-w));
    border-radius: calc(10 * 100vw / var(--design-w));
    color: #fff;

    .el-icon {
      font-size: var(--sbfx-font-kpi-value);
    }
  }

  &__content {
    position: relative;
    z-index: 1;
    min-width: 0;
  }

  &__label {
    font-size: var(--sbfx-font-kpi-label);
    line-height: 1.4;
    color: #64748b;
  }

  &__value {
    margin-top: calc(4 * 100vh / var(--design-h));
    font-size: var(--sbfx-font-metric-value);
    font-weight: 600;
    line-height: 1.3;
  }

  &__unit {
    margin-left: calc(4 * 100vw / var(--design-w));
    font-size: var(--sbfx-font-caption);
    font-weight: 500;
  }

  &__sep {
    margin: 0 calc(4 * 100vw / var(--design-w));
    font-weight: 400;
    color: #909399;
  }

  &--blue {
    background: linear-gradient(135deg, #edf6ff 0%, #f8fbff 55%, #ffffff 100%);
    border-color: rgba(24, 144, 255, 0.16);

    &::after {
      background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.2) 0%, transparent 72%);
    }

    .rs-kpi-card__icon {
      background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(24, 144, 255, 0.32);
    }

    .rs-kpi-card__value {
      color: #096dd9;
    }
  }

  &--green {
    background: linear-gradient(135deg, #f0faeb 0%, #f9fff5 55%, #ffffff 100%);
    border-color: rgba(82, 196, 26, 0.16);

    &::after {
      background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.16) 0%, transparent 72%);
    }

    .rs-kpi-card__icon {
      background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(82, 196, 26, 0.32);
    }

    .rs-kpi-card__value {
      color: #389e0d;
    }
  }

  &--purple {
    background: linear-gradient(135deg, #f6f0ff 0%, #fbf8ff 55%, #ffffff 100%);
    border-color: rgba(114, 46, 209, 0.16);

    &::after {
      background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.16) 0%, transparent 72%);
    }

    .rs-kpi-card__icon {
      background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(114, 46, 209, 0.32);
    }

    .rs-kpi-card__value {
      color: #531dab;
    }
  }

  &--gold {
    background: linear-gradient(135deg, #fff8e8 0%, #fffdf5 55%, #ffffff 100%);
    border-color: rgba(250, 173, 20, 0.18);

    &::after {
      background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.18) 0%, transparent 72%);
    }

    .rs-kpi-card__icon {
      background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(250, 173, 20, 0.35);
    }

    .rs-kpi-card__value {
      color: #d48806;
    }
  }
}

.rs-fusion-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  min-width: 0;

  @media (max-width: 1400px) {
    grid-template-columns: 1fr;
  }
}

.rs-table-wrap {
  flex: 1;
  min-height: calc(220 * 100vh / var(--design-h));
  height: v-bind(fusionTableWrapHeight);
  display: flex;
  flex-direction: column;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  overflow: hidden;
  box-sizing: border-box;
  .sbfx-tablepage-typography();

  &--feeder {
    border-color: rgba(114, 46, 209, 0.12);
  }

  &--maint {
    border-color: rgba(250, 140, 22, 0.14);
  }

  &--report {
    border-color: rgba(24, 144, 255, 0.12);
  }

  .rs-table-page,
  :deep(.v-tablepage) {
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100% !important;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #f0f7ff;
  }

  &--feeder :deep(.v-tablepage__table .el-table) {
    --app-list-table-header-bg: #f9f0ff;
    --app-list-table-row-stripe-bg: #fcfafd;
    --app-list-table-row-hover-bg: #f3e8ff;
  }

  &--maint :deep(.v-tablepage__table .el-table) {
    --app-list-table-header-bg: #fff7e6;
    --app-list-table-row-stripe-bg: #fffdf8;
    --app-list-table-row-hover-bg: #fff1d6;
  }

  &--report :deep(.v-tablepage__table .el-table) {
    --app-list-table-header-bg: #e6f4ff;
    --app-list-table-row-stripe-bg: #f7fbff;
    --app-list-table-row-hover-bg: #d6ebff;
  }

  :deep(.rs-table-summary-row) {
    font-weight: 600;
    color: #096dd9;
    background: #eef6ff !important;
  }

  :deep(.rs-table-summary-row td.el-table__cell) {
    background: #eef6ff !important;
  }
}
</style>
