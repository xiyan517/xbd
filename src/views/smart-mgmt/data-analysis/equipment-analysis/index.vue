<template>
  <div class="eq-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card page-card--dashboard">
      <div class="equipment-analysis">
        <h2 class="eq-title">设备运行分析</h2>
        <p class="eq-subtitle">停车排行 · 无故障间隔 · 停车时长 · 原因分析（基于停车/误时记录）</p>

        <div class="eq-toolbar">
          <div class="eq-filters">
            <label class="eq-filter-item">
              <span class="eq-filter-label">开始日期</span>
              <el-date-picker
                v-model="start"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="eq-date"
              />
            </label>
            <label class="eq-filter-item">
              <span class="eq-filter-label">结束日期</span>
              <el-date-picker
                v-model="end"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="eq-date"
              />
            </label>
          </div>
          <div class="eq-toolbar__actions">
            <el-button type="primary" :loading="loading" @click="load">查询</el-button>
          </div>
        </div>

        <template v-if="summary">
          <p class="eq-meta">查询区间：{{ start }} ~ {{ end }}</p>

          <div class="eq-section">
            <div class="eq-section__title">设备运行状态</div>
            <div class="eq-kpi-row">
              <div
                v-for="item in kpiItems"
                :key="item.key"
                class="eq-kpi"
                :class="`eq-kpi--${item.theme}`"
              >
                <div class="eq-kpi__head">
                  <div class="eq-kpi__icon">
                    <el-icon><component :is="item.icon" /></el-icon>
                  </div>
                  <div class="eq-kpi__label">{{ item.label }}</div>
                </div>
                <div class="eq-kpi__value">
                  {{ item.displayValue }}<span v-if="item.unit" class="eq-kpi__unit">{{ item.unit }}</span>
                </div>
              </div>
            </div>
          </div>

          <div ref="bodyShellRef" class="eq-body">
            <div class="eq-charts">
              <div class="eq-chart-grid eq-chart-grid--2">
                <div class="eq-chart-block">
                  <div class="eq-block-title">停车次数 Top</div>
                  <div class="eq-chart-wrap">
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--tl"></div>
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--br"></div>
                    <div ref="chartCountRef" class="eq-chart eq-chart--sm"></div>
                  </div>
                </div>
                <div class="eq-chart-block">
                  <div class="eq-block-title">停车时长 Top</div>
                  <div class="eq-chart-wrap">
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--tl"></div>
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--br"></div>
                    <div ref="chartDurRef" class="eq-chart eq-chart--sm"></div>
                  </div>
                </div>
              </div>
              <div class="eq-chart-grid eq-chart-grid--2">
                <div class="eq-chart-block">
                  <div class="eq-block-title">原因占比（按误时时长）</div>
                  <div class="eq-chart-wrap">
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--tl"></div>
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--br"></div>
                    <div ref="chartPieRef" class="eq-chart eq-chart--sm"></div>
                  </div>
                </div>
                <div class="eq-chart-block">
                  <div class="eq-block-title">误时趋势（分钟/日）</div>
                  <div class="eq-chart-wrap">
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--tl"></div>
                    <div class="eq-chart-wrap__accent eq-chart-wrap__accent--br"></div>
                    <div ref="chartTrendRef" class="eq-chart eq-chart--sm"></div>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="faultRows.length" class="eq-table-section">
              <div class="eq-block-title">停车明细（按时长 Top50）</div>
              <div class="eq-table-area">
                <el-table
                  :data="faultRows"
                  border
                  stripe
                  size="small"
                  :height="tableHeight"
                  class="eq-table"
                >
                  <el-table-column prop="recordDate" label="日期" :width="colW.date" />
                  <el-table-column prop="equipment" label="设备/原因" :min-width="colW.equipment" show-overflow-tooltip />
                  <el-table-column prop="durationMinutes" label="时长(分钟)" :width="colW.duration" align="right" />
                  <el-table-column prop="causeCategory" label="分类" :width="colW.category" />
                </el-table>
              </div>
            </div>
          </div>
        </template>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { DataAnalysis, Monitor, Odometer, PieChart, Setting, Timer } from '@element-plus/icons-vue'
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import dayjs from 'dayjs'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { equipmentDashboard } from '@/api/plantDashboards'

const KPI_THEMES = ['blue', 'cyan', 'green', 'gold', 'purple']
const KPI_ICONS = [Monitor, Setting, Timer, Odometer, DataAnalysis]

const start = ref(dayjs().startOf('month').format('YYYY-MM-DD'))
const end = ref(dayjs().format('YYYY-MM-DD'))
const loading = ref(false)
const summary = ref(null)
const faultRows = ref([])

const chartCountRef = ref(null)
const chartDurRef = ref(null)
const chartPieRef = ref(null)
const chartTrendRef = ref(null)
const bodyShellRef = ref(null)
const tableHeight = ref(200)
const chartInstances = []

let bodyResizeObserver = null

const colW = ref({
  date: 110,
  equipment: 200,
  duration: 100,
  category: 100
})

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

function syncLayout() {
  colW.value = {
    date: scaleArtboardPx(110, 96),
    equipment: scaleArtboardPx(200, 160),
    duration: scaleArtboardPx(100, 88),
    category: scaleArtboardPx(100, 88)
  }
  nextTick(() => {
    const shell = bodyShellRef.value
    const area = shell?.querySelector('.eq-table-area')
    if (!area) return
    const h = area.clientHeight
    if (h > 0) tableHeight.value = h
  })
}

const kpiItems = computed(() => {
  const s = summary.value
  if (!s) return []
  const defs = [
    { key: 'avail', label: '设备完好率', field: 'availability', unit: '%' },
    { key: 'util', label: '设备利用率', field: 'utilization', unit: '%' },
    { key: 'mtbf', label: '平均无故障间隔', field: 'mtbf', unit: 'h' },
    { key: 'mttr', label: '平均单次停车时长', field: 'mttr', unit: 'h' },
    { key: 'faults', label: '停车总次数', field: 'totalFaults', unit: '' }
  ]
  return defs.map((d, i) => ({
    key: d.key,
    label: d.label,
    displayValue: s[d.field] ?? '—',
    unit: d.unit,
    theme: KPI_THEMES[i % KPI_THEMES.length],
    icon: KPI_ICONS[i % KPI_ICONS.length]
  }))
})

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

function bindChart(dom, option) {
  if (!dom) return
  const c = echarts.init(dom)
  c.setOption(option, true)
  chartInstances.push(c)
}

function toNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function barHOption(title, names, values, color) {
  const ns = (names || []).filter(Boolean)
  const vs = (values || []).map(toNum)
  if (!ns.length) return emptyChartOption(`${title}暂无数据`)
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 8, right: 24, top: 12, bottom: 8, containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: ns, inverse: true },
    series: [{ name: title, type: 'bar', data: vs, itemStyle: { color } }]
  }
}

function pieOption(items) {
  const list = Array.isArray(items) ? items : []
  if (!list.length) return emptyChartOption('暂无原因分布数据')
  return {
    tooltip: { trigger: 'item' },
    color: ['#1890ff', '#faad14', '#ff4d4f', '#52c41a', '#13c2c2', '#722ed1'],
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: list.map((x) => ({
          name: String(x?.cause ?? x?.Cause ?? '未分类'),
          value: toNum(x?.value ?? x?.Value)
        }))
      }
    ]
  }
}

function lineOption(labels, data) {
  const lbs = labels || []
  const vals = (data || []).map(toNum)
  if (!lbs.length) return emptyChartOption('暂无误时趋势数据')
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 52, right: 24, top: 28, bottom: 32 },
    xAxis: { type: 'category', data: lbs, boundaryGap: false },
    yAxis: { type: 'value', name: '分钟' },
    series: [
      {
        type: 'line',
        smooth: true,
        data: vals,
        itemStyle: { color: '#1890ff' },
        areaStyle: { opacity: 0.08, color: '#1890ff' }
      }
    ]
  }
}

function renderAll(d) {
  disposeCharts()
  const raw = d && typeof d === 'object' ? d : {}
  const rc = Array.isArray(raw.rankByCount) ? raw.rankByCount : []
  const rd = Array.isArray(raw.rankByDuration) ? raw.rankByDuration : []

  bindChart(
    chartCountRef.value,
    barHOption(
      '次数',
      rc.map((x) => x?.equipment ?? x?.Equipment ?? '-'),
      rc.map((x) => x?.count ?? x?.Count ?? 0),
      '#ff4d4f'
    )
  )
  bindChart(
    chartDurRef.value,
    barHOption(
      '时长',
      rd.map((x) => x?.equipment ?? x?.Equipment ?? '-'),
      rd.map((x) => x?.duration ?? x?.Duration ?? 0),
      '#fa8c16'
    )
  )
  bindChart(chartPieRef.value, pieOption(raw.causeDistribution))
  const tr = raw.trend && typeof raw.trend === 'object' ? raw.trend : {}
  bindChart(chartTrendRef.value, lineOption(tr.labels, tr.data))
  chartInstances.forEach((c) => c.resize())
}

function onResize() {
  chartInstances.forEach((c) => c.resize())
  syncLayout()
}

async function load() {
  loading.value = true
  disposeCharts()
  try {
    const r = await equipmentDashboard({ startDate: start.value, endDate: end.value })
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '看板加载失败')
      summary.value = null
      faultRows.value = []
      return
    }
    const d = r.data || {}
    summary.value = d.summary || null
    faultRows.value = Array.isArray(d.faultRecords) ? d.faultRecords : []
    await nextTick()
    await nextTick()
    renderAll(d)
  } catch (e) {
    console.error(e)
    ElMessage.error('图表渲染失败')
  } finally {
    loading.value = false
    await nextTick()
    syncLayout()
    onResize()
  }
}

onMounted(() => {
  syncLayout()
  bodyResizeObserver = new ResizeObserver(() => syncLayout())
  if (bodyShellRef.value) bodyResizeObserver.observe(bodyShellRef.value)
  window.addEventListener('resize', onResize)
  load()
})

onBeforeUnmount(() => {
  bodyResizeObserver?.disconnect()
  window.removeEventListener('resize', onResize)
  disposeCharts()
})
</script>

<style scoped lang="less">
.eq-page {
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

.equipment-analysis {
  --eq-block-inset-x: calc(20 * 100vw / var(--design-w));
  --eq-chart-outer-margin-y: calc(6 * 100vh / var(--design-h));
  --eq-chart-outer-margin-x: calc(8 * 100vw / var(--design-w));
  --eq-chart-inner-margin-y: calc(4 * 100vh / var(--design-h));
  --eq-chart-inner-margin-x: calc(6 * 100vw / var(--design-w));
  --eq-control-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --eq-control-line-height: calc(20 * 100vh / var(--design-h));
  --eq-control-height: max(28px, calc(32 * 100vh / var(--design-h)));
  --eq-date-font-size: max(14px, calc(16 * 100vw / var(--design-w)));
  --eq-date-height: max(36px, calc(42 * 100vh / var(--design-h)));
  --eq-date-width: calc(200 * 100vw / var(--design-w));
  --eq-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --eq-btn-padding-y: calc(5 * 100vh / var(--design-h));
  --eq-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.eq-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.eq-subtitle {
  margin: calc(2 * 100vh / var(--design-h)) 0 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.eq-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.eq-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  min-width: 0;

  :deep(.el-date-editor.eq-date) {
    --el-date-editor-width: var(--eq-date-width);
    --el-input-height: var(--eq-date-height);

    width: var(--eq-date-width) !important;
    min-width: calc(168 * 100vw / var(--design-w));
    height: var(--eq-date-height) !important;
    font-size: var(--eq-date-font-size);
    vertical-align: middle;

    &.el-input {
      width: var(--eq-date-width) !important;
      height: var(--eq-date-height) !important;
    }

    .el-input__wrapper {
      width: 100% !important;
      min-height: var(--eq-date-height) !important;
      height: var(--eq-date-height) !important;
      padding: calc(8 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
      font-size: var(--eq-date-font-size);
      border-radius: var(--app-filter-bar-radius);
      box-sizing: border-box;
    }

    .el-input__inner {
      font-size: var(--eq-date-font-size) !important;
    }
  }
}

.eq-filter-item {
  display: inline-flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin: 0;
}

.eq-filter-label {
  font-size: var(--eq-date-font-size);
  color: #606266;
  white-space: nowrap;
}

.eq-toolbar__actions {
  display: flex;
  align-items: center;
  margin-left: auto;

  :deep(.el-button) {
    min-height: var(--eq-control-height) !important;
    height: var(--eq-control-height) !important;
    padding: var(--eq-btn-padding-y) var(--eq-btn-padding-x) !important;
    font-size: var(--eq-control-font-size) !important;
    border-radius: var(--app-filter-bar-radius);
  }
}

.eq-meta {
  margin: 0;
  flex-shrink: 0;
  padding-left: var(--eq-block-inset-x);
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.5;
}

.eq-section {
  flex-shrink: 0;
}

.eq-section__title {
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

.eq-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
}

.eq-charts {
  flex: 3;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  padding: calc(4 * 100vh / var(--design-h)) 0 0;
  overflow: hidden;
}

.eq-block-title {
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

.eq-kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(160 * 100vw / var(--design-w)), 1fr));
  gap: calc(10 * 100vw / var(--design-w));
  padding-left: var(--eq-block-inset-x);
  padding-right: var(--eq-block-inset-x);
}

.eq-kpi {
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

.eq-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .eq-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
  }

  .eq-kpi__value {
    color: #096dd9;
  }
}

.eq-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .eq-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
  }

  .eq-kpi__value {
    color: #08979c;
  }
}

.eq-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .eq-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
  }

  .eq-kpi__value {
    color: #389e0d;
  }
}

.eq-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .eq-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
  }

  .eq-kpi__value {
    color: #d48806;
  }
}

.eq-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .eq-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
  }

  .eq-kpi__value {
    color: #531dab;
  }
}

.eq-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.eq-kpi__icon {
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

.eq-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.35;
  color: #333;
}

.eq-kpi__value {
  position: relative;
  z-index: 1;
  font-size: max(16px, calc(20 * 100vw / var(--design-w)));
  font-weight: 700;
  line-height: 1.2;
}

.eq-kpi__unit {
  margin-left: calc(2 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 600;
}

.eq-chart-grid {
  display: grid;
  gap: calc(16 * 100vw / var(--design-w)) calc(16 * 100vh / var(--design-h));
  flex: 1;
  min-height: 0;
  align-items: stretch;
  padding-left: var(--eq-block-inset-x);
  padding-right: var(--eq-block-inset-x);
}

.eq-chart-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.eq-chart-block {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.eq-chart-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin: var(--eq-chart-outer-margin-y) var(--eq-chart-outer-margin-x);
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

.eq-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.eq-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.eq-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.eq-chart {
  position: relative;
  z-index: 0;
  flex: 1;
  align-self: stretch;
  box-sizing: border-box;
  margin: var(--eq-chart-inner-margin-y) var(--eq-chart-inner-margin-x);
  min-height: 90px;
}

.eq-table-section {
  flex: 2;
  min-height: calc(160 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  overflow: hidden;
  padding-left: var(--eq-block-inset-x);
  padding-right: var(--eq-block-inset-x);

  .eq-block-title {
    padding-left: calc(14 * 100vw / var(--design-w));
  }
}

.eq-table-area {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.eq-table {
  width: 100%;
  font-size: var(--eq-table-font-size);

  :deep(.el-table__header-wrapper .el-table__cell) {
    background: #f5f8fc !important;
    color: var(--app-section-title-color) !important;
    font-size: var(--eq-table-font-size);
    font-weight: var(--app-section-title-font-weight);
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    font-size: var(--eq-table-font-size);
    padding: calc(6 * 100vh / var(--design-h)) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background: var(--app-list-table-row-stripe-bg, #fafcff) !important;
  }

  :deep(.el-table__body tr:hover > .el-table__cell) {
    background: #f0f7ff !important;
  }

  :deep(.el-table__body-wrapper) {
    overflow-y: auto;
  }
}

@media (max-width: 1200px) {
  .eq-chart-grid--2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .eq-toolbar__actions {
    margin-left: 0;
    width: 100%;
  }

  .eq-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
