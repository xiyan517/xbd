<template>
  <div class="situation-page" v-loading="pageLoading">
    <el-card shadow="never" class="page-card page-card--main">
      <div class="situation situation--main">
        <div class="sit-head">
          <h2 class="sit-title">生产情况</h2>
          <div class="sit-toolbar">
            <el-date-picker
              v-model="filters.month"
              type="month"
              placeholder="选择月份"
              value-format="YYYY-MM"
              :clearable="false"
              popper-class="v-searchbox-datepicker-popper"
              class="sit-toolbar__date"
            />
            <el-button type="primary" @click="loadAllData">查询</el-button>
            <el-button type="success" @click="importAnalyse">导入分析</el-button>
          </div>
        </div>

        <div class="sit-section">
          <div class="ms-section__title">概况指标</div>
          <div class="cw-kpi-row sit-kpi-row">
            <div
              v-for="item in overview"
              :key="item.label"
              class="cw-kpi sit-kpi sit-kpi--clickable"
              :class="`cw-kpi--${item.theme}`"
              role="button"
              tabindex="0"
              @click="openOverviewDetail(item)"
              @keydown.enter="openOverviewDetail(item)"
            >
              <div class="sit-kpi__label">{{ item.label.replace(/\n/g, ' ') }}</div>
              <div class="sit-kpi__body">
                <div class="sit-kpi__ring">
                  <div
                    class="kpi-ring"
                    :style="{
                      background: `conic-gradient(${item.color} ${item.weight}%, #eef2f7 0)`,
                    }"
                  >
                    <div class="kpi-ring-inner">
                      <span class="kpi-ring-score">{{ item.score }}</span>
                      <span class="kpi-ring-unit">分</span>
                    </div>
                  </div>
                </div>
                <div class="sit-kpi__metrics">
                  <div class="sit-kpi__metric">
                    <span class="sit-kpi__metric-label">指标值</span>
                    <div class="cw-kpi__value">{{ item.value }}</div>
                  </div>
                  <div class="sit-kpi__metric sit-kpi__metric--trend">
                    <span class="sit-kpi__metric-label">环比</span>
                    <span :class="['kpi-trend', item.isUp ? 'up' : 'down']">
                      {{ Math.abs(item.diff) }}{{ item.isUp ? '↑' : '↓' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div v-if="overview.length === 0" class="kpi-empty">暂无概况数据</div>
          </div>
        </div>

        <div class="sit-row">
          <div class="sit-panel">
            <div class="ms-section__title">总评分</div>
            <div class="score-content">
              <div class="gauge-wrap">
                <div ref="gaugeChart" class="gauge-dom"></div>
                <div class="gauge-caption">总得分</div>
              </div>
              <div ref="barChart" class="bar-dom"></div>
            </div>
          </div>
          <div class="sit-panel">
            <div class="ms-section__title">扣分 TOP3</div>
            <ul class="top3-list">
              <li
                v-for="(item, idx) in top3"
                :key="idx"
                class="top3-item top3-item--clickable"
                :class="'top3-item--' + (idx + 1)"
                role="button"
                tabindex="0"
                @click="openTop3Detail(item, idx)"
                @keydown.enter="openTop3Detail(item, idx)"
              >
                <span class="top3-rank" :class="'rank-' + (idx + 1)">{{ idx + 1 }}</span>
                <div class="top3-body">
                  <div class="top3-head">
                    <div class="top3-name">{{ item.name }}</div>
                    <div class="top3-nums">
                      <span class="top3-tag top3-tag--score">
                        得分 <strong>{{ item.score }}</strong>
                      </span>
                      <span class="top3-tag top3-tag--deduct">
                        扣分 <strong>{{ item.deduct }}</strong>
                      </span>
                    </div>
                  </div>
                  <div v-if="item.remark" class="top3-remark" :title="item.remark">{{ item.remark }}</div>
                </div>
              </li>
              <li v-if="top3.length === 0" class="top3-empty">暂无扣分数据</li>
            </ul>
          </div>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="page-card page-card--chart">
      <div class="situation situation--chart">
        <div class="sit-section-head sit-section-head--chart">
          <div class="ms-section__title sit-chart__title">分项指标</div>
          <div class="db-tabs db-tabs--main sit-chart__tabs" role="tablist" aria-label="分项指标类型">
            <button
              v-for="btn in indicatorBtns"
              :key="btn"
              type="button"
              class="db-tab"
              role="tab"
              :aria-selected="activeIndicator === btn"
              :class="{ 'db-tab--active': activeIndicator === btn }"
              @click="switchIndicator(btn)"
            >
              {{ btn }}
            </button>
          </div>
        </div>
        <div class="ms-chart-wrap sit-chart__wrap">
          <div class="ms-chart-wrap__accent ms-chart-wrap__accent--tl"></div>
          <div class="ms-chart-wrap__accent ms-chart-wrap__accent--br"></div>
          <div ref="lineChart" class="ms-chart-slot sit-chart__canvas"></div>
        </div>
      </div>
    </el-card>

    <Dialog
      v-model="detailVisible"
      :title="detailTitle"
      :width="sitDetailDialogWidth"
      :max-height="sitDetailDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="onDetailClosed"
    >
      <div v-loading="detailLoading" class="sit-detail-desc">
        <template v-if="detailMode === 'top3' && detailData">
          <el-descriptions class="sit-detail-desc__table" :column="1" border>
            <el-descriptions-item label="统计月份">{{ detailMonthLabel }}</el-descriptions-item>
            <el-descriptions-item label="排名">第 {{ detailData.rank }} 名</el-descriptions-item>
            <el-descriptions-item label="指标名称">{{ detailData.name }}</el-descriptions-item>
            <el-descriptions-item label="得分">
              <span class="sit-detail-score">{{ detailData.score ?? '--' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="扣分">
              <span class="sit-detail-deduct">{{ detailData.deduct ?? '--' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="扣分说明">
              <div class="sit-detail-remark">{{ detailData.remark || '暂无说明' }}</div>
            </el-descriptions-item>
          </el-descriptions>
        </template>
        <template v-else-if="detailMode === 'overview' && detailData">
          <el-descriptions class="sit-detail-desc__table" :column="1" border>
            <el-descriptions-item label="统计月份">{{ detailMonthLabel }}</el-descriptions-item>
            <el-descriptions-item label="指标名称">{{ detailData.name }}</el-descriptions-item>
            <el-descriptions-item v-if="detailData.type" label="指标类型">
              {{ detailData.type }}
            </el-descriptions-item>
            <el-descriptions-item label="实际数值">{{ detailData.actualValue ?? detailData.value ?? '--' }}</el-descriptions-item>
            <el-descriptions-item v-if="detailData.scoreRange" label="评分区间">
              {{ detailData.scoreRange }}
            </el-descriptions-item>
            <el-descriptions-item label="指标评分">{{ detailData.score ?? '--' }}</el-descriptions-item>
            <el-descriptions-item v-if="detailData.weight" label="权重比例">
              {{ detailData.weight }}
            </el-descriptions-item>
            <el-descriptions-item v-if="detailData.actualScore != null" label="实际评分">
              {{ detailData.actualScore }}
            </el-descriptions-item>
            <el-descriptions-item v-else-if="detailData.weightScore != null" label="得分权重">
              {{ detailData.weightScore }}
            </el-descriptions-item>
            <el-descriptions-item label="环比变化">
              <span :class="['kpi-trend', detailData.isUp ? 'up' : 'down']">
                {{ Math.abs(detailData.diff ?? 0) }}{{ detailData.isUp ? '↑' : '↓' }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item v-if="detailData.remark" label="备注">
              <div class="sit-detail-remark">{{ detailData.remark }}</div>
            </el-descriptions-item>
          </el-descriptions>
        </template>
        <el-empty v-else-if="!detailLoading" class="sit-detail-desc__empty" description="暂无详情数据" />
      </div>
    </Dialog>

    <el-dialog
      v-model="dialogVisible"
      fullscreen
      destroy-on-close
      class="score-import-dialog"
      :show-close="true"
      title="导入分析"
    >
      <AnalyseWizard v-if="dialogVisible" @close="dialogVisible = false" />
    </el-dialog>
  </div>
</template>

<script setup>
import AnalyseWizard from './analyse.vue'
import { Dialog } from '@/components/Dialog'
import {
  ElButton,
  ElCard,
  ElDatePicker,
  ElDescriptions,
  ElDescriptionsItem,
  ElDialog,
  ElEmpty,
} from 'element-plus'
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts'
import {
  GetProductionOverview,
  GetIndicatorScoresByType,
  GetIndicatorDataByType,
  GetScoretop,
  GetScoreByMonth,
} from '@/api/productScore'
import { parseScorePayload, formatMonthDate, lastMonthStr } from '../_shared.js'

const filters = ref({ month: lastMonthStr() })

const sitDetailDialogWidth = 'calc(560 * 100vw / var(--design-w))'
const sitDetailDialogMaxHeight = 'calc(520 * 100vh / var(--design-h))'

const overview = ref([])
const totalScore = ref(0)
const top3 = ref([])
const pageLoading = ref(false)
const activeIndicator = ref('产量')
const indicatorBtns = ['产量', '效率', '质量', '消耗', '管理']

const gaugeChart = ref(null)
const barChart = ref(null)
const lineChart = ref(null)

let gauge
let bar
let line

/** 总得分仪表盘配色：低分暖色、中分金色、高分主色蓝 */
const getGaugePalette = (value) => {
  const v = Number(value) || 0
  if (v < 60) {
    return {
      progress: [
        { offset: 0, color: '#ff9c6e' },
        { offset: 1, color: '#ff4d4f' },
      ],
      pointer: '#ff4d4f',
      anchor: '#ff4d4f',
      detail: '#cf1322',
      track: [
        [0.6, '#ffccc7'],
        [0.8, '#ffe7ba'],
        [1, '#d9f7be'],
      ],
    }
  }
  if (v < 80) {
    return {
      progress: [
        { offset: 0, color: '#ffd666' },
        { offset: 1, color: '#fa8c16' },
      ],
      pointer: '#fa8c16',
      anchor: '#fa8c16',
      detail: '#d46b08',
      track: [
        [0.6, '#ffe7ba'],
        [0.8, '#fff1b8'],
        [1, '#bae7ff'],
      ],
    }
  }
  return {
    progress: [
      { offset: 0, color: '#69b1ff' },
      { offset: 1, color: '#1890ff' },
    ],
    pointer: '#1890ff',
    anchor: '#1890ff',
    detail: '#096dd9',
    track: [
      [0.6, '#bae7ff'],
      [0.8, '#91d5ff'],
      [1, '#69b1ff'],
    ],
  }
}

const BAR_COLOR_PREV = {
  type: 'linear',
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: '#d9d9d9' },
    { offset: 1, color: '#bfbfbf' },
  ],
}

const BAR_COLOR_CURR = {
  type: 'linear',
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: '#69b1ff' },
    { offset: 1, color: '#1890ff' },
  ],
}

/** 分项折线图系列色（主色 + 面积渐变起止） */
const LINE_CHART_SERIES_STYLES = [
  { line: '#1890ff', area: ['rgba(24, 144, 255, 0.22)', 'rgba(24, 144, 255, 0.02)'] },
  { line: '#36cfc9', area: ['rgba(54, 207, 201, 0.22)', 'rgba(54, 207, 201, 0.02)'] },
  { line: '#597ef7', area: ['rgba(89, 126, 247, 0.2)', 'rgba(89, 126, 247, 0.02)'] },
  { line: '#73d13d', area: ['rgba(115, 209, 61, 0.2)', 'rgba(115, 209, 61, 0.02)'] },
  { line: '#ffc53d', area: ['rgba(255, 197, 61, 0.22)', 'rgba(255, 197, 61, 0.02)'] },
  { line: '#ff85c0', area: ['rgba(255, 133, 192, 0.2)', 'rgba(255, 133, 192, 0.02)'] },
  { line: '#9254de', area: ['rgba(146, 84, 222, 0.2)', 'rgba(146, 84, 222, 0.02)'] },
]

const getLineSeriesStyle = (index) =>
  LINE_CHART_SERIES_STYLES[index % LINE_CHART_SERIES_STYLES.length]

const buildLineAreaStyle = (areaColors) => ({
  type: 'linear',
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: areaColors[0] },
    { offset: 1, color: areaColors[1] },
  ],
})

const buildLineChartOption = (groups, allMonths) => ({
  color: LINE_CHART_SERIES_STYLES.map((s) => s.line),
  backgroundColor: 'transparent',
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderColor: '#e8eef4',
    borderWidth: 1,
    textStyle: { color: '#434343', fontSize: 12 },
    extraCssText: 'box-shadow: 0 4px 12px rgba(15, 35, 75, 0.1);',
  },
  legend: {
    data: groups.map((g) => g.indicatorName),
    top: 0,
    icon: 'roundRect',
    itemWidth: 12,
    itemHeight: 4,
    itemGap: 16,
    textStyle: { fontSize: 12, color: '#595959' },
  },
  grid: { left: '3%', right: '4%', bottom: '6%', top: '14%', containLabel: true },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: allMonths,
    axisLine: { lineStyle: { color: '#e8eef4' } },
    axisTick: { show: false },
    axisLabel: { fontSize: 11, color: '#8c8c8c' },
  },
  yAxis: {
    type: 'value',
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { fontSize: 11, color: '#8c8c8c' },
    splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
  },
  series: groups.map((g, idx) => {
    const style = getLineSeriesStyle(idx)
    return {
      name: g.indicatorName,
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: allMonths.length <= 12,
      lineStyle: { width: 2, color: style.line },
      itemStyle: { color: style.line, borderColor: '#fff', borderWidth: 2 },
      emphasis: {
        focus: 'series',
        itemStyle: { borderWidth: 2, shadowBlur: 8, shadowColor: 'rgba(24, 144, 255, 0.25)' },
      },
      areaStyle: { color: buildLineAreaStyle(style.area) },
      data: allMonths.map((month) => {
        const found = g.monthlyData.find((m) => m.month === month)
        return found ? found.actualValue : null
      }),
    }
  }),
})

const normalizeBarChartData = (data) => {
  const curr = Array.isArray(data?.currentMonth) ? data.currentMonth : []
  const prev = Array.isArray(data?.previousMonth) ? data.previousMonth : []
  const hasCurr = curr.length > 0
  const hasPrev = prev.length > 0
  if (!hasCurr && !hasPrev) return null

  const categories = []
  const pushTypes = (arr) => {
    arr.forEach((x) => {
      const type = x?.indicatorType
      if (type && !categories.includes(type)) categories.push(type)
    })
  }
  pushTypes(curr)
  pushTypes(prev)

  const toMap = (arr) => {
    const map = {}
    arr.forEach((x) => {
      if (x?.indicatorType != null) map[x.indicatorType] = x.actualScore
    })
    return map
  }
  const currMap = toMap(curr)
  const prevMap = toMap(prev)

  return {
    categories,
    hasCurr,
    hasPrev,
    currData: categories.map((t) => (hasCurr ? (currMap[t] ?? null) : null)),
    prevData: categories.map((t) => (hasPrev ? (prevMap[t] ?? null) : null)),
  }
}

const buildBarOption = (data) => {
  const norm = normalizeBarChartData(data)
  if (!norm) return buildBarEmptyOption()

  const { categories, hasCurr, hasPrev, currData, prevData } = norm
  const legendData = []
  const series = []

  if (hasPrev) {
    legendData.push('上月')
    series.push({
      name: '上月',
      type: 'bar',
      barMaxWidth: hasCurr ? 24 : 32,
      barGap: hasCurr ? '35%' : '20%',
      data: prevData,
      itemStyle: { color: BAR_COLOR_PREV, borderRadius: [4, 4, 0, 0] },
      emphasis: {
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#cfcfcf' },
              { offset: 1, color: '#a6a6a6' },
            ],
          },
        },
      },
      ...(!hasCurr
        ? {
            label: {
              show: true,
              position: 'top',
              distance: 4,
              fontSize: 11,
              fontWeight: 600,
              color: '#8c8c8c',
              formatter: ({ value }) => (value == null || value === '' ? '' : value),
            },
          }
        : {}),
    })
  }

  if (hasCurr) {
    legendData.push('本月')
    series.push({
      name: '本月',
      type: 'bar',
      barMaxWidth: hasPrev ? 24 : 32,
      data: currData,
      itemStyle: {
        color: BAR_COLOR_CURR,
        borderRadius: [4, 4, 0, 0],
        shadowColor: 'rgba(24, 144, 255, 0.25)',
        shadowBlur: 6,
        shadowOffsetY: 2,
      },
      emphasis: {
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#91d5ff' },
              { offset: 1, color: '#40a9ff' },
            ],
          },
        },
      },
      label: {
        show: true,
        position: 'top',
        distance: 4,
        fontSize: 11,
        fontWeight: 600,
        color: '#096dd9',
        formatter: ({ value }) => (value == null || value === '' ? '' : value),
      },
    })
  }

  return {
    animationDuration: 800,
    animationEasing: 'cubicOut',
    color: ['#bfbfbf', '#1890ff'],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(24, 144, 255, 0.08)' } },
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderColor: 'rgba(24, 144, 255, 0.25)',
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: '#303133', fontSize: 12 },
      formatter: (params) => {
        if (!params?.length) return ''
        const title = params[0].axisValueLabel ?? params[0].name
        const dotColor = (name) => (name === '本月' ? '#1890ff' : '#bfbfbf')
        const lines = params
          .filter((p) => p.value != null && p.value !== '')
          .map(
            (p) =>
              `<span style="display:inline-block;margin-right:6px;border-radius:50%;width:8px;height:8px;background:${dotColor(p.seriesName)}"></span>${p.seriesName}：<b>${p.value}</b>`
          )
        return lines.length ? `${title}<br/>${lines.join('<br/>')}` : title
      },
    },
    legend: {
      data: legendData,
      top: 0,
      right: 0,
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 16,
      textStyle: { fontSize: 12, color: '#606266' },
    },
    grid: { left: '2%', right: '3%', bottom: '4%', top: '16%', containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.25)' } },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 11,
        color: '#606266',
        interval: 0,
        rotate: categories.length > 4 ? 16 : 0,
        margin: 10,
      },
    },
    yAxis: {
      type: 'value',
      name: '得分',
      nameTextStyle: { fontSize: 11, color: '#909399', padding: [0, 0, 0, 4] },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#909399' },
      splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.08)', type: 'dashed' } },
    },
    series,
  }
}

const buildBarEmptyOption = () => ({
  title: {
    text: '暂无评分对比数据',
    left: 'center',
    top: 'middle',
    textStyle: { color: '#909399', fontSize: 13, fontWeight: 400 },
  },
  xAxis: { show: false },
  yAxis: { show: false },
  series: [],
})

const buildGaugeOption = (value) => {
  const palette = getGaugePalette(value)
  return {
    animationDuration: 900,
    series: [
      {
        type: 'gauge',
        center: ['50%', '56%'],
        radius: '88%',
        min: 0,
        max: 100,
        startAngle: 200,
        endAngle: -20,
        progress: {
          show: true,
          width: 14,
          roundCap: true,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: palette.progress,
            },
          },
        },
        axisLine: {
          roundCap: true,
          lineStyle: { width: 14, color: palette.track },
        },
        pointer: {
          width: 5,
          length: '58%',
          itemStyle: { color: palette.pointer },
        },
        anchor: {
          show: true,
          size: 10,
          itemStyle: {
            color: palette.anchor,
            borderWidth: 2,
            borderColor: '#fff',
          },
        },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        detail: {
          valueAnimation: true,
          formatter: '{value}',
          fontSize: 28,
          fontWeight: 'bold',
          color: palette.detail,
          offsetCenter: [0, '30%'],
        },
        data: [{ value: value ?? 0 }],
      },
    ],
  }
}

const formatMonth = (date) => {
  if (!date) return ''
  if (typeof date === 'string' && /^\d{4}-\d{2}$/.test(date.trim())) return date.trim()
  return formatMonthDate(date)
}

const resizeCharts = () => {
  nextTick(() => {
    gauge?.resize()
    bar?.resize()
    line?.resize()
  })
}

const loadOverview = async () => {
  try {
    const monthStr = filters.value.month ? formatMonth(filters.value.month) : ''
    const { data } = await GetProductionOverview(monthStr)
    if (data && data.currentMonth) {
      const cm = data.currentMonth
      const pm = data.previousMonth
      const getDiff = (curr, prev) => {
        const diff = parseFloat(((curr ?? 0) - (prev ?? 0)).toFixed(1))
        return { diff, isUp: diff >= 0 }
      }
      overview.value = [
        {
          label: '原煤调入量\n（万吨）',
          value: cm.yydr ?? 0,
          score: cm.yydR_1 ?? 0,
          weight: cm.yydR_2 ? Math.round((cm.yydR_1 / cm.yydR_2) * 100) : 0,
          theme: 'blue',
          color: '#1890ff',
          ...getDiff(cm.yydR_1, pm?.yydR_1),
        },
        {
          label: '精煤外销量\n（万吨）',
          value: cm.cleanCoalSales ?? 0,
          score: cm.cleanCoalSales_1 ?? 0,
          weight: cm.cleanCoalSales_2
            ? Math.round((cm.cleanCoalSales_1 / cm.cleanCoalSales_2) * 100)
            : 0,
          theme: 'cyan',
          color: '#13c2c2',
          ...getDiff(cm.cleanCoalSales_1, pm?.cleanCoalSales_1),
        },
        {
          label: '精煤产率\n（折水）',
          value: cm.cleanCoalYield ?? 0,
          score: cm.cleanCoalYield_1 ?? 0,
          weight: cm.cleanCoalYield_2
            ? Math.round((cm.cleanCoalYield_1 / cm.cleanCoalYield_2) * 100)
            : 0,
          theme: 'indigo',
          color: '#2f54eb',
          ...getDiff(cm.cleanCoalYield_1, pm?.cleanCoalYield_1),
        },
        {
          label: '精煤灰分区间\n合格率（%）',
          value: cm.cleanCoalAshQualifiedRate ?? 0,
          score: cm.cleanCoalAshQualifiedRate_1 ?? 0,
          weight: cm.cleanCoalAshQualifiedRate_2
            ? Math.round((cm.cleanCoalAshQualifiedRate_1 / cm.cleanCoalAshQualifiedRate_2) * 100)
            : 0,
          theme: 'green',
          color: '#52c41a',
          ...getDiff(cm.cleanCoalAshQualifiedRate_1, pm?.cleanCoalAshQualifiedRate_1),
        },
        {
          label: '原煤灰分（%）',
          value: cm.rawCoalAsh ?? 0,
          score: cm.rawCoalAsh_1 ?? 0,
          weight: cm.rawCoalAsh_2 ? Math.round((cm.rawCoalAsh_1 / cm.rawCoalAsh_2) * 100) : 0,
          theme: 'purple',
          color: '#722ed1',
          ...getDiff(cm.rawCoalAsh_1, pm?.rawCoalAsh_1),
        },
        {
          label: '煤质煤种合\n格率（%）',
          value: cm.score ?? 0,
          score: cm.score_1 ?? 0,
          weight: cm.score_2 ? Math.round((cm.score_1 / cm.score_2) * 100) : 0,
          theme: 'gold',
          color: '#faad14',
          ...getDiff(cm.score_1, pm?.score_1),
        },
      ]
    } else {
      overview.value = []
    }
  } catch (err) {
    console.error('获取生产概况失败:', err)
    overview.value = []
  }
}

const loadScores = async () => {
  try {
    const monthStr = filters.value.month ? formatMonth(filters.value.month) : ''
    const { data } = await GetIndicatorScoresByType(monthStr)
    totalScore.value = data?.score ?? 0

    if (gauge) {
      gauge.setOption(buildGaugeOption(totalScore.value), true)
    }

    if (bar) {
      if (normalizeBarChartData(data)) {
        bar.setOption(buildBarOption(data), true)
      } else {
        bar.clear()
        bar.setOption(buildBarEmptyOption(), true)
      }
    }
  } catch (err) {
    console.error('获取总评分失败:', err)
  }
}

const loadTop3 = async () => {
  try {
    const monthStr = filters.value.month ? formatMonth(filters.value.month) : ''
    const { data } = await GetScoretop(monthStr)
    const arr = parseScorePayload(data)
    top3.value = arr.map((x) => ({
      name: x.name,
      score: x.score,
      deduct: x.deduction,
      remark: x.remark,
    }))
  } catch (err) {
    console.error('获取TOP3失败:', err)
    top3.value = []
  }
}

const loadIndicatorData = async (type) => {
  try {
    if (!line) return

    line.showLoading()
    line.clear()

    const year = new Date(filters.value.month).getFullYear().toString()
    const { data } = await GetIndicatorDataByType(type, year)
    const groups = data?.indicatorGroups

    if (!groups || groups.length === 0) {
      line.hideLoading()
      line.setOption({
        xAxis: { type: 'category', data: [] },
        yAxis: { type: 'value' },
        series: [],
      })
      return
    }

    const allMonths = Array.from(
      new Set(groups.flatMap((g) => g.monthlyData.map((m) => m.month)))
    ).sort()

    line.setOption(buildLineChartOption(groups, allMonths), true)

    line.hideLoading()
  } catch (err) {
    console.error('获取分项指标失败:', err)
    line?.hideLoading()
  }
}

const switchIndicator = (btn) => {
  activeIndicator.value = btn
  loadIndicatorData(btn)
}

const loadAllData = async () => {
  pageLoading.value = true
  try {
    await Promise.all([loadOverview(), loadScores(), loadTop3(), loadIndicatorData(activeIndicator.value)])
    resizeCharts()
  } finally {
    pageLoading.value = false
  }
}

const dialogVisible = ref(false)
const importAnalyse = () => {
  dialogVisible.value = true
}

const detailVisible = ref(false)
const detailLoading = ref(false)
const detailTitle = ref('指标详情')
const detailMode = ref('top3')
const detailData = ref(null)
const detailMonthLabel = ref('')

const normalizeIndicatorName = (name) => String(name || '').replace(/\n/g, ' ').trim()

const getDetailMonthLabel = () => {
  const m = filters.value.month ? formatMonth(filters.value.month) : ''
  return m ? `${m.slice(0, 4)}年${Number(m.slice(5, 7))}月` : '--'
}

const matchScoreRow = (list, label) => {
  const key = normalizeIndicatorName(label)
  return (list || []).find((row) => normalizeIndicatorName(row.name) === key)
}

const openTop3Detail = (item, idx) => {
  detailMode.value = 'top3'
  detailTitle.value = `扣分详情 · ${item.name}`
  detailMonthLabel.value = getDetailMonthLabel()
  detailData.value = {
    rank: idx + 1,
    name: item.name,
    score: item.score,
    deduct: item.deduct,
    remark: item.remark,
  }
  detailVisible.value = true
}

const openOverviewDetail = async (item) => {
  detailMode.value = 'overview'
  detailTitle.value = `指标详情 · ${normalizeIndicatorName(item.label)}`
  detailMonthLabel.value = getDetailMonthLabel()
  detailVisible.value = true
  detailLoading.value = true
  detailData.value = {
    name: normalizeIndicatorName(item.label),
    value: item.value,
    score: item.score,
    diff: item.diff,
    isUp: item.isUp,
    weightScore: item.weight,
  }

  try {
    const monthStr = filters.value.month ? formatMonth(filters.value.month) : ''
    if (monthStr) {
      const { data } = await GetScoreByMonth(monthStr)
      const list = data?.scoreData || []
      const row = matchScoreRow(list, item.label)
      if (row) {
        detailData.value = {
          ...detailData.value,
          ...row,
          name: row.name || detailData.value.name,
        }
      }
    }
  } catch (err) {
    console.warn('GetScoreByMonth', err)
  } finally {
    detailLoading.value = false
  }
}

const onDetailClosed = () => {
  detailData.value = null
  detailLoading.value = false
}

const onWindowResize = () => resizeCharts()

onMounted(() => {
  gauge = echarts.init(gaugeChart.value)
  bar = echarts.init(barChart.value)
  line = echarts.init(lineChart.value)
  gauge.setOption(buildGaugeOption(0))
  bar.setOption(buildBarEmptyOption())
  loadAllData()
  window.addEventListener('resize', onWindowResize)
  setTimeout(resizeCharts, 120)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
  gauge?.dispose()
  bar?.dispose()
  line?.dispose()
})
</script>

<style scoped lang="less">
.situation-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  margin: 1vw;
  min-height: calc(var(--app-page-fill-height) - 2vw);
  overflow: auto;
}

.page-card {
  flex-shrink: 0;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.page-card--chart {
  flex: 1;
  min-height: calc(360 * 100vh / var(--design-h));

  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: calc(340 * 100vh / var(--design-h));
  }
}

.situation {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
}

.situation--chart {
  flex: 1;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.sit-section-head--chart {
  .sit-chart__title {
    flex-shrink: 0;
    margin: 0;
  }

  .sit-chart__tabs .db-tab {
    min-width: calc(68 * 100vw / var(--design-w));
    max-width: none;
    padding: var(--app-control-btn-padding-y) calc(18 * 100vw / var(--design-w));
  }
}

.situation--chart .sit-chart__wrap {
  flex: 1;
  min-height: calc(280 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  border-color: #e8eef4;
  background: linear-gradient(165deg, #fcfdfe 0%, #f3f7fb 48%, #f8fafc 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 calc(2 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.05);

  &::before {
    background: radial-gradient(
      ellipse at 88% 0%,
      rgba(105, 177, 255, 0.1) 0%,
      rgba(54, 207, 201, 0.04) 42%,
      transparent 72%
    );
  }

  .ms-chart-wrap__accent {
    border-color: #91d5ff;
    opacity: 0.65;
  }
}

.situation--chart .sit-chart__canvas {
  flex: 1;
  min-height: calc(260 * 100vh / var(--design-h));
  width: 100%;
}

.sit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  flex-shrink: 0;
}

.sit-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.sit-toolbar {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-filter-date-width: calc(132 * 100vw / var(--design-w));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-input-icon-size: calc(14 * 100vw / var(--design-w));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--app-filter-bar-item-gap, calc(12 * 100vw / var(--design-w)));
  font-size: var(--app-filter-control-font-size);

  &__date {
    width: var(--app-filter-date-width);
    vertical-align: middle;
  }

  :deep(.el-date-editor) {
    height: max(var(--app-control-input-min-height-px), var(--app-filter-control-height));
    vertical-align: middle;

    .el-input__wrapper {
      min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
      padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
      box-sizing: border-box;
      border-radius: var(--app-filter-bar-radius);
    }

    .el-input__inner {
      font-size: var(--app-control-input-font-size);
      height: auto;
      line-height: 1.4;
      padding: 0;
      box-sizing: border-box;
    }

    .el-input__prefix,
    .el-input__suffix {
      font-size: var(--app-control-input-icon-size);

      .el-icon,
      svg {
        width: 1em;
        height: 1em;
        font-size: var(--app-control-input-icon-size);
      }
    }
  }

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: auto !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.sit-section {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
}

.sit-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  flex-shrink: 0;
}

.ms-section__title {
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
}

.db-tabs {
  display: inline-flex;
  align-items: stretch;
  flex-shrink: 0;
  box-sizing: border-box;
  padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
  border: 1px solid #e4e7ed;
  border-radius: calc(4 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
}

.db-tabs--main {
  display: inline-flex;
  align-items: stretch;
  align-self: flex-start;
  flex-shrink: 0;
  max-width: 100%;
  flex-wrap: wrap;
}

.db-tabs--main .db-tab {
  flex: 0 1 auto;
  min-width: calc(72 * 100vw / var(--design-w));
  max-width: calc(120 * 100vw / var(--design-w));
  overflow: hidden;
  text-overflow: ellipsis;
}

.db-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(16 * 100vw / var(--design-w));
  border: none;
  border-radius: 0;
  background: transparent;
  font-size: max(13px, var(--app-filter-control-font-size));
  font-weight: 400;
  line-height: 1.4;
  color: #909399;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;

  &:hover:not(.db-tab--active) {
    color: #606266;
  }
}

.db-tab--active {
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

.sit-kpi-row {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.cw-kpi-row {
  display: grid;
  gap: calc(12 * 100vw / var(--design-w));
}

.cw-kpi.sit-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(112 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: calc(10 * 100vh / var(--design-h));

  &--clickable {
    cursor: pointer;
    transition: box-shadow 0.2s ease, transform 0.2s ease;

    &:hover {
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
        rgba(24, 144, 255, 0.14);
      transform: translateY(calc(-1 * 100vh / var(--design-h)));
    }
  }
}

.cw-kpi {
  position: relative;
  overflow: hidden;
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

.cw-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }
}

.cw-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }
}

.cw-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }
}

.cw-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }
}

.cw-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }
}

.cw-kpi--indigo {
  background: linear-gradient(135deg, #f0f5ff 0%, #f8faff 52%, #e6f0ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(47, 84, 235, 0.18) 0%, transparent 72%);
  }
}

.cw-kpi__value {
  position: relative;
  z-index: 1;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cw-kpi--blue .cw-kpi__value {
  color: #096dd9;
}

.cw-kpi--cyan .cw-kpi__value {
  color: #08979c;
}

.cw-kpi--green .cw-kpi__value {
  color: #389e0d;
}

.cw-kpi--gold .cw-kpi__value {
  color: #d48806;
}

.cw-kpi--purple .cw-kpi__value {
  color: #531dab;
}

.cw-kpi--indigo .cw-kpi__value {
  color: #1d39c4;
}

.sit-kpi__label {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  padding-bottom: calc(8 * 100vh / var(--design-h));
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 500;
  line-height: 1.45;
  color: #333;
  text-align: left;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
}

.sit-kpi__body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
}

.sit-kpi__ring {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sit-kpi__metrics {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-self: stretch;
  gap: calc(8 * 100vh / var(--design-h));
  padding-left: calc(10 * 100vw / var(--design-w));
  border-left: 1px solid rgba(0, 0, 0, 0.06);
}

.sit-kpi__metric {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: calc(4 * 100vh / var(--design-h));
  min-width: 0;
}

.sit-kpi__metric--trend {
  margin-top: auto;
}

.sit-kpi__metric-label {
  font-size: max(10px, calc(11 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1;
}

.sit-kpi__metric .cw-kpi__value {
  text-align: left;
  max-width: 100%;
}

.kpi-ring {
  width: max(60px, calc(64 * 100vw / var(--design-w)));
  height: max(60px, calc(64 * 100vw / var(--design-w)));
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.kpi-ring-inner {
  width: max(50px, calc(52 * 100vw / var(--design-w)));
  height: max(50px, calc(52 * 100vw / var(--design-w)));
  border-radius: 50%;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.kpi-ring-score {
  font-size: max(14px, calc(15 * 100vw / var(--design-w)));
  font-weight: 700;
  color: #303133;
}

.kpi-ring-unit {
  font-size: max(10px, calc(11 * 100vw / var(--design-w)));
  color: #909399;
  margin-top: calc(2 * 100vh / var(--design-h));
}

.kpi-trend {
  flex-shrink: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(10px, calc(11 * 100vw / var(--design-w)));
  font-weight: 600;
  white-space: nowrap;
}

.kpi-trend.up {
  background: #fff1f0;
  color: #ff4d4f;
}

.kpi-trend.down {
  background: #f6ffed;
  color: #52c41a;
}

.kpi-empty,
.top3-empty {
  grid-column: 1 / -1;
  text-align: center;
  color: #909399;
  padding: calc(24 * 100vh / var(--design-h)) 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px dashed rgba(24, 144, 255, 0.2);
  background: #fafcff;
}

.sit-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

.sit-panel {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.12);
  background: #fff;
}

.score-content {
  display: flex;
  align-items: center;
  gap: calc(16 * 100vw / var(--design-w));
  min-height: calc(280 * 100vh / var(--design-h));
  flex: 1;

}

.gauge-wrap {
  flex-shrink: 0;
  width: max(160px, calc(170 * 100vw / var(--design-w)));
  display: flex;
  flex-direction: column;
  align-items: center;
}

.gauge-dom {
  width: max(150px, calc(160 * 100vw / var(--design-w)));
  height: max(130px, calc(140 * 100vh / var(--design-h)));
}

.gauge-caption {
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 500;
  color: #096dd9;
  margin-top: calc(4 * 100vh / var(--design-h));
}

.bar-dom {
  flex: 1;
  min-width: 0;
  height: max(240px, calc(260 * 100vh / var(--design-h)));
}

.top3-list {
  list-style: none;
  padding: 0;
  margin: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.top3-item {
  position: relative;
  display: flex;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
  }

  &--1 {
    background: linear-gradient(135deg, #fff1f0 0%, #fff 72%);

    &::before {
      background: linear-gradient(180deg, #ff7875 0%, #ff4d4f 100%);
    }
  }

  &--2 {
    background: linear-gradient(135deg, #fff7e6 0%, #fff 72%);

    &::before {
      background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
    }
  }

  &--3 {
    background: linear-gradient(135deg, #e6f7ff 0%, #fff 72%);

    &::before {
      background: linear-gradient(180deg, #69b1ff 0%, #1890ff 100%);
    }
  }

  &--clickable {
    cursor: pointer;
    transition: box-shadow 0.2s ease, transform 0.2s ease;

    &:hover {
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
        rgba(24, 144, 255, 0.12);
      transform: translateY(calc(-1 * 100vh / var(--design-h)));
    }
  }
}

.top3-rank {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  width: max(28px, calc(30 * 100vw / var(--design-w)));
  height: max(28px, calc(30 * 100vw / var(--design-w)));
  border-radius: calc(6 * 100vw / var(--design-w));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  font-weight: 700;
  color: #fff;
  line-height: 1;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) rgba(0, 0, 0, 0.1);

  &.rank-1 {
    background: linear-gradient(180deg, #ff7875 0%, #ff4d4f 100%);
  }

  &.rank-2 {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
  }

  &.rank-3 {
    background: linear-gradient(180deg, #69b1ff 0%, #1890ff 100%);
  }
}

.top3-body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
}

.top3-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(10 * 100vw / var(--design-w));
  min-width: 0;
}

.top3-name {
  flex: 1;
  min-width: 0;
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top3-nums {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: calc(6 * 100vw / var(--design-w));
}

.top3-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(4 * 100vw / var(--design-w));
  min-width: calc(56 * 100vw / var(--design-w));
  padding: calc(3 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.2;
  box-sizing: border-box;

  strong {
    font-weight: 700;
  }

  &--score {
    color: #389e0d;
    background: #f6ffed;
    border: 1px solid rgba(82, 196, 26, 0.2);

    strong {
      color: #389e0d;
    }
  }

  &--deduct {
    color: #cf1322;
    background: #fff1f0;
    border: 1px solid rgba(255, 77, 79, 0.22);

    strong {
      color: #cf1322;
    }
  }
}

.top3-remark {
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #909399;
  margin-top: calc(6 * 100vh / var(--design-h));
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ms-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(165deg, #fcfdfe 0%, #f5f8fb 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 42%;
    height: 55%;
    background: radial-gradient(ellipse at top right, rgba(105, 177, 255, 0.08) 0%, transparent 68%);
    pointer-events: none;
  }
}

.ms-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #91d5ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.7;
}

.ms-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.ms-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.ms-chart-slot {
  position: relative;
  z-index: 0;
  flex: 1;
  min-height: calc(220 * 100vh / var(--design-h));
  width: 100%;
}

@media (max-width: 1600px) {
  .sit-kpi-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1200px) {
  .sit-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 992px) {
  .sit-section-head--chart {
    flex-direction: column;
    align-items: stretch;
    gap: calc(10 * 100vh / var(--design-h));

    .sit-chart__tabs {
      width: 100%;
      justify-content: stretch;
    }

    .sit-chart__tabs .db-tab {
      flex: 1 1 0;
      min-width: 0;
      max-width: none;
    }
  }

  .situation--chart .sit-chart__wrap {
    min-height: calc(240 * 100vh / var(--design-h));
  }

  .situation--chart .sit-chart__canvas {
    min-height: calc(220 * 100vh / var(--design-h));
  }
}

@media (max-width: 1200px) {
  .sit-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .situation-page {
    margin: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  }

  .sit-kpi-row {
    grid-template-columns: 1fr;
  }

  .sit-kpi__body {
    flex-wrap: wrap;
    justify-content: center;
  }

  .sit-kpi__metrics {
    width: 100%;
    border-left: none;
    padding-left: 0;
    padding-top: calc(8 * 100vh / var(--design-h));
    border-top: 1px solid rgba(0, 0, 0, 0.05);
  }

  .score-content {
    flex-direction: column;
  }

  .bar-dom {
    width: 100%;
  }
}

.sit-detail-desc {
  min-height: calc(80 * 100vh / var(--design-h));
  font-size: var(--app-dialog-font-size, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #333;

  &__empty {
    padding: calc(24 * 100vh / var(--design-h)) 0;
  }

  &__table:deep(.el-descriptions) {
    --el-descriptions-table-border: 1px solid var(--el-border-color-lighter);
    font-size: inherit;
  }

  &__table:deep(.el-descriptions__label) {
    width: calc(108 * 100vw / var(--design-w));
    min-width: max(88px, calc(96 * 100vw / var(--design-w)));
    font-size: inherit;
    font-weight: 500;
    line-height: 1.5;
    color: #606266;
    background: #fafafa;
  }

  &__table:deep(.el-descriptions__content) {
    font-size: inherit;
    line-height: 1.5;
    color: #333;
  }

  &__table:deep(.el-descriptions__cell) {
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }

  &__table:deep(.el-descriptions__body .el-descriptions__table .el-descriptions__cell) {
    font-size: inherit;
  }
}

.sit-detail-score {
  font-size: inherit;
  font-weight: 600;
  color: #389e0d;
}

.sit-detail-deduct {
  font-size: inherit;
  font-weight: 600;
  color: #cf1322;
}

.sit-detail-remark {
  max-height: calc(200 * 100vh / var(--design-h));
  overflow-y: auto;
  font-size: inherit;
  line-height: 1.6;
  color: #606266;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>

<style>
.score-import-dialog.el-dialog {
  display: flex;
  flex-direction: column;
  margin: 0;
}

.score-import-dialog .el-dialog__header {
  margin: 0;
  padding: 14px 20px;
  border-bottom: 1px solid #e4e7ed;
  background: #fff;
}

.score-import-dialog .el-dialog__title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.score-import-dialog .el-dialog__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  background: #f5f7fa;
}

.score-import-dialog .el-dialog__body > * {
  flex: 1;
  min-height: 0;
}
</style>
