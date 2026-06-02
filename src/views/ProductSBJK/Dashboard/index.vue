<template>
  <div class="dashboard-page">
    <div class="sbjk-section">
      <div class="sbjk-section-head">
        <div class="ms-section__title">全厂设备健康总览</div>
        <span class="sbjk-live-tag">规则评分 · 台账+报警+停机</span>
      </div>
      <div class="cw-kpi-row sbjk-kpi-row">
        <div
          v-for="item in kpiCards"
          :key="item.label"
          class="cw-kpi sbjk-kpi"
          :class="`cw-kpi--${item.theme}`"
        >
          <div class="cw-kpi__head">
            <div class="cw-kpi__icon">
              <el-icon><component :is="item.icon" /></el-icon>
            </div>
            <div class="sbjk-kpi__title">{{ item.hint }}</div>
          </div>
          <div class="cw-kpi__value">{{ item.value }}</div>
          <div v-if="item.label" class="sbjk-kpi__sub">{{ item.label }}</div>
        </div>
      </div>
      <div class="sit-row sit-row--overview-charts">
        <div class="sit-panel">
          <div class="ms-section__title ms-section__title--sub">风险等级分布</div>
          <div class="ms-chart-wrap ms-chart-wrap--risk-linked">
            <div class="ms-chart-wrap__accent ms-chart-wrap__accent--tl"></div>
            <div class="ms-chart-wrap__accent ms-chart-wrap__accent--br"></div>
            <div ref="riskChartRef" class="ms-chart-slot chart-dom chart-dom--risk-linked"></div>
          </div>
        </div>
        <div class="sit-panel">
          <div class="ms-section__title ms-section__title--sub">综合风险权重 TOP10</div>
          <div class="ms-chart-wrap">
            <div class="ms-chart-wrap__accent ms-chart-wrap__accent--tl"></div>
            <div class="ms-chart-wrap__accent ms-chart-wrap__accent--br"></div>
            <div ref="faultBarRef" class="ms-chart-slot chart-dom"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="sbjk-section">
      <div class="sbjk-section-head">
        <div class="ms-section__title">关键设备风险预警</div>
        <span v-if="alertRowsAll.length" class="sbjk-section__count">
          共 {{ alertRowsAll.length }} 台
        </span>
      </div>
      <div class="sit-panel sit-panel--alert">
        <template v-if="alertRowsAll.length">
          <div class="alert-list-scroll">
            <ul class="alert-list">
              <li
                v-for="(item, idx) in alertRowsVisible"
                :key="item.id"
                class="alert-item"
                :class="`alert-item--${item.riskLevel}`"
              >
                <span class="alert-rank" :class="`alert-rank--${item.riskLevel}`">{{ idx + 1 }}</span>
                <div class="alert-body">
                  <div class="alert-head">
                    <span class="alert-name" :title="item.name">{{ item.name }}</span>
                    <div class="alert-tags">
                      <span class="alert-score-tag">
                        健康分 <strong>{{ item.score }}</strong>
                      </span>
                      <el-tag :type="item.riskTagType" size="small" effect="plain" round>
                        {{ item.riskLabel }}
                      </el-tag>
                    </div>
                  </div>
                  <div class="alert-meta">
                    <span v-if="item.location" class="alert-meta__chip">
                      <el-icon><Location /></el-icon>
                      {{ item.location }}
                    </span>
                    <span class="alert-meta__chip alert-meta__chip--metrics">
                      {{ formatMetrics(item) }}
                    </span>
                  </div>
                </div>
              </li>
            </ul>
          </div>
          <div v-if="alertHasMore" class="list-panel__footer">
            <el-button link type="primary" @click="alertExpanded = !alertExpanded">
              {{
                alertExpanded
                  ? '收起列表'
                  : `展开全部（还有 ${alertRowsAll.length - ALERT_COLLAPSE_COUNT} 台）`
              }}
            </el-button>
          </div>
        </template>
        <el-empty v-else class="alert-empty" description="暂无风险设备" />
      </div>
    </div>

    <div class="sbjk-section sbjk-section--maint">
      <div class="ms-section__title">维护效率参考</div>
      <div class="sit-row sit-row--stat">
        <div class="sit-panel sit-panel--stat">
          <div class="ms-section__title ms-section__title--sub">告警统计</div>
          <div class="stat-card-grid stat-card-grid--scroll">
            <div class="stat-card stat-card--cyan">
              <div class="stat-card__icon">
                <el-icon><Bell /></el-icon>
              </div>
              <div class="stat-card__main">
                <div class="stat-card__label">统计周期内 PLC 告警总次数</div>
                <div class="stat-card__value">{{ stats.totalAlarms }}</div>
                <div v-if="stats.periodLabel" class="stat-card__sub">{{ stats.periodLabel }}</div>
              </div>
            </div>
            <div class="stat-card stat-card--red">
              <div class="stat-card__icon">
                <el-icon><Warning /></el-icon>
              </div>
              <div class="stat-card__main">
                <div class="stat-card__label">高风险设备台数</div>
                <div class="stat-card__value">{{ stats.highRisk }}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="sit-panel sit-panel--stat">
          <div class="ms-section__title ms-section__title--sub">核心比率（由健康分推导）</div>
          <div class="stat-card-grid stat-card-grid--scroll">
            <div class="stat-card stat-card--green">
              <div class="stat-card__icon">
                <el-icon><CircleCheck /></el-icon>
              </div>
              <div class="stat-card__main">
                <div class="stat-card__label">综合完好率（低风险占比 %）</div>
                <div class="stat-card__value">{{ stats.availabilityRate }}</div>
              </div>
            </div>
            <div class="stat-card stat-card--gold">
              <div class="stat-card__icon">
                <el-icon><Tools /></el-icon>
              </div>
              <div class="stat-card__main">
                <div class="stat-card__label">当前待修率（高风险占比 %）</div>
                <div class="stat-card__value">{{ stats.pendingRepairRate }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import {
  Monitor,
  CircleCheck,
  Odometer,
  Tools,
  Warning,
  Location,
  Bell,
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import {
  plantStats,
  topRiskDevices,
  faultTopData,
  healthDevices,
} from '../healthMonitoring'

const props = defineProps({
  tabVisible: { type: Boolean, default: true },
})

/** 风险预警列表默认展示条数，超出可展开；列表区域独立滚动 */
const ALERT_COLLAPSE_COUNT = 8

const stats = plantStats
const alertExpanded = ref(false)

function formatMetrics(item) {
  const t = item.temperature != null ? `${item.temperature}℃` : '温度—'
  const v = item.vibration != null ? `${item.vibration}mm/s` : '振动—'
  const c = item.current != null ? `${item.current}A` : '电流—'
  return `${t} / ${v} / ${c}`
}

const kpiCards = computed(() => [
  {
    label: '加权综合分（0-100）',
    value: String(stats.value.avgScore),
    theme: 'purple',
    hint: '全厂平均健康指数',
    icon: Odometer,
  },
  {
    label: '纳入评分设备',
    value: String(stats.value.total),
    theme: 'blue',
    hint: '设备总数',
    icon: Monitor,
  },
  {
    label: '低风险设备占比',
    value: String(stats.value.availabilityRate),
    theme: 'green',
    hint: '综合完好率（%）',
    icon: CircleCheck,
  },
  {
    label: '高风险设备占比',
    value: String(stats.value.pendingRepairRate),
    theme: 'gold',
    hint: '当前待修率（%）',
    icon: Tools,
  },
  {
    label: '高+中风险加权',
    value: String(stats.value.accidentRate),
    theme: 'indigo',
    hint: '风险关注率（%）',
    icon: Warning,
  },
])

const alertRowsAll = computed(() =>
  topRiskDevices.value.filter((d) => d.riskLevel !== 'low'),
)

const alertHasMore = computed(() => alertRowsAll.value.length > ALERT_COLLAPSE_COUNT)

const alertRowsVisible = computed(() => {
  if (alertExpanded.value || !alertHasMore.value) return alertRowsAll.value
  return alertRowsAll.value.slice(0, ALERT_COLLAPSE_COUNT)
})

watch(alertRowsAll, () => {
  if (alertRowsAll.value.length <= ALERT_COLLAPSE_COUNT) {
    alertExpanded.value = false
  }
})

const riskChartRef = ref(null)
const faultBarRef = ref(null)
let chartInstances = { riskLinked: null, fault: null }

const CHART_AXIS_LABEL = { color: '#5b7c9d', fontSize: 11 }
const CHART_SPLIT_LINE = { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
const CHART_TOOLTIP_BASE = {
  backgroundColor: 'rgba(8, 32, 58, 0.92)',
  borderColor: 'rgba(0, 201, 208, 0.55)',
  borderWidth: 1,
  padding: [10, 14],
  textStyle: { color: '#e8f4ff', fontSize: 12 },
}

function linearGradient(x0, y0, x1, y1, stops) {
  return new echarts.graphic.LinearGradient(x0, y0, x1, y1, stops)
}

const RISK_LEVEL_STYLES = {
  高风险: {
    color: linearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#ff9c9c' },
      { offset: 1, color: '#ff4d4f' },
    ]),
  },
  中风险: {
    color: linearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#ffe58f' },
      { offset: 1, color: '#faad14' },
    ]),
  },
  低风险: {
    color: linearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#b7eb8f' },
      { offset: 1, color: '#52c41a' },
    ]),
  },
}

function riskCountFromParams(params) {
  if (Array.isArray(params.value)) return params.value[1]
  if (params.data && Array.isArray(params.data)) return params.data[1]
  return params.value
}

/** dataset-link：左饼图占比 + 右柱状图台数，配色与项目看板一致 */
function buildRiskLinkedChartOption() {
  const source = [
    ['riskLevel', 'count'],
    ['高风险', stats.value.highRisk],
    ['中风险', stats.value.mediumRisk],
    ['低风险', stats.value.lowRisk],
  ]

  return {
    tooltip: {
      ...CHART_TOOLTIP_BASE,
      trigger: 'item',
      formatter(params) {
        const cnt = riskCountFromParams(params)
        if (params.seriesType === 'pie') {
          return `${params.name}<br/><span style="opacity:0.85">设备台数</span> ${cnt} 台 · ${params.percent}%`
        }
        if (params.seriesType === 'bar') {
          return `${params.name}<br/><span style="opacity:0.85">设备台数</span> ${cnt} 台`
        }
        return ''
      },
    },
    legend: {
      bottom: 8,
      left: '18%',
      itemWidth: 16,
      itemHeight: 8,
      itemGap: 14,
      icon: 'roundRect',
      textStyle: { color: '#5b7c9d', fontSize: 11 },
    },
    dataset: { source },
    graphic: [
      {
        type: 'text',
        left: '8%',
        top: '6%',
        style: { text: '占比分布', fill: '#096dd9', fontSize: 12, fontWeight: 600 },
      },
      {
        type: 'text',
        left: '56%',
        top: '6%',
        style: { text: '各等级设备数', fill: '#096dd9', fontSize: 12, fontWeight: 600 },
      },
      {
        type: 'line',
        left: '49.5%',
        top: '12%',
        bottom: '12%',
        shape: { x1: 0, y1: 0, x2: 0, y2: 1 },
        style: { stroke: 'rgba(24, 144, 255, 0.2)', lineWidth: 1, lineDash: [4, 4] },
      },
    ],
    grid: {
      left: '50%',
      right: '6%',
      top: '18%',
      bottom: '16%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: CHART_AXIS_LABEL,
    },
    yAxis: {
      type: 'value',
      name: '台数',
      nameTextStyle: { color: '#5b7c9d', fontSize: 11, padding: [0, 0, 0, 4] },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: CHART_AXIS_LABEL,
      splitLine: CHART_SPLIT_LINE,
    },
    series: [
      {
        type: 'pie',
        id: 'risk-pie',
        radius: ['42%', '64%'],
        center: ['25%', '52%'],
        encode: { itemName: 'riskLevel', value: 'count' },
        itemStyle: {
          color: (p) => RISK_LEVEL_STYLES[p.name]?.color || '#1890ff',
          borderColor: '#fff',
          borderWidth: 2,
          shadowBlur: 6,
          shadowColor: 'rgba(15, 35, 75, 0.12)',
        },
        label: {
          show: true,
          formatter: '{b}\n{c}台 · {d}%',
          fontSize: 11,
          color: '#303133',
          lineHeight: 16,
        },
        labelLine: {
          length: 10,
          length2: 8,
          smooth: true,
          lineStyle: { color: 'rgba(24, 144, 255, 0.35)' },
        },
        emphasis: {
          focus: 'self',
          scale: true,
          scaleSize: 8,
          itemStyle: {
            shadowBlur: 14,
            shadowColor: 'rgba(24, 144, 255, 0.35)',
          },
        },
      },
      {
        type: 'bar',
        id: 'risk-bar',
        encode: { x: 'riskLevel', y: 'count' },
        barMaxWidth: 44,
        barCategoryGap: '40%',
        itemStyle: {
          color: (p) => RISK_LEVEL_STYLES[p.name]?.color || '#1890ff',
          borderRadius: [6, 6, 0, 0],
          shadowColor: 'rgba(24, 144, 255, 0.2)',
          shadowBlur: 4,
          shadowOffsetY: 2,
        },
        label: {
          show: true,
          position: 'top',
          distance: 4,
          fontSize: 11,
          fontWeight: 600,
          color: '#303133',
          formatter: (p) => {
            const cnt = riskCountFromParams(p)
            return cnt > 0 ? `${cnt}` : ''
          },
        },
        emphasis: {
          focus: 'self',
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(24, 144, 255, 0.35)',
          },
        },
      },
    ],
  }
}

/** TOP10 横向柱状图：风险越高颜色越暖，便于读长设备名 */
function buildFaultTopChartOption() {
  const top = [...faultTopData.value].sort((a, b) => b.count - a.count)
  const names = top.map((d) => d.name).reverse()
  const values = top.map((d) => d.count).reverse()
  const maxVal = Math.max(...values, 1)

  const barColor = (v) => {
    const ratio = v / maxVal
    if (ratio >= 0.66) {
      return linearGradient(1, 0, 0, 0, [
        { offset: 0, color: '#ff7875' },
        { offset: 1, color: '#ff4d4f' },
      ])
    }
    if (ratio >= 0.33) {
      return linearGradient(1, 0, 0, 0, [
        { offset: 0, color: '#69b1ff' },
        { offset: 1, color: '#1890ff' },
      ])
    }
    return linearGradient(1, 0, 0, 0, [
      { offset: 0, color: '#5cdbd3' },
      { offset: 1, color: '#00c9d0' },
    ])
  }

  return {
    tooltip: {
      ...CHART_TOOLTIP_BASE,
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
        shadowStyle: { color: 'rgba(24, 144, 255, 0.08)' },
      },
      formatter(params) {
        const p = params[0]
        if (!p) return ''
        return `${p.name}<br/><span style="opacity:0.85">综合风险指数</span> ${p.value}`
      },
    },
    grid: {
      left: '2%',
      right: '14%',
      top: '10%',
      bottom: '6%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: '风险指数',
      nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: CHART_AXIS_LABEL,
      splitLine: CHART_SPLIT_LINE,
    },
    yAxis: {
      type: 'category',
      data: names,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: {
        ...CHART_AXIS_LABEL,
        width: 96,
        overflow: 'truncate',
        formatter: (name) => (name && name.length > 8 ? `${name.slice(0, 8)}…` : name),
      },
    },
    series: [
      {
        type: 'bar',
        data: values.map((v) => ({
          value: v,
          itemStyle: {
            color: barColor(v),
            borderRadius: [0, 6, 6, 0],
            shadowColor: 'rgba(24, 144, 255, 0.18)',
            shadowBlur: 6,
            shadowOffsetX: 2,
          },
        })),
        barMaxWidth: 16,
        label: {
          show: true,
          position: 'right',
          distance: 6,
          fontSize: 11,
          fontWeight: 600,
          color: '#303133',
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 12,
            shadowColor: 'rgba(24, 144, 255, 0.35)',
          },
        },
      },
    ],
  }
}

function initCharts() {
  if (!props.tabVisible) return

  if (riskChartRef.value) {
    if (!chartInstances.riskLinked) chartInstances.riskLinked = echarts.init(riskChartRef.value)
    chartInstances.riskLinked.setOption(buildRiskLinkedChartOption(), true)
  }

  if (faultBarRef.value) {
    if (!chartInstances.fault) chartInstances.fault = echarts.init(faultBarRef.value)
    chartInstances.fault.setOption(buildFaultTopChartOption(), true)
  }
}

function resizeCharts() {
  Object.values(chartInstances).forEach((ch) => ch?.resize?.())
}

function disposeCharts() {
  Object.keys(chartInstances).forEach((k) => {
    chartInstances[k]?.dispose?.()
    chartInstances[k] = null
  })
}

watch(
  () => healthDevices.value,
  () => {
    if (props.tabVisible) nextTick(() => initCharts())
  },
  { deep: true },
)

watch(
  () => props.tabVisible,
  (v) => {
    if (v) nextTick(() => initCharts())
    else disposeCharts()
  },
)

onMounted(() => {
  nextTick(() => initCharts())
  window.addEventListener('resize', resizeCharts)
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCharts)
  disposeCharts()
})

defineExpose({ resize: resizeCharts })
</script>

<style scoped lang="less">
@import '../sbjk-scroll.less';

.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  min-width: 0;
}

.sbjk-section {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  min-width: 0;
}

.sbjk-section-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
}

.sbjk-section__count {
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 500;
  color: #909399;
  padding: calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(12 * 100vw / var(--design-w));
  background: #f5f8fb;
  border: 1px solid #e8eef4;
  line-height: 1.4;
}

.list-panel__footer {
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  padding-top: calc(8 * 100vh / var(--design-h));
  border-top: 1px dashed rgba(24, 144, 255, 0.15);

  :deep(.el-button) {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }
}

.alert-list-scroll {
  max-height: calc(420 * 100vh / var(--design-h));
  overflow-x: hidden;
  overflow-y: auto;
  padding-right: calc(4 * 100vw / var(--design-w));
  margin-right: calc(-4 * 100vw / var(--design-w));
  .sbjk-scroll-y();
}

.sbjk-section-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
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

  &--sub {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 600;
    margin: 0;
  }
}

.sbjk-live-tag {
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  font-weight: 400;
  color: #909399;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #f8fafc;
  line-height: 1.4;
}

.cw-kpi-row {
  display: grid;
  gap: calc(12 * 100vw / var(--design-w));
}

.sbjk-kpi-row {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.cw-kpi.sbjk-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(108 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(6 * 100vh / var(--design-h));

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

  .cw-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .cw-kpi__value {
    color: #096dd9;
  }
}

.cw-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(82, 196, 26, 0.32);
  }

  .cw-kpi__value {
    color: #389e0d;
  }
}

.cw-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.32);
  }

  .cw-kpi__value {
    color: #531dab;
  }
}

.cw-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .cw-kpi__value {
    color: #d48806;
  }
}

.cw-kpi--indigo {
  background: linear-gradient(135deg, #f0f5ff 0%, #f8faff 52%, #e6f0ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(47, 84, 235, 0.18) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #85a5ff 0%, #2f54eb 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(47, 84, 235, 0.32);
  }

  .cw-kpi__value {
    color: #1d39c4;
  }
}

.cw-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.cw-kpi__icon {
  flex-shrink: 0;
  width: calc(30 * 100vw / var(--design-w));
  height: calc(30 * 100vw / var(--design-w));
  min-width: 24px;
  min-height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;

  .el-icon {
    font-size: calc(16 * 100vw / var(--design-w));
  }
}

.sbjk-kpi__title {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 600;
  line-height: 1.4;
  color: #333;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
}

.cw-kpi__value {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  max-width: 100%;
  font-size: calc(22 * 100vw / var(--design-w));
  font-weight: 700;
  line-height: 1.1;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sbjk-kpi__sub {
  position: relative;
  z-index: 1;
  font-size: max(10px, calc(11 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.35;
  text-align: right;
}

.sit-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  min-width: 0;
}

.sit-panel {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  min-width: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.12);
  background: #fff;
}

.sit-row--overview-charts {
  .sit-panel {
    min-width: 0;
  }

  .ms-chart-wrap {
    flex: 1;
    min-height: calc(280 * 100vh / var(--design-h));
  }
}

.ms-chart-wrap--risk-linked {
  min-height: calc(280 * 100vh / var(--design-h));
}

.chart-dom--risk-linked {
  min-height: calc(260 * 100vh / var(--design-h));
}

.ms-chart-slot.chart-dom:not(.chart-dom--risk-linked) {
  min-height: calc(260 * 100vh / var(--design-h));
}

.sit-panel--alert {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: calc(520 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.sit-panel--stat {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: calc(320 * 100vh / var(--design-h));
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.stat-card-grid--scroll {
  flex: 1;
  min-height: 0;
  max-height: calc(240 * 100vh / var(--design-h));
  overflow-x: hidden;
  overflow-y: auto;
  padding-right: calc(4 * 100vw / var(--design-w));
  .sbjk-scroll-y();
}

.ms-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: calc(240 * 100vh / var(--design-h));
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

.ms-chart-slot.chart-dom {
  position: relative;
  z-index: 0;
  flex: 1;
  min-height: calc(220 * 100vh / var(--design-h));
  width: 100%;
}

.alert-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

.alert-item {
  position: relative;
  display: flex;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.08);
  overflow: hidden;
  transition: box-shadow 0.2s ease, transform 0.2s ease;

  &:hover {
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.1);
    transform: translateY(calc(-1 * 100vh / var(--design-h)));
  }

  &--high {
    background: linear-gradient(135deg, #fff1f0 0%, #fff 78%);
  }

  &--medium {
    background: linear-gradient(135deg, #fff7e6 0%, #fff 78%);
  }
}

.alert-rank {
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
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) rgba(0, 0, 0, 0.08);

  &--high {
    background: linear-gradient(180deg, #ff7875 0%, #ff4d4f 100%);
  }

  &--medium {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
  }
}

.alert-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.alert-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(10 * 100vw / var(--design-w));
  min-width: 0;
}

.alert-name {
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

.alert-tags {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: calc(6 * 100vw / var(--design-w));
}

.alert-score-tag {
  display: inline-flex;
  align-items: center;
  gap: calc(4 * 100vw / var(--design-w));
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #096dd9;
  background: #e6f7ff;
  border: 1px solid rgba(24, 144, 255, 0.2);

  strong {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    font-weight: 700;
  }
}

.alert-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(6 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
}

.alert-meta__chip {
  display: inline-flex;
  align-items: center;
  gap: calc(4 * 100vw / var(--design-w));
  max-width: 100%;
  padding: calc(3 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #606266;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid #eef2f6;
  line-height: 1.35;

  .el-icon {
    flex-shrink: 0;
    font-size: calc(13 * 100vw / var(--design-w));
    color: #909399;
  }

  &--metrics {
    color: #909399;
    font-family: inherit;
  }
}

.alert-empty {
  padding: calc(24 * 100vh / var(--design-h)) 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px dashed rgba(24, 144, 255, 0.2);
  background: #fafcff;
}

.stat-card-grid {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
}

.stat-card {
  display: flex;
  align-items: flex-start;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.1);
  transition: box-shadow 0.2s ease, transform 0.2s ease;

  &:hover {
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.1);
    transform: translateY(calc(-1 * 100vh / var(--design-h)));
  }

  &__icon {
    flex-shrink: 0;
    width: calc(36 * 100vw / var(--design-w));
    height: calc(36 * 100vw / var(--design-w));
    min-width: 32px;
    min-height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;

    .el-icon {
      font-size: calc(18 * 100vw / var(--design-w));
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: calc(4 * 100vh / var(--design-h));
  }

  &__label {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    color: #606266;
    line-height: 1.45;
  }

  &__value {
    font-size: calc(22 * 100vw / var(--design-w));
    font-weight: 700;
    line-height: 1.15;
  }

  &__sub {
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    color: #909399;
    line-height: 1.35;
  }

  &--cyan {
    background: linear-gradient(135deg, #e6fffb 0%, #fff 72%);

    .stat-card__icon {
      background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(0, 201, 208, 0.28);
    }

    .stat-card__value {
      color: #08979c;
    }
  }

  &--red {
    background: linear-gradient(135deg, #fff1f0 0%, #fff 72%);

    .stat-card__icon {
      background: linear-gradient(180deg, #ff7875 0%, #ff4d4f 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(255, 77, 79, 0.28);
    }

    .stat-card__value {
      color: #cf1322;
    }
  }

  &--green {
    background: linear-gradient(135deg, #f6ffed 0%, #fff 72%);

    .stat-card__icon {
      background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(82, 196, 26, 0.28);
    }

    .stat-card__value {
      color: #389e0d;
    }
  }

  &--gold {
    background: linear-gradient(135deg, #fffbe6 0%, #fff 72%);

    .stat-card__icon {
      background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(250, 173, 20, 0.32);
    }

    .stat-card__value {
      color: #d48806;
    }
  }
}

@media (max-width: 1600px) {
  .sbjk-kpi-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1200px) {
  .sbjk-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sit-row {
    grid-template-columns: 1fr;
  }

  .alert-list {
    grid-template-columns: 1fr;
  }

  .alert-list-scroll {
    max-height: calc(360 * 100vh / var(--design-h));
  }

  .sit-panel--alert {
    max-height: calc(480 * 100vh / var(--design-h));
  }
}

@media (max-width: 768px) {
  .sbjk-kpi-row {
    grid-template-columns: 1fr;
  }

  .alert-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .alert-tags {
    justify-content: flex-start;
  }
}
</style>
