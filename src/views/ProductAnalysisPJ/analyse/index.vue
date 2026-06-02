<template>
  <div class="analyse-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="pj-analyse pj-analyse--data">
        <h2 class="pj-title">评分分析</h2>
        <SearchBox
          class="header__search"
          :search-list="searchList"
          :show-reset="true"
          :reset-search="true"
          @search="onSearch"
          @reset="onReset"
        />
        <div class="pj-section">
          <div class="pj-section__head">
            <div class="pj-section__title">月度历史数据</div>
          </div>
          <div class="pj-table-area">
            <el-table :data="tableData" stripe border class="analyse-table" height="100%">
              <el-table-column prop="month" label="月份" align="center" min-width="100" />
              <el-table-column prop="score" label="综合评分" align="center" min-width="100">
                <template #default="{ row }">
                  <span :class="row.scoreClass">{{ row.score }}</span>
                </template>
              </el-table-column>
              <el-table-column :label="`${filters.compare}变化`" align="center" min-width="100">
                <template #default="{ row }">
                  <span :class="row.trendClass">{{ row.trend }}</span>
                </template>
              </el-table-column>
              <el-table-column label="原煤调入量（万吨）" align="center" min-width="130">
                <template #default="{ row }">
                  {{ row.indicators?.['原煤调入量（万吨）']?.value ?? '-' }}
                </template>
              </el-table-column>
              <el-table-column label="精煤外销量（万吨）" align="center" min-width="130">
                <template #default="{ row }">
                  {{ row.indicators?.['精煤外销量（万吨）']?.value ?? '-' }}
                </template>
              </el-table-column>
              <el-table-column label="精煤产率（折水）（%）" align="center" min-width="140">
                <template #default="{ row }">
                  {{ row.indicators?.['精煤产率（折水）（%）']?.value ?? '-' }}
                </template>
              </el-table-column>
              <el-table-column label="操作" align="center" width="100" fixed="right">
                <template #default="{ row }">
                  <el-button type="primary" link @click="openDetails(row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 下：图表与关键指标 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="pj-analyse pj-analyse--chart">
        <div class="pj-section__title">{{ chartTitle }}</div>
        <div v-if="compareData.length" class="pj-compare-block">
          <div class="pj-section__title pj-section__title--green">
            关键指标变化（{{ getLastMonthFromRange(filters.range) }}）
          </div>
          <div class="compare-grid">
            <div v-for="(group, gIndex) in compareData" :key="gIndex" class="compare-card">
              <div class="compare-card__title">{{ group.title }}</div>
              <div v-for="(item, iIndex) in group.items" :key="iIndex" class="compare-item">
                <span class="compare-item__name">{{ item.name }}</span>
                <span class="compare-item__value">
                  {{ item.value }}<span class="compare-item__unit">（分）</span>
                  <span :class="['trend-indicator', item.trendClass]">{{ item.trend }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
        <div class="pj-chart-wrap">
          <div class="pj-chart-wrap__accent pj-chart-wrap__accent--tl"></div>
          <div class="pj-chart-wrap__accent pj-chart-wrap__accent--br"></div>
          <div class="pj-chart-body">
            <div v-if="chartData.length" ref="chartRef" class="pj-chart"></div>
            <div v-else class="analyse-empty">暂无图表数据，请查询</div>
          </div>
        </div>
      </div>
    </el-card>

    <Dialog
      v-model="showDialog"
      :title="`${currentRow?.month ?? ''} 月度详情`"
      class="analyse-detail-dialog"
      :width="analyseDialogWidth"
      :max-height="analyseDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="closeDetails"
    >
      <div class="analyse-detail-dialog__body">
        <div v-if="currentRow" class="analyse-detail-dialog__summary">
          <div class="analyse-detail-dialog__summary-item">
            <span class="analyse-detail-dialog__summary-label">综合评分</span>
            <span :class="['analyse-detail-dialog__summary-value', currentRow.scoreClass]">
              {{ currentRow.score ?? '--' }}
            </span>
          </div>
          <div class="analyse-detail-dialog__summary-item">
            <span class="analyse-detail-dialog__summary-label">{{ filters.compare }}变化</span>
            <span :class="['analyse-detail-dialog__summary-value', currentRow.trendClass]">
              {{ currentRow.trend ?? '-' }}
            </span>
          </div>
        </div>
        <div class="analyse-detail-dialog__table-wrap">
          <el-table
            :data="detailTableRows"
            stripe
            border
            class="analyse-sub-table"
            :max-height="detailDialogTableMaxHeight"
          >
            <el-table-column prop="name" label="指标名称" min-width="220" show-overflow-tooltip />
            <el-table-column prop="value" label="值" align="center" min-width="100" />
            <el-table-column label="变化率" align="center" min-width="100">
              <template #default="{ row }">
                <span v-if="row.changePercent != null" :class="row.trendClass">{{ row.changePercent }}%</span>
                <span v-else class="trend-neutral">-</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <div class="analyse-dialog__footer">
          <el-button @click="closeDetails">关闭</el-button>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { ElButton, ElCard, ElTable, ElTableColumn } from 'element-plus'
import * as echarts from 'echarts'
import { GetScoreData, GetListData, GetTableData, GetIndicatorNames } from '@/api/productScore'
import { Dialog } from '@/components/Dialog'
import { SearchBox } from '@/components/SearchBox'

const CHART_COLORS = ['#1890ff', '#00c9d0']
const SCORE_SERIES_NAME = '本期评分'

const analyseDialogWidth = 'calc(640 * 100vw / var(--design-w))'
const analyseDialogMaxHeight = 'calc(520 * 100vh / var(--design-h))'

function calcDetailDialogTableHeight(rowCount) {
  const rows = Math.max(rowCount, 1)
  return Math.min(400, Math.max(180, 52 + rows * 40))
}

const detailDialogTableMaxHeight = computed(() =>
  calcDetailDialogTableHeight(detailTableRows.value.length),
)

const RANGE_OPTIONS = [
  { label: '近3个月', value: '近3个月' },
  { label: '近6个月', value: '近6个月' },
  { label: '近12个月', value: '近12个月' },
  { label: '自定义', value: '自定义' },
  { label: '月份对比', value: '月份对比' },
]

const CATEGORY_OPTIONS = [
  { label: '全部', value: '全部' },
  { label: '产量', value: '产量' },
  { label: '效率', value: '效率' },
  { label: '质量', value: '质量' },
  { label: '消耗', value: '消耗' },
  { label: '管理', value: '管理' },
]

const COMPARE_OPTIONS = [
  { label: '环比', value: '环比' },
  { label: '同比', value: '同比' },
]

const indicatorNames = ref([])

function formatMonth(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

const buildDefaultMonthRange = () => {
  const now = new Date()
  const end = formatMonth(now)
  const startDate = new Date(now)
  startDate.setMonth(now.getMonth() - 5)
  return [formatMonth(startDate), end]
}

const defaultMonthRange = buildDefaultMonthRange()

const filters = reactive({
  range: '近6个月',
  startMonth: defaultMonthRange[0],
  endMonth: defaultMonthRange[1],
  category: '全部',
  indicator: '全部指标',
  compare: '环比',
})

const searchList = computed(() => {
  const indicatorOptions = [
    { label: '全部指标', value: '全部指标' },
    ...indicatorNames.value.map((name) => ({ label: name, value: name })),
  ]

  return {
    quck: [
      {
        label: '时间范围',
        key: 'range',
        type: 'select',
        default: filters.range,
        options: RANGE_OPTIONS,
        isclarable: false,
      },
      {
        label: '月份区间',
        key: 'monthRange',
        type: 'm-mpicker',
        default: [filters.startMonth, filters.endMonth],
        isclarable: false,
      },
      {
        label: '指标类别',
        key: 'category',
        type: 'select',
        default: filters.category,
        options: CATEGORY_OPTIONS,
        isclarable: false,
      },
      {
        label: '具体指标',
        key: 'indicator',
        type: 'select',
        default: filters.indicator,
        options: indicatorOptions,
        isclarable: false,
        width: 200,
      },
      {
        label: '对比方式',
        key: 'compare',
        type: 'select',
        default: filters.compare,
        options: COMPARE_OPTIONS,
        isclarable: false,
      },
    ],
  }
})

const applySearchData = (data) => {
  if (data?.range != null) filters.range = data.range
  if (Array.isArray(data?.monthRange) && data.monthRange.length >= 2) {
    filters.startMonth = data.monthRange[0]
    filters.endMonth = data.monthRange[1]
  }
  if (data?.category != null) filters.category = data.category
  if (data?.indicator != null) filters.indicator = data.indicator
  if (data?.compare != null) filters.compare = data.compare
}

const onSearch = (data) => {
  applySearchData(data)
  fetchIndicatorNames()
  fetchData()
}

const onReset = (data) => {
  applySearchData(data)
  const range = buildDefaultMonthRange()
  filters.startMonth = range[0]
  filters.endMonth = range[1]
  fetchIndicatorNames()
  fetchData()
}

const chartTitle = computed(() => {
  if (filters.range === '自定义') {
    return `${filters.startMonth} 至 ${filters.endMonth} 综合评分 ${filters.compare} 对比`
  }
  return `${filters.range} 综合评分 ${filters.compare} 对比`
})

const chartRef = ref(null)
let chartInstance = null

const changeSeriesName = computed(() => `${filters.compare}变化率`)

function buildScoreChartOption() {
  const changeName = changeSeriesName.value
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }
  const months = chartData.value.map((d) => d.month)
  const scores = chartData.value.map((d) => Number(d.value))
  const changes = chartData.value.map((d) => Number(d.changePercentage))

  return {
    backgroundColor: 'transparent',
    color: CHART_COLORS,
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(8, 32, 58, 0.9)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      axisPointer: {
        type: 'shadow',
        shadowStyle: { color: 'rgba(24, 144, 255, 0.08)' },
      },
      formatter(params) {
        const month = params[0]?.axisValue
        const row = chartData.value.find((d) => d.month === month)
        if (!row) return ''
        const lines = params.map((p) => {
          if (p.seriesName === changeName) {
            const n = Number(p.value)
            const sign = n > 0 ? '+' : ''
            return `${p.marker}${p.seriesName}：${sign}${p.value}%`
          }
          return `${p.marker}${p.seriesName}：${Number(p.value).toFixed(2)} 分`
        })
        if (row.periodDescription) {
          lines.push(`<span style="opacity:0.85">${row.periodDescription}</span>`)
        }
        return `${month}<br/>${lines.join('<br/>')}`
      },
    },
    legend: {
      data: [SCORE_SERIES_NAME, changeName],
      top: 5,
      right: 20,
      left: 'auto',
      orient: 'horizontal',
      itemWidth: 16,
      itemHeight: 8,
      itemGap: 14,
      icon: 'roundRect',
      textStyle: { color: '#3d5a73', fontSize: 12 },
    },
    grid: { left: 56, right: 56, bottom: 48, top: 56 },
    xAxis: {
      type: 'category',
      data: months,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: axisLabelStyle,
    },
    yAxis: [
      {
        type: 'value',
        name: '分',
        nameTextStyle: { color: '#5b7c9d', fontSize: 11, padding: [0, 28, 0, 0] },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: axisLabelStyle,
        splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } },
      },
      {
        type: 'value',
        name: '%',
        position: 'right',
        nameTextStyle: { color: '#5b7c9d', fontSize: 11, padding: [0, 0, 0, 28] },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          ...axisLabelStyle,
          formatter: (v) => (v > 0 ? `+${v}` : `${v}`),
        },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: SCORE_SERIES_NAME,
        type: 'bar',
        yAxisIndex: 0,
        barMaxWidth: 36,
        data: scores,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#69b1ff' },
            { offset: 1, color: '#1890ff' },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        emphasis: { focus: 'series' },
      },
      {
        name: changeName,
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: chartData.value.length <= 12,
        data: changes,
        lineStyle: {
          width: 2.5,
          color: CHART_COLORS[1],
          shadowColor: 'rgba(0, 201, 208, 0.45)',
          shadowBlur: 8,
        },
        itemStyle: {
          color: CHART_COLORS[1],
          borderColor: '#fff',
          borderWidth: 1,
        },
        emphasis: { focus: 'series', showSymbol: true },
      },
    ],
  }
}

async function renderChart() {
  await nextTick()
  if (!chartData.value.length) {
    chartInstance?.dispose()
    chartInstance = null
    return
  }
  if (!chartRef.value) return
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }
  chartInstance.setOption(buildScoreChartOption(), true)
  chartInstance.resize()
}

function handleChartResize() {
  chartInstance?.resize()
}

const detailTableRows = computed(() => {
  const indicators = currentRow.value?.indicators
  if (!indicators) return []
  return Object.entries(indicators).map(([name, ind]) => {
    const changePercent = ind?.changePercent
    return {
      name,
      value: ind?.value ?? '-',
      changePercent: changePercent != null ? Number(changePercent).toFixed(1) : null,
      trendClass:
        changePercent > 0 ? 'trend-up' : changePercent < 0 ? 'trend-down' : 'trend-neutral',
    }
  })
})

const chartData = ref([])
const compareData = ref([])
const tableData = ref([])

const getLastMonthFromRange = (range) => {
  const now = new Date()
  const currentMonth = formatMonth(now)

  if (range === '自定义') {
    if (!filters.endMonth) return currentMonth
    const endDate = new Date(filters.endMonth + '-01')
    endDate.setMonth(endDate.getMonth() - 1)
    const prevMonth = formatMonth(endDate)
    return `${prevMonth} 至 ${filters.endMonth}`
  }
  if (range === '近6个月' || range === '近12个月' || range === '近3个月') {
    const prevDate = new Date(now)
    prevDate.setMonth(prevDate.getMonth() - 1)
    const prevMonth = formatMonth(prevDate)
    return `${prevMonth} 与 ${currentMonth}`
  }
  if (range === '月份对比') {
    return `${filters.startMonth} 与 ${filters.endMonth}`
  }
  return currentMonth
}

const showDialog = ref(false)
const currentRow = ref(null)

const openDetails = (row) => {
  currentRow.value = row
  showDialog.value = true
}

const closeDetails = () => {
  showDialog.value = false
  currentRow.value = null
}

const fetchData = async () => {
  try {
    const params = {
      range: filters.range,
      category: filters.category,
      indicator: filters.indicator,
      compare: filters.compare,
      startMonth: '2025-01',
      endMonth: '2025-01',
    }
    if (filters.range === '自定义' || filters.range === '月份对比') {
      params.startMonth = filters.startMonth
      params.endMonth = filters.endMonth
    }

    const scoreRes = await GetScoreData(params)

    chartData.value = scoreRes.data.monthlyData.map((d) => {
      const value = Number(d.currentScore) || 0
      const comparisonData = filters.compare === '环比' ? d.monthOnMonth : d.yearOnYear
      const changePercentage = comparisonData?.changePercentage || 0

      return {
        month: d.month,
        value: value.toFixed(2),
        changeAmount: comparisonData?.changeAmount?.toFixed(2) || '0.00',
        changePercentage: changePercentage.toFixed(1),
        trendClass:
          changePercentage > 0 ? 'trend-up' : changePercentage < 0 ? 'trend-down' : 'trend-neutral',
        periodDescription: comparisonData?.periodDescription || '',
      }
    })
    await renderChart()

    const listRes = await GetListData(params)
    compareData.value = Object.entries(listRes.data)
      .filter(([_, indicators]) => indicators.length > 0)
      .map(([indicatorType, indicators]) => ({
        title: indicatorType,
        items: indicators.map((ind) => ({
          name: ind.indicatorName || '未命名指标',
          value: ind.currentValue,
          trend:
            ind.changePercentage === null || isNaN(ind.changePercentage)
              ? '-'
              : `${parseFloat(Number(ind.changePercentage).toFixed(1))}%`,
          trendClass:
            ind.changePercentage > 0
              ? 'trend-up'
              : ind.changePercentage < 0
                ? 'trend-down'
                : 'trend-neutral',
        })),
      }))

    const tableRes = await GetTableData(params)
    tableData.value = (tableRes.data || []).map((row) => ({
      month: row.month,
      score: row.compositeScore,
      scoreClass:
        row.compositeScore >= 80 ? 'score-good' : row.compositeScore >= 60 ? 'score-neutral' : 'score-poor',
      trend:
        row.scoreChangePercent === null
          ? '-'
          : `${parseFloat(row.scoreChangePercent.toFixed(1))}%`,
      trendClass:
        row.scoreChangePercent > 0
          ? 'trend-up'
          : row.scoreChangePercent < 0
            ? 'trend-down'
            : 'trend-neutral',
      indicators: row.indicators,
    }))

    const listResDetil = await GetListData(params)
    compareData.value = (listResDetil.data || []).map((row) => ({
      title: row.month,
      items: Object.entries(row.indicators || {}).map(([name, ind]) => ({
        name: name,
        value: ind.value ?? 0,
        trend:
          ind.changePercent === null || isNaN(ind.changePercent)
            ? '-'
            : `${parseFloat(Number(ind.changePercent).toFixed(1))}%`,
        trendClass:
          ind.changePercent > 0
            ? 'trend-up'
            : ind.changePercent < 0
              ? 'trend-down'
              : 'trend-neutral',
      })),
    }))
  } catch (err) {
    console.error('获取数据失败:', err)
  }
}

const fetchIndicatorNames = async () => {
  try {
    const monthParam =
      filters.range === '自定义' || filters.range === '月份对比'
        ? filters.startMonth || new Date().toISOString().slice(0, 7)
        : new Date().toISOString().slice(0, 7)

    let indicatorTypeParam = '全部'
    if (filters.category === '产量') indicatorTypeParam = '产量'
    else if (filters.category === '效率') indicatorTypeParam = '效率'

    const response = await GetIndicatorNames(monthParam, indicatorTypeParam)
    if (response.code === 200) {
      indicatorNames.value = response.data
    }
  } catch (error) {
    console.error('获取指标名称失败:', error)
  }
}

watch(
  () => [filters.range, filters.category, filters.startMonth, filters.endMonth],
  () => {
    fetchIndicatorNames()
  },
  { deep: true },
)

watch(changeSeriesName, () => {
  if (chartData.value.length) renderChart()
})

onMounted(() => {
  fetchIndicatorNames()
  fetchData()
  window.addEventListener('resize', handleChartResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleChartResize)
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<style scoped lang="less">
.analyse-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card {
  flex: 1;
  min-height: 0;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.page-card--data {
  flex: 1.15;
}

.page-card--chart {
  flex: 0.85;
}

.pj-analyse {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.pj-analyse--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }
}

.pj-analyse--chart {
  .pj-section__title {
    flex-shrink: 0;
  }

  .pj-compare-block {
    flex-shrink: 0;
  }

  .pj-chart-wrap {
    flex: 1;
    min-height: 0;
  }
}

.pj-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.pj-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.pj-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.pj-section__title {
  position: relative;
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

  &--green::before {
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background-color: #52c41a;
    box-shadow: 0 0 0 calc(2 * 100vw / var(--design-w)) rgba(82, 196, 26, 0.25);
  }
}

.pj-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;

  :deep(.analyse-table) {
    width: 100% !important;
    height: 100% !important;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    --el-table-border-color: #e8eef4;
    --el-table-header-bg-color: #f5f8fb;
  }

  :deep(.analyse-table th.el-table__cell) {
    background: #f5f8fb !important;
    color: #606266;
    font-weight: 600;
  }

  :deep(.analyse-table td.el-table__cell) {
    color: #303133;
  }

  :deep(.analyse-table.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
    background: #fafbfc;
  }

  :deep(.analyse-table .el-table__body tr:hover > td.el-table__cell) {
    background: #f0f7ff !important;
  }
}

.pj-compare-block {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  margin-bottom: calc(4 * 100vh / var(--design-h));
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
}

.pj-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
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

.pj-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.pj-chart-wrap__accent--tl {
  top: calc(10 * 100vh / var(--design-h));
  left: calc(10 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.pj-chart-wrap__accent--br {
  right: calc(10 * 100vw / var(--design-w));
  bottom: calc(10 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.pj-chart-body {
  position: relative;
  z-index: 0;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;
}

.pj-chart {
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}

.analyse-empty {
  padding: calc(32 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  text-align: center;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
  background: #fafbfc;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px dashed #e4e7ed;
}

.compare-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(280 * 100vw / var(--design-w)), 1fr));
  gap: calc(12 * 100vw / var(--design-w));
}

.compare-card {
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

  &__title {
    margin-bottom: calc(10 * 100vh / var(--design-h));
    padding-bottom: calc(8 * 100vh / var(--design-h));
    border-bottom: 1px solid #eef2f6;
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #303133;
  }
}

.compare-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;

  &:last-child {
    margin-bottom: 0;
  }

  &__name {
    flex: 1;
    min-width: 0;
    color: #606266;
  }

  &__value {
    flex-shrink: 0;
    text-align: right;
    color: #303133;
    font-weight: 500;
  }

  &__unit {
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    color: #52c41a;
    font-weight: 400;
  }
}

.trend-indicator {
  margin-left: calc(4 * 100vw / var(--design-w));
  font-weight: 600;
}

.trend-up {
  color: #cf1322;
}

.trend-down {
  color: #389e0d;
}

.trend-neutral {
  color: #909399;
}

.score-good {
  color: #389e0d;
  font-weight: 600;
}

.score-neutral {
  color: #d48806;
  font-weight: 600;
}

.score-poor {
  color: #cf1322;
  font-weight: 600;
}

.analyse-detail-dialog__body {
  box-sizing: border-box;
  width: 100%;
  padding: calc(4 * 100vh / var(--design-h)) 0 0;
}

.analyse-detail-dialog__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(12 * 100vw / var(--design-w)) calc(24 * 100vw / var(--design-w));
  margin-bottom: calc(14 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #f5f8fb 0%, #fafbfc 100%);
}

.analyse-detail-dialog__summary-item {
  display: flex;
  align-items: baseline;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.analyse-detail-dialog__summary-label {
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #606266;
  line-height: 1.4;
}

.analyse-detail-dialog__summary-value {
  font-size: max(16px, calc(18 * 100vw / var(--design-w)));
  font-weight: 600;
  line-height: 1.3;
  color: #303133;
}

.analyse-detail-dialog__table-wrap {
  box-sizing: border-box;
  width: 100%;
  padding: calc(2 * 100vh / var(--design-h));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  overflow: hidden;

  :deep(.analyse-sub-table) {
    width: 100% !important;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    --el-table-border-color: #e8eef4;
    --el-table-header-bg-color: #f5f8fb;
  }

  :deep(.analyse-sub-table th.el-table__cell) {
    background: #f5f8fb !important;
    color: #606266;
    font-weight: 600;
  }

  :deep(.analyse-sub-table td.el-table__cell) {
    color: #303133;
  }

  :deep(.analyse-sub-table.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
    background: #fafbfc;
  }

  :deep(.analyse-sub-table .el-table__body tr:hover > td.el-table__cell) {
    background: #f0f7ff !important;
  }
}

.analyse-dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));

  :deep(.el-button) {
    --analyse-dialog-btn-h: calc(30 * 100vh / var(--design-h));
    --analyse-dialog-btn-font: calc(13 * 100vw / var(--design-w));
    --el-button-size: max(26px, var(--analyse-dialog-btn-h));
    min-height: max(26px, var(--analyse-dialog-btn-h)) !important;
    height: max(26px, var(--analyse-dialog-btn-h)) !important;
    padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
    font-size: var(--analyse-dialog-btn-font);
    border-radius: var(--app-filter-bar-radius);
  }
}

@media (max-width: 768px) {
  .compare-grid {
    grid-template-columns: 1fr;
  }

  .analyse-detail-dialog__summary {
    flex-direction: column;
    align-items: flex-start;
    gap: calc(10 * 100vh / var(--design-h));
  }
}
</style>

<style lang="less">
/* 月度详情弹窗：与 setting/content 弹窗一致，内容区随表格撑开 */
.el-dialog.app-dialog.analyse-detail-dialog {
  --app-dialog-body-max-height: none;

  display: flex;
  flex-direction: column;
  max-height: 92vh;
  margin: auto !important;
  overflow: hidden;

  .el-dialog__body {
    flex: 0 1 auto;
    max-height: none !important;
    overflow: visible !important;
  }

  .app-dialog__body {
    overflow: visible;
  }
}
</style>
