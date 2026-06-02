<template>
  <div class="dt-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="downtime-analysis downtime-analysis--data">
        <h2 class="dt-title">误时管理</h2>
        <SearchBox class="header__search" @search="search" :searchList="SearchList" />
        <input
          ref="importFileRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="dt-hidden-input"
          @change="onImportFile"
        />
        <div class="dt-section">
          <div class="dt-section__head">
            <div class="dt-section__title">历史记录</div>
            <div class="dt-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="dt-icon-btn-trigger">
                  <el-button
                    plain
                    class="dt-icon-btn"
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
            class="dt-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <!-- 下：统计与图表 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="downtime-analysis downtime-analysis--chart">
        <div class="dt-section__title">图表展示</div>
        <div class="dt-summary-row">
          <div class="dt-summary-row__kpi">
            <div class="dt-kpi-row">
              <div
                v-for="item in kpiCards"
                :key="item.field"
                class="dt-kpi"
                :class="`dt-kpi--${item.theme}`"
              >
                <div class="dt-kpi__head">
                  <div class="dt-kpi__icon">
                    <el-icon><component :is="item.icon" /></el-icon>
                  </div>
                  <div class="dt-kpi__label">{{ item.label }}</div>
                </div>
                <div class="dt-kpi__value">{{ sum[item.field] ?? '—' }}</div>
              </div>
            </div>
          </div>
          <div class="dt-summary-row__workshop dt-workshop-block">
            <div class="dt-subsection__title">各车间统计</div>
            <el-table :data="fullByWorkshop" border stripe size="small" class="dt-workshop-table">
              <el-table-column prop="workshop" label="车间" width="" />
              <el-table-column prop="totalDowntime" label="误时合计(分钟)" width="" align="right" />
              <el-table-column prop="count" label="次数" width="" align="right" />
            </el-table>
          </div>
        </div>

        <div class="dt-charts-wrap">
          <div class="dt-charts-wrap__accent dt-charts-wrap__accent--tl"></div>
          <div class="dt-charts-wrap__accent dt-charts-wrap__accent--br"></div>
          <div class="dt-charts-grid">
            <div class="dt-chart-panel">
              <div class="dt-chart-panel__title">各车间误时占比</div>
              <div ref="pieRef" class="dt-chart dt-chart--pie"></div>
            </div>
            <div class="dt-chart-panel">
              <div class="dt-chart-panel__title">误时原因分类 Top5（累计分钟）</div>
              <div ref="barRef" class="dt-chart dt-chart--bar"></div>
            </div>
            <div class="dt-chart-panel dt-chart-panel--full">
              <div class="dt-chart-panel__title">误时趋势</div>
              <div ref="lineRef" class="dt-chart dt-chart--line"></div>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
  <ProductionEntryDialog ref="entryDialogRef" module-key="downtime" @saved="onEntrySaved" />
  <ProductionImportDialog ref="importDialogRef" module-key="downtime" @done="onImportDone" />
</template>

<script setup>
import {
  Calendar,
  DataAnalysis,
  DataLine,
  Document,
  Download,
  Odometer,
  Plus,
  Timer,
  TrendCharts,
  Upload
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, ElTooltip } from 'element-plus'
import * as echarts from 'echarts'
import dayjs from 'dayjs'
import { ref, reactive, onMounted, onBeforeUnmount, nextTick, unref } from 'vue'
import { useRoute } from 'vue-router'
import { downtimeStatistics, downtimeDelete, downtimeDownloadTemplate } from '@/api/downtime'
import { downloadCoalBlob } from '@/utils/coalExcel'
import { loadProductionListQuery, saveProductionListQuery } from '@/utils/productionListQueryMemory'
import ProductionEntryDialog from '../components/ProductionEntryDialog.vue'
import ProductionImportDialog from '../components/ProductionImportDialog.vue'

const QUERY_STORAGE_KEY = 'downtime-analysis'
const defaultQuery = {
  startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD')
}

const WORKSHOP_COLOR_MAP = {
  快装: '#1890ff',
  筛分: '#00c9d0',
  主洗: '#722ed1',
  电工: '#fa8c16'
}
const PIE_FALLBACK = ['#13c2c2', '#52c41a', '#eb2f96', '#2f54eb']
const LINE_COLOR = '#1890ff'

const route = useRoute()
const tablepage = ref(null)
const entryDialogRef = ref(null)
const importDialogRef = ref(null)
const importFileRef = ref(null)

const savedQuery = loadProductionListQuery(QUERY_STORAGE_KEY, defaultQuery)
const q = reactive({
  startDate: savedQuery.startDate ?? defaultQuery.startDate,
  endDate: savedQuery.endDate ?? defaultQuery.endDate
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
    }
  ]
}

const initialPageNo = savedQuery.pageNo > 0 ? savedQuery.pageNo : 1
const initialPageSize = savedQuery.pageSize > 0 ? savedQuery.pageSize : 50

const tableParams = ref({
  url: '/api/downtime/records',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageList: [20, 50, 100],
  initialPageIndex: initialPageNo,
  initialPageSize,
  listQuery: {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined
  },
  toolbarWidth: 168,
  toolbar: [
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDelete', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '日期', key: 'recordDate', width: '', fixed: true },
    { name: '车间', key: 'workshop', width: '', fixed: true },
    { name: '开始时间', key: 'startTime', width: '' },
    { name: '结束时间', key: 'endTime', width: '' },
    { name: '时长(分)', key: 'durationMinutes', width: '', align: 'right' },
    { name: '运行问题', key: 'faultReason', width: '' },
    { name: '分类', key: 'causeCategory', width: '' },
    {
      name: '急停',
      key: 'isEmergencyStop',
      width: '',
      align: 'center',
      formatter: (row) => (row.isEmergencyStop ? '是' : '否')
    }
  ]
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined
  }
}

function search(data) {
  const range = data?.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    q.startDate = range[0]
    q.endDate = range[1]
  }
  syncTableListQuery()
  reloadTableAndCharts()
}

function reloadTable() {
  return nextTick(() => tablepage.value?.reloadTable())
}

async function reloadTableAndCharts() {
  syncTableListQuery()
  await reloadTable()
  persistListQuery()
  await loadCharts()
}

const sum = reactive({
  totalDowntime: null,
  totalIncidents: null,
  avgDowntime: null,
  maxDowntime: null
})

const kpiCards = [
  { field: 'totalDowntime', label: '总误时(分钟)', icon: Timer, theme: 'orange' },
  { field: 'totalIncidents', label: '总次数', icon: DataLine, theme: 'blue' },
  { field: 'avgDowntime', label: '平均每次', icon: TrendCharts, theme: 'cyan' },
  { field: 'maxDowntime', label: '最大单次', icon: Odometer, theme: 'gold' }
]

const fullByWorkshop = ref([])

const pieRef = ref(null)
const barRef = ref(null)
const lineRef = ref(null)
let chartPie
let chartBar
let chartLine

function statsQuery() {
  return {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined
  }
}

function mapPieColors(data) {
  return data.map((item, i) => ({
    name: item.name,
    value: item.value,
    itemStyle: {
      color: WORKSHOP_COLOR_MAP[item.name] ?? PIE_FALLBACK[i % PIE_FALLBACK.length]
    }
  }))
}

function buildBarGradient(index) {
  const rgb = [
    [24, 144, 255],
    [0, 201, 208],
    [82, 196, 26],
    [250, 140, 22],
    [114, 46, 209]
  ][index % 5]
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.9)` },
    { offset: 1, color: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.35)` }
  ])
}

function buildAreaGradient(colorRgb) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${colorRgb}, 0.32)` },
    { offset: 1, color: `rgba(${colorRgb}, 0.02)` }
  ])
}

function buildPieOption(pieData) {
  const hasData = pieData.length > 0
  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(8, 32, 58, 0.9)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      formatter: '{b}: {c}分 ({d}%)'
    },
    legend: {
      type: 'scroll',
      bottom: 4,
      left: 'center',
      width: '90%',
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: '#3d5a73', fontSize: 11 }
    },
    series: [
      {
        type: 'pie',
        radius: ['36%', '64%'],
        center: ['50%', '46%'],
        data: hasData
          ? mapPieColors(pieData)
          : [{ name: '无数据', value: 1, itemStyle: { color: '#d9d9d9' } }],
        label: { color: '#3d5a73', fontSize: 11, formatter: '{b}\n{c}分' },
        labelLine: { lineStyle: { color: 'rgba(90, 120, 150, 0.45)' } },
        emphasis: {
          itemStyle: { shadowBlur: 12, shadowColor: 'rgba(24, 144, 255, 0.35)' }
        }
      }
    ]
  }
}

function buildBarOption(causes) {
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 10 }
  const labels = causes.map((x) => String(x.cause ?? ''))
  const values = causes.map((x) => x.totalDowntime)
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
    grid: { left: 48, right: 16, bottom: 80, top: 28 },
    xAxis: {
      type: 'category',
      data: labels.length ? labels : ['无数据'],
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { ...axisLabelStyle, rotate: 22 }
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
        type: 'bar',
        barMaxWidth: 32,
        data: values.length ? values : [0],
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: (p) => buildBarGradient(p.dataIndex)
        }
      }
    ]
  }
}

function buildLineOption(trend) {
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }
  const labels = trend.map((x) => x.date)
  const values = trend.map((x) => x.downtime)
  return {
    backgroundColor: 'transparent',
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
    grid: { left: 52, right: 24, bottom: 52, top: 36 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: labels,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { ...axisLabelStyle, rotate: 28 }
    },
    yAxis: {
      type: 'value',
      name: '分钟',
      nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: axisLabelStyle,
      splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
    },
    series: [
      {
        name: '误时',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        data: values,
        lineStyle: {
          width: 2.5,
          color: LINE_COLOR,
          shadowColor: 'rgba(24, 144, 255, 0.45)',
          shadowBlur: 10
        },
        itemStyle: { color: LINE_COLOR, borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('24, 144, 255') },
        emphasis: { focus: 'series', showSymbol: true }
      }
    ]
  }
}

async function loadCharts() {
  const r = await downtimeStatistics(statsQuery())
  if (r?.code !== 200) {
    ElMessage.error(r?.msg || '统计失败')
    return
  }
  const d = r?.data ?? {}
  const s = d.summary ?? {}
  sum.totalDowntime = s.totalDowntime
  sum.totalIncidents = s.totalIncidents
  sum.avgDowntime = s.avgDowntime
  sum.maxDowntime = s.maxDowntime
  fullByWorkshop.value = d.byWorkshop ?? []

  const pieData = (d.byWorkshop ?? []).map((x) => ({
    name: x.workshop,
    value: x.totalDowntime
  }))
  const topCause = (d.byCause ?? []).slice(0, 5)
  const trend = d.trend ?? []

  await nextTick()

  if (pieRef.value) {
    if (!chartPie) chartPie = echarts.init(pieRef.value)
    chartPie.setOption(buildPieOption(pieData), true)
    chartPie.resize()
  }
  if (barRef.value) {
    if (!chartBar) chartBar = echarts.init(barRef.value)
    chartBar.setOption(buildBarOption(topCause), true)
    chartBar.resize()
  }
  if (lineRef.value) {
    if (!chartLine) chartLine = echarts.init(lineRef.value)
    chartLine.setOption(buildLineOption(trend), true)
    chartLine.resize()
  }
}

function pickImport() {
  importFileRef.value?.click()
}

function persistListQuery() {
  const tp = tablepage.value
  saveProductionListQuery(QUERY_STORAGE_KEY, {
    startDate: q.startDate,
    endDate: q.endDate,
    pageNo: unref(tp?.pageIndex) ?? initialPageNo,
    pageSize: unref(tp?.pageSize) ?? initialPageSize
  })
}

function applyImportDateRange(d) {
  if (d?.dateMin && d?.dateMax) {
    q.startDate = d.dateMin
    q.endDate = d.dateMax
    return `${d.dateMin} ~ ${d.dateMax}`
  }
  return null
}

async function onImportDone(d) {
  const verified = d?.verified ?? 0
  if (!verified) return
  const range = applyImportDateRange(d)
  persistListQuery()
  await reloadTableAndCharts()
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
    await ElMessageBox.confirm('确定删除该误时记录？', '提示', { type: 'warning' })
    const res = await downtimeDelete(row.id)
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

async function doDownloadTemplate() {
  try {
    await downtimeDownloadTemplate()
    ElMessage.success('模板已下载')
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

async function doExport() {
  const total = unref(tablepage.value?.total) ?? 0
  if (!total) {
    ElMessage.warning('当前筛选无数据可导出')
    return
  }
  try {
    const tag =
      q.startDate && q.endDate ? `${q.startDate}_${q.endDate}` : dayjs().format('YYYYMMDD')
    await downloadCoalBlob(
      '/api/downtime/export',
      statsQuery(),
      `误时记录_${tag}.xlsx`
    )
    ElMessage.success(`导出成功，共 ${total} 条`)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

async function doExportReport(type) {
  try {
    const tag =
      q.startDate && q.endDate ? `${q.startDate}_${q.endDate}` : dayjs().format('YYYYMMDD')
    await downloadCoalBlob(
      '/api/downtime/export-report',
      { type, ...statsQuery() },
      `误时分析_${type === 'daily' ? '日报' : '月报'}_${tag}.xlsx`
    )
    ElMessage.success(type === 'daily' ? '日报表已导出' : '月报表已导出')
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

const sectionActionButtons = [
  { key: 'add', tip: '新增填报', className: 'dt-icon-btn--add', icon: Plus, handler: openCreate },
  {
    key: 'template',
    tip: '下载模板',
    className: 'dt-icon-btn--template',
    icon: Document,
    handler: doDownloadTemplate
  },
  { key: 'import', tip: '导入', className: 'dt-icon-btn--import', icon: Upload, handler: pickImport },
  { key: 'export', tip: '导出记录', className: 'dt-icon-btn--export', icon: Download, handler: doExport },
  {
    key: 'daily',
    tip: '导出日报表',
    className: 'dt-icon-btn--report',
    icon: Calendar,
    handler: () => doExportReport('daily')
  },
  {
    key: 'monthly',
    tip: '导出月报表',
    className: 'dt-icon-btn--report',
    icon: DataAnalysis,
    handler: () => doExportReport('monthly')
  }
]

function onResize() {
  chartPie?.resize()
  chartBar?.resize()
  chartLine?.resize()
}

onMounted(async () => {
  await loadCharts()
  persistListQuery()
  const id = route.query.id
  if (id) entryDialogRef.value?.openEdit(String(id))
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  persistListQuery()
  window.removeEventListener('resize', onResize)
  chartPie?.dispose()
  chartBar?.dispose()
  chartLine?.dispose()
  chartPie = null
  chartBar = null
  chartLine = null
})
</script>

<style scoped lang="less">
.dt-page {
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
  flex: 1.1;
}

.page-card--chart {
  flex: 1.2;
}

.downtime-analysis {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.downtime-analysis--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .dt-section,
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

.downtime-analysis--chart {
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));

  .dt-section__title,
  .dt-summary-row {
    flex-shrink: 0;
  }
}

.dt-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.dt-section {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.dt-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  flex-wrap: wrap;
}

.dt-section__title,
.dt-subsection__title {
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

.dt-section__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.dt-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.dt-icon-btn {
  --dt-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --dt-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--dt-icon-btn-size) !important;
  height: var(--dt-icon-btn-size) !important;
  min-width: var(--dt-icon-btn-size) !important;
  padding: var(--dt-icon-btn-inset) !important;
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

.dt-icon-btn--add,
.dt-icon-btn--template {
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

.dt-icon-btn--import {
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

.dt-icon-btn--export {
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

.dt-icon-btn--report {
  background: #f3f0ff;
  border-color: #b39ddb;
  color: #5e35b1;

  &:hover,
  &:focus {
    background: #ede7f6;
    border-color: #9575cd;
    color: #4527a0;
  }
}

.dt-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.dt-summary-row {
  display: flex;
  align-items: stretch;
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
  min-height: calc(160 * 100vh / var(--design-h));
}

.dt-summary-row__kpi {
  flex: 1;
  min-width: 0;
}

.dt-summary-row__workshop {
  flex: 2.5;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.dt-kpi-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: calc(8 * 100vw / var(--design-w));
  height: 100%;
  align-content: start;
}

.dt-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(68 * 100vh / var(--design-h));
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(4 * 100vh / var(--design-h));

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

.dt-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .dt-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .dt-kpi__value {
    color: #096dd9;
  }
}

.dt-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .dt-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(0, 201, 208, 0.32);
  }

  .dt-kpi__value {
    color: #08979c;
  }
}

.dt-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .dt-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .dt-kpi__value {
    color: #d48806;
  }
}

.dt-kpi--orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fffcf5 52%, #fff1d6 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 140, 22, 0.2) 0%, transparent 72%);
  }

  .dt-kpi__icon {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(250, 140, 22, 0.35);
  }

  .dt-kpi__value {
    color: #d46b08;
  }
}

.dt-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.dt-kpi__icon {
  flex-shrink: 0;
  width: calc(26 * 100vw / var(--design-w));
  height: calc(26 * 100vw / var(--design-w));
  min-width: 20px;
  min-height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;

  .el-icon {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }
}

.dt-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: max(11px, calc(11 * 100vw / var(--design-w)));
  font-weight: 400;
  line-height: 1.35;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dt-kpi__value {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  max-width: 100%;
  font-size: max(15px, calc(17 * 100vw / var(--design-w)));
  font-weight: 700;
  line-height: 1.1;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 992px) {
  .dt-summary-row {
    flex-direction: column;
    min-height: 0;
  }

  .dt-summary-row__kpi,
  .dt-summary-row__workshop {
    flex: none;
    max-width: none;
    width: 100%;
  }

  .dt-kpi-row {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .dt-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.dt-workshop-block {
  margin-bottom: 0;
}

.dt-workshop-table {
  width: 100%;

  :deep(.el-table) {
    width: 100% !important;
  }

  :deep(.el-table__header th) {
    background: #f0f7fc;
    color: #0a5c8e;
    font-weight: 600;
  }
}

.dt-charts-wrap {
  position: relative;
  box-sizing: border-box;
  flex-shrink: 0;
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

.dt-charts-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.dt-charts-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.dt-charts-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.dt-charts-grid {
  position: relative;
  z-index: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
}

.dt-chart-panel {
  box-sizing: border-box;
  min-width: 0;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  display: flex;
  flex-direction: column;
  gap: calc(6 * 100vh / var(--design-h));

  /* 饼图 | 柱图 竖向分隔 */
  &:nth-child(1) {
    border-right: 1px solid rgba(24, 144, 255, 0.28);
    border-bottom: 1px solid rgba(24, 144, 255, 0.28);
  }

  /* 上行与趋势图横向分隔 */
  &:nth-child(2) {
    border-bottom: 1px solid rgba(24, 144, 255, 0.28);
  }
}

.dt-chart-panel--full {
  grid-column: 1 / -1;
}

.dt-chart-panel__title {
  flex-shrink: 0;
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 500;
  color: #3d5a73;
  text-align: center;
}

.dt-chart {
  width: 100%;
}

.dt-chart--pie,
.dt-chart--bar {
  height: calc(280 * 100vh / var(--design-h));
  min-height: 220px;
}

.dt-chart--line {
  height: calc(260 * 100vh / var(--design-h));
  min-height: 200px;
}

@media (max-width: 992px) {
  .dt-charts-grid {
    grid-template-columns: 1fr;
  }

  .dt-chart-panel:nth-child(1) {
    border-right: none;
  }

  .dt-chart-panel:nth-child(2) {
    border-bottom: 1px solid rgba(24, 144, 255, 0.28);
  }

  .dt-chart-panel--full {
    grid-column: auto;
  }
}

.dt-hidden-input {
  display: none;
}

.downtime-analysis--data :deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

.downtime-analysis--data :deep(.v-tablepage__tool-cell) {
  flex-wrap: nowrap;
  white-space: nowrap;
}
</style>
