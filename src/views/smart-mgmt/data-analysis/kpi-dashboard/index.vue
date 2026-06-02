<template>
  <div class="kd-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card page-card--dashboard">
      <div class="kpi-dashboard">
        <h2 class="kd-title">KPI 综合看板</h2>

        <div class="kd-toolbar">
          <div class="kd-tabs">
            <button
              v-for="opt in presetOptions"
              :key="opt.value"
              type="button"
              class="kd-tab"
              :class="{ 'kd-tab--active': preset === opt.value }"
              @click="switchPreset(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
          <div class="kd-toolbar__actions">
            <el-button type="primary" :loading="loading" @click="load">查询</el-button>
            <router-link to="/smart-mgmt/data-analysis/metrics-config">
              <el-button plain>目标与预警配置</el-button>
            </router-link>
          </div>
        </div>

        <template v-if="dashboard">
          <p class="kd-meta">
            更新时间：{{ dashboard.latestUpdate }}
            <span v-if="dashboard.range"> · {{ dashboard.range.start }} ~ {{ dashboard.range.end }}</span>
          </p>

          <div class="kd-section">
            <div class="kd-section__title">关键绩效指标</div>
            <div class="kd-kpi-row">
              <div
                v-for="item in kpiItems"
                :key="item.key"
                class="kd-kpi"
                :class="`kd-kpi--${item.theme}`"
              >
                <div class="kd-kpi__head">
                  <div class="kd-kpi__icon">
                    <el-icon><component :is="item.icon" /></el-icon>
                  </div>
                  <div class="kd-kpi__label">{{ item.label }}</div>
                </div>
                <div class="kd-kpi__value">
                  {{ item.displayValue }}<span v-if="item.unit" class="kd-kpi__unit">{{ item.unit }}</span>
                </div>
                <div v-if="item.sub" class="kd-kpi__sub">{{ item.sub }}</div>
              </div>
            </div>
          </div>

          <div class="kd-charts">
            <div class="kd-chart-grid kd-chart-grid--3">
              <div class="kd-chart-block">
                <div class="kd-block-title">入洗率趋势</div>
                <div class="kd-chart-wrap">
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--tl"></div>
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--br"></div>
                  <div ref="chartWashRef" class="kd-chart kd-chart--sm"></div>
                </div>
              </div>
              <div class="kd-chart-block">
                <div class="kd-block-title">块精煤产率趋势</div>
                <div class="kd-chart-wrap">
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--tl"></div>
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--br"></div>
                  <div ref="chartYieldRef" class="kd-chart kd-chart--sm"></div>
                </div>
              </div>
              <div class="kd-chart-block">
                <div class="kd-block-title">吨煤电耗趋势</div>
                <div class="kd-chart-wrap">
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--tl"></div>
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--br"></div>
                  <div ref="chartElecRef" class="kd-chart kd-chart--sm"></div>
                </div>
              </div>
            </div>

            <div class="kd-chart-grid kd-chart-grid--2">
              <div class="kd-chart-block">
                <div class="kd-block-title">班次入洗率 / 产率对比</div>
                <div class="kd-chart-wrap">
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--tl"></div>
                  <div class="kd-chart-wrap__accent kd-chart-wrap__accent--br"></div>
                  <div ref="chartShiftRef" class="kd-chart"></div>
                </div>
              </div>
              <div class="kd-chart-block">
                <div class="kd-block-title">预警 / 提示</div>
                <div class="kd-alert-panel">
                  <el-empty v-if="!alertItems.length" description="所有 KPI 正常" />
                  <div v-else class="kd-alert-list">
                    <div
                      v-for="item in alertItems"
                      :key="item.key"
                      class="kd-alert-item"
                      :class="`kd-alert-item--${item.level}`"
                    >
                      <span class="kd-alert-item__tag">{{ item.levelLabel }}</span>
                      <span class="kd-alert-item__text">{{ item.text }}</span>
                    </div>
                  </div>
                  <p v-if="compare?.comparison" class="kd-meta kd-meta--inner">
                    筛选量环比 {{ fmtPctChange(compare.comparison.monthOverMonth) }} · 同比
                    {{ fmtPctChange(compare.comparison.yearOverYear) }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import {
  DataAnalysis,
  DataLine,
  Odometer,
  PieChart,
  TrendCharts,
  WarningFilled
} from '@element-plus/icons-vue'
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { kpiDashboard, kpiTrend, kpiCompare, kpiAlert } from '@/api/plantDashboards'

const presetOptions = [
  { label: '今日', value: 'today' },
  { label: '本周', value: 'week' },
  { label: '本月', value: 'month' }
]

const KPI_THEMES = ['blue', 'cyan', 'green', 'gold', 'purple', 'orange']
const KPI_ICON_FALLBACK = [DataLine, TrendCharts, PieChart, Odometer, DataAnalysis]

function resolveKpiIcon(k, index) {
  if (k.status === 'alarm' || k.status === 'warning') return WarningFilled
  const key = `${k.code || ''}${k.name || ''}`.toLowerCase()
  if (/wash|入洗/.test(key)) return TrendCharts
  if (/yield|产率/.test(key)) return PieChart
  if (/elec|电耗|电/.test(key)) return DataLine
  if (/qual|合格|水耗|介耗|药/.test(key)) return Odometer
  if (/coal|煤|量|销/.test(key)) return DataAnalysis
  return KPI_ICON_FALLBACK[index % KPI_ICON_FALLBACK.length]
}

const preset = ref('month')
const loading = ref(false)
const dashboard = ref(null)
const compare = ref(null)
const alerts = ref([])
const chartWashRef = ref(null)
const chartYieldRef = ref(null)
const chartElecRef = ref(null)
const chartShiftRef = ref(null)
const chartInstances = []

const kpiItems = computed(() => {
  const list = dashboard.value?.kpis || []
  return list.map((k, i) => {
    let theme = KPI_THEMES[i % KPI_THEMES.length]
    if (k.status === 'warning') theme = 'gold'
    if (k.status === 'alarm') theme = 'orange'
    const change = Number(k.change)
    const changeStr = Number.isFinite(change) ? `${change >= 0 ? '+' : ''}${change}` : '—'
    return {
      key: k.code,
      label: k.name,
      displayValue: k.value ?? '—',
      unit: k.unit || '',
      theme,
      icon: resolveKpiIcon(k, i),
      sub: `环比 ${changeStr}${k.target != null ? ` · 目标 ${k.target}${k.unit || ''}` : ''}`
    }
  })
})

function fmtPctChange(v) {
  if (v === undefined || v === null || v === '') return '—'
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return `${n > 0 ? '+' : ''}${n}%`
}

function formatAlertText(a) {
  const name = String(a.kpi || '').trim()
  const msg = String(a.message || '').trim()
  if (msg) {
    if (!name || msg.startsWith(name) || msg.includes(name)) return msg
    return `${name}：${msg}`
  }
  if (name) {
    const val = a.value != null && a.value !== '' ? ` ${a.value}` : ''
    return `${name}${val}`
  }
  return '指标异常'
}

const alertItems = computed(() =>
  (alerts.value || [])
    .filter((a) => a.level === 'warning' || a.level === 'alarm')
    .map((a, i) => ({
      key: `${a.kpi || 'alert'}-${i}`,
      level: a.level === 'alarm' ? 'alarm' : 'warning',
      levelLabel: a.level === 'alarm' ? '告警' : '预警',
      text: formatAlertText(a)
    }))
)

function switchPreset(value) {
  if (preset.value === value) return
  preset.value = value
  load()
}

function parseApiData(res) {
  if (!res || res.code !== 200) return null
  let d = res.data
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d)
    } catch {
      return null
    }
  }
  return d ?? null
}

function rangeQuery() {
  const r = dashboard.value?.range
  if (r?.start && r?.end) {
    return { startDate: r.start, endDate: r.end }
  }
  return { preset: preset.value }
}

function disposeCharts() {
  while (chartInstances.length) chartInstances.pop()?.dispose()
}

function emptyChartOption(hint = '暂无数据') {
  return {
    graphic: {
      type: 'text',
      left: 'center',
      top: 'middle',
      style: { text: hint, fill: '#909399', fontSize: 14 }
    },
    xAxis: { show: false },
    yAxis: { show: false },
    series: []
  }
}

function lineOption(title, labels, data, color, yName) {
  const lbs = labels || []
  const vals = data || []
  if (!lbs.length) return emptyChartOption(`${title}暂无趋势数据`)
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 52, right: 24, top: 28, bottom: 32 },
    xAxis: { type: 'category', data: lbs, boundaryGap: false },
    yAxis: { type: 'value', name: yName || '' },
    series: [{ name: title, type: 'line', smooth: true, data: vals, itemStyle: { color } }]
  }
}

function bindChart(dom, option) {
  if (!dom) return
  const c = echarts.init(dom)
  c.setOption(option, true)
  chartInstances.push(c)
}

function renderCharts(trend, cmp) {
  disposeCharts()
  const t = trend || {}
  const wr = t.washRateTrend || {}
  const yr = t.yieldTrend || {}
  const er = t.electricityTrend || {}

  bindChart(chartWashRef.value, lineOption('入洗率', wr.labels, wr.data, '#1890ff', '%'))
  bindChart(chartYieldRef.value, lineOption('产率', yr.labels, yr.data, '#faad14', '%'))
  bindChart(chartElecRef.value, lineOption('电耗', er.labels, er.data, '#52c41a', 'kWh/t'))

  const shifts = (cmp?.byShift || []).map((x) => x.shift || '-')
  const washVals = (cmp?.byShift || []).map((x) => Number(x.washRatePct ?? 0))
  const yieldVals = (cmp?.byShift || []).map((x) => Number(x.yieldPct ?? 0))

  if (chartShiftRef.value) {
    if (!shifts.length) {
      bindChart(chartShiftRef.value, emptyChartOption('暂无班次对比数据'))
    } else {
      const c = echarts.init(chartShiftRef.value)
      c.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['入洗率', '产率'] },
        grid: { left: 52, right: 24, top: 36, bottom: 52 },
        xAxis: { type: 'category', data: shifts, axisLabel: { rotate: 30 } },
        yAxis: { type: 'value', name: '%' },
        series: [
          { name: '入洗率', type: 'bar', data: washVals, itemStyle: { color: '#1890ff' } },
          { name: '产率', type: 'bar', data: yieldVals, itemStyle: { color: '#faad14' } }
        ]
      })
      chartInstances.push(c)
    }
  }

  chartInstances.forEach((c) => c.resize())
}

function onResize() {
  chartInstances.forEach((c) => c.resize())
}

async function load() {
  loading.value = true
  disposeCharts()
  try {
    const dRes = await kpiDashboard({ preset: preset.value })
    const dash = parseApiData(dRes)
    if (!dash) {
      ElMessage.error(dRes?.msg || '看板加载失败')
      dashboard.value = null
      return
    }
    dashboard.value = dash

    const q = rangeQuery()
    const [tRes, cRes, aRes] = await Promise.all([
      kpiTrend(q),
      kpiCompare({ mode: 'shift', ...q }),
      kpiAlert(q)
    ])

    compare.value = parseApiData(cRes)
    const alertData = parseApiData(aRes)
    alerts.value = Array.isArray(alertData) ? alertData : []

    if (tRes?.code !== 200) {
      ElMessage.warning(tRes?.msg || '趋势数据加载失败，图表可能为空')
    }
    if (cRes?.code !== 200) {
      ElMessage.warning(cRes?.msg || '对比数据加载失败')
    }

    await nextTick()
    await nextTick()
    renderCharts(parseApiData(tRes), compare.value)
  } finally {
    loading.value = false
    await nextTick()
    onResize()
  }
}

onMounted(() => {
  load()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeCharts()
})
</script>

<style scoped lang="less">
.kd-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card--dashboard {
  height: 100%;
  margin: 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
    overflow: hidden;
  }
}

.kpi-dashboard {
  --kd-block-inset-x: calc(20 * 100vw / var(--design-w));
  --kd-chart-outer-margin-y: calc(6 * 100vh / var(--design-h));
  --kd-chart-outer-margin-x: calc(8 * 100vw / var(--design-w));
  --kd-chart-inner-margin-y: calc(4 * 100vh / var(--design-h));
  --kd-chart-inner-margin-x: calc(6 * 100vw / var(--design-w));

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.kd-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.kd-toolbar {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-filter-control-min-height-px: 28px;
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.kd-tabs {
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

.kd-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(18 * 100vw / var(--design-w));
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

  &:hover:not(.kd-tab--active) {
    color: #606266;
  }
}

.kd-tab--active {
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

.kd-toolbar__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));

    box-sizing: border-box;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: max(13px, var(--app-control-btn-font-size)) !important;
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.kd-meta {
  margin: 0;
  flex-shrink: 0;
  padding-left: var(--kd-block-inset-x);
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.5;
}

.kd-meta--inner {
  margin-top: calc(12 * 100vh / var(--design-h));
  padding-left: 0;
}

.kd-section {
  flex-shrink: 0;
}

.kd-section__title {
  position: relative;
  margin-bottom: calc(8 * 100vh / var(--design-h));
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

/* 图表区占满 KPI 下方剩余高度 */
.kd-charts {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  padding: calc(4 * 100vh / var(--design-h)) 0 calc(8 * 100vh / var(--design-h));
  overflow: hidden;
}

/* 图表、预警区块：标题前绿色圆点 */
.kd-block-title {
  position: relative;
  flex-shrink: 0;
  margin-bottom: calc(8 * 100vh / var(--design-h));
  padding-left: calc(14 * 100vw / var(--design-w));
  font-size: var(--app-section-title-font-size);
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: calc(8 * 100vw / var(--design-w));
    height: calc(8 * 100vw / var(--design-w));
    min-width: 6px;
    min-height: 6px;
    transform: translateY(-50%);
    border-radius: 50%;
    background-color: #52c41a;
    box-shadow: 0 0 0 calc(2 * 100vw / var(--design-w)) rgba(82, 196, 26, 0.35);
  }
}

.kd-kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(160 * 100vw / var(--design-w)), 1fr));
  gap: calc(10 * 100vw / var(--design-w));
  padding-left: var(--kd-block-inset-x);
  padding-right: var(--kd-block-inset-x);
}

.kd-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(80 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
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

.kd-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .kd-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
  }

  .kd-kpi__value {
    color: #096dd9;
  }
}

.kd-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .kd-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
  }

  .kd-kpi__value {
    color: #08979c;
  }
}

.kd-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .kd-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
  }

  .kd-kpi__value {
    color: #389e0d;
  }
}

.kd-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .kd-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
  }

  .kd-kpi__value {
    color: #d48806;
  }
}

.kd-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .kd-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
  }

  .kd-kpi__value {
    color: #531dab;
  }
}

.kd-kpi--orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fffbf0 52%, #fff1d6 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 140, 22, 0.2) 0%, transparent 72%);
  }

  .kd-kpi__icon {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
  }

  .kd-kpi__value {
    color: #d46b08;
  }
}

.kd-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.kd-kpi__icon {
  flex-shrink: 0;
  width: calc(28 * 100vw / var(--design-w));
  height: calc(28 * 100vw / var(--design-w));
  min-width: 22px;
  min-height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w)) rgba(0, 0, 0, 0.12);

  .el-icon {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  }
}

.kd-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.35;
  color: #333;
}

.kd-kpi__value {
  position: relative;
  z-index: 1;
  font-size: max(16px, calc(20 * 100vw / var(--design-w)));
  font-weight: 700;
  line-height: 1.2;
}

.kd-kpi__unit {
  margin-left: calc(2 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 600;
}

.kd-kpi__sub {
  position: relative;
  z-index: 1;
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.kd-chart-grid {
  display: grid;
  gap: calc(16 * 100vw / var(--design-w)) calc(16 * 100vh / var(--design-h));
  flex: 1;
  min-height: 0;
  align-items: stretch;
  padding-left: var(--kd-block-inset-x);
  padding-right: var(--kd-block-inset-x);
}

.kd-chart-grid--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  flex: 2;
}

.kd-chart-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  flex: 3;
}

.kd-chart-block {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.kd-chart-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin: var(--kd-chart-outer-margin-y) var(--kd-chart-outer-margin-x);
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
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

.kd-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.kd-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.kd-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.kd-chart {
  position: relative;
  z-index: 0;
  flex: 1;
  align-self: stretch;
  box-sizing: border-box;
  margin: var(--kd-chart-inner-margin-y) var(--kd-chart-inner-margin-x);
  min-height: 120px;
}

.kd-chart--sm {
  min-height: 100px;
}

.kd-alert-panel {
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  margin: var(--kd-chart-outer-margin-y) var(--kd-chart-outer-margin-x);
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.2);
  background: #f5f8fc;
}

.kd-alert-list {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  gap: calc(8 * 100vh / var(--design-h));
  overflow-y: auto;
}

.kd-alert-item {
  display: flex;
  align-items: flex-start;
  gap: calc(8 * 100vw / var(--design-w));
  padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.45;
}

.kd-alert-item--warning {
  background: #fff8eb;
  border: 1px solid #f0c36d;
  color: #a65f00;
}

.kd-alert-item--alarm {
  background: #fff1f0;
  border: 1px solid #ffccc7;
  color: #cf1322;
}

.kd-alert-item__tag {
  flex-shrink: 0;
  padding: 0 calc(6 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  font-weight: 600;
  line-height: 1.6;
}

.kd-alert-item--warning .kd-alert-item__tag {
  background: rgba(250, 173, 20, 0.2);
}

.kd-alert-item--alarm .kd-alert-item__tag {
  background: rgba(255, 77, 79, 0.15);
}

.kd-alert-item__text {
  flex: 1;
  min-width: 0;
  word-break: break-word;
}

.kd-footer {
  flex-shrink: 0;
  margin: 0;
  padding: calc(8 * 100vh / var(--design-h)) 0 0;
  text-align: center;
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #8c9bab;
}

@media (max-width: 1200px) {
  .kd-chart-grid--3 {
    grid-template-columns: 1fr;
  }

  .kd-chart-grid--2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .kd-toolbar__actions {
    margin-left: 0;
    width: 100%;
  }

  .kd-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
