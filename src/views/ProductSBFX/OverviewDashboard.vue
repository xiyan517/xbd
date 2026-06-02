<template>
  <div class="overview-dashboard" v-loading="loading">
    <div class="kpi-grid">
      <div
        v-for="item in kpiList"
        :key="item.label"
        class="kpi-card"
        :class="`kpi-card--${item.theme}`"
      >
        <div class="kpi-icon">
          <el-icon :size="32"><DataLine /></el-icon>
        </div>
        <div class="kpi-content">
          <div class="kpi-value">{{ item.value }}</div>
          <div class="kpi-label">{{ item.label }}</div>
          <div v-if="item.hint" class="kpi-hint">{{ item.hint }}</div>
        </div>
      </div>
    </div>

  
    <div class="trend-row">
      <div class="status-panel status-panel--downtime trend-row__downtime">
        <div class="status-panel__head">
          <span class="status-panel__accent status-panel__accent--red" aria-hidden="true"></span>
          <h3 class="status-panel__title">
            <el-icon><Warning /></el-icon>
            近期停车记录
          </h3>
        </div>
        <div class="status-panel__body status-panel__body--scroll">
          <div class="downtime-list-wrap">
            <ul v-if="downtimeList.length" class="downtime-list">
              <li
                v-for="(item, index) in downtimeList"
                :key="item.id"
                class="downtime-item"
              >
                <span
                  class="downtime-item__rank"
                  :class="{ 'downtime-item__rank--top': index < 3 }"
                >
                  {{ index + 1 }}
                </span>
                <div class="downtime-item__main">
                  <div class="downtime-name" :title="item.name">{{ item.name }}</div>
                  <el-tag
                    :type="causeTagType(item.cause)"
                    size="small"
                    effect="light"
                    class="downtime-tag"
                  >
                    {{ item.cause || '-' }}
                  </el-tag>
                </div>
                <span class="downtime-duration">{{ item.durationText }}</span>
              </li>
            </ul>
            <el-empty v-else class="downtime-empty" description="暂无停车记录" :image-size="72" />
          </div>
        </div>
      </div>
      <div class="trend-panel">
        <div class="trend-panel__head">
          <div class="trend-panel__head-main">
            <span class="trend-panel__accent" aria-hidden="true"></span>
            <h3 class="trend-panel__title">
              <el-icon><TrendCharts /></el-icon>
              停车趋势
            </h3>
          </div>
          <el-radio-group
            v-model="trendPeriod"
            size="small"
            class="trend-period-group"
            @change="loadTrendOnly"
          >
            <el-radio-button label="month">本月</el-radio-button>
            <el-radio-button label="6month">近6月</el-radio-button>
          </el-radio-group>
        </div>
        <div class="trend-chart-wrap">
          <span class="trend-chart-wrap__accent trend-chart-wrap__accent--tl" aria-hidden="true"></span>
          <span class="trend-chart-wrap__accent trend-chart-wrap__accent--br" aria-hidden="true"></span>
          <div class="trend-chart-body">
            <div ref="trendChartRef" class="trend-chart-dom"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="status-row">
      <div class="status-panel status-panel--running">
        <div class="status-panel__head">
          <span class="status-panel__accent status-panel__accent--blue" aria-hidden="true"></span>
          <h3 class="status-panel__title">
            <el-icon><Trophy /></el-icon>
            运行时间 TOP
          </h3>
        </div>
        <div class="status-panel__body">
          <div class="status-table-wrap">
            <TablePage
              ref="runningTableRef"
              class="status-table-page"
              :table-height="0"
              :table-params="runningTopTableParams"
            />
          </div>
        </div>
      </div>
      <div class="today-panel status-row__today">
        <div class="today-panel__head">
          <div class="today-panel__head-main">
            <span class="today-panel__accent" aria-hidden="true"></span>
            <h3 class="today-panel__title">
              <el-icon><PieChart /></el-icon>
              本周期概况
            </h3>
          </div>
        </div>
        <div class="today-metrics-row">
          <div class="today-stat today-stat--fault">
            <div class="today-stat__value">{{ todayStats.faultCount }}</div>
            <div class="today-stat__label">停车次数</div>
          </div>
          <div class="today-stat today-stat--hours">
            <div class="today-stat__value">{{ todayStats.downtimeHours }}</div>
            <div class="today-stat__label">停车总时长(h)</div>
          </div>
          <div class="today-ratio__item today-ratio__item--planned">
            <span class="today-ratio__value">{{ todayStats.plannedRatio }}%</span>
            <span class="today-ratio__label">计划性（检修）</span>
          </div>
          <div class="today-ratio__item today-ratio__item--unplanned">
            <span class="today-ratio__value">{{ todayStats.unplannedRatio }}%</span>
            <span class="today-ratio__label">非计划停车</span>
          </div>
        </div>
        <div class="today-chart-wrap">
          <span class="today-chart-wrap__accent today-chart-wrap__accent--tl" aria-hidden="true"></span>
          <span class="today-chart-wrap__accent today-chart-wrap__accent--br" aria-hidden="true"></span>
          <div class="today-chart-body">
            <div ref="todayChartRef" class="today-chart-dom"></div>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import dayjs from 'dayjs'
import { ElEmpty } from 'element-plus'
import * as echarts from 'echarts'
import { DataLine, Trophy, Warning, TrendCharts, PieChart } from '@element-plus/icons-vue'
import { equipmentDashboard } from '@/api/plantDashboards'
import {
  eqOpDowntimeAnalysis,
  eqOpDowntimeList,
  eqOpRuntimeList
} from '@/api/equipmentOperation'
import { feederStatistics } from '@/api/feederOperation'
import { unwrapApi, causeTagType, emptyChart, disposeCharts, SBFX_CHART_FONT } from './eqOpShared'

const props = defineProps({
  tabVisible: { type: Boolean, default: true }
})

const loading = ref(false)
const kpiList = ref([])
const runningTopList = ref([])
const downtimeList = ref([])
const todayStats = ref({
  faultCount: 0,
  downtimeHours: '0',
  plannedRatio: 0,
  unplannedRatio: 0
})

const trendPeriod = ref('month')
const runningTableRef = ref(null)
const runningTableWrapHeight = 'calc(280 * 100vh / var(--design-h))'
/** 停车列表可视高度 ≈ 4.5 条（含条间距与容器内边距） */
const downtimeListWrapHeight =
  'calc((4.5 * 70 + 4 * 8 + 16) * 100vh / var(--design-h))'

const runningTopTableParams = computed(() => ({
  rowNumber: true,
  rows: runningTopList.value,
  toolbar: [],
  columns: [
    { name: '设备', key: 'name', align: 'center' },
    { name: '运行时长', key: 'runtimeText', width: '', align: 'center' },
  ],
}))

function reloadRunningTable() {
  nextTick(() => runningTableRef.value?.reloadTable())
}
const trendChartRef = ref(null)
const todayChartRef = ref(null)
const chartInstances = []
let todayChart = null

const today = dayjs().format('YYYY-MM-DD')
const monthStart = dayjs().startOf('month').format('YYYY-MM-DD')
const monthEnd = dayjs().endOf('month').format('YYYY-MM-DD')

function trendRange() {
  if (trendPeriod.value === '6month') {
    return {
      startDate: dayjs().subtract(5, 'month').startOf('month').format('YYYY-MM-DD'),
      endDate: today
    }
  }
  return { startDate: monthStart, endDate: today }
}

function formatMinutes(m) {
  const h = Math.floor(m / 60)
  const mins = m % 60
  return h > 0 ? `${h}小时${mins}分` : `${mins}分钟`
}

function feederLabel(x) {
  return [x.feederType, x.feederNo].filter(Boolean).join('-') || x.feederNo || '给煤机'
}

const TREND_CHART_COLOR = '#fa8c16'

function renderTrend(trend) {
  if (!trendChartRef.value) return
  const chart = echarts.init(trendChartRef.value)
  chartInstances.push(chart)
  chart.setOption(
    trend.length
      ? {
          tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            borderColor: '#e8eef4',
            borderWidth: 1,
            padding: [8, 12],
            textStyle: { color: '#303133', fontSize: SBFX_CHART_FONT.legend },
            axisPointer: {
              type: 'line',
              lineStyle: { color: 'rgba(250, 140, 22, 0.45)', width: 1 },
            },
          },
          grid: {
            left: '2%',
            right: '3%',
            top: '16%',
            bottom: '6%',
            containLabel: true,
          },
          xAxis: {
            type: 'category',
            boundaryGap: false,
            data: trend.map((x) => dayjs(x.date).format('MM-DD')),
            axisLine: { lineStyle: { color: 'rgba(250, 140, 22, 0.35)' } },
            axisTick: { show: false },
            axisLabel: { color: '#909399', fontSize: SBFX_CHART_FONT.axis, margin: 10 },
          },
          yAxis: {
            type: 'value',
            name: '分钟',
            nameTextStyle: { color: '#909399', fontSize: SBFX_CHART_FONT.axis, padding: [0, 0, 0, 4] },
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: '#909399', fontSize: SBFX_CHART_FONT.axis },
            splitLine: { lineStyle: { color: 'rgba(0, 0, 0, 0.06)', type: 'dashed' } },
          },
          series: [
            {
              type: 'line',
              name: '停车时长',
              data: trend.map((x) => x.totalDurationMinutes),
              smooth: true,
              symbol: 'circle',
              symbolSize: 6,
              showSymbol: trend.length <= 20,
              lineStyle: { width: 2.5, color: TREND_CHART_COLOR },
              itemStyle: {
                color: TREND_CHART_COLOR,
                borderColor: '#fff',
                borderWidth: 2,
              },
              areaStyle: {
                color: {
                  type: 'linear',
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: 'rgba(250, 140, 22, 0.32)' },
                    { offset: 1, color: 'rgba(250, 140, 22, 0.03)' },
                  ],
                },
              },
            },
          ],
        }
      : emptyChart('暂无停车趋势数据')
  )
}

/** 饼图 3D 渐变：light / main / dark */
const PIE_THEME_PLANNED = { light: '#b7eb8f', main: '#52c41a', dark: '#237804' }
const PIE_THEME_UNPLANNED = { light: '#ff9c9c', main: '#ff4d4f', dark: '#a8071a' }

const CAUSE_PIE_THEMES = {
  检修维护: PIE_THEME_PLANNED,
  机械故障: { light: '#ffbb96', main: '#fa541c', dark: '#ad2102' },
  电气故障: { light: '#ffe58f', main: '#faad14', dark: '#ad6800' },
  工艺问题: { light: '#91d5ff', main: '#1890ff', dark: '#096dd9' },
  操作失误: { light: '#adc6ff', main: '#597ef7', dark: '#1d39c4' },
  外部因素: { light: '#d3adf7', main: '#9254de', dark: '#531dab' },
  未分类: { light: '#d9d9d9', main: '#8c8c8c', dark: '#434343' },
}

const CAUSE_PIE_THEMES_FALLBACK = [
  PIE_THEME_PLANNED,
  PIE_THEME_UNPLANNED,
  { light: '#ffe58f', main: '#faad14', dark: '#ad6800' },
  { light: '#91d5ff', main: '#1890ff', dark: '#096dd9' },
  { light: '#d3adf7', main: '#9254de', dark: '#531dab' },
  { light: '#87e8de', main: '#13c2c2', dark: '#006d75' },
]

function makePie3DGradient(theme) {
  return {
    type: 'linear',
    x: 0,
    y: 0,
    x2: 0.38,
    y2: 1,
    colorStops: [
      { offset: 0, color: theme.light },
      { offset: 0.48, color: theme.main },
      { offset: 1, color: theme.dark },
    ],
  }
}

function themeForCause(cause, index = 0) {
  return CAUSE_PIE_THEMES[cause] || CAUSE_PIE_THEMES_FALLBACK[index % CAUSE_PIE_THEMES_FALLBACK.length]
}

function buildPieSlice(value, name, theme, layer = 'main') {
  if (layer === 'shadow') {
    return {
      value,
      name,
      itemStyle: {
        color: theme.dark,
        opacity: 0.42,
        borderWidth: 0,
      },
    }
  }
  return {
    value,
    name,
    itemStyle: {
      color: makePie3DGradient(theme),
      borderColor: 'rgba(255, 255, 255, 0.95)',
      borderWidth: 2,
      shadowBlur: 16,
      shadowColor: 'rgba(15, 35, 75, 0.22)',
      shadowOffsetY: 6,
    },
  }
}

/** 返回主层 + 底层（伪 3D 厚度）数据 */
function buildTodayPieLayers(byCause = []) {
  const main = []
  const shadow = []
  const planned = todayStats.value.plannedRatio || 0
  const unplanned = todayStats.value.unplannedRatio || 0

  if (planned + unplanned > 0) {
    main.push(buildPieSlice(planned, '计划性', PIE_THEME_PLANNED, 'main'))
    main.push(buildPieSlice(unplanned, '非计划', PIE_THEME_UNPLANNED, 'main'))
    shadow.push(buildPieSlice(planned, '计划性', PIE_THEME_PLANNED, 'shadow'))
    shadow.push(buildPieSlice(unplanned, '非计划', PIE_THEME_UNPLANNED, 'shadow'))
    return { main, shadow }
  }

  ;(byCause || [])
    .filter((x) => (x.totalDurationMinutes || 0) > 0)
    .forEach((x, i) => {
      const theme = themeForCause(x.cause, i)
      const name = x.cause || '未分类'
      const val = x.totalDurationMinutes
      main.push(buildPieSlice(val, name, theme, 'main'))
      shadow.push(buildPieSlice(val, name, theme, 'shadow'))
    })
  return { main, shadow }
}

function renderTodayPie(byCause = [], retry = 0) {
  if (!todayChartRef.value) return
  const el = todayChartRef.value
  if ((!el.clientWidth || !el.clientHeight) && retry < 8) {
    nextTick(() => renderTodayPie(byCause, retry + 1))
    return
  }
  if (todayChart) {
    todayChart.dispose()
    const idx = chartInstances.indexOf(todayChart)
    if (idx >= 0) chartInstances.splice(idx, 1)
  }
  todayChart = echarts.init(el)
  chartInstances.push(todayChart)
  const { main: pieMain, shadow: pieShadow } = buildTodayPieLayers(byCause)
  const hasData = pieMain.length > 0 && pieMain.some((d) => d.value > 0)
  const usePercentTooltip = (todayStats.value.plannedRatio || 0) + (todayStats.value.unplannedRatio || 0) > 0
  const pieCenterX = '42%'
  const pieCenterY = '52%'

  todayChart.setOption(
    hasData
      ? {
          tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            borderColor: '#e8eef4',
            borderWidth: 1,
            textStyle: { color: '#303133', fontSize: SBFX_CHART_FONT.legend },
            formatter: usePercentTooltip ? '{b}：{c}% ({d}%)' : '{b}：{c} 分钟 ({d}%)',
          },
          legend: {
            orient: 'vertical',
            top: 8,
            right: 8,
            left: 'auto',
            bottom: 'auto',
            data: pieMain.map((d) => d.name),
            itemWidth: 10,
            itemHeight: 10,
            itemGap: 8,
            padding: [4, 6],
            textStyle: { color: '#606266', fontSize: SBFX_CHART_FONT.axis },
          },
          graphic: [
            {
              type: 'ellipse',
              left: '22%',
              top: '58%',
              shape: { cx: 0, cy: 0, rx: 72, ry: 10 },
              style: {
                fill: 'rgba(15, 35, 75, 0.08)',
                shadowBlur: 8,
                shadowColor: 'rgba(15, 35, 75, 0.12)',
                shadowOffsetY: 2,
              },
              z: 0,
              silent: true,
            },
          ],
          series: [
            {
              name: 'pie-shadow',
              type: 'pie',
              z: 1,
              silent: true,
              radius: ['38%', '60%'],
              center: [pieCenterX, '56%'],
              label: { show: false },
              labelLine: { show: false },
              animation: false,
              data: pieShadow,
            },
            {
              name: 'pie-main',
              type: 'pie',
              z: 2,
              radius: ['40%', '62%'],
              center: [pieCenterX, pieCenterY],
              avoidLabelOverlap: true,
              itemStyle: {
                borderRadius: 4,
              },
              emphasis: {
                scale: true,
                scaleSize: 10,
                itemStyle: {
                  shadowBlur: 22,
                  shadowOffsetY: 10,
                  shadowColor: 'rgba(15, 35, 75, 0.28)',
                },
              },
              label: {
                show: true,
                formatter: '{b}\n{d}%',
                fontSize: SBFX_CHART_FONT.axis,
                color: '#303133',
                lineHeight: 16,
                textBorderColor: '#fff',
                textBorderWidth: 2,
              },
              labelLine: {
                length: 10,
                length2: 8,
                smooth: true,
                lineStyle: { color: 'rgba(0, 0, 0, 0.12)', width: 1 },
              },
              data: pieMain,
            },
          ],
        }
      : emptyChart('暂无占比数据'),
    true
  )
  nextTick(() => {
    requestAnimationFrame(() => todayChart?.resize())
  })
}

function applyTodayStatsFromAnalysis(analysis) {
  const trend = analysis.trend || []
  const periodFaultCnt = trend.reduce((n, x) => n + (x.totalCount || 0), 0)
  const totalMin = trend.reduce((sum, x) => sum + (x.totalDurationMinutes || 0), 0)
  const byCause = analysis.byCause || []
  const planned = byCause.find((x) => x.cause === '检修维护')?.totalDurationMinutes || 0
  const unplanned = Math.max(0, totalMin - planned)
  todayStats.value = {
    faultCount: periodFaultCnt,
    downtimeHours: (totalMin / 60).toFixed(1),
    plannedRatio: totalMin > 0 ? Math.round((planned / totalMin) * 100) : 0,
    unplannedRatio: totalMin > 0 ? Math.round((unplanned / totalMin) * 100) : 0
  }
}

async function loadTrendOnly() {
  try {
    const analysis = unwrapApi(await eqOpDowntimeAnalysis(trendRange())) || {}
    applyTodayStatsFromAnalysis(analysis)
    await nextTick()
    const keep = todayChart
    disposeCharts(chartInstances.filter((c) => c !== keep))
    renderTrend(analysis.trend || [])
    renderTodayPie(analysis.byCause || [])
  } catch (err) {
    console.error(err)
    renderTrend([])
    renderTodayPie([])
  }
}

async function loadDashboard() {
  loading.value = true
  const range = trendRange()
  try {
    const [dashRes, analysisRes, listRes, runtimeRes, feederRes] = await Promise.all([
      equipmentDashboard({ startDate: monthStart, endDate: today }),
      eqOpDowntimeAnalysis(range),
      eqOpDowntimeList({ startDate: monthStart, endDate: today, pageNo: 1, pageSize: 8 }),
      eqOpRuntimeList({ startDate: monthStart, endDate: monthEnd, pageNo: 1, pageSize: 200 }),
      feederStatistics({ startDate: monthStart, endDate: today })
    ])

    const dashBody = unwrapApi(dashRes) || {}
    const analysis = unwrapApi(analysisRes) || {}
    const records = unwrapApi(listRes)?.records || []
    const runtimeRows = unwrapApi(runtimeRes)?.records || []
    const feederBody = unwrapApi(feederRes) || {}

    const s = dashBody.summary || {}
    const trend = analysis.trend || []
    const periodFaultCnt = trend.reduce((n, x) => n + (x.totalCount || 0), 0)

    const fs = feederBody.summary || {}
    const feederMin = fs.totalMinutes || 0
    const goodCnt = s.goodEquipmentCount ?? 0
    const totalCnt = s.totalEquipmentCount ?? 0

    kpiList.value = [
      {
        label: '设备完好率',
        value: `${s.availability ?? '-'}%`,
        hint: totalCnt > 0 ? `完好 ${goodCnt} / 共 ${totalCnt} 台（全生命周期设备）` : '请先在全生命周期维护设备信息',
        theme: 'blue',
      },
      {
        label: '设备利用率',
        value: `${s.utilization ?? '-'}%`,
        hint: '运行时长 ÷ 总时长',
        theme: 'green',
      },
      { label: '平均无故障间隔', value: `${s.mtbf ?? '-'}h`, theme: 'gold' },
      { label: '停车次数', value: `${s.totalFaults ?? periodFaultCnt}`, theme: 'red' },
      { label: '给煤机运行', value: `${(feederMin / 60).toFixed(1)}h`, theme: 'purple' },
    ]

    const byEq = {}
    runtimeRows.forEach((r) => {
      const k = (r.equipmentName || '').trim()
      if (!k) return
      byEq[k] = (byEq[k] || 0) + (r.runningMinutes || 0)
    })
    ;(feederBody.rankByFeeder || []).forEach((x) => {
      const name = feederLabel(x)
      byEq[name] = (byEq[name] || 0) + (x.minutes || 0)
    })
    runningTopList.value = Object.entries(byEq)
      .map(([name, min]) => ({ name, runtimeText: formatMinutes(min), min }))
      .sort((a, b) => b.min - a.min)
      .slice(0, 5)
    reloadRunningTable()

    downtimeList.value = [...records]
      .sort((a, b) => (b.durationMinutes || 0) - (a.durationMinutes || 0))
      .slice(0, 8)
      .map((r) => ({
        id: r.id,
        name: r.equipment,
        durationText: `${r.durationHours ?? 0}h`,
        cause: r.causeCategory
      }))

    applyTodayStatsFromAnalysis(analysis)

    await nextTick()
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        disposeCharts(chartInstances)
        todayChart = null
        renderTrend(trend)
        renderTodayPie(analysis.byCause || [])
      })
    })
  } catch (err) {
    console.error(err)
    kpiList.value = []
    runningTopList.value = []
    reloadRunningTable()
    downtimeList.value = []
    disposeCharts(chartInstances)
    todayChart = null
    renderTrend([])
    renderTodayPie([])
  } finally {
    loading.value = false
  }
}

function onResize() {
  chartInstances.forEach((c) => c?.resize())
}

onMounted(() => {
  if (props.tabVisible) loadDashboard()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeCharts(chartInstances)
  todayChart = null
})

watch(
  () => props.tabVisible,
  (v) => {
    if (v) loadDashboard()
  }
)
</script>

<style scoped lang="less">
@import '../ProductSBJK/sbjk-scroll.less';
@import './sbfx-typography.less';

.overview-dashboard {
  padding: 0;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}
@media (max-width: 1400px) {
  .kpi-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
.kpi-card {
  position: relative;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  display: flex;
  align-items: center;
  gap: calc(12 * 100vw / var(--design-w));
  border: 1px solid transparent;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.06);
  box-sizing: border-box;

  &::after {
    content: '';
    position: absolute;
    top: -28%;
    right: -12%;
    width: 58%;
    height: 85%;
    pointer-events: none;
  }
}

.kpi-card--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);
  border-color: rgba(24, 144, 255, 0.12);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .kpi-icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .kpi-value {
    color: #096dd9;
  }
}

.kpi-card--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);
  border-color: rgba(82, 196, 26, 0.12);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .kpi-icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(82, 196, 26, 0.32);
  }

  .kpi-value {
    color: #389e0d;
  }
}

.kpi-card--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);
  border-color: rgba(250, 173, 20, 0.14);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .kpi-icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .kpi-value {
    color: #d48806;
  }
}

.kpi-card--red {
  background: linear-gradient(135deg, #fff1f0 0%, #fffafa 52%, #ffece8 100%);
  border-color: rgba(245, 34, 45, 0.12);

  &::after {
    background: radial-gradient(ellipse at center, rgba(245, 34, 45, 0.16) 0%, transparent 72%);
  }

  .kpi-icon {
    background: linear-gradient(180deg, #ff9c9c 0%, #f5222d 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(245, 34, 45, 0.28);
  }

  .kpi-value {
    color: #cf1322;
  }
}

.kpi-card--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);
  border-color: rgba(114, 46, 209, 0.12);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .kpi-icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.32);
  }

  .kpi-value {
    color: #531dab;
  }
}

.kpi-icon {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(48 * 100vw / var(--design-w));
  height: calc(48 * 100vw / var(--design-w));
  border-radius: calc(10 * 100vw / var(--design-w));
  color: #fff;
}

.kpi-content {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.kpi-value {
  font-size: var(--sbfx-font-kpi-value);
  font-weight: 600;
  line-height: 1.3;
}
.kpi-label {
  font-size: var(--sbfx-font-kpi-label);
  color: #64748b;
}
.kpi-hint {
  font-size: var(--sbfx-font-kpi-hint);
  color: #94a3b8;
  margin-top: 4px;
}
.status-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(20 * 100vh / var(--design-h));
  min-width: 0;

  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
}

.status-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: calc(280 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;
}

.status-panel--running {
  border-color: rgba(24, 144, 255, 0.14);
}

.status-panel--downtime {
  border-color: rgba(245, 34, 45, 0.1);
  max-height: calc(360 * 100vh / var(--design-h));
  overflow: hidden;
}

.status-panel__head {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  flex-shrink: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
  min-width: 0;
}

.status-panel__accent {
  flex-shrink: 0;
  width: calc(3 * 100vw / var(--design-w));
  height: calc(16 * 100vh / var(--design-h));
  border-radius: calc(2 * 100vw / var(--design-w));

  &--blue {
    background: linear-gradient(180deg, #69b1ff 0%, #1890ff 100%);
  }

  &--red {
    background: linear-gradient(180deg, #ff9c9c 0%, #f5222d 100%);
  }
}

.status-panel__title {
  display: inline-flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin: 0;
  min-width: 0;
  font-size: var(--sbfx-font-section);
  font-weight: 600;
  line-height: 1.4;
  color: #303133;

  .el-icon {
    flex-shrink: 0;
    font-size: var(--sbfx-font-section-icon);
  }
}

.status-panel--running .status-panel__title .el-icon {
  color: #1890ff;
}

.status-panel--downtime .status-panel__title .el-icon {
  color: #f5222d;
}

.status-panel__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.status-panel__body--scroll {
  overflow: hidden;
}

.status-table-wrap {
  flex: 1;
  min-height: calc(160 * 100vh / var(--design-h));
  height: v-bind(runningTableWrapHeight);
  display: flex;
  flex-direction: column;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  overflow: hidden;
  box-sizing: border-box;
  .sbfx-tablepage-typography();

  .status-table-page,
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
}

.downtime-scroll-y() {
  scrollbar-width: thin;
  scrollbar-color: rgba(245, 34, 45, 0.38) #f0f2f5;

  &::-webkit-scrollbar {
    width: calc(6 * 100vw / var(--design-w));
  }

  &::-webkit-scrollbar-track {
    background: #f0f2f5;
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  &::-webkit-scrollbar-thumb {
    background-color: rgba(245, 34, 45, 0.3);
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  &::-webkit-scrollbar-thumb:hover {
    background-color: rgba(245, 34, 45, 0.48);
  }
}

.downtime-list-wrap {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
    calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  box-sizing: border-box;
  .downtime-scroll-y();
}

.downtime-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.downtime-item {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
  background: linear-gradient(90deg, #fafbfc 0%, #fff 100%);
  border: 1px solid #e8eef4;
  border-radius: calc(6 * 100vw / var(--design-w));
  box-sizing: border-box;
  transition:
    border-color 0.2s,
    box-shadow 0.2s,
    transform 0.2s;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    border-color: rgba(245, 34, 45, 0.2);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(245, 34, 45, 0.1);
    transform: translateY(calc(-1 * 100vh / var(--design-h)));
  }
}

.downtime-item__rank {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: max(26px, calc(28 * 100vw / var(--design-w)));
  height: max(26px, calc(28 * 100vw / var(--design-w)));
  border-radius: calc(6 * 100vw / var(--design-w));
  font-size: var(--sbfx-font-caption);
  font-weight: 700;
  line-height: 1;
  color: #909399;
  background: #f0f2f5;

  &--top {
    color: #fff;
    background: linear-gradient(180deg, #ff9c9c 0%, #f5222d 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      rgba(245, 34, 45, 0.25);
  }
}

.downtime-item__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: calc(6 * 100vh / var(--design-h));
}

.downtime-name {
  width: 100%;
  font-size: var(--sbfx-font-body);
  font-weight: 600;
  line-height: 1.4;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.downtime-tag {
  max-width: 100%;

  :deep(.el-tag__content) {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.downtime-duration {
  flex-shrink: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  font-size: var(--sbfx-font-caption);
  font-weight: 600;
  line-height: 1.3;
  color: #cf1322;
  white-space: nowrap;
  background: #fff1f0;
  border: 1px solid rgba(245, 34, 45, 0.12);
  border-radius: calc(12 * 100vw / var(--design-w));
}

.downtime-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(120 * 100vh / var(--design-h));
  padding: calc(16 * 100vh / var(--design-h)) 0;

  :deep(.el-empty__description) {
    font-size: var(--sbfx-font-caption);
    color: #94a3b8;
  }
}

.trend-row {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: calc(12 * 100vw / var(--design-w));
  align-items: stretch;
  min-width: 0;

  > .trend-row__downtime,
  > .trend-panel {
    min-height: 0;
  }

  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
}

.trend-panel {
  grid-column: 2;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(250, 140, 22, 0.2);
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;

  @media (max-width: 1200px) {
    grid-column: auto;
    grid-row: auto;
  }
}

.trend-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.trend-panel__head-main {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  min-width: 0;
}

.trend-panel__accent {
  flex-shrink: 0;
  width: calc(3 * 100vw / var(--design-w));
  height: calc(16 * 100vh / var(--design-h));
  border-radius: calc(2 * 100vw / var(--design-w));
  background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
}

.trend-panel__title {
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
    color: #fa8c16;
  }
}

.trend-period-group {
  flex-shrink: 0;

  :deep(.el-radio-button__inner) {
    min-height: max(26px, calc(30 * 100vh / var(--design-h)));
    padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    font-size: var(--sbfx-font-caption);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius, calc(4 * 100vw / var(--design-w)));
  }

  :deep(.el-radio-button:first-child .el-radio-button__inner) {
    border-radius: var(--app-filter-bar-radius, calc(4 * 100vw / var(--design-w))) 0 0
      var(--app-filter-bar-radius, calc(4 * 100vw / var(--design-w)));
  }

  :deep(.el-radio-button:last-child .el-radio-button__inner) {
    border-radius: 0 var(--app-filter-bar-radius, calc(4 * 100vw / var(--design-w)))
      var(--app-filter-bar-radius, calc(4 * 100vw / var(--design-w))) 0;
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    background-color: #1890ff;
    border-color: #1890ff;
    box-shadow: none;
  }
}

.trend-chart-wrap {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: calc(260 * 100vh / var(--design-h));
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(165deg, #fffef8 0%, #fffaf5 48%, #f8f9fc 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
    rgba(250, 140, 22, 0.06);
  overflow: hidden;
  box-sizing: border-box;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 46%;
    height: 58%;
    background: radial-gradient(ellipse at top right, rgba(255, 192, 105, 0.14) 0%, transparent 70%);
    pointer-events: none;
  }
}

.trend-chart-wrap__accent {
  position: absolute;
  width: calc(12 * 100vw / var(--design-w));
  height: calc(12 * 100vw / var(--design-w));
  border-color: rgba(250, 140, 22, 0.45);
  border-style: solid;
  pointer-events: none;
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

.trend-chart-body {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  width: 100%;
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.55);
  box-sizing: border-box;
}

.trend-chart-dom {
  flex: 1;
  width: 100%;
  min-height: max(220px, calc(248 * 100vh / var(--design-h)));
  height: calc(280 * 100vh / var(--design-h));
}
.trend-row__downtime {
  grid-column: 1;
  grid-row: 1;
  max-height: none;
  align-self: start;
  height: auto;
  overflow: hidden;

  .status-panel__body--scroll {
    flex: 0 0 auto;
    overflow: hidden;
  }

  .downtime-list-wrap {
    flex: 0 0 auto;
    min-height: 0;
    height: v-bind(downtimeListWrapHeight);
    max-height: v-bind(downtimeListWrapHeight);
    overflow-x: hidden;
    overflow-y: auto;
  }

  @media (max-width: 1200px) {
    grid-column: auto;
    grid-row: auto;
  }
}

.today-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: calc(280 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(114, 46, 209, 0.16);
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;
}

.today-panel__head {
  flex-shrink: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.today-panel__head-main {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  min-width: 0;
}

.today-panel__accent {
  flex-shrink: 0;
  width: calc(3 * 100vw / var(--design-w));
  height: calc(16 * 100vh / var(--design-h));
  border-radius: calc(2 * 100vw / var(--design-w));
  background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
}

.today-panel__title {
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
    color: #722ed1;
  }
}

.today-metrics-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(10 * 100vw / var(--design-w));
  flex-shrink: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
  min-width: 0;

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
  }
}

.today-stat {
  text-align: center;
  padding: calc(12 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid transparent;
  box-sizing: border-box;

  &--fault {
    background: linear-gradient(135deg, #fff1f0 0%, #fff 100%);
    border-color: rgba(245, 34, 45, 0.12);

    .today-stat__value {
      color: #cf1322;
    }
  }

  &--hours {
    background: linear-gradient(135deg, #f9f0ff 0%, #fff 100%);
    border-color: rgba(114, 46, 209, 0.12);

    .today-stat__value {
      color: #531dab;
    }
  }
}

.today-stat__value {
  font-size: var(--sbfx-font-metric-value);
  font-weight: 700;
  line-height: 1.2;
}

.today-stat__label {
  margin-top: calc(6 * 100vh / var(--design-h));
  font-size: var(--sbfx-font-metric-label);
  line-height: 1.4;
  color: #909399;
}

.today-chart-wrap {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: calc(188 * 100vh / var(--design-h));
  height: calc(188 * 100vh / var(--design-h));
  margin-bottom: calc(12 * 100vh / var(--design-h));
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(165deg, #fdfaff 0%, #f8f5ff 48%, #f8f9fc 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
    rgba(114, 46, 209, 0.06);
  overflow: hidden;
  box-sizing: border-box;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 46%;
    height: 58%;
    background: radial-gradient(ellipse at top right, rgba(179, 127, 235, 0.12) 0%, transparent 70%);
    pointer-events: none;
  }
}

.today-chart-wrap__accent {
  position: absolute;
  width: calc(12 * 100vw / var(--design-w));
  height: calc(12 * 100vw / var(--design-w));
  border-color: rgba(114, 46, 209, 0.4);
  border-style: solid;
  pointer-events: none;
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

.today-chart-body {
  position: relative;
  z-index: 1;
  flex: 1;
  width: 100%;
  min-height: 0;
  height: 100%;
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.55);
  box-sizing: border-box;
}

.today-chart-dom {
  display: block;
  width: 100%;
  height: 100%;
  min-height: max(140px, calc(160 * 100vh / var(--design-h)));
}

.today-metrics-row .today-ratio__item {
  text-align: center;
  padding: calc(12 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
}

.today-ratio__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(6 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  box-sizing: border-box;

  &--planned {
    border-color: rgba(82, 196, 26, 0.2);
    background: linear-gradient(180deg, #f6ffed 0%, #fff 100%);

    .today-ratio__value {
      color: #389e0d;
    }
  }

  &--unplanned {
    border-color: rgba(245, 34, 45, 0.15);
    background: linear-gradient(180deg, #fff1f0 0%, #fff 100%);

    .today-ratio__value {
      color: #cf1322;
    }
  }
}

.today-ratio__label {
  font-size: var(--sbfx-font-metric-label);
  line-height: 1.4;
  color: #909399;
  text-align: center;
}

.today-metrics-row .today-ratio__value {
  font-size: var(--sbfx-font-metric-value);
  font-weight: 700;
  line-height: 1.2;
}

.today-ratio__value {
  font-size: var(--sbfx-font-metric-value);
  font-weight: 700;
  line-height: 1.3;
}
.empty-hint {
  text-align: center;
  color: #94a3b8;
  font-size: var(--sbfx-font-caption);
  padding: calc(20 * 100vh / var(--design-h)) 0;
}
</style>
