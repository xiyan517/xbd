<template>
  <div class="bs-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="belt-scale-analysis belt-scale-analysis--data">
        <h2 class="bs-title">皮带秤</h2>
        <SearchBox class="header__search" @search="search" :searchList="SearchList" />
        <input
          ref="importFileRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="bs-hidden-input"
          @change="onImportFile"
        />
        <div class="bs-section">
          <div class="bs-section__head">
            <div class="bs-section__title">历史记录</div>
            <div class="bs-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="bs-icon-btn-trigger">
                  <el-button
                    plain
                    class="bs-icon-btn"
                    :class="btn.className"
                    :icon="btn.icon"
                    @click="btn.handler"
                  />
                </span>
              </el-tooltip>
            </div>
          </div>
          <TablePage
            ref="tablepage"
            class="bs-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <!-- 下：图表展示 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="belt-scale-analysis belt-scale-analysis--chart">
        <div class="bs-section__title">图表展示</div>
        <div class="bs-kpi-row">
          <div v-for="item in kpiCards" :key="item.field" class="bs-kpi">
            <div class="bs-kpi__head">
              <div class="bs-kpi__icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="bs-kpi__label">{{ item.label }}</div>
            </div>
            <div class="bs-kpi__value">{{ s[item.field] ?? '--' }}</div>
          </div>
        </div>
        <div class="bs-chart-wrap">
          <div class="bs-chart-wrap__accent bs-chart-wrap__accent--tl"></div>
          <div class="bs-chart-wrap__accent bs-chart-wrap__accent--br"></div>
          <div ref="chartRef" class="bs-chart"></div>
        </div>
      </div>
    </el-card>
  </div>
  <ProductionEntryDialog ref="entryDialogRef" module-key="belt" @saved="onEntrySaved" />
  <ProductionImportDialog ref="importDialogRef" module-key="belt" @done="onImportDone" />
</template>

<script setup>
import {
  Document,
  Download,
  Plus,
  TrendCharts,
  Upload
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, ElTooltip } from 'element-plus'
import * as echarts from 'echarts'
import dayjs from 'dayjs'
import { ref, reactive, onMounted, onBeforeUnmount, nextTick, unref } from 'vue'
import { useRoute } from 'vue-router'
import {
  beltScaleStatistics,
  beltScaleDelete,
  beltScaleDownloadTemplate
} from '@/api/beltScale'
import { downloadCoalBlob } from '@/utils/coalExcel'
import { loadProductionListQuery, saveProductionListQuery } from '@/utils/productionListQueryMemory'
import ProductionEntryDialog from '../components/ProductionEntryDialog.vue'
import ProductionImportDialog from '../components/ProductionImportDialog.vue'

const QUERY_STORAGE_KEY = 'belt-scale-analysis'
const defaultQuery = {
  startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD'),
  shift: ''
}

const scaleCols = [
  { key: 'scale2301', label: '2301皮带秤(t)' },
  { key: 'scale2401', label: '2401皮带秤(t)' },
  { key: 'scale3702', label: '3702皮带秤(t)' },
  { key: 'scale8302', label: '8302/3901皮带秤(t)' },
  { key: 'scale920', label: '920皮带秤(t)' },
  { key: 'scale921', label: '921皮带秤(t)' },
  { key: 'scale926', label: '926皮带秤(t)' },
  { key: 'scale922', label: '922皮带秤(t)' },
  { key: 'scale8301', label: '8301皮带秤(t)' },
  { key: 'scale8303', label: '8303皮带秤(t)' },
  { key: 'scale8363', label: '8363皮带秤(t)' },
  { key: 'scale8364', label: '8364皮带秤(t)' }
]

const DEFAULT_SCALE_CODES = ['2301', '2401', '3702', '8302', '920', '921', '926', '922', '8301', '8303']

const shiftOptions = [
  { label: '0点班', value: '0点班' },
  { label: '8点班', value: '8点班' },
  { label: '4点班', value: '4点班' }
]

const route = useRoute()
const tablepage = ref(null)
const entryDialogRef = ref(null)
const importDialogRef = ref(null)

const savedQuery = loadProductionListQuery(QUERY_STORAGE_KEY, defaultQuery)
const q = reactive({
  startDate: savedQuery.startDate ?? defaultQuery.startDate,
  endDate: savedQuery.endDate ?? defaultQuery.endDate,
  shift: savedQuery.shift ?? defaultQuery.shift
})

const SearchList = {
  quck: [
    {
      type: 'timepick',
      placeholder: '请选择日期',
      label: '日期选择',
      key: 'dateRange',
      default: [q.startDate, q.endDate],
      isclarable: false
    },
    {
      type: 'select',
      placeholder: '全部',
      label: '班次',
      key: 'shift',
      default: q.shift || undefined,
      isclarable: true,
      options: shiftOptions
    }
  ]
}

const initialPageNo = savedQuery.pageNo > 0 ? savedQuery.pageNo : 1
const initialPageSize = savedQuery.pageSize > 0 ? savedQuery.pageSize : 50

const tableParams = ref({
  url: '/api/belt/records',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageList: [20, 50, 100],
  initialPageIndex: initialPageNo,
  initialPageSize,
  listQuery: {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    shift: q.shift || undefined
  },
  toolbarWidth: 168,
  toolbar: [
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDelete', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '日期', key: 'recordDate', width: '', fixed: true, labelClassName: 'bs-h-green' },
    { name: '班次', key: 'shift', width: '', fixed: true, labelClassName: 'bs-h-green' },
    ...scaleCols.map((c) => ({
      name: c.label,
      key: c.key,
      width: '',
      align: 'right',
      labelClassName: 'bs-h-green'
    }))
  ]
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    shift: q.shift || undefined
  }
}

function search(data) {
  const range = data?.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    q.startDate = range[0]
    q.endDate = range[1]
  }
  q.shift = data?.shift ?? ''
  syncTableListQuery()
  reloadTableAndChart()
}

function reloadTable() {
  return nextTick(() => tablepage.value?.reloadTable())
}

async function reloadTableAndChart() {
  syncTableListQuery()
  await reloadTable()
  persistListQuery()
  await loadChart()
}

const s = reactive({
  rowCount: null,
  periodTotal: null
})

const kpiCards = [
  { field: 'periodTotal', label: '区间合计(t)', icon: TrendCharts }
]

const chartRef = ref(null)
const importFileRef = ref(null)
let chart

function pickImport() {
  importFileRef.value?.click()
}

function applyImportDateRange(d) {
  if (d?.dateMin && d?.dateMax) {
    q.startDate = d.dateMin
    q.endDate = d.dateMax
    return `${d.dateMin} ~ ${d.dateMax}`
  }
  return null
}

function persistListQuery() {
  const tp = tablepage.value
  saveProductionListQuery(QUERY_STORAGE_KEY, {
    startDate: q.startDate,
    endDate: q.endDate,
    shift: q.shift,
    pageNo: unref(tp?.pageIndex) ?? initialPageNo,
    pageSize: unref(tp?.pageSize) ?? initialPageSize
  })
}

async function onImportDone(d) {
  const verified = d?.verified ?? 0
  if (!verified) return
  const range = applyImportDateRange(d)
  q.shift = ''
  persistListQuery()
  await reloadTableAndChart()
  if (range) {
    ElMessage.success(`已导入 ${verified} 条；列表筛选已设为 ${range}（刷新页面仍会保留）`)
  }
}

async function onImportFile(ev) {
  const f = ev.target.files?.[0]
  ev.target.value = ''
  if (!f) return
  importDialogRef.value?.open(f)
}

function openCreate() {
  entryDialogRef.value?.openCreate()
}

const handleButtonEvent = (row, methods) => {
  if (tableMethods[methods] && typeof tableMethods[methods] === 'function') {
    tableMethods[methods](row)
  }
}

const tableMethods = {
  handleEdit(row) {
    entryDialogRef.value?.openEdit(row.id)
  },
  async handleDelete(row) {
    await ElMessageBox.confirm('确定删除该记录？', '提示', { type: 'warning' })
    const res = await beltScaleDelete(row.id)
    if (res?.code !== 200) {
      ElMessage.error(res?.msg || '删除失败')
      return
    }
    ElMessage.success('已删除')
    await reloadTable()
    persistListQuery()
    await loadChart()
  }
}

async function onEntrySaved() {
  await nextTick()
  await tablepage.value?.getTableData?.()
  persistListQuery()
  await loadChart()
}

const CHART_COLORS = [
  '#1890ff',
  '#00c9d0',
  '#52c41a',
  '#fa8c16',
  '#13c2c2',
  '#eb2f96',
  '#722ed1',
  '#2f54eb',
  '#fa541c',
  '#a0d911',
  '#597ef7',
  '#36cfc9'
]

function buildChartOption(dates, codes, trend) {
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }
  const legendNames = codes.map((code) => `${code}皮带秤`)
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
        type: 'cross',
        crossStyle: { color: 'rgba(24, 144, 255, 0.55)' },
        lineStyle: { color: 'rgba(24, 144, 255, 0.35)', type: 'dashed' }
      }
    },
    legend: {
      type: 'scroll',
      data: legendNames,
      top: 6,
      left: 'center',
      width: '88%',
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 12,
      icon: 'roundRect',
      textStyle: { color: '#3d5a73', fontSize: 11 }
    },
    grid: { left: 56, right: 32, bottom: 72, top: 56 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { ...axisLabelStyle, rotate: 28 }
    },
    yAxis: {
      type: 'value',
      name: '吨',
      nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: axisLabelStyle,
      splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
    },
    series: codes.map((code, idx) => ({
      name: `${code}皮带秤`,
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: false,
      data: (trend[code] ?? []).map((x) => x.value ?? null),
      lineStyle: {
        width: 2,
        shadowColor: `rgba(24, 144, 255, 0.25)`,
        shadowBlur: 6
      },
      itemStyle: {
        color: CHART_COLORS[idx % CHART_COLORS.length],
        borderColor: '#fff',
        borderWidth: 1
      },
      emphasis: { focus: 'series', showSymbol: true }
    }))
  }
}

async function loadChart() {
  const r = await beltScaleStatistics({
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    shift: q.shift || undefined
  })
  if (r?.code !== 200) {
    ElMessage.error(r?.msg || '统计失败')
    return
  }
  const d = r?.data ?? {}
  const sum = d.summary ?? {}
  s.rowCount = sum.rowCount
  const pt = d.periodTotals ?? {}
  let total = 0
  scaleCols.forEach((c) => {
    total += Number(pt[c.key] ?? 0)
  })
  s.periodTotal = sum.rowCount ? total.toFixed(2) : '--'

  const trend = d.trendByScale ?? {}
  const codes = Object.keys(trend).length
    ? Object.keys(trend).sort()
    : DEFAULT_SCALE_CODES
  let dates = []
  if (codes.length && trend[codes[0]]?.length) {
    dates = trend[codes[0]].map((x) => x.date)
  }

  await nextTick()
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildChartOption(dates, codes, trend), true)
  chart.resize()
}

async function doDownloadTemplate() {
  try {
    await beltScaleDownloadTemplate()
    ElMessage.success('模板已下载')
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

async function doExportExcel() {
  const total = unref(tablepage.value?.total) ?? 0
  if (total === 0) {
    ElMessage.warning('当前筛选无数据可导出')
    return
  }
  try {
    const tag =
      q.startDate && q.endDate ? `${q.startDate}_${q.endDate}` : dayjs().format('YYYYMMDD')
    await downloadCoalBlob(
      '/api/belt/export',
      {
        startDate: q.startDate || undefined,
        endDate: q.endDate || undefined,
        shift: q.shift || undefined
      },
      `皮带秤_${tag}.xlsx`
    )
    ElMessage.success(`导出成功，共 ${total} 条`)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

const sectionActionButtons = [
  { key: 'add', tip: '新增填报', className: 'bs-icon-btn--add', icon: Plus, handler: openCreate },
  {
    key: 'template',
    tip: '下载模板',
    className: 'bs-icon-btn--template',
    icon: Document,
    handler: doDownloadTemplate
  },
  { key: 'import', tip: '导入', className: 'bs-icon-btn--import', icon: Upload, handler: pickImport },
  { key: 'export', tip: '导出', className: 'bs-icon-btn--export', icon: Download, handler: doExportExcel }
]

onMounted(async () => {
  await loadChart()
  persistListQuery()
  const id = route.query.id
  if (id) entryDialogRef.value?.openEdit(String(id))
  window.addEventListener('resize', () => chart?.resize())
})

onBeforeUnmount(() => {
  persistListQuery()
  chart?.dispose()
  chart = null
})
</script>

<style scoped lang="less">
.bs-page {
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
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.page-card--data {
  flex: 1.15;
}

.page-card--chart {
  flex: 0.85;
}

.belt-scale-analysis {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.belt-scale-analysis--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .bs-section,
  .page-card__table,
  :deep(.v-tablepage) {
    width: 100%;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
  }

  :deep(.el-table__header-wrapper table),
  :deep(.el-table__body-wrapper table) {
    width: 100% !important;
  }
}

.belt-scale-analysis--chart {
  .bs-section__title {
    flex-shrink: 0;
  }

  .bs-kpi-row {
    flex-shrink: 0;
  }

  .bs-chart-wrap {
    flex: 1;
    min-height: 0;
  }
}

.bs-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.bs-section {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.bs-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.bs-section__title {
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

.bs-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.bs-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.bs-icon-btn {
  --bs-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --bs-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--bs-icon-btn-size) !important;
  height: var(--bs-icon-btn-size) !important;
  min-width: var(--bs-icon-btn-size) !important;
  padding: var(--bs-icon-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  border-width: 1px;
  border-style: solid;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.bs-icon-btn--add,
.bs-icon-btn--template {
  background: #f0f7fc;
  border-color: #9ecae8;
  color: #0a5c8e;

  &:hover,
  &:focus {
    background: #e3f2fb;
    border-color: #6eb5e0;
    color: #085a82;
  }
}

.bs-icon-btn--import {
  background: #fff8eb;
  border-color: #f0c36d;
  color: #c77c00;

  &:hover,
  &:focus {
    background: #fff1d6;
    border-color: #e6a82a;
    color: #a65f00;
  }
}

.bs-icon-btn--export {
  background: #edf9f0;
  border-color: #8fd4a0;
  color: #2e7d32;

  &:hover,
  &:focus {
    background: #dff5e6;
    border-color: #5cb86e;
    color: #1b5e20;
  }
}

.bs-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.bs-kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(200 * 100vw / var(--design-w)), 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.bs-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(72 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);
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
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.2) 0%, transparent 72%);
    pointer-events: none;
  }
}

.bs-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.bs-kpi__icon {
  flex-shrink: 0;
  width: calc(30 * 100vw / var(--design-w));
  height: calc(30 * 100vw / var(--design-w));
  min-width: 24px;
  min-height: 24px;
  border-radius: 50%;
  background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
  box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(24, 144, 255, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;

  .el-icon {
    font-size: calc(16 * 100vw / var(--design-w));
  }
}

.bs-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 400;
  line-height: 1.4;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bs-kpi__value {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  max-width: 100%;
  font-size: calc(22 * 100vw / var(--design-w));
  font-weight: 700;
  line-height: 1.1;
  color: #000;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bs-chart-wrap {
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

.bs-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.bs-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.bs-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.bs-chart {
  position: relative;
  z-index: 0;
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}

.bs-hidden-input {
  display: none;
}

.belt-scale-analysis--data :deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

.belt-scale-analysis--data :deep(.v-tablepage__tool-cell) {
  flex-wrap: nowrap;
  white-space: nowrap;
}

:deep(.bs-h-green) {
  background: #d4edda !important;
  color: #1b4332;
  font-weight: 600;
}
</style>
