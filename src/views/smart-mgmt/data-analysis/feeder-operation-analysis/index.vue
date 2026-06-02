<template>
  <div class="fd-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="feeder-operation-analysis feeder-operation-analysis--data">
        <h2 class="fd-title">给煤机运行</h2>
        <SearchBox class="header__search" @search="search" :searchList="SearchList" />
        <input
          ref="importFileRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="fd-hidden-input"
          @change="onImportFile"
        />
        <div class="fd-section">
          <div class="fd-section__head">
            <div class="fd-section__title">历史记录</div>
            <div class="fd-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="fd-icon-btn-trigger">
                  <el-button
                    plain
                    class="fd-icon-btn"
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
            class="fd-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <!-- 下：图表展示 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="feeder-operation-analysis feeder-operation-analysis--chart">
        <div class="fd-section__title">图表展示</div>
        <div class="fd-kpi-row">
          <div
            v-for="item in kpiCards"
            :key="item.field"
            class="fd-kpi"
            :class="`fd-kpi--${item.theme}`"
          >
            <div class="fd-kpi__head">
              <div class="fd-kpi__icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="fd-kpi__label">{{ item.label }}</div>
            </div>
            <div class="fd-kpi__value">{{ displayKpi(item.field) }}</div>
          </div>
        </div>
        <div class="fd-charts-wrap">
          <div class="fd-charts-wrap__accent fd-charts-wrap__accent--tl"></div>
          <div class="fd-charts-wrap__accent fd-charts-wrap__accent--br"></div>
          <div class="fd-charts-row">
            <div class="fd-chart-panel fd-chart-panel--bar">
              <div class="fd-chart-panel__title">各给煤机运行时长</div>
              <div ref="barRef" class="fd-chart fd-chart--bar"></div>
            </div>
            <div class="fd-chart-panel fd-chart-panel--pie">
              <div class="fd-chart-panel__title">班次运行占比</div>
              <div ref="pieRef" class="fd-chart fd-chart--pie"></div>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
  <ProductionEntryDialog ref="entryDialogRef" module-key="feeder" @saved="onEntrySaved" />
  <ProductionImportDialog ref="importDialogRef" module-key="feeder" @done="onImportDone" />
</template>

<script setup>
import {
  DataAnalysis,
  DataLine,
  Document,
  Download,
  Odometer,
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
  feederStatistics,
  feederDelete,
  feederDownloadTemplate
} from '@/api/feederOperation'
import { downloadCoalBlob } from '@/utils/coalExcel'
import { loadProductionListQuery, saveProductionListQuery } from '@/utils/productionListQueryMemory'
import { formatTimeHm } from '@/utils/productionTimeFormat'
import ProductionEntryDialog from '../components/ProductionEntryDialog.vue'
import ProductionImportDialog from '../components/ProductionImportDialog.vue'

const QUERY_STORAGE_KEY = 'feeder-operation-analysis'
const defaultQuery = {
  startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD'),
  shift: '',
  feederType: '',
  feederNo: ''
}

const shiftOptions = [
  { label: '0点班', value: '0点班' },
  { label: '8点班', value: '8点班' },
  { label: '4点班', value: '4点班' }
]

const feederTypeOptions = [
  { label: '原煤', value: '原煤' },
  { label: '末煤', value: '末煤' }
]

const route = useRoute()
const tablepage = ref(null)
const entryDialogRef = ref(null)
const importDialogRef = ref(null)

const savedQuery = loadProductionListQuery(QUERY_STORAGE_KEY, defaultQuery)
const q = reactive({
  startDate: savedQuery.startDate ?? defaultQuery.startDate,
  endDate: savedQuery.endDate ?? defaultQuery.endDate,
  shift: savedQuery.shift ?? defaultQuery.shift,
  feederType: savedQuery.feederType ?? defaultQuery.feederType,
  feederNo: savedQuery.feederNo ?? defaultQuery.feederNo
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
    },
    {
      type: 'select',
      placeholder: '全部',
      label: '类型',
      key: 'feederType',
      default: q.feederType || undefined,
      isclarable: true,
      options: feederTypeOptions
    },
    {
      type: 'input',
      placeholder: '请输入给煤机编号',
      label: '给煤机号',
      key: 'feederNo',
      default: q.feederNo || '',
      isclarable: true
    }
  ]
}

const initialPageNo = savedQuery.pageNo > 0 ? savedQuery.pageNo : 1
const initialPageSize = savedQuery.pageSize > 0 ? savedQuery.pageSize : 50

const tableParams = ref({
  url: '/api/feeder/records',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageList: [20, 50, 100],
  initialPageIndex: initialPageNo,
  initialPageSize,
  listQuery: {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    shift: q.shift || undefined,
    feederType: q.feederType || undefined,
    feederNo: q.feederNo || undefined
  },
  toolbarWidth: 168,
  toolbar: [
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDelete', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '日期', key: 'recordDate', width: '', fixed: true, labelClassName: 'fd-h-green' },
    { name: '班次', key: 'shift', width: '', fixed: true, labelClassName: 'fd-h-green' },
    { name: '类型', key: 'feederType', width: '', labelClassName: 'fd-h-green' },
    { name: '给煤机编号', key: 'feederNo', width: '', labelClassName: 'fd-h-green' },
    {
      name: '起始时间',
      key: 'startTime',
      width: '',
      labelClassName: 'fd-h-green',
      formatter: (row) => formatTimeHm(row.startTime)
    },
    {
      name: '结束时间',
      key: 'endTime',
      width: '',
      labelClassName: 'fd-h-green',
      formatter: (row) => formatTimeHm(row.endTime)
    },
    { name: '合计（分钟）', key: 'durationMinutes', width: '', align: 'right', labelClassName: 'fd-h-green' },
    { name: '记录员', key: 'operatorName', width: '', labelClassName: 'fd-h-green' }
  ]
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    shift: q.shift || undefined,
    feederType: q.feederType || undefined,
    feederNo: q.feederNo?.trim() || undefined
  }
}

function search(data) {
  const range = data?.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    q.startDate = range[0]
    q.endDate = range[1]
  }
  q.shift = data?.shift ?? ''
  q.feederType = data?.feederType ?? ''
  q.feederNo = data?.feederNo ?? ''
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
  await loadCharts()
}

const s = reactive({
  rowCount: null,
  totalMinutes: null,
  distinctFeederCount: null,
  avgMinutesPerFeeder: null
})

const kpiCards = [
  { field: 'rowCount', label: '记录条数', icon: DataLine, theme: 'blue' },
  { field: 'totalMinutes', label: '合计运行(分)', icon: TrendCharts, theme: 'cyan' },
  { field: 'distinctFeederCount', label: '给煤机台数', icon: DataAnalysis, theme: 'purple' },
  { field: 'avgMinutesPerFeeder', label: '均单台时长(分)', icon: Odometer, theme: 'gold' }
]

const barRef = ref(null)
const pieRef = ref(null)
const importFileRef = ref(null)
let chartBar
let chartPie

function fmt(v) {
  if (v == null || v === '') return '--'
  return Number(v).toFixed(2)
}

function displayKpi(field) {
  if (field === 'avgMinutesPerFeeder') return fmt(s.avgMinutesPerFeeder)
  return s[field] ?? '--'
}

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
    feederType: q.feederType,
    feederNo: q.feederNo,
    pageNo: unref(tp?.pageIndex) ?? initialPageNo,
    pageSize: unref(tp?.pageSize) ?? initialPageSize
  })
}

async function onImportDone(d) {
  const verified = d?.verified ?? 0
  if (!verified) return
  const range = applyImportDateRange(d)
  q.shift = ''
  q.feederType = ''
  q.feederNo = ''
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
    const res = await feederDelete(row.id)
    if (res?.code !== 200) {
      ElMessage.error(res?.msg || '删除失败')
      return
    }
    ElMessage.success('已删除')
    await reloadTable()
    persistListQuery()
    await loadCharts()
  }
}

async function onEntrySaved() {
  await nextTick()
  await tablepage.value?.getTableData?.()
  persistListQuery()
  await loadCharts()
}

function buildBarGradient() {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: 'rgba(24, 144, 255, 0.85)' },
    { offset: 1, color: 'rgba(24, 144, 255, 0.35)' }
  ])
}

const PIE_COLORS = ['#1890ff', '#00c9d0', '#52c41a', '#fa8c16', '#722ed1']

function buildBarOption(rank) {
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 10 }
  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(8, 32, 58, 0.9)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(24, 144, 255, 0.12)' } }
    },
    grid: { left: 48, right: 16, bottom: 72, top: 32 },
    xAxis: {
      type: 'category',
      data: rank.map((x) => `${x.feederNo}(${x.feederType})`),
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { ...axisLabelStyle, rotate: 35 }
    },
    yAxis: {
      type: 'value',
      name: '分钟',
      nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#5b7c9d', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
    },
    series: [
      {
        name: '运行时长',
        type: 'bar',
        barMaxWidth: 28,
        data: rank.map((x) => x.minutes),
        itemStyle: {
          color: buildBarGradient(),
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  }
}

function buildPieOption(pie) {
  const pieData = pie.filter((p) => p.minutes > 0)
  if (!pieData.length) {
    return {
      backgroundColor: 'transparent',
      title: {
        text: '无数据',
        left: 'center',
        top: 'center',
        textStyle: { color: '#909399', fontSize: 14 }
      },
      series: []
    }
  }
  return {
    backgroundColor: 'transparent',
    color: PIE_COLORS,
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(8, 32, 58, 0.9)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      formatter: '{b}: {c} 分 ({d}%)'
    },
    series: [
      {
        type: 'pie',
        radius: ['38%', '68%'],
        center: ['50%', '52%'],
        data: pieData.map((p) => ({ name: p.shift, value: p.minutes })),
        label: {
          color: '#3d5a73',
          fontSize: 11,
          formatter: '{b}\n{c}分'
        },
        labelLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
        emphasis: {
          itemStyle: {
            shadowBlur: 12,
            shadowColor: 'rgba(24, 144, 255, 0.35)'
          }
        }
      }
    ]
  }
}

function statsQuery() {
  return {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    shift: q.shift || undefined,
    feederType: q.feederType || undefined,
    feederNo: q.feederNo?.trim() || undefined
  }
}

async function loadCharts() {
  const r = await feederStatistics(statsQuery())
  if (r?.code !== 200) {
    ElMessage.error(r?.msg || '统计失败')
    return
  }
  const d = r?.data ?? {}
  Object.assign(s, d.summary ?? {})
  const rank = d.rankByFeeder ?? []
  const pie = d.pieByShift ?? []
  await nextTick()

  if (barRef.value) {
    if (!chartBar) chartBar = echarts.init(barRef.value)
    chartBar.setOption(buildBarOption(rank), true)
    chartBar.resize()
  }

  if (pieRef.value) {
    if (!chartPie) chartPie = echarts.init(pieRef.value)
    chartPie.setOption(buildPieOption(pie), true)
    chartPie.resize()
  }
}

async function doDownloadTemplate() {
  try {
    await feederDownloadTemplate()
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
      '/api/feeder/export',
      {
        startDate: q.startDate || undefined,
        endDate: q.endDate || undefined,
        shift: q.shift || undefined,
        feederType: q.feederType || undefined,
        feederNo: q.feederNo?.trim() || undefined
      },
      `给煤机运行记录_${tag}.xlsx`
    )
    ElMessage.success(`导出成功，共 ${total} 条`)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

const sectionActionButtons = [
  { key: 'add', tip: '新增填报', className: 'fd-icon-btn--add', icon: Plus, handler: openCreate },
  {
    key: 'template',
    tip: '下载模板',
    className: 'fd-icon-btn--template',
    icon: Document,
    handler: doDownloadTemplate
  },
  { key: 'import', tip: '导入', className: 'fd-icon-btn--import', icon: Upload, handler: pickImport },
  { key: 'export', tip: '导出', className: 'fd-icon-btn--export', icon: Download, handler: doExportExcel }
]

onMounted(async () => {
  await loadCharts()
  persistListQuery()
  const id = route.query.id
  if (id) entryDialogRef.value?.openEdit(String(id))
  window.addEventListener('resize', () => {
    chartBar?.resize()
    chartPie?.resize()
  })
})

onBeforeUnmount(() => {
  persistListQuery()
  chartBar?.dispose()
  chartPie?.dispose()
  chartBar = null
  chartPie = null
})
</script>

<style scoped lang="less">
.fd-page {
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

.feeder-operation-analysis {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.feeder-operation-analysis--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .fd-section,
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

.feeder-operation-analysis--chart {
  .fd-section__title {
    flex-shrink: 0;
  }

  .fd-kpi-row {
    flex-shrink: 0;
  }

  .fd-charts-wrap {
    flex: 1;
    min-height: 0;
  }
}

.fd-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.fd-section {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.fd-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.fd-section__title {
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

.fd-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.fd-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.fd-icon-btn {
  --fd-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --fd-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--fd-icon-btn-size) !important;
  height: var(--fd-icon-btn-size) !important;
  min-width: var(--fd-icon-btn-size) !important;
  padding: var(--fd-icon-btn-inset) !important;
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

.fd-icon-btn--add,
.fd-icon-btn--template {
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

.fd-icon-btn--import {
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

.fd-icon-btn--export {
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

.fd-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.fd-kpi-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(calc(150 * 100vw / var(--design-w)), calc(220 * 100vw / var(--design-w))));
  justify-content: start;
  gap: calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
  width: 100%;
  max-width: 100%;
}

.fd-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  max-width: calc(220 * 100vw / var(--design-w));
  min-height: calc(72 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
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

.fd-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .fd-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .fd-kpi__value {
    color: #096dd9;
  }
}

.fd-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .fd-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(0, 201, 208, 0.32);
  }

  .fd-kpi__value {
    color: #08979c;
  }
}

.fd-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .fd-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.32);
  }

  .fd-kpi__value {
    color: #531dab;
  }
}

.fd-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .fd-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .fd-kpi__value {
    color: #d48806;
  }
}

.fd-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.fd-kpi__icon {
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

.fd-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  font-weight: 400;
  line-height: 1.35;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fd-kpi__value {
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

@media (max-width: 1200px) {
  .fd-kpi-row {
    grid-template-columns: repeat(2, minmax(calc(140 * 100vw / var(--design-w)), 1fr));
  }

  .fd-kpi {
    max-width: none;
  }
}

@media (max-width: 576px) {
  .fd-kpi-row {
    grid-template-columns: 1fr;
  }
}

.fd-charts-wrap {
  position: relative;
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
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

.fd-charts-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.fd-charts-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.fd-charts-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.fd-charts-row {
  position: relative;
  z-index: 0;
  display: flex;
  gap: calc(12 * 100vw / var(--design-w));
  height: 100%;
  min-height: calc(200 * 100vh / var(--design-h));
}

.fd-chart-panel {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(6 * 100vh / var(--design-h));
}

.fd-chart-panel--bar {
  flex: 1.4;
}

.fd-chart-panel--pie {
  flex: 1;
}

.fd-chart-panel__title {
  flex-shrink: 0;
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 500;
  color: #3d5a73;
  text-align: center;
}

.fd-chart {
  flex: 1;
  min-height: 0;
  width: 100%;
}

@media (max-width: 992px) {
  .fd-charts-row {
    flex-direction: column;
  }

  .fd-chart-panel--bar,
  .fd-chart-panel--pie {
    flex: none;
    min-height: calc(220 * 100vh / var(--design-h));
  }
}

.fd-hidden-input {
  display: none;
}

.feeder-operation-analysis--data :deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

.feeder-operation-analysis--data :deep(.v-tablepage__tool-cell) {
  flex-wrap: nowrap;
  white-space: nowrap;
}

:deep(.fd-h-green) {
  background: #d4edda !important;
  color: #1b4332;
  font-weight: 600;
}
</style>
