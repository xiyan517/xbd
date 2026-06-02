<template>
  <div class="ed-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card page-card--dashboard">
      <div class="energy-dashboard">
        <h2 class="ed-title">能耗分析看板</h2>
        <p class="ed-subtitle">吨煤单耗趋势 · 成本分析 · 超标预警</p>

        <div class="ed-toolbar">
          <div class="ed-filters">
            <label class="ed-filter-item">
              <span class="ed-filter-label">开始日期</span>
              <el-date-picker
                v-model="start"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="ed-date"
              />
            </label>
            <label class="ed-filter-item">
              <span class="ed-filter-label">结束日期</span>
              <el-date-picker
                v-model="end"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="ed-date"
              />
            </label>
          </div>
          <div class="ed-toolbar__actions">
            <el-button type="primary" :loading="loading" @click="load">查询</el-button>
            <router-link to="/smart-mgmt/data-analysis/metrics-config?tab=energy">
              <el-button plain>目标与预警配置</el-button>
            </router-link>
            <el-button plain :loading="savingThreshold" @click="onSaveConfigClick">
              {{ showThreshold ? '保存配置' : '快捷配置' }}
            </el-button>
          </div>
        </div>

        <el-collapse-transition>
          <div v-show="showThreshold" class="ed-threshold">
            <el-form :inline="true" class="ed-threshold-form">
              <el-form-item label="电耗预警(kWh/t)">
                <el-input-number
                  v-model="th.elecWarn"
                  :step="0.1"
                  :precision="2"
                  controls-position="right"
                  class="ed-th-num"
                />
              </el-form-item>
              <el-form-item label="电耗报警(kWh/t)">
                <el-input-number
                  v-model="th.elecAlarm"
                  :step="0.1"
                  :precision="2"
                  controls-position="right"
                  class="ed-th-num"
                />
              </el-form-item>
              <el-form-item label="水耗预警(m³/t)">
                <el-input-number
                  v-model="th.waterWarn"
                  :step="0.01"
                  :precision="3"
                  controls-position="right"
                  class="ed-th-num"
                />
              </el-form-item>
              <el-form-item label="水耗报警(m³/t)">
                <el-input-number
                  v-model="th.waterAlarm"
                  :step="0.01"
                  :precision="3"
                  controls-position="right"
                  class="ed-th-num"
                />
              </el-form-item>
              <el-form-item label="介耗预警(kg/t)">
                <el-input-number
                  v-model="th.medWarn"
                  :step="0.1"
                  :precision="2"
                  controls-position="right"
                  class="ed-th-num"
                />
              </el-form-item>
              <el-form-item label="介耗报警(kg/t)">
                <el-input-number
                  v-model="th.medAlarm"
                  :step="0.1"
                  :precision="2"
                  controls-position="right"
                  class="ed-th-num"
                />
              </el-form-item>
            </el-form>
          </div>
        </el-collapse-transition>

        <template v-if="summary">
          <p class="ed-meta">查询区间：{{ start }} ~ {{ end }}</p>

          <div class="ed-section">
            <div class="ed-section__title">能耗监控</div>
            <div class="ed-kpi-row">
              <div
                v-for="item in kpiItems"
                :key="item.key"
                class="ed-kpi"
                :class="`ed-kpi--${item.theme}`"
              >
                <div class="ed-kpi__head">
                  <div class="ed-kpi__icon">
                    <el-icon><component :is="item.icon" /></el-icon>
                  </div>
                  <div class="ed-kpi__label">{{ item.label }}</div>
                </div>
                <div class="ed-kpi__value">
                  {{ item.displayValue }}<span v-if="item.unit" class="ed-kpi__unit">{{ item.unit }}</span>
                </div>
                <div v-if="item.sub" class="ed-kpi__sub">{{ item.sub }}</div>
              </div>
            </div>
          </div>

          <div class="ed-charts">
            <div class="ed-chart-grid ed-chart-grid--2">
              <div class="ed-chart-block">
                <div class="ed-block-title">吨煤电耗趋势</div>
                <div class="ed-chart-wrap">
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--tl"></div>
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--br"></div>
                  <div ref="chartElecRef" class="ed-chart ed-chart--sm"></div>
                </div>
              </div>
              <div class="ed-chart-block">
                <div class="ed-block-title">吨煤水耗趋势</div>
                <div class="ed-chart-wrap">
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--tl"></div>
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--br"></div>
                  <div ref="chartWaterRef" class="ed-chart ed-chart--sm"></div>
                </div>
              </div>
            </div>
            <div class="ed-chart-grid ed-chart-grid--2">
              <div class="ed-chart-block">
                <div class="ed-block-title">吨煤介耗趋势</div>
                <div class="ed-chart-wrap">
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--tl"></div>
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--br"></div>
                  <div ref="chartMedRef" class="ed-chart ed-chart--sm"></div>
                </div>
              </div>
              <div class="ed-chart-block">
                <div class="ed-block-title">能耗成本趋势（元/日）</div>
                <div class="ed-chart-wrap">
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--tl"></div>
                  <div class="ed-chart-wrap__accent ed-chart-wrap__accent--br"></div>
                  <div ref="chartCostRef" class="ed-chart ed-chart--sm"></div>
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
import { DataAnalysis, DataLine, Odometer, PieChart, TrendCharts, WarningFilled } from '@element-plus/icons-vue'
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import dayjs from 'dayjs'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { energyDashboard, energyTrend, energyThresholds, energyThresholdsUpdate } from '@/api/plantDashboards'

const KPI_THEMES = ['blue', 'cyan', 'green', 'gold', 'purple']
const KPI_ICON_FALLBACK = [DataLine, Odometer, TrendCharts, PieChart, DataAnalysis]

function resolveEnergyIcon(key, index) {
  const k = String(key || '').toLowerCase()
  if (/elec|电/.test(k)) return DataLine
  if (/water|水/.test(k)) return Odometer
  if (/medium|介/.test(k)) return TrendCharts
  if (/floc|药/.test(k)) return PieChart
  if (/cost|成本/.test(k)) return DataAnalysis
  return KPI_ICON_FALLBACK[index % KPI_ICON_FALLBACK.length]
}

const start = ref(dayjs().startOf('month').format('YYYY-MM-DD'))
const end = ref(dayjs().format('YYYY-MM-DD'))
const loading = ref(false)
const savingThreshold = ref(false)
const showThreshold = ref(false)
const summary = ref(null)
const chartElecRef = ref(null)
const chartWaterRef = ref(null)
const chartMedRef = ref(null)
const chartCostRef = ref(null)
const th = reactive({
  elecWarn: 2.5,
  elecAlarm: 3.0,
  waterWarn: 0.18,
  waterAlarm: 0.22,
  medWarn: 1.0,
  medAlarm: 1.5,
})
const chartInstances = []

const kpiItems = computed(() => {
  const s = summary.value
  if (!s) return []
  const pick = (key, label, unit, themeIndex) => {
    const o = s[key]
    if (!o) return null
    const ch = o.change
    const changeStr =
      ch !== undefined && ch !== null && Number.isFinite(Number(ch))
        ? `${Number(ch) >= 0 ? '+' : ''}${ch}`
        : '—'
    let theme = KPI_THEMES[themeIndex % KPI_THEMES.length]
    if (o.status === 'warning') theme = 'gold'
    if (o.status === 'alarm') theme = 'orange'
    return {
      key,
      label,
      displayValue: o.value ?? '—',
      unit: o.unit || unit,
      theme,
      icon: o.status === 'alarm' || o.status === 'warning' ? WarningFilled : resolveEnergyIcon(key, themeIndex),
      sub: `环比 ${changeStr}${o.target != null ? ` · 目标 ${o.target}${o.unit || unit || ''}` : ''}`,
    }
  }
  const list = [
    pick('electricityPerTon', '吨煤电耗', 'kWh/t', 0),
    pick('waterPerTon', '吨煤水耗', 'm³/t', 1),
    pick('mediumPerTon', '吨煤介耗', 'kg/t', 2),
    pick('flocculantPerTon', '吨煤药耗', 'g/t', 3),
  ].filter(Boolean)
  if (s.totalCost) {
    const o = s.totalCost
    const ch = o.change
    const changeStr =
      ch !== undefined && ch !== null && Number.isFinite(Number(ch))
        ? `${Number(ch) >= 0 ? '+' : ''}${ch}`
        : '—'
    let theme = 'purple'
    if (o.status === 'warning') theme = 'gold'
    if (o.status === 'alarm') theme = 'orange'
    list.push({
      key: 'cost',
      label: '总成本',
      displayValue: o.value ?? '—',
      unit: o.unit || '元',
      theme,
      icon: resolveEnergyIcon('cost', 4),
      sub: `环比 ${changeStr}`,
    })
  }
  return list
})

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

function disposeCharts() {
  while (chartInstances.length) chartInstances.pop()?.dispose()
}

function emptyChartOption(hint = '暂无数据') {
  return {
    graphic: {
      type: 'text',
      left: 'center',
      top: 'middle',
      style: { text: hint, fill: '#909399', fontSize: 14 },
    },
    xAxis: { show: false },
    yAxis: { show: false },
    series: [],
  }
}

function trendLineOption(name, labels, data, warn, alarm, yUnit, color = '#1890ff') {
  const lbs = labels || []
  const vals = data || []
  if (!lbs.length) return emptyChartOption(`${name}暂无趋势数据`)
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 52, right: 24, top: 32, bottom: 32 },
    xAxis: { type: 'category', data: lbs, boundaryGap: false },
    yAxis: { type: 'value', name: yUnit || '' },
    series: [
      {
        name,
        type: 'line',
        smooth: true,
        data: vals,
        itemStyle: { color },
        markLine:
          warn != null || alarm != null
            ? {
                symbol: 'none',
                data: [
                  ...(warn != null
                    ? [{ yAxis: warn, lineStyle: { color: '#faad14' }, label: { formatter: '预警' } }]
                    : []),
                  ...(alarm != null
                    ? [{ yAxis: alarm, lineStyle: { color: '#ff4d4f' }, label: { formatter: '报警' } }]
                    : []),
                ],
              }
            : undefined,
      },
    ],
  }
}

function bindChart(dom, option) {
  if (!dom) return
  const c = echarts.init(dom)
  c.setOption(option, true)
  chartInstances.push(c)
}

function renderTrendCharts(t) {
  disposeCharts()
  const trend = t || {}
  bindChart(
    chartElecRef.value,
    trendLineOption(
      '吨煤电耗',
      trend.electricityTrend?.labels,
      trend.electricityTrend?.data,
      trend.electricityTrend?.warningLine,
      trend.electricityTrend?.alarmLine,
      'kWh/t',
      '#1890ff'
    )
  )
  bindChart(
    chartWaterRef.value,
    trendLineOption(
      '吨煤水耗',
      trend.waterTrend?.labels,
      trend.waterTrend?.data,
      trend.waterTrend?.warningLine,
      trend.waterTrend?.alarmLine,
      'm³/t',
      '#13c2c2'
    )
  )
  bindChart(
    chartMedRef.value,
    trendLineOption(
      '吨煤介耗',
      trend.mediumTrend?.labels,
      trend.mediumTrend?.data,
      trend.mediumTrend?.warningLine,
      trend.mediumTrend?.alarmLine,
      'kg/t',
      '#52c41a'
    )
  )
  const cost = trend.costTrend
  if (cost?.labels?.length) {
    bindChart(chartCostRef.value, {
      tooltip: { trigger: 'axis' },
      grid: { left: 52, right: 24, top: 32, bottom: 32 },
      xAxis: { type: 'category', data: cost.labels, boundaryGap: false },
      yAxis: { type: 'value', name: '元' },
      series: [
        {
          name: '能耗成本',
          type: 'line',
          smooth: true,
          data: cost.data || [],
          itemStyle: { color: '#fa8c16' },
        },
      ],
    })
  } else {
    bindChart(chartCostRef.value, emptyChartOption('暂无成本趋势数据'))
  }
  chartInstances.forEach((c) => c.resize())
}

function onResize() {
  chartInstances.forEach((c) => c.resize())
}

async function loadThresholds() {
  const r = await energyThresholds()
  if (r?.code !== 200 || !Array.isArray(r.data)) return
  for (const row of r.data) {
    const code = row.code || row.indicatorCode
    if (code === 'electricity') {
      th.elecWarn = Number(row.warning ?? row.warningValue)
      th.elecAlarm = Number(row.alarm ?? row.alarmValue)
    } else if (code === 'water') {
      th.waterWarn = Number(row.warning ?? row.warningValue)
      th.waterAlarm = Number(row.alarm ?? row.alarmValue)
    } else if (code === 'medium') {
      th.medWarn = Number(row.warning ?? row.warningValue)
      th.medAlarm = Number(row.alarm ?? row.alarmValue)
    }
  }
}

async function saveThresholds() {
  savingThreshold.value = true
  try {
    const payload = {
      electricity: { warning: th.elecWarn, alarm: th.elecAlarm },
      water: { warning: th.waterWarn, alarm: th.waterAlarm },
      medium: { warning: th.medWarn, alarm: th.medAlarm },
    }
    const r = await energyThresholdsUpdate(payload)
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return false
    }
    ElMessage.success('阈值已保存')
    await load()
    return true
  } finally {
    savingThreshold.value = false
  }
}

/** 未展开时打开阈值面板；已展开时保存并收起 */
async function onSaveConfigClick() {
  if (!showThreshold.value) {
    showThreshold.value = true
    return
  }
  const ok = await saveThresholds()
  if (ok) showThreshold.value = false
}

async function load() {
  loading.value = true
  disposeCharts()
  try {
    const [dashRes, trendRes] = await Promise.all([
      energyDashboard({ startDate: start.value, endDate: end.value }),
      energyTrend({ startDate: start.value, endDate: end.value }),
    ])
    const dash = parseApiData(dashRes)
    if (!dash) {
      ElMessage.error(dashRes?.msg || '看板加载失败')
      summary.value = null
      return
    }
    summary.value = dash.summary || null
    if (trendRes?.code !== 200) {
      ElMessage.warning(trendRes?.msg || '趋势数据加载失败，图表可能为空')
    }
    await nextTick()
    await nextTick()
    renderTrendCharts(parseApiData(trendRes))
  } finally {
    loading.value = false
    await nextTick()
    onResize()
  }
}

onMounted(() => {
  loadThresholds()
  load()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeCharts()
})
</script>

<style scoped lang="less">
.ed-page {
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

.energy-dashboard {
  --ed-block-inset-x: calc(20 * 100vw / var(--design-w));
  --ed-chart-outer-margin-y: calc(6 * 100vh / var(--design-h));
  --ed-chart-outer-margin-x: calc(8 * 100vw / var(--design-w));
  --ed-chart-inner-margin-y: calc(4 * 100vh / var(--design-h));
  --ed-chart-inner-margin-x: calc(6 * 100vw / var(--design-w));
  /* 工具栏 / 阈值：稿面 1920×1080 → vw/vh */
  --ed-control-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --ed-control-line-height: calc(20 * 100vh / var(--design-h));
  --ed-control-height: max(28px, calc(32 * 100vh / var(--design-h)));
  --ed-control-min-height-px: 28px;
  --ed-date-font-size: max(14px, calc(16 * 100vw / var(--design-w)));
  --ed-date-height: max(36px, calc(42 * 100vh / var(--design-h)));
  --ed-label-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --ed-form-label-width: calc(128 * 100vw / var(--design-w));
  --ed-input-padding-x: calc(10 * 100vw / var(--design-w));
  --ed-input-padding-y: calc(5 * 100vh / var(--design-h));
  --ed-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --ed-btn-padding-y: calc(5 * 100vh / var(--design-h));
  --ed-date-width: calc(200 * 100vw / var(--design-w));
  --ed-th-num-width: calc(120 * 100vw / var(--design-w));
  --ed-number-btn-size: max(22px, calc(26 * 100vw / var(--design-w)));
  --ed-number-btn-icon-size: max(11px, calc(12 * 100vw / var(--design-w)));
  --ed-icon-size: max(12px, calc(14 * 100vw / var(--design-w)));

  --app-filter-control-font-size: var(--ed-control-font-size);
  --app-filter-control-height: var(--ed-control-height);
  --app-filter-control-min-height-px: var(--ed-control-min-height-px);
  --app-control-btn-height: var(--ed-control-height);
  --app-control-btn-font-size: var(--ed-control-font-size);
  --app-control-btn-min-height-px: var(--ed-control-min-height-px);
  --app-control-btn-padding-x: var(--ed-btn-padding-x);
  --app-control-btn-padding-y: var(--ed-btn-padding-y);
  --app-control-input-font-size: var(--ed-control-font-size);
  --app-control-input-height: var(--ed-control-height);
  --app-control-input-min-height-px: var(--ed-control-min-height-px);
  --app-control-input-padding-x: var(--ed-input-padding-x);
  --app-control-input-padding-y: var(--ed-input-padding-y);
  --app-control-input-number-btn-size: var(--ed-number-btn-size);
  --app-control-input-icon-size: var(--ed-icon-size);

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.ed-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.ed-subtitle {
  margin: calc(2 * 100vh / var(--design-h)) 0 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.ed-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.ed-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  min-width: 0;
}

.ed-filter-item {
  display: inline-flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin: 0;
}

.ed-filter-label {
  flex-shrink: 0;
  font-size: var(--ed-date-font-size);
  color: #606266;
  line-height: var(--ed-control-line-height);
  white-space: nowrap;
}

/* Element Plus 日期框宽度由 --el-date-editor-width 控制，需覆盖 .el-date-editor 根节点 */
.ed-filters {
  :deep(.el-date-editor.ed-date) {
    --el-date-editor-width: var(--ed-date-width);
    --el-input-height: var(--ed-date-height);

    width: var(--ed-date-width) !important;
    min-width: calc(168 * 100vw / var(--design-w));
    height: var(--ed-date-height) !important;
    font-size: var(--ed-date-font-size);
    vertical-align: middle;

    &.el-input {
      width: var(--ed-date-width) !important;
      height: var(--ed-date-height) !important;
    }

    .el-input__wrapper {
      width: 100% !important;
      min-height: var(--ed-date-height) !important;
      height: var(--ed-date-height) !important;
      padding: calc(8 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
      font-size: var(--ed-date-font-size);
      line-height: var(--ed-control-line-height);
      border-radius: var(--app-filter-bar-radius);
      box-sizing: border-box;
    }

    .el-input__inner {
      font-size: var(--ed-date-font-size) !important;
      line-height: var(--ed-control-line-height);
      height: auto;
    }

    .el-input__prefix,
    .el-input__suffix {
      font-size: max(14px, calc(17 * 100vw / var(--design-w)));

      .el-icon,
      svg {
        width: 1em;
        height: 1em;
        font-size: 1em;
      }
    }
  }
}

.ed-toolbar__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;

  :deep(.el-button) {
    --el-button-size: var(--ed-control-height);

    box-sizing: border-box;
    min-height: var(--ed-control-height) !important;
    height: var(--ed-control-height) !important;
    padding: var(--ed-btn-padding-y) var(--ed-btn-padding-x) !important;
    font-size: var(--ed-control-font-size) !important;
    line-height: var(--ed-control-line-height);
    border-radius: var(--app-filter-bar-radius);
  }
}

.ed-threshold {
  flex-shrink: 0;
  padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.15);
  background: #f5f8fc;

  .ed-threshold-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  :deep(.el-form-item) {
    margin-bottom: calc(8 * 100vh / var(--design-h));
    margin-right: calc(16 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__label) {
    width: var(--ed-form-label-width) !important;
    padding-right: calc(8 * 100vw / var(--design-w)) !important;
    font-size: var(--ed-label-font-size);
    line-height: var(--ed-control-line-height);
    color: #5b7c9d;
    height: auto;
  }

  :deep(.el-form-item__content) {
    font-size: var(--ed-control-font-size);
    line-height: var(--ed-control-line-height);
  }
}

.ed-th-num {
  width: var(--ed-th-num-width);
  min-width: calc(100 * 100vw / var(--design-w));
  font-size: var(--ed-control-font-size);
  line-height: var(--ed-control-line-height);

  :deep(.el-input__wrapper) {
    box-sizing: border-box;
    min-height: var(--ed-control-height);
    padding: var(--ed-input-padding-y) var(--ed-input-padding-x);
    padding-right: calc(var(--ed-number-btn-size) + 2 * 100vw / var(--design-w));
    font-size: var(--ed-control-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    font-size: var(--ed-control-font-size) !important;
    line-height: var(--ed-control-line-height);
    height: auto;
    text-align: left;
  }

  &.is-controls-right :deep(.el-input__wrapper) {
    padding-left: var(--ed-input-padding-x);
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    width: var(--ed-number-btn-size);
    height: 50%;
    font-size: var(--ed-number-btn-icon-size);
    background: var(--el-fill-color-light);
    border-left: 1px solid var(--el-border-color);

    .el-icon,
    svg {
      font-size: var(--ed-number-btn-icon-size);
    }
  }
}

.ed-meta {
  margin: 0;
  flex-shrink: 0;
  padding-left: var(--ed-block-inset-x);
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.5;
}

.ed-section {
  flex-shrink: 0;
}

.ed-section__title {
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

.ed-charts {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  padding: calc(4 * 100vh / var(--design-h)) 0 calc(8 * 100vh / var(--design-h));
  overflow: hidden;
}

.ed-block-title {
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

.ed-kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(160 * 100vw / var(--design-w)), 1fr));
  gap: calc(10 * 100vw / var(--design-w));
  padding-left: var(--ed-block-inset-x);
  padding-right: var(--ed-block-inset-x);
}

.ed-kpi {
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

.ed-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .ed-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
  }

  .ed-kpi__value {
    color: #096dd9;
  }
}

.ed-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .ed-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
  }

  .ed-kpi__value {
    color: #08979c;
  }
}

.ed-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .ed-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
  }

  .ed-kpi__value {
    color: #389e0d;
  }
}

.ed-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .ed-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
  }

  .ed-kpi__value {
    color: #d48806;
  }
}

.ed-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .ed-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
  }

  .ed-kpi__value {
    color: #531dab;
  }
}

.ed-kpi--orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fffbf0 52%, #fff1d6 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 140, 22, 0.2) 0%, transparent 72%);
  }

  .ed-kpi__icon {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
  }

  .ed-kpi__value {
    color: #d46b08;
  }
}

.ed-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.ed-kpi__icon {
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

.ed-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.35;
  color: #333;
}

.ed-kpi__value {
  position: relative;
  z-index: 1;
  font-size: max(16px, calc(20 * 100vw / var(--design-w)));
  font-weight: 700;
  line-height: 1.2;
}

.ed-kpi__unit {
  margin-left: calc(2 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 600;
}

.ed-kpi__sub {
  position: relative;
  z-index: 1;
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.ed-chart-grid {
  display: grid;
  gap: calc(16 * 100vw / var(--design-w)) calc(16 * 100vh / var(--design-h));
  flex: 1;
  min-height: 0;
  align-items: stretch;
  padding-left: var(--ed-block-inset-x);
  padding-right: var(--ed-block-inset-x);
}

.ed-chart-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.ed-chart-block {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ed-chart-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin: var(--ed-chart-outer-margin-y) var(--ed-chart-outer-margin-x);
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

.ed-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.ed-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.ed-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.ed-chart {
  position: relative;
  z-index: 0;
  flex: 1;
  align-self: stretch;
  box-sizing: border-box;
  margin: var(--ed-chart-inner-margin-y) var(--ed-chart-inner-margin-x);
  min-height: 100px;
}

.ed-chart--sm {
  min-height: 90px;
}

@media (max-width: 1200px) {
  .ed-chart-grid--2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .ed-toolbar__actions {
    margin-left: 0;
    width: 100%;
  }

  .ed-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ed-filters {
    width: 100%;
  }
}
</style>
