<template>
  <div class="da-page" v-loading="loading">
    <div class="da-header">
      <SearchBox
        class="da-header__search"
        :search-list="SearchList"
        @search="search"
        @reset="search"
      />
    </div>

    <section class="da-section da-section--equipment">
      <div class="da-section__head">
        <span class="da-section__accent da-section__accent--red" aria-hidden="true"></span>
        <h3 class="da-section__title">
          <el-icon><Monitor /></el-icon>
          按设备分析
        </h3>
      </div>
      <div class="da-equipment-body">
        <div class="da-equipment-body__charts">
          <div class="da-chart-row da-chart-row--col">
            <div class="da-panel da-panel--chart da-panel--duration">
              <div class="da-panel__title da-panel__title--red">停机时长 TOP10</div>
              <div class="da-chart-wrap da-chart-wrap--red">
                <span class="da-chart-wrap__accent da-chart-wrap__accent--tl" aria-hidden="true"></span>
                <span class="da-chart-wrap__accent da-chart-wrap__accent--br" aria-hidden="true"></span>
                <div class="da-chart-body">
                  <div ref="durationChartRef" class="da-chart-dom da-chart-dom--bar"></div>
                </div>
              </div>
            </div>
            <div class="da-panel da-panel--chart da-panel--count">
              <div class="da-panel__title da-panel__title--blue">停机次数 TOP10</div>
              <div class="da-chart-wrap da-chart-wrap--blue">
                <span class="da-chart-wrap__accent da-chart-wrap__accent--tl" aria-hidden="true"></span>
                <span class="da-chart-wrap__accent da-chart-wrap__accent--br" aria-hidden="true"></span>
                <div class="da-chart-body">
                  <div ref="countChartRef" class="da-chart-dom da-chart-dom--bar"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="da-panel da-panel--table da-equipment-body__table">
          <div class="da-panel__title">设备停机明细</div>
          <div class="da-equipment-table-wrap">
            <TablePage
              ref="equipmentTableRef"
              class="da-equipment-table-page"
              :table-height="0"
              :table-params="equipmentTableParams"
              @button-handle="handleEquipmentTableButton"
              @db-selected="openEquipmentDetail"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="da-section da-section--cause">
      <div class="da-section__head">
        <span class="da-section__accent da-section__accent--purple" aria-hidden="true"></span>
        <h3 class="da-section__title">
          <el-icon><PieChart /></el-icon>
          按原因分析
        </h3>
      </div>
      <div class="da-chart-row da-chart-row--cause">
        <div class="da-panel da-panel--chart da-panel--reason-time">
          <div class="da-panel__title da-panel__title--purple">停车时长构成</div>
          <div class="da-chart-wrap da-chart-wrap--purple">
            <span class="da-chart-wrap__accent da-chart-wrap__accent--tl" aria-hidden="true"></span>
            <span class="da-chart-wrap__accent da-chart-wrap__accent--br" aria-hidden="true"></span>
            <div class="da-chart-body">
              <div ref="reasonTimeChartRef" class="da-chart-dom"></div>
            </div>
          </div>
        </div>
        <div class="da-panel da-panel--chart da-panel--reason-count">
          <div class="da-panel__title da-panel__title--gold">停车次数构成</div>
          <div class="da-chart-wrap da-chart-wrap--gold">
            <span class="da-chart-wrap__accent da-chart-wrap__accent--tl" aria-hidden="true"></span>
            <span class="da-chart-wrap__accent da-chart-wrap__accent--br" aria-hidden="true"></span>
            <div class="da-chart-body">
              <div ref="reasonCountChartRef" class="da-chart-dom"></div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="topCause" class="da-panel da-panel--summary">
        <div class="da-panel__title da-panel__title--gold">分析摘要</div>
        <p class="da-summary-text">
          本周期停车时长最多的原因分类为
          <strong
            class="da-summary-text__cause"
            :style="{ color: topCauseColor }"
          >{{ topCause.cause }}</strong>
          （{{ topCause.hours }}h，{{ topCause.pct }}%）；检修维护占比
          <strong class="da-summary-text__planned">{{ plannedPct }}%</strong>。
        </p>
      </div>
    </section>

    <section class="da-section da-section--trend">
      <div class="da-section__head">
        <span class="da-section__accent da-section__accent--blue" aria-hidden="true"></span>
        <h3 class="da-section__title">
          <el-icon><TrendCharts /></el-icon>
          时间趋势
        </h3>
      </div>
      <div class="da-panel da-panel--chart da-panel--trend">
        <div class="da-chart-wrap da-chart-wrap--blue da-chart-wrap--large">
          <span class="da-chart-wrap__accent da-chart-wrap__accent--tl" aria-hidden="true"></span>
          <span class="da-chart-wrap__accent da-chart-wrap__accent--br" aria-hidden="true"></span>
          <div class="da-chart-body">
            <div ref="trendChartRef" class="da-chart-dom da-chart-dom--large"></div>
          </div>
        </div>
      </div>
    </section>

    <Dialog
      v-model="detailVisible"
      :title="`${selectedEquipment} - 停车明细`"
      width="900px"
      destroy-on-close
      class="da-detail-dialog"
    >
      <el-table :data="equipmentDowntimeList" stripe class="da-table" v-loading="detailLoading">
        <el-table-column prop="startTime" label="开始" width="170" />
        <el-table-column prop="endTime" label="结束" width="170" />
        <el-table-column prop="durationHours" label="时长(h)" width="90" align="right" />
        <el-table-column prop="causeCategory" label="原因" width="110" />
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
        <template #empty>
          <el-empty description="暂无明细" :image-size="64" />
        </template>
      </el-table>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import dayjs from 'dayjs'
import * as echarts from 'echarts'
import { Monitor, PieChart, TrendCharts } from '@element-plus/icons-vue'
import { eqOpDowntimeAnalysis, eqOpDowntimeList } from '@/api/equipmentOperation'
import {
  unwrapApi,
  defaultDateRange,
  emptyChart,
  disposeCharts,
  causeChartColor,
  CAUSE_CHART_COLORS,
  SBFX_CHART_FONT
} from './eqOpShared'

const TREND_CHART = {
  duration: { line: '#1890ff', rgb: '24, 144, 255' },
  count: { line: '#fa8c16', rgb: '250, 140, 22' }
}

/** 设备 TOP10 横向柱状图主题 */
const BAR_TOP_THEME = {
  duration: {
    unit: 'h',
    rgb: '245, 34, 45',
    gradient: ['#ff9c9c', '#f5222d', '#cf1322']
  },
  count: {
    unit: '次',
    rgb: '24, 144, 255',
    gradient: ['#91d5ff', '#1890ff', '#096dd9']
  }
}

const loading = ref(false)
const detailLoading = ref(false)
const filters = ref({ dateRange: defaultDateRange(), equipmentKeyword: '' })

const SearchList = {
  quck: [
    {
      type: 'timepick',
      label: '日期',
      key: 'dateRange',
      default: defaultDateRange(),
      isclarable: false
    },
    {
      type: 'input',
      label: '设备关键词',
      key: 'equipmentKeyword',
      placeholder: '设备关键词',
      isclarable: true,
      default: ''
    }
  ]
}

const equipmentDetailList = ref([])
const equipmentTableRef = ref(null)
/** 与左侧双 TOP10 图表区域等高 */
const equipmentTableWrapHeight =
  'calc((300 * 2 + 12 + 80) * 100vh / var(--design-h))'

const equipmentTableParams = computed(() => ({
  rowNumber: true,
  rows: equipmentDetailList.value,
  toolbar: [{ methods: 'openDetail', name: '明细', type: 'primary', key: 1 }],
  toolbarWidth: 72,
  columns: [
    { name: '设备', key: 'equipment', width: '' },
    { name: '累计停车(h)', key: 'totalDurationHours', width: '', align: 'right' },
    { name: '次数', key: 'totalCount', width: '', align: 'right' },
    { name: '平均(h)', key: 'avgDurationHours', width: '', align: 'right' },
    { name: '最长(h)', key: 'maxDurationHours', width: '', align: 'right' }
  ]
}))

const topCause = ref(null)
const plannedPct = ref(0)

const topCauseColor = computed(() =>
  topCause.value?.cause ? causeChartColor(topCause.value.cause) : CAUSE_CHART_COLORS['未分类']
)

const durationChartRef = ref(null)
const countChartRef = ref(null)
const reasonTimeChartRef = ref(null)
const reasonCountChartRef = ref(null)
const trendChartRef = ref(null)
const chartInstances = []

const detailVisible = ref(false)
const selectedEquipment = ref('')
const equipmentDowntimeList = ref([])

function rangeParams() {
  const dr = filters.value.dateRange || []
  return {
    startDate: dr[0],
    endDate: dr[1],
    equipmentKeyword: filters.value.equipmentKeyword || undefined
  }
}

function search(data) {
  const range = data?.dateRange
  filters.value = {
    dateRange:
      Array.isArray(range) && range.length >= 2 ? [range[0], range[1]] : defaultDateRange(),
    equipmentKeyword: data?.equipmentKeyword || ''
  }
  loadAnalysis()
}

function buildBarHGradient(stops) {
  return new echarts.graphic.LinearGradient(0, 0, 1, 0, [
    { offset: 0, color: stops[0] },
    { offset: 0.55, color: stops[1] },
    { offset: 1, color: stops[2] }
  ])
}

function calcBarGridLeft(names) {
  const maxLen = Math.max(...names.map((n) => String(n).length), 2)
  return Math.min(168, Math.max(76, maxLen * 13 + 20))
}

function renderBarH(chartRef, names, values, themeKey) {
  if (!chartRef.value) return
  const theme = BAR_TOP_THEME[themeKey] || BAR_TOP_THEME.duration
  const unit = theme.unit
  const chart = echarts.init(chartRef.value)
  chartInstances.push(chart)
  const gridLeft = calcBarGridLeft(names)
  const axisLabel = { color: '#8c9bab', fontSize: SBFX_CHART_FONT.axis }
  const barColor = buildBarHGradient(theme.gradient)

  chart.setOption(
    names.length
      ? {
          tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow', shadowStyle: { color: `rgba(${theme.rgb}, 0.08)` } },
            formatter: (items) => {
              const p = items?.[0]
              if (!p) return ''
              return `${p.name}<br/><span style="font-weight:600">${p.value} ${unit}</span>`
            }
          },
          grid: {
            left: gridLeft,
            right: Math.max(48, unit === 'h' ? 52 : 44),
            top: 12,
            bottom: 16,
            containLabel: false
          },
          xAxis: {
            type: 'value',
            name: unit,
            nameTextStyle: { color: '#5b7c9d', fontSize: SBFX_CHART_FONT.axis, padding: [0, 0, 0, 4] },
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel,
            splitLine: { lineStyle: { color: `rgba(${theme.rgb}, 0.12)`, type: 'dashed' } }
          },
          yAxis: {
            type: 'category',
            data: names,
            inverse: true,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: {
              ...axisLabel,
              color: '#606266',
              width: gridLeft - 12,
              overflow: 'truncate',
              ellipsis: '...'
            }
          },
          series: [
            {
              type: 'bar',
              data: values,
              barMaxWidth: 16,
              barCategoryGap: '36%',
              itemStyle: {
                color: barColor,
                borderRadius: [0, 4, 4, 0],
                shadowColor: `rgba(${theme.rgb}, 0.2)`,
                shadowBlur: 4,
                shadowOffsetX: 2
              },
              label: {
                show: true,
                position: 'right',
                distance: 6,
                color: '#606266',
                fontSize: SBFX_CHART_FONT.axis,
                formatter: ({ value }) => `${value}${unit}`
              },
              emphasis: {
                itemStyle: {
                  shadowBlur: 12,
                  shadowColor: `rgba(${theme.rgb}, 0.35)`
                }
              },
              animationDuration: 600,
              animationEasing: 'cubicOut'
            }
          ]
        }
      : emptyChart('暂无数据'),
    true
  )
}

function buildAreaGradient(rgb) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${rgb}, 0.28)` },
    { offset: 1, color: `rgba(${rgb}, 0.04)` }
  ])
}

function mapCausePieData(byCause, valueFn) {
  return byCause.map((x, i) => ({
    name: x.cause,
    value: valueFn(x),
    itemStyle: { color: causeChartColor(x.cause, i) }
  }))
}

function renderPie(chartRef, data) {
  if (!chartRef.value) return
  const chart = echarts.init(chartRef.value)
  chartInstances.push(chart)
  chart.setOption(
    data.length
      ? {
          tooltip: {
            trigger: 'item',
            formatter: '{b}<br/>{c} ({d}%)'
          },
          legend: {
            bottom: 0,
            type: 'scroll',
            textStyle: { color: '#606266', fontSize: SBFX_CHART_FONT.legend }
          },
          series: [
            {
              type: 'pie',
              radius: ['40%', '64%'],
              center: ['50%', '46%'],
              avoidLabelOverlap: true,
              itemStyle: { borderColor: '#fff', borderWidth: 2 },
              label: { color: '#606266', fontSize: SBFX_CHART_FONT.label },
              emphasis: {
                scale: true,
                scaleSize: 6,
                itemStyle: { shadowBlur: 12, shadowColor: 'rgba(0,0,0,0.12)' }
              },
              data
            }
          ]
        }
      : emptyChart('暂无数据')
  )
}

function renderTrend(trend) {
  if (!trendChartRef.value) return
  const chart = echarts.init(trendChartRef.value)
  chartInstances.push(chart)
  const labels = trend.map((x) => dayjs(x.date).format('MM-DD'))
  const axisLabel = { color: '#8c9bab', fontSize: SBFX_CHART_FONT.axis }
  chart.setOption(
    trend.length
      ? {
          tooltip: { trigger: 'axis' },
          legend: {
            top: 0,
            textStyle: { color: '#606266', fontSize: SBFX_CHART_FONT.legend }
          },
          grid: { left: 52, right: 52, bottom: 36, top: 52 },
          xAxis: {
            type: 'category',
            boundaryGap: false,
            data: labels,
            axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.25)' } },
            axisTick: { show: false },
            axisLabel
          },
          yAxis: [
            {
              type: 'value',
              name: '分钟',
              nameTextStyle: { color: '#5b7c9d', fontSize: SBFX_CHART_FONT.axis },
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel,
              splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.1)', type: 'dashed' } }
            },
            {
              type: 'value',
              name: '次数',
              position: 'right',
              nameTextStyle: { color: '#ad6800', fontSize: SBFX_CHART_FONT.axis },
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel,
              splitLine: { show: false }
            }
          ],
          series: [
            {
              name: '停车时长',
              type: 'line',
              smooth: true,
              symbol: 'circle',
              symbolSize: 6,
              showSymbol: false,
              data: trend.map((x) => x.totalDurationMinutes),
              lineStyle: {
                width: 2.5,
                color: TREND_CHART.duration.line,
                shadowColor: `rgba(${TREND_CHART.duration.rgb}, 0.35)`,
                shadowBlur: 8
              },
              itemStyle: { color: TREND_CHART.duration.line },
              areaStyle: { color: buildAreaGradient(TREND_CHART.duration.rgb) }
            },
            {
              name: '停车次数',
              type: 'line',
              yAxisIndex: 1,
              smooth: true,
              symbol: 'circle',
              symbolSize: 6,
              showSymbol: false,
              data: trend.map((x) => x.totalCount),
              lineStyle: {
                width: 2.5,
                color: TREND_CHART.count.line,
                shadowColor: `rgba(${TREND_CHART.count.rgb}, 0.35)`,
                shadowBlur: 8
              },
              itemStyle: { color: TREND_CHART.count.line },
              areaStyle: { color: buildAreaGradient(TREND_CHART.count.rgb) }
            }
          ]
        }
      : emptyChart('暂无趋势数据')
  )
}

async function loadAnalysis() {
  loading.value = true
  try {
    const data = unwrapApi(await eqOpDowntimeAnalysis(rangeParams())) || {}
    const byEq = (data.byEquipment || []).map((x) => ({
      equipment: x.equipment,
      totalDurationHours: (x.totalDurationHours ?? x.totalDurationMinutes / 60).toFixed(2),
      totalCount: x.totalCount,
      avgDurationHours: ((x.avgDurationMinutes || 0) / 60).toFixed(2),
      maxDurationHours: ((x.maxDurationMinutes || 0) / 60).toFixed(2),
      totalDurationMinutes: x.totalDurationMinutes
    }))
    equipmentDetailList.value = byEq
    reloadEquipmentTable()

    const top10dur = [...byEq].sort((a, b) => b.totalDurationMinutes - a.totalDurationMinutes).slice(0, 10)
    const top10cnt = [...byEq].sort((a, b) => b.totalCount - a.totalCount).slice(0, 10)

    const byCause = data.byCause || []
    const totalMin = byCause.reduce((s, x) => s + (x.totalDurationMinutes || 0), 0)
    const planned = byCause.find((x) => x.cause === '检修维护')?.totalDurationMinutes || 0
    plannedPct.value = totalMin > 0 ? Math.round((planned / totalMin) * 100) : 0

    const top = [...byCause].sort((a, b) => b.totalDurationMinutes - a.totalDurationMinutes)[0]
    topCause.value = top
      ? {
          cause: top.cause,
          hours: (top.totalDurationMinutes / 60).toFixed(1),
          pct: totalMin > 0 ? Math.round((top.totalDurationMinutes / totalMin) * 100) : 0
        }
      : null

    await nextTick()
    setTimeout(() => {
      disposeCharts(chartInstances)
      renderBarH(
        durationChartRef,
        top10dur.map((x) => x.equipment),
        top10dur.map((x) => Number(x.totalDurationHours)),
        'duration'
      )
      renderBarH(
        countChartRef,
        top10cnt.map((x) => x.equipment),
        top10cnt.map((x) => x.totalCount),
        'count'
      )
      renderPie(
        reasonTimeChartRef,
        mapCausePieData(byCause, (x) => Math.round((x.totalDurationMinutes / 60) * 10) / 10)
      )
      renderPie(reasonCountChartRef, mapCausePieData(byCause, (x) => x.totalCount))
      renderTrend(data.trend || [])
      reloadEquipmentTable()
      onResize()
    }, 200)
  } catch (e) {
    console.error(e)
    equipmentDetailList.value = []
    reloadEquipmentTable()
    topCause.value = null
    disposeCharts(chartInstances)
  } finally {
    loading.value = false
  }
}

function reloadEquipmentTable() {
  nextTick(() => {
    equipmentTableRef.value?.reloadTable?.()
  })
}

function handleEquipmentTableButton(row, methods) {
  if (methods === 'openDetail') {
    openEquipmentDetail(row)
  }
}

async function openEquipmentDetail(row) {
  selectedEquipment.value = row.equipment
  detailVisible.value = true
  detailLoading.value = true
  try {
    const dr = filters.value.dateRange || []
    const body =
      unwrapApi(
        await eqOpDowntimeList({
          startDate: dr[0],
          endDate: dr[1],
          equipmentKeyword: row.equipment,
          pageNo: 1,
          pageSize: 100
        })
      ) || {}
    equipmentDowntimeList.value = (body.records || []).map((r) => ({
      startTime: r.startTime,
      endTime: r.endTime,
      durationHours: r.durationHours ?? ((r.durationMinutes || 0) / 60).toFixed(2),
      causeCategory: r.causeCategory,
      remark: r.remark
    }))
  } catch {
    equipmentDowntimeList.value = []
  } finally {
    detailLoading.value = false
  }
}

function onResize() {
  chartInstances.forEach((c) => c?.resize())
}

onMounted(() => {
  loadAnalysis()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeCharts(chartInstances)
})
</script>

<style scoped lang="less">
@import './sbfx-typography.less';

.da-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  min-height: 100%;
  padding-bottom: calc(8 * 100vh / var(--design-h));
}

.da-header {
  flex-shrink: 0;
  width: 100%;

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }
}

.da-section {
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

    &--red {
      background: linear-gradient(180deg, #ff9c9c 0%, #f5222d 100%);
    }

    &--gold {
      background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
    }

    &--purple {
      background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    }

    &--blue {
      background: linear-gradient(180deg, #69b1ff 0%, #1890ff 100%);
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

  &--equipment .da-section__title .el-icon {
    color: #f5222d;
  }

  &--equipment .da-equipment-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: calc(12 * 100vw / var(--design-w));
    align-items: stretch;
    min-width: 0;

    @media (max-width: 1100px) {
      grid-template-columns: 1fr;
    }
  }

  &--equipment .da-equipment-body__charts {
    min-width: 0;
    min-height: 0;
  }

  &--equipment .da-equipment-body__table {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: v-bind(equipmentTableWrapHeight);
    height: 100%;

    .da-panel__title {
      flex-shrink: 0;
    }
  }

  &--cause .da-section__title .el-icon {
    color: #722ed1;
  }

  &--trend .da-section__title .el-icon {
    color: #1890ff;
  }
}

.da-chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(12 * 100vw / var(--design-w));
  min-width: 0;

  &--col {
    grid-template-columns: 1fr;
  }

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
}

.da-panel {
  min-width: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;

  &--duration {
    border-color: rgba(245, 34, 45, 0.12);
    background: linear-gradient(180deg, #fffafa 0%, #fff 100%);
  }

  &--count {
    border-color: rgba(24, 144, 255, 0.12);
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
  }

  &--reason-time {
    border-color: rgba(114, 46, 209, 0.14);
    background: linear-gradient(180deg, #faf8fc 0%, #fff 100%);
  }

  &--reason-count {
    border-color: rgba(250, 140, 22, 0.16);
    background: linear-gradient(180deg, #fffdf8 0%, #fff 100%);
  }

  &--trend {
    border-color: rgba(24, 144, 255, 0.14);
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
  }

  &--summary {
    border-color: rgba(114, 46, 209, 0.12);
    background: linear-gradient(90deg, #f9f0ff 0%, #fffef8 52%, #fff 100%);
  }

  &--table {
    border-color: rgba(245, 34, 45, 0.1);
  }

  &__title {
    margin-bottom: calc(10 * 100vh / var(--design-h));
    font-size: var(--sbfx-font-panel);
    font-weight: 600;
    line-height: 1.4;
    color: #303133;

    &--red {
      color: #cf1322;
    }

    &--blue {
      color: #096dd9;
    }

    &--purple {
      color: #531dab;
    }

    &--gold {
      color: #d48806;
    }
  }
}

.da-chart-wrap {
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

  &--red {
    border-color: rgba(245, 34, 45, 0.12);
    background: linear-gradient(165deg, #fff1f0 0%, #fffafa 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(245, 34, 45, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(255, 156, 156, 0.18) 0%, transparent 70%);
    }

    .da-chart-wrap__accent {
      border-color: rgba(245, 34, 45, 0.4);
    }
  }

  &--purple {
    border-color: rgba(114, 46, 209, 0.12);
    background: linear-gradient(165deg, #fdfaff 0%, #f8f5ff 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(179, 127, 235, 0.14) 0%, transparent 70%);
    }

    .da-chart-wrap__accent {
      border-color: rgba(114, 46, 209, 0.4);
    }
  }

  &--gold {
    border-color: rgba(250, 140, 22, 0.14);
    background: linear-gradient(165deg, #fffef8 0%, #fffaf5 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(250, 140, 22, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(255, 192, 105, 0.16) 0%, transparent 70%);
    }

    .da-chart-wrap__accent {
      border-color: rgba(250, 140, 22, 0.45);
    }
  }

  &--blue {
    border-color: rgba(24, 144, 255, 0.14);
    background: linear-gradient(165deg, #f7fbff 0%, #f0f7ff 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(105, 177, 255, 0.16) 0%, transparent 70%);
    }

    .da-chart-wrap__accent {
      border-color: rgba(24, 144, 255, 0.42);
    }
  }

  &--large {
    padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  }
}

.da-chart-wrap__accent {
  position: absolute;
  width: calc(12 * 100vw / var(--design-w));
  height: calc(12 * 100vw / var(--design-w));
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

.da-chart-body {
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.55);
  box-sizing: border-box;
}

.da-chart-dom {
  width: 100%;
  height: max(240px, calc(280 * 100vh / var(--design-h)));

  &--bar {
    height: max(260px, calc(300 * 100vh / var(--design-h)));
  }

  &--large {
    height: max(280px, calc(320 * 100vh / var(--design-h)));
  }
}

.da-equipment-table-wrap {
  flex: 1;
  min-height: 0;
  height: v-bind(equipmentTableWrapHeight);
  display: flex;
  flex-direction: column;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  overflow: hidden;
  box-sizing: border-box;

  .da-equipment-table-page,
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

  .sbfx-tablepage-typography();

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #fff1f0;
  }
}

.da-table {
  width: 100%;

  :deep(.el-table) {
    --el-table-header-bg-color: #f5f8fb;
    --el-table-row-hover-bg-color: #fff1f0;
    --el-table-border-color: #e8eef4;
    font-size: var(--sbfx-font-caption);
  }

  :deep(.el-table__header th) {
    font-weight: 600;
    color: #303133;
    background: #f5f8fb !important;
  }

  :deep(.el-table__body td),
  :deep(.el-table__header th) {
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }

  :deep(.el-table__body tr.el-table__row--striped td.el-table__cell) {
    background: #fafbfc;
  }

  :deep(.el-table__body tr) {
    cursor: pointer;
  }

  :deep(.el-empty) {
    padding: calc(20 * 100vh / var(--design-h)) 0;
  }
}

.da-summary-text {
  margin: 0;
  font-size: var(--sbfx-font-body);
  line-height: 1.75;
  color: #606266;

  &__cause,
  strong {
    font-weight: 600;
  }

  &__planned {
    color: #389e0d;
    font-weight: 600;
  }
}
</style>
