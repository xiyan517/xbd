<template>
  <div class="qe-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card page-card--dashboard">
      <div class="quantity-efficiency">
        <h2 class="qe-title">数量效率分析</h2>
        <p class="qe-subtitle">
          实际产率 = 块精煤 / 筛分量 × 100% · 有浮沉数据时可算数量效率
        </p>

        <div class="qe-content">
          <!-- 数量效率（浮沉） -->
          <section class="qe-panel qe-panel--qty">
            <div class="qe-section__title qe-section__title--block">数量效率（浮沉）</div>
          <div class="qe-filter-bar">
            <label class="qe-filter-item">
              <span class="qe-filter-label">日期</span>
              <el-date-picker
                v-model="date"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="qe-date"
              />
            </label>
            <label class="qe-filter-item">
              <span class="qe-filter-label">精煤灰分上限%</span>
              <el-input-number
                v-model="maxAsh"
                :min="0"
                :max="50"
                :precision="2"
                controls-position="right"
                class="qe-num"
              />
            </label>
            <div class="qe-filter-bar__actions">
              <el-button type="primary" :loading="loadingQty" @click="loadQty">计算</el-button>
            </div>
          </div>

          <div v-if="qtyResult" class="qe-qty-results">
            <div class="qe-qty-grid">
              <div class="qe-kpi qe-kpi--hero">
                <div class="qe-kpi__head">
                  <div class="qe-kpi__icon">
                    <el-icon><PieChart /></el-icon>
                  </div>
                  <div class="qe-kpi__label">数量效率</div>
                </div>
                <div class="qe-kpi__value">{{ fmtPct(qtyResult.quantityEfficiencyPct) }}</div>
                <div class="qe-kpi__sub">{{ qtyResult.date }} · 灰分上限 {{ maxAsh }}%</div>
              </div>
              <div class="qe-kpi qe-kpi--blue">
                <div class="qe-kpi__head">
                  <div class="qe-kpi__icon">
                    <el-icon><TrendCharts /></el-icon>
                  </div>
                  <div class="qe-kpi__label">实际产率</div>
                </div>
                <div class="qe-kpi__value">
                  {{ fmtPct(qtyResult.actualYieldPct) }}
                </div>
              </div>
              <div class="qe-kpi qe-kpi--cyan">
                <div class="qe-kpi__head">
                  <div class="qe-kpi__icon">
                    <el-icon><DataLine /></el-icon>
                  </div>
                  <div class="qe-kpi__label">理论产率</div>
                </div>
                <div class="qe-kpi__value">
                  {{ fmtPct(qtyResult.theoryYieldPct) }}
                </div>
              </div>
            </div>
          </div>
          <el-empty v-else-if="qtyLoaded" class="qe-empty qe-empty--compact" description="暂无计算结果，请调整日期后重试" />
          </section>

          <div class="qe-divider" role="separator"></div>

          <!-- 产率（入洗记录） -->
          <section class="qe-panel qe-panel--yield">
            <div class="qe-section__title qe-section__title--block">产率（入洗记录）</div>
            <div class="qe-filter-bar">
            <label class="qe-filter-item">
              <span class="qe-filter-label">开始</span>
              <el-date-picker
                v-model="start"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="qe-date"
              />
            </label>
            <label class="qe-filter-item">
              <span class="qe-filter-label">结束</span>
              <el-date-picker
                v-model="end"
                type="date"
                value-format="YYYY-MM-DD"
                :clearable="false"
                size="large"
                class="qe-date"
              />
            </label>
            <label class="qe-filter-item">
              <span class="qe-filter-label">班次</span>
              <el-select v-model="shift" clearable placeholder="全部" class="qe-select">
                <el-option label="0点班" value="0点班" />
                <el-option label="8点班" value="8点班" />
                <el-option label="4点班" value="4点班" />
              </el-select>
            </label>
            <div class="qe-filter-bar__actions">
              <el-button type="primary" :loading="loadingYield" @click="loadYield">加载产率</el-button>
              <el-button plain :loading="loadingYield" @click="loadShift">班次对比</el-button>
            </div>
          </div>

          <template v-if="yieldSummary">
            <p class="qe-meta">查询区间：{{ start }} ~ {{ end }}<span v-if="shift"> · {{ shift }}</span></p>

            <div class="qe-section">
              <div class="qe-section__title">产率概况</div>
              <div class="qe-kpi-row">
                <div
                  v-for="item in yieldKpiItems"
                  :key="item.key"
                  class="qe-kpi"
                  :class="`qe-kpi--${item.theme}`"
                >
                  <div class="qe-kpi__head">
                    <div class="qe-kpi__icon">
                      <el-icon><component :is="item.icon" /></el-icon>
                    </div>
                    <div class="qe-kpi__label">{{ item.label }}</div>
                  </div>
                  <div class="qe-kpi__value">
                    {{ item.displayValue }}<span v-if="item.unit" class="qe-kpi__unit">{{ item.unit }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div ref="bodyShellRef" class="qe-body">
              <div class="qe-charts">
                <div class="qe-chart-grid qe-chart-grid--2">
                  <div class="qe-chart-block">
                    <div class="qe-block-title">产率趋势（按记录）</div>
                    <div class="qe-chart-wrap">
                      <div class="qe-chart-wrap__accent qe-chart-wrap__accent--tl"></div>
                      <div class="qe-chart-wrap__accent qe-chart-wrap__accent--br"></div>
                      <div ref="chartLineRef" class="qe-chart"></div>
                    </div>
                  </div>
                  <div class="qe-chart-block">
                    <div class="qe-block-title">班次产率对比</div>
                    <div class="qe-chart-wrap">
                      <div class="qe-chart-wrap__accent qe-chart-wrap__accent--tl"></div>
                      <div class="qe-chart-wrap__accent qe-chart-wrap__accent--br"></div>
                      <div ref="chartBarRef" class="qe-chart"></div>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="yieldRecords.length" class="qe-table-section">
                <div class="qe-block-title">产率明细</div>
                <div class="qe-table-area">
                  <el-table
                    :data="yieldRecords"
                    border
                    stripe
                    size="small"
                    :height="tableHeight"
                    class="qe-table"
                  >
                    <el-table-column prop="date" label="日期" :width="colW.date" />
                    <el-table-column prop="shift" label="班次" :width="colW.shift" />
                    <el-table-column prop="screening" label="筛分量 (t)" align="right" :min-width="colW.num" />
                    <el-table-column prop="cleanCoal" label="精煤 (t)" align="right" :min-width="colW.num" />
                    <el-table-column prop="yield" label="产率 %" align="right" :width="colW.yield" />
                  </el-table>
                </div>
              </div>
            </div>
          </template>
          </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { DataAnalysis, DataLine, Odometer, PieChart, TrendCharts } from '@element-plus/icons-vue'
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import dayjs from 'dayjs'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import {
  efficiencyQuantity,
  efficiencyYield,
  efficiencyYieldTrend,
  efficiencyShiftCompare
} from '@/api/plantDashboards'

const KPI_THEMES = ['blue', 'cyan', 'green', 'gold']
const YIELD_ICONS = [TrendCharts, DataLine, Odometer, DataAnalysis]

const loading = ref(false)
const loadingQty = ref(false)
const loadingYield = ref(false)
const qtyLoaded = ref(false)

const date = ref(dayjs().format('YYYY-MM-DD'))
const maxAsh = ref(10.5)
const qtyResult = ref(null)

const start = ref(dayjs().startOf('month').format('YYYY-MM-DD'))
const end = ref(dayjs().format('YYYY-MM-DD'))
const shift = ref('')
const yieldSummary = ref(null)
const yieldRecords = ref([])

const chartLineRef = ref(null)
const chartBarRef = ref(null)
const bodyShellRef = ref(null)
const tableHeight = ref(200)
const chartInstances = []

let bodyResizeObserver = null

const colW = ref({
  date: 110,
  shift: 90,
  num: 100,
  yield: 90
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
    shift: scaleArtboardPx(90, 80),
    num: scaleArtboardPx(100, 88),
    yield: scaleArtboardPx(90, 80)
  }
  nextTick(() => {
    const shell = bodyShellRef.value
    const area = shell?.querySelector('.qe-table-area')
    if (!area) return
    const h = area.clientHeight
    if (h > 0) tableHeight.value = h
  })
}

const yieldKpiItems = computed(() => {
  const s = yieldSummary.value
  if (!s) return []
  return [
    { key: 'avg', label: '平均产率', field: 'avgYield', theme: 'blue', icon: YIELD_ICONS[0] },
    { key: 'max', label: '最高产率', field: 'maxYield', theme: 'green', icon: YIELD_ICONS[1] },
    { key: 'min', label: '最低产率', field: 'minYield', theme: 'gold', icon: YIELD_ICONS[2] },
    { key: 'latest', label: '最新产率', field: 'latestYield', theme: 'cyan', icon: YIELD_ICONS[3] }
  ].map((d) => ({
    key: d.key,
    label: d.label,
    displayValue: s[d.field] ?? '—',
    unit: '%',
    theme: d.theme,
    icon: d.icon
  }))
})

function fmtPct(v) {
  if (v === undefined || v === null) return '—'
  return `${v}%`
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

function bindChart(dom, option, replace = false) {
  if (!dom) return
  if (replace) {
    const exist = echarts.getInstanceByDom(dom)
    if (exist) {
      const idx = chartInstances.indexOf(exist)
      if (idx >= 0) chartInstances.splice(idx, 1)
      exist.dispose()
    }
  }
  const c = echarts.init(dom)
  c.setOption(option, true)
  chartInstances.push(c)
}

function lineOption(labels, data) {
  const lbs = labels || []
  const vals = data || []
  if (!lbs.length) return emptyChartOption('暂无产率趋势数据')
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 52, right: 24, top: 28, bottom: 48 },
    xAxis: { type: 'category', data: lbs, axisLabel: { rotate: 35 } },
    yAxis: { type: 'value', name: '%' },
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

function barOption(shifts, data) {
  const lbs = shifts || []
  const vals = data || []
  if (!lbs.length) return emptyChartOption('暂无班次对比数据')
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 52, right: 24, top: 28, bottom: 32 },
    xAxis: { type: 'category', data: lbs },
    yAxis: { type: 'value', name: '%' },
    series: [{ type: 'bar', data: vals, itemStyle: { color: '#faad14' } }]
  }
}

function renderYieldCharts(trend, shiftData) {
  disposeCharts()
  bindChart(chartLineRef.value, lineOption(trend?.labels, trend?.data))
  bindChart(chartBarRef.value, barOption(shiftData?.shifts, shiftData?.data))
  chartInstances.forEach((c) => c.resize())
}

function onResize() {
  chartInstances.forEach((c) => c.resize())
  syncLayout()
}

function setupBodyObserver() {
  if (!bodyShellRef.value || !bodyResizeObserver) return
  bodyResizeObserver.disconnect()
  bodyResizeObserver.observe(bodyShellRef.value)
}

async function loadQty() {
  loadingQty.value = true
  qtyLoaded.value = false
  try {
    const r = await efficiencyQuantity({ date: date.value, maxAsh: maxAsh.value })
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '计算失败')
      qtyResult.value = null
      return
    }
    qtyResult.value = r.data
  } finally {
    loadingQty.value = false
    qtyLoaded.value = true
  }
}

async function loadYield() {
  loadingYield.value = true
  loading.value = true
  disposeCharts()
  try {
    const r = await efficiencyYield({
      startDate: start.value,
      endDate: end.value,
      shift: shift.value || undefined
    })
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '加载失败')
      yieldSummary.value = null
      yieldRecords.value = []
      return
    }
    yieldSummary.value = r.data?.summary || null
    yieldRecords.value = Array.isArray(r.data?.records) ? r.data.records : []

    const [tRes, scRes] = await Promise.all([
      efficiencyYieldTrend({
        startDate: start.value,
        endDate: end.value,
        shift: shift.value || undefined
      }),
      efficiencyShiftCompare({ startDate: start.value, endDate: end.value })
    ])

    await nextTick()
    await nextTick()
    renderYieldCharts(
      tRes?.code === 200 ? tRes.data : null,
      scRes?.code === 200 ? scRes.data : null
    )
  } finally {
    loadingYield.value = false
    loading.value = false
    await nextTick()
    syncLayout()
    setupBodyObserver()
    onResize()
  }
}

async function loadShift() {
  loadingYield.value = true
  try {
    const r = await efficiencyShiftCompare({ startDate: start.value, endDate: end.value })
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '失败')
      return
    }
    if (chartBarRef.value) {
      bindChart(chartBarRef.value, barOption(r.data?.shifts, r.data?.data), true)
      chartInstances.forEach((c) => c.resize())
    }
  } finally {
    loadingYield.value = false
  }
}

onMounted(async () => {
  syncLayout()
  bodyResizeObserver = new ResizeObserver(() => syncLayout())
  window.addEventListener('resize', onResize)
  await Promise.all([loadQty(), loadYield()])
})

onBeforeUnmount(() => {
  bodyResizeObserver?.disconnect()
  window.removeEventListener('resize', onResize)
  disposeCharts()
})
</script>

<style scoped lang="less">
.qe-page {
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

.quantity-efficiency {
  --qe-block-inset-x: calc(20 * 100vw / var(--design-w));
  --qe-chart-outer-margin-y: calc(6 * 100vh / var(--design-h));
  --qe-chart-outer-margin-x: calc(8 * 100vw / var(--design-w));
  --qe-chart-inner-margin-y: calc(4 * 100vh / var(--design-h));
  --qe-chart-inner-margin-x: calc(6 * 100vw / var(--design-w));
  --qe-control-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --qe-control-height: max(28px, calc(32 * 100vh / var(--design-h)));
  --qe-date-font-size: max(14px, calc(16 * 100vw / var(--design-w)));
  --qe-date-height: max(36px, calc(42 * 100vh / var(--design-h)));
  --qe-date-width: calc(200 * 100vw / var(--design-w));
  --qe-num-width: calc(120 * 100vw / var(--design-w));
  --qe-select-width: calc(120 * 100vw / var(--design-w));
  --qe-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.qe-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.qe-subtitle {
  margin: calc(2 * 100vh / var(--design-h)) 0 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.qe-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  overflow: hidden;
}

.qe-divider {
  flex-shrink: 0;
  margin: calc(10 * 100vh / var(--design-h)) var(--qe-block-inset-x);
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(24, 144, 255, 0.22) 12%,
    rgba(24, 144, 255, 0.45) 50%,
    rgba(24, 144, 255, 0.22) 88%,
    transparent 100%
  );
}

.qe-panel {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  min-height: 0;
}

.qe-panel--qty {
  flex-shrink: 0;
  overflow: visible;
}

.qe-panel--yield {
  flex: 1;
  overflow: hidden;
}

.qe-section__title--block {
  flex-shrink: 0;
  margin-bottom: 0;
  padding-left: var(--app-section-title-padding-left);
}

.qe-filter-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;

  :deep(.el-button) {
    min-height: var(--qe-control-height) !important;
    height: var(--qe-control-height) !important;
    padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
    font-size: var(--qe-control-font-size) !important;
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-date-editor.qe-date) {
    --el-date-editor-width: var(--qe-date-width);
    --el-input-height: var(--qe-date-height);

    width: var(--qe-date-width) !important;
    height: var(--qe-date-height) !important;
    font-size: var(--qe-date-font-size);

    &.el-input {
      width: var(--qe-date-width) !important;
      height: var(--qe-date-height) !important;
    }

    .el-input__wrapper {
      width: 100% !important;
      min-height: var(--qe-date-height) !important;
      height: var(--qe-date-height) !important;
      font-size: var(--qe-date-font-size);
      border-radius: var(--app-filter-bar-radius);
      box-sizing: border-box;
    }

    .el-input__inner {
      font-size: var(--qe-date-font-size) !important;
    }
  }
}

.qe-filter-bar__actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;
}

.qe-filter-item {
  display: inline-flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin: 0;
}

.qe-filter-label {
  font-size: var(--qe-date-font-size);
  color: #606266;
  white-space: nowrap;
}

.qe-num {
  width: var(--qe-num-width);
  min-width: calc(100 * 100vw / var(--design-w));
  font-size: var(--qe-control-font-size);

  :deep(.el-input__wrapper) {
    min-height: var(--qe-control-height);
    font-size: var(--qe-control-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    font-size: var(--qe-control-font-size) !important;
  }
}

.qe-select {
  width: var(--qe-select-width);
  min-width: calc(100 * 100vw / var(--design-w));

  :deep(.el-select__wrapper) {
    min-height: var(--qe-date-height);
    font-size: var(--qe-control-font-size);
    border-radius: var(--app-filter-bar-radius);
  }
}

.qe-meta {
  margin: 0;
  flex-shrink: 0;
  padding-left: var(--qe-block-inset-x);
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
}

.qe-section {
  flex-shrink: 0;
}

.qe-section__title {
  position: relative;
  margin-bottom: calc(8 * 100vh / var(--design-h));
  padding-left: var(--app-section-title-padding-left);
  font-size: var(--app-section-title-font-size);
  font-weight: var(--app-section-title-font-weight);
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

.qe-qty-results {
  flex-shrink: 0;
  box-sizing: border-box;
  padding-left: var(--qe-block-inset-x);
  padding-right: var(--qe-block-inset-x);
}

.qe-panel--qty .qe-qty-grid {
  min-height: calc(96 * 100vh / var(--design-h));
}

.qe-panel--qty .qe-kpi--hero {
  min-height: calc(96 * 100vh / var(--design-h));
}

.qe-empty--compact {
  flex-shrink: 0;
  padding: calc(12 * 100vh / var(--design-h)) 0;
}

.qe-qty-grid {
  --qe-qty-card-width: calc(220 * 100vw / var(--design-w));

  display: inline-grid;
  grid-template-columns: repeat(3, var(--qe-qty-card-width));
  gap: calc(12 * 100vw / var(--design-w));
  width: max-content;
  max-width: 100%;
  align-items: stretch;
  min-height: calc(96 * 100vh / var(--design-h));
}

.qe-qty-grid .qe-kpi {
  min-height: calc(96 * 100vh / var(--design-h));
}

.qe-qty-grid .qe-kpi--hero {
  min-width: 0;
  padding: calc(14 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  justify-content: flex-start;
  gap: calc(8 * 100vh / var(--design-h));

  .qe-kpi__value {
    flex: 1;
    display: flex;
    align-items: center;
    font-size: max(24px, calc(30 * 100vw / var(--design-w)));
    line-height: 1.1;
  }

  .qe-kpi__sub {
    margin-top: auto;
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    line-height: 1.45;
    color: rgba(255, 255, 255, 0.88);
  }
}

.qe-empty {
  padding: calc(24 * 100vh / var(--design-h)) 0;
}

.qe-kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(160 * 100vw / var(--design-w)), 1fr));
  gap: calc(10 * 100vw / var(--design-w));
  padding-left: var(--qe-block-inset-x);
  padding-right: var(--qe-block-inset-x);
}

.qe-kpi {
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

.qe-kpi--hero {
  background: linear-gradient(135deg, #096dd9 0%, #1890ff 48%, #40a9ff 100%);
  border: none;
  color: #fff;
  min-height: calc(100 * 100vh / var(--design-h));

  &::after {
    background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.2) 0%, transparent 72%);
  }

  .qe-kpi__icon {
    background: rgba(255, 255, 255, 0.25);
  }

  .qe-kpi__label,
  .qe-kpi__sub {
    color: rgba(255, 255, 255, 0.92);
  }

  .qe-kpi__value {
    color: #fff;
    font-size: max(22px, calc(28 * 100vw / var(--design-w)));
  }
}

.qe-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .qe-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
  }

  .qe-kpi__value {
    color: #096dd9;
  }
}

.qe-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .qe-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
  }

  .qe-kpi__value {
    color: #08979c;
  }
}

.qe-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .qe-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
  }

  .qe-kpi__value {
    color: #389e0d;
  }
}

.qe-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .qe-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
  }

  .qe-kpi__value {
    color: #d48806;
  }
}

.qe-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
}

.qe-kpi__icon {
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

  .el-icon {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  }
}

.qe-kpi__label {
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.35;
  color: #333;
}

.qe-kpi__value {
  position: relative;
  z-index: 1;
  font-size: max(16px, calc(20 * 100vw / var(--design-w)));
  font-weight: 700;
  line-height: 1.2;
}

.qe-kpi__unit {
  margin-left: calc(2 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 600;
}

.qe-kpi__sub {
  position: relative;
  z-index: 1;
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.qe-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
}

.qe-charts {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-top: calc(4 * 100vh / var(--design-h));
}

.qe-block-title {
  position: relative;
  flex-shrink: 0;
  margin-bottom: calc(8 * 100vh / var(--design-h));
  padding-left: calc(14 * 100vw / var(--design-w));
  font-size: var(--app-section-title-font-size);
  font-weight: var(--app-section-title-font-weight);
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

.qe-chart-grid {
  display: grid;
  gap: calc(16 * 100vw / var(--design-w)) calc(16 * 100vh / var(--design-h));
  flex: 1;
  min-height: 0;
  align-items: stretch;
  padding-left: var(--qe-block-inset-x);
  padding-right: var(--qe-block-inset-x);
}

.qe-chart-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.qe-chart-block {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.qe-chart-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin: var(--qe-chart-outer-margin-y) var(--qe-chart-outer-margin-x);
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

.qe-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.qe-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.qe-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.qe-chart {
  position: relative;
  z-index: 0;
  flex: 1;
  align-self: stretch;
  margin: var(--qe-chart-inner-margin-y) var(--qe-chart-inner-margin-x);
  min-height: 100px;
}

.qe-table-section {
  flex: 1;
  min-height: calc(140 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  padding-left: var(--qe-block-inset-x);
  padding-right: var(--qe-block-inset-x);
  overflow: hidden;
}

.qe-table-area {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.qe-table {
  width: 100%;
  font-size: var(--qe-table-font-size);

  :deep(.el-table__header-wrapper .el-table__cell) {
    background: #f5f8fc !important;
    font-size: var(--qe-table-font-size);
    font-weight: var(--app-section-title-font-weight);
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    font-size: var(--qe-table-font-size);
    padding: calc(6 * 100vh / var(--design-h)) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body tr:hover > .el-table__cell) {
    background: #f0f7ff !important;
  }
}

@media (max-width: 1200px) {
  .qe-qty-grid {
    display: grid;
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
  }

  .qe-chart-grid--2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .qe-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .qe-filter-bar__actions {
    margin-left: 0;
    width: 100%;
  }
}
</style>
