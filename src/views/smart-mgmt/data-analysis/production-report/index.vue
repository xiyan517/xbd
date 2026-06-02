<template>
  <div class="pr-page" v-loading="loading" element-loading-text="正在生成报表…">
    <el-card shadow="never" class="page-card page-card--report">
      <div class="production-report">
        <div class="pr-head">
          <h2 class="pr-title">生产日报/月报</h2>
        </div>

        <div class="pr-toolbar">
          <div class="pr-tabs">
            <button type="button" class="pr-tab" :class="{ 'pr-tab--active': tab === 'd' }" @click="switchTab('d')">
              日报
            </button>
            <button type="button" class="pr-tab" :class="{ 'pr-tab--active': tab === 'm' }" @click="switchTab('m')">
              月报
            </button>
          </div>
          <SearchBox
            v-if="searchReady && tab === 'd'"
            class="header__search"
            :search-list="dailySearchList"
            :show-reset="true"
            @search="onDailySearch"
          />
          <SearchBox
            v-if="searchReady && tab === 'm'"
            class="header__search"
            :search-list="monthlySearchList"
            :show-reset="true"
            @search="onMonthlySearch"
          />
          <div class="pr-toolbar__actions">
            <el-button v-if="tab === 'd'" class="pr-export-btn" @click="exportDaily">导出</el-button>
            <el-button v-if="tab === 'm'" class="pr-export-btn" @click="exportMonthly">导出</el-button>
          </div>
        </div>

        <!-- 日报 -->
        <section v-show="tab === 'd'" class="pr-panel">
          <div class="pr-kpi-row">
            <div
              v-for="item in dailyKpiCards"
              :key="item.key"
              class="pr-kpi"
              :class="`pr-kpi--${item.theme}`"
            >
              <div class="pr-kpi__head">
                <div class="pr-kpi__icon">
                  <el-icon><component :is="item.icon" /></el-icon>
                </div>
                <div class="pr-kpi__label">{{ item.label }}</div>
              </div>
              <div class="pr-kpi__value">{{ item.value }}</div>
            </div>
          </div>

          <p v-if="dailyReady && dailyEmpty" class="pr-empty-hint">
            {{ dailyDate }} 暂无入洗、消耗、销售等填报数据。请先在「原煤入洗」录入，或更换日期后点「查询」。
          </p>

          <div class="pr-stats-wrap">
            <div class="pr-section__title">生产概况</div>
            <div class="pr-desc">
              <el-descriptions :column="4" border>
                <el-descriptions-item
                  v-for="item in dailyStatItems"
                  :key="item.label"
                  :label="item.label"
                >
                  {{ item.value }}
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </div>

          <div class="pr-table-section">
            <div class="pr-section__title">班次统计</div>
            <TablePage
              class="pr-table-area page-card__table"
              :table-params="dailyTableParams"
              :row-number="false"
            />
          </div>
        </section>

        <!-- 月报 -->
        <section v-show="tab === 'm'" class="pr-panel">
          <p v-if="monthlyReady && monthlyEmpty" class="pr-empty-hint">
            {{ monthlyMonth }} 暂无入洗填报数据，请先在「原煤入洗」录入或更换月份后查询。
          </p>

          <div class="pr-kpi-row">
            <div
              v-for="item in monthlyKpiCards"
              :key="item.key"
              class="pr-kpi"
              :class="`pr-kpi--${item.theme}`"
            >
              <div class="pr-kpi__head">
                <div class="pr-kpi__icon">
                  <el-icon><component :is="item.icon" /></el-icon>
                </div>
                <div class="pr-kpi__label">{{ item.label }}</div>
              </div>
              <div class="pr-kpi__value">{{ item.value }}</div>
            </div>
          </div>

          <div class="pr-stats-wrap">
            <div class="pr-section__title">月度指标</div>
            <div class="pr-desc">
              <el-descriptions :column="4" border>
                <el-descriptions-item
                  v-for="item in monthlyStatItems"
                  :key="item.label"
                  :label="item.label"
                >
                  {{ item.value }}
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </div>

          <div class="pr-table-section">
            <div class="pr-section__title">每日明细</div>
            <TablePage
              class="pr-table-area page-card__table"
              :table-params="monthlyTableParams"
              :row-number="false"
            />
          </div>
        </section>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { DataAnalysis, DataLine, Odometer, PieChart, TrendCharts } from '@element-plus/icons-vue'
import { ref, computed, onMounted } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, ElTooltip ,ElDescriptions,ElDescriptionsItem} from 'element-plus'
import { reportDaily, reportMonthly, reportMeta } from '@/api/plantDashboards'
import { downloadCoalBlob } from '@/utils/coalExcel'

const SHIFT_NAMES = ['0点班', '8点班', '4点班']

const tab = ref('d')
const dailyDate = ref(dayjs().format('YYYY-MM-DD'))
const shift = ref('')
const monthlyMonth = ref(dayjs().format('YYYY-MM'))
const y = ref(dayjs().year())
const m = ref(dayjs().month() + 1)
const loading = ref(false)
const dailyData = ref(null)
const monthlyData = ref(null)
const dailyReady = ref(false)
const monthlyReady = ref(false)
const searchReady = ref(false)

const shiftOptions = [
  { label: '0点班', value: '0点班' },
  { label: '8点班', value: '8点班' },
  { label: '4点班', value: '4点班' }
]

const dailySearchList = computed(() => ({
  quck: [
    {
      type: 'date',
      label: '日期',
      key: 'reportDate',
      default: dailyDate.value,
      isclarable: false
    },
    {
      type: 'select',
      label: '班次',
      key: 'shift',
      placeholder: '全部',
      default: shift.value || undefined,
      isclarable: true,
      options: shiftOptions
    }
  ]
}))

const monthlySearchList = computed(() => ({
  quck: [
    {
      type: 'monthpick',
      label: '月份',
      key: 'reportMonth',
      default: monthlyMonth.value,
      isclarable: false
    }
  ]
}))

function onDailySearch(data) {
  if (data?.reportDate) dailyDate.value = data.reportDate
  shift.value = data?.shift ?? ''
  loadDaily()
}

function onMonthlySearch(data) {
  if (data?.reportMonth) {
    monthlyMonth.value = data.reportMonth
    onMonthChange(data.reportMonth)
  }
  loadMonthly()
}

function parseReportPayload(res) {
  if (!res || res.code !== 200) return null
  let d = res.data
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d)
    } catch {
      return null
    }
  }
  if (d && (d.production || d.summary || d.shiftBreakdown || d.basicInfo || d.latestWashDate)) return d
  return d && typeof d === 'object' ? d : null
}

function fmtNum(v, ready = true) {
  if (!ready) return '--'
  if (v === undefined || v === null || v === '') return '--'
  const n = Number(v)
  return Number.isFinite(n) ? n : '--'
}

function fmtPct(v, withUnit = true, ready = true) {
  if (!ready) return '--'
  if (v === undefined || v === null || v === '') return '--'
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return withUnit ? `${n}%` : String(n)
}

function fmtCompare(v) {
  if (v === undefined || v === null || v === '') return '--'
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return (n > 0 ? '+' : '') + n + '%'
}

function fmtDateShort(dateStr) {
  if (!dateStr) return '--'
  const d = dayjs(dateStr)
  return d.isValid() ? d.format('MM-DD') : dateStr
}

const dailyProd = computed(() => dailyData.value?.production || {})
const dailyConsume = computed(() => dailyData.value?.consumption || {})
const dailyQuality = computed(() => dailyData.value?.quality || {})
const dailySales = computed(() => dailyData.value?.sales || {})
const dailyOperation = computed(() => dailyData.value?.operation || {})
const dailyInventory = computed(() => dailyData.value?.inventory || {})

const dailyEmpty = computed(() => {
  if (!dailyReady.value || !dailyData.value) return false
  const p = dailyProd.value
  const hasProd =
    Number(p.screening) > 0 || Number(p.washing) > 0 || Number(p.cleanCoal) > 0
  const rows = dailyData.value?.shiftBreakdown
  const hasShift =
    Array.isArray(rows) &&
    rows.some((r) => Number(r?.screening) > 0 || Number(r?.washing) > 0)
  return !hasProd && !hasShift
})

const monthlyEmpty = computed(() => {
  if (!monthlyReady.value || !monthlyData.value) return false
  const s = monthlySummary.value
  return !(Number(s.totalScreening) > 0 || Number(s.totalWashing) > 0)
})

const dailyKpiCards = computed(() => [
  {
    key: 'screening',
    label: '筛选量(吨)',
    theme: 'blue',
    icon: DataLine,
    value: fmtNum(dailyProd.value.screening, dailyReady.value)
  },
  {
    key: 'washing',
    label: '入洗量(吨)',
    theme: 'cyan',
    icon: TrendCharts,
    value: fmtNum(dailyProd.value.washing, dailyReady.value)
  },
  {
    key: 'cleanCoal',
    label: '块精煤(吨)',
    theme: 'green',
    icon: DataAnalysis,
    value: fmtNum(dailyProd.value.cleanCoal, dailyReady.value)
  },
  {
    key: 'washRate',
    label: '入洗率',
    theme: 'gold',
    icon: PieChart,
    value: fmtPct(dailyProd.value.washRate, true, dailyReady.value)
  }
])

const dailyStatItems = computed(() => [
  { label: '吨煤电耗', value: `${fmtNum(dailyConsume.value.electricityPerTon, dailyReady.value)} kWh/t` },
  { label: '吨煤水耗', value: `${fmtNum(dailyConsume.value.waterPerTon, dailyReady.value)} m³/t` },
  { label: '吨煤介耗', value: `${fmtNum(dailyConsume.value.mediumPerTon, dailyReady.value)} kg/t` },
  { label: '质量合格率', value: fmtPct(dailyQuality.value.qualifiedRate, true, dailyReady.value) },
  { label: '火车销量', value: `${fmtNum(dailySales.value.trainTonnage, dailyReady.value)} 吨` },
  { label: '汽车销量', value: `${fmtNum(dailySales.value.truckTonnage, dailyReady.value)} 吨` },
  { label: '总误时', value: `${fmtNum(dailyOperation.value.totalDowntime, dailyReady.value)} 分钟` },
  { label: '白药库存', value: `${fmtNum(dailyInventory.value.whiteReagent, dailyReady.value)} 袋` }
])

function shiftMap() {
  const map = {}
  SHIFT_NAMES.forEach((name) => {
    map[name] = { screening: 0, washing: 0, cleanCoal: 0, yield: null, washRate: null }
  })
  const rows = dailyData.value?.shiftBreakdown
  if (Array.isArray(rows)) {
    rows.forEach((r) => {
      if (r?.shift) map[r.shift] = r
    })
  }
  return map
}

function cellNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? String(n) : '-'
}

function cellPct(v) {
  const n = Number(v)
  return Number.isFinite(n) ? `${n}%` : '-'
}

const dailyPivotRows = computed(() => {
  const map = shiftMap()
  const p = dailyProd.value
  const totalScreening = Number(p.screening) || 0
  const totalWashing = Number(p.washing) || 0
  const totalClean = Number(p.cleanCoal) || 0
  const totalYield = totalWashing > 0 ? ((totalClean / totalWashing) * 100).toFixed(1) : '-'
  const totalWashRate = totalScreening > 0 ? ((totalWashing / totalScreening) * 100).toFixed(1) : '-'

  const pick = (field, formatter = cellNum) => ({
    s0: formatter(map['0点班'][field]),
    s8: formatter(map['8点班'][field]),
    s4: formatter(map['4点班'][field])
  })

  return [
    { metric: '筛分量(t)', ...pick('screening'), total: cellNum(totalScreening) },
    { metric: '入洗量(t)', ...pick('washing'), total: cellNum(totalWashing) },
    { metric: '块精煤(t)', ...pick('cleanCoal'), total: cellNum(totalClean) },
    {
      metric: '产率(%)',
      ...pick('yield', cellPct),
      total: typeof totalYield === 'string' && totalYield !== '-' ? `${totalYield}%` : totalYield
    },
    {
      metric: '入洗率(%)',
      ...pick('washRate', cellPct),
      total: typeof totalWashRate === 'string' && totalWashRate !== '-' ? `${totalWashRate}%` : totalWashRate
    }
  ]
})

const dailyTableParams = computed(() => ({
  hidePagination: true,
  rows: dailyPivotRows.value,
  columns: [
    { name: '指标', key: 'metric', fixed: true, align: 'left' },
    { name: '0点班', key: 's0', align: 'center' },
    { name: '8点班', key: 's8', align: 'center' },
    { name: '4点班', key: 's4', align: 'center' },
    { name: '合计/平均', key: 'total', align: 'center', className: 'pr-total-cell' }
  ]
}))

const monthlySummary = computed(() => monthlyData.value?.summary || {})
const monthlyExtremes = computed(() => monthlyData.value?.extremes || {})
const monthlyComparison = computed(() => monthlyData.value?.comparison || {})

const monthlyKpiCards = computed(() => [
  {
    key: 'totalScreening',
    label: '累计筛选量(吨)',
    theme: 'blue',
    icon: DataLine,
    value: fmtNum(monthlySummary.value.totalScreening, monthlyReady.value)
  },
  {
    key: 'totalWashing',
    label: '累计入洗量(吨)',
    theme: 'cyan',
    icon: TrendCharts,
    value: fmtNum(monthlySummary.value.totalWashing, monthlyReady.value)
  },
  {
    key: 'avgWashRate',
    label: '平均入洗率',
    theme: 'gold',
    icon: PieChart,
    value: fmtPct(monthlySummary.value.avgWashRate)
  },
  {
    key: 'avgQualifiedRate',
    label: '平均合格率',
    theme: 'green',
    icon: Odometer,
    value: fmtPct(monthlySummary.value.avgQualifiedRate, true, monthlyReady.value)
  }
])

const monthlyExtremeMax = computed(() => {
  const e = monthlyExtremes.value
  if (!e.maxYield && e.maxYield !== 0) return '--'
  return `${fmtNum(e.maxYield)}% (${fmtDateShort(e.maxYieldDate)})`
})

const monthlyExtremeMin = computed(() => {
  const e = monthlyExtremes.value
  if (!e.minYield && e.minYield !== 0) return '--'
  return `${fmtNum(e.minYield)}% (${fmtDateShort(e.minYieldDate)})`
})

const monthlyStatItems = computed(() => [
  { label: '最高产率', value: monthlyExtremeMax.value },
  { label: '最低产率', value: monthlyExtremeMin.value },
  { label: '环比变化', value: fmtCompare(monthlyComparison.value.monthOverMonth) },
  { label: '同比变化', value: fmtCompare(monthlyComparison.value.yearOverYear) }
])

const monthlyTableRows = computed(() => {
  const rows = monthlyData.value?.dailyDetails
  if (!Array.isArray(rows)) return []
  return rows
    .filter((r) => Number(r.screening) > 0 || Number(r.washing) > 0)
    .map((r) => ({
      ...r,
      dateLabel: fmtDateShort(r.date)
    }))
})

const monthlyTableParams = computed(() => ({
  hidePagination: true,
  rows: monthlyTableRows.value,
  columns: [
    { name: '日期', key: 'dateLabel', fixed: true, align: 'center' },
    {
      name: '筛选量(t)',
      key: 'screening',
      align: 'right',
      formatter: (row) => fmtNum(row.screening)
    },
    {
      name: '入洗量(t)',
      key: 'washing',
      align: 'right',
      formatter: (row) => fmtNum(row.washing)
    },
    {
      name: '块精煤(t)',
      key: 'cleanCoal',
      align: 'right',
      formatter: (row) => fmtNum(row.cleanCoal)
    },
    {
      name: '产率(%)',
      key: 'yield',
      align: 'right',
      formatter: (row) => fmtPct(row.yield, false)
    },
    {
      name: '入洗率(%)',
      key: 'washRate',
      align: 'right',
      formatter: (row) => fmtPct(row.washRate, false)
    }
  ]
}))

function onMonthChange(val) {
  if (!val) return
  const d = dayjs(val, 'YYYY-MM')
  if (d.isValid()) {
    y.value = d.year()
    m.value = d.month() + 1
  }
}

function switchTab(name) {
  tab.value = name
  if (name === 'd' && !dailyData.value) loadDaily()
  if (name === 'm' && !monthlyData.value) loadMonthly()
}

async function loadDaily() {
  loading.value = true
  dailyReady.value = false
  try {
    const r = await reportDaily({ date: dailyDate.value, shift: shift.value || undefined })
    const payload = parseReportPayload(r)
    if (!payload) {
      ElMessage.error(r?.msg || '日报生成失败，请确认后端已启动并已重新编译')
      dailyData.value = null
      return
    }
    dailyData.value = payload
    dailyReady.value = true
  } catch (e) {
    dailyData.value = null
    ElMessage.error(e?.message || '日报请求失败')
  } finally {
    loading.value = false
  }
}

async function loadMonthly() {
  onMonthChange(monthlyMonth.value)
  loading.value = true
  monthlyReady.value = false
  try {
    const r = await reportMonthly({ year: y.value, month: m.value })
    const payload = parseReportPayload(r)
    if (!payload) {
      ElMessage.error(r?.msg || '月报生成失败')
      monthlyData.value = null
      return
    }
    monthlyData.value = payload
    monthlyReady.value = true
  } catch (e) {
    monthlyData.value = null
    ElMessage.error(e?.message || '月报请求失败')
  } finally {
    loading.value = false
  }
}

async function pickDefaultDate() {
  try {
    const r = await reportMeta()
    const meta = parseReportPayload(r)
    if (meta?.latestWashDate) {
      dailyDate.value = meta.latestWashDate
      monthlyMonth.value = dayjs(meta.latestWashDate).format('YYYY-MM')
      onMonthChange(monthlyMonth.value)
    }
  } catch {
    /* 元接口未部署时忽略 */
  }
}

async function exportDaily() {
  await downloadCoalBlob(
    '/api/report/export/excel',
    { type: 'daily', date: dailyDate.value, shift: shift.value || undefined },
    `日报_${dailyDate.value}.xlsx`
  )
}

async function exportMonthly() {
  await downloadCoalBlob(
    '/api/report/export/excel',
    { type: 'monthly', year: y.value, month: m.value },
    `月报_${y.value}_${m.value}.xlsx`
  )
}

onMounted(async () => {
  await pickDefaultDate()
  searchReady.value = true
  await loadDaily()
})
</script>

<style scoped lang="less">
.pr-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card--report {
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

.production-report {
  --pr-block-inset-x: calc(20 * 100vw / var(--design-w));

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  }
}

.pr-head,
.pr-toolbar {
  flex-shrink: 0;
}

.pr-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.pr-subtitle {
  margin: calc(4 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.pr-toolbar {
  /* 与 SearchBox 筛选栏控件、查询按钮同尺度 */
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
  min-width: 0;
}

.pr-tabs {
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

.pr-toolbar__actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: auto;
}

.pr-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(20 * 100vw / var(--design-w));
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

  &:hover:not(.pr-tab--active) {
    color: #606266;
  }
}

.pr-tab--active {
  background: #e8f4ff;
  color: #1890ff;
  font-weight: 500;

  &:first-child {
    border-radius: calc(3 * 100vw / var(--design-w)) 0 0 calc(3 * 100vw / var(--design-w));
  }

  &:last-child {
    border-radius: 0 calc(3 * 100vw / var(--design-w)) calc(3 * 100vw / var(--design-w)) 0;
  }

  &:only-child {
    border-radius: calc(3 * 100vw / var(--design-w));
  }
}

.pr-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.pr-kpi-row,
.pr-stats-wrap,
.pr-empty-hint {
  flex-shrink: 0;
}

.pr-table-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  width: 100%;

  .pr-section__title {
    flex-shrink: 0;
  }
}

.pr-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
  box-sizing: border-box;
  padding-left: var(--pr-block-inset-x);
  padding-right: var(--pr-block-inset-x);

  :deep(.v-tablepage) {
    max-width: 100%;
  }

  :deep(.v-tablepage__table) {
    width: 100%;
    max-width: 100%;
  }

  :deep(.pr-total-cell) {
    background: rgba(24, 144, 255, 0.08) !important;
    font-weight: 700;
    color: #096dd9;
  }
}

.pr-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
}

.pr-section__title {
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

.pr-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
}

.pr-export-btn.el-button {
  --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));

  box-sizing: border-box;
  min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
  font-size: max(13px, var(--app-control-btn-font-size)) !important;
  line-height: 1.4;
  border-radius: var(--app-filter-bar-radius);
  border-width: 1px;
}

.production-report .header__search {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
}

.pr-kpi-row {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(4, minmax(calc(140 * 100vw / var(--design-w)), calc(220 * 100vw / var(--design-w))));
  justify-content: start;
  gap: calc(10 * 100vw / var(--design-w));
  padding-left: var(--pr-block-inset-x);
  padding-right: var(--pr-block-inset-x);
}

.pr-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  max-width: calc(220 * 100vw / var(--design-w));
  min-height: calc(72 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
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

.pr-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .pr-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .pr-kpi__value {
    color: #096dd9;
  }
}

.pr-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .pr-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(0, 201, 208, 0.32);
  }

  .pr-kpi__value {
    color: #08979c;
  }
}

.pr-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .pr-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(82, 196, 26, 0.32);
  }

  .pr-kpi__value {
    color: #389e0d;
  }
}

.pr-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .pr-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .pr-kpi__value {
    color: #d48806;
  }
}

.pr-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.pr-kpi__icon {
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

.pr-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.35;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pr-kpi__value {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  max-width: 100%;
  font-size: max(16px, calc(18 * 100vw / var(--design-w)));
  font-weight: 700;
  line-height: 1.1;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pr-empty-hint {
  margin: 0;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff8eb;
  border: 1px solid #f0c36d;
  color: #a65f00;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
}

.pr-stats-wrap {
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  min-width: 0;
}

.pr-table-wrap {
  position: relative;
  box-sizing: border-box;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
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

.pr-table-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.pr-table-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.pr-table-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.pr-desc {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding-left: var(--pr-block-inset-x);
  padding-right: var(--pr-block-inset-x);

  :deep(.el-descriptions),
  :deep(.el-descriptions__body),
  :deep(.el-descriptions__table) {
    width: 100%;
    table-layout: fixed;
  }

  :deep(.el-descriptions__label) {
    width: auto;
    min-width: calc(88 * 100vw / var(--design-w));
    background-color: #f5f8fc !important;
    font-size: var(--app-filter-control-font-size);
    font-weight: var(--app-section-title-font-weight);
    color: var(--app-section-title-color);
  }

  :deep(.el-descriptions__content) {
    font-size: var(--app-filter-control-font-size);
    line-height: 1.4;
    color: #096dd9;
    font-weight: 600;
    white-space: pre-wrap;
    word-break: break-word;
  }
}

.pr-table-scroll {
  position: relative;
  z-index: 0;
  overflow-x: auto;
}

.pr-table {
  width: 100%;
  min-width: 520px;
  border-collapse: collapse;
  font-size: var(--app-filter-control-font-size);
}

.pr-table th,
.pr-table td {
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  text-align: center;
  border-bottom: 1px solid rgba(24, 144, 255, 0.12);
}

.pr-table th {
  background: #f0f7fc;
  color: #0a5c8e;
  font-weight: 600;
}

.pr-total-cell {
  background: rgba(24, 144, 255, 0.08);
  font-weight: 700;
  color: #096dd9;
}

.pr-empty {
  color: #909399;
  padding: calc(24 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

@media (max-width: 1200px) {
  .pr-kpi-row {
    grid-template-columns: repeat(2, minmax(calc(140 * 100vw / var(--design-w)), 1fr));
  }

  .pr-kpi {
    max-width: none;
  }
}

@media (max-width: 576px) {
  .pr-kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>
