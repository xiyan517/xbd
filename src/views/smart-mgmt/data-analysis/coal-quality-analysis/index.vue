<template>
  <div class="cq-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="coal-quality-analysis coal-quality-analysis--data">
        <h2 class="cq-title">煤质化验</h2>
        <SearchBox class="header__search" @search="search" :searchList="SearchList" />
        <input
          ref="importFileRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="cq-hidden-input"
          @change="onImportFile"
        />
        <div class="cq-section">
          <div class="cq-section__head">
            <div class="cq-section__title">历史化验记录</div>
            <div class="cq-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="cq-icon-btn-trigger">
                  <el-button
                    plain
                    class="cq-icon-btn"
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
            class="cq-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <!-- 下：图表展示 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="coal-quality-analysis coal-quality-analysis--chart">
        <div class="cq-section__title">图表展示</div>
        <div class="cq-kpi-row">
          <div
            v-for="item in kpiCards"
            :key="item.field"
            class="cq-kpi"
            :class="`cq-kpi--${item.theme}`"
          >
            <div class="cq-kpi__head">
              <div class="cq-kpi__icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="cq-kpi__label">{{ item.label }}</div>
            </div>
            <div class="cq-kpi__value">{{ s[item.field] ?? '--' }}</div>
          </div>
        </div>
        <div class="cq-chart-wrap">
          <div class="cq-chart-wrap__accent cq-chart-wrap__accent--tl"></div>
          <div class="cq-chart-wrap__accent cq-chart-wrap__accent--br"></div>
          <div ref="chartRef" class="cq-chart"></div>
        </div>
      </div>
    </el-card>
  </div>
  <ProductionEntryDialog ref="entryDialogRef" module-key="quality" @saved="onEntrySaved" />
  <ProductionImportDialog ref="importDialogRef" module-key="quality" @done="onImportDone" />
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
  coalQualityStatistics,
  coalQualityDelete,
  coalQualityDownloadTemplate
} from '@/api/coalQuality'
import { downloadCoalBlob } from '@/utils/coalExcel'
import { loadProductionListQuery, saveProductionListQuery } from '@/utils/productionListQueryMemory'
import ProductionEntryDialog from '../components/ProductionEntryDialog.vue'
import ProductionImportDialog from '../components/ProductionImportDialog.vue'

const QUERY_STORAGE_KEY = 'coal-quality-analysis'
const defaultQuery = {
  startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD'),
  sampleLocation: ''
}

const sampleLocationOptions = [
  { label: '原煤', value: '原煤' },
  { label: '混煤', value: '混煤' },
  { label: '块精煤', value: '块精煤' }
]

const route = useRoute()
const tablepage = ref(null)
const entryDialogRef = ref(null)
const importDialogRef = ref(null)

const savedQuery = loadProductionListQuery(QUERY_STORAGE_KEY, defaultQuery)
const q = reactive({
  startDate: savedQuery.startDate ?? defaultQuery.startDate,
  endDate: savedQuery.endDate ?? defaultQuery.endDate,
  sampleLocation: savedQuery.sampleLocation ?? defaultQuery.sampleLocation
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
      label: '采样地点',
      key: 'sampleLocation',
      default: q.sampleLocation || undefined,
      isclarable: true,
      options: sampleLocationOptions
    }
  ]
}

const initialPageNo = savedQuery.pageNo > 0 ? savedQuery.pageNo : 1
const initialPageSize = savedQuery.pageSize > 0 ? savedQuery.pageSize : 50

function formatSampleTime(row) {
  if (row.sampleTime) return row.sampleTime
  const a = row.sampleTimeStart
  const b = row.sampleTimeEnd
  if (a && b) return `${a}-${b}`
  return a || b || '—'
}

const tableParams = ref({
  url: '/api/quality/records',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageList: [20, 50, 100],
  initialPageIndex: initialPageNo,
  initialPageSize,
  listQuery: {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    sampleLocation: q.sampleLocation || undefined
  },
  toolbarWidth: 168,
  toolbar: [
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDelete', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '化验时间', key: 'testDate', width: '', fixed: true },
    { name: '采样地点/送样名称', key: 'sampleLocation', fixed: true },
    {
      name: '采样时间',
      key: 'sampleTime',
      width: '',
      formatter: (row) => formatSampleTime(row)
    },
    { name: '样品编号', key: 'sampleCode', width: '' },
    { name: '煤种', key: 'coalType', width: '' },
    { name: '全水 Mt (%)', key: 'mt', width: '', align: 'right' },
    { name: 'Mad (%)', key: 'mad', width: '', align: 'right' },
    { name: '灰分 Ad (%)', key: 'ad', width: '', align: 'right' },
    { name: 'Vdaf (%)', key: 'vdaf', width: '', align: 'right' },
    { name: '全硫 St,d (%)', key: 'stD', width: '', align: 'right' },
    { name: 'Qgr,d (MJ/kg)', key: 'qgrD', width: '', align: 'right' },
    { name: 'Qnet,ar (kcal/kg)', key: 'qnetAr', width: '', align: 'right' }
  ]
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    sampleLocation: q.sampleLocation || undefined
  }
}

function search(data) {
  const range = data?.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    q.startDate = range[0]
    q.endDate = range[1]
  }
  q.sampleLocation = data?.sampleLocation ?? ''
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
  totalTests: null,
  avgMt: null,
  avgMad: null,
  avgAd: null,
  avgVdaf: null,
  avgStD: null,
  avgQgrD: null,
  avgQnetAr: null
})

const kpiCards = [
  { field: 'totalTests', label: '化验条数', icon: DataLine, theme: 'blue' },
  { field: 'avgMt', label: '平均全水 Mt %', icon: Odometer, theme: 'cyan' },
  { field: 'avgAd', label: '平均灰分 Ad %', icon: DataAnalysis, theme: 'orange' },
  { field: 'avgQnetAr', label: '平均低位热值', icon: TrendCharts, theme: 'gold' },
  { field: 'avgStD', label: '平均全硫 St,d %', icon: DataAnalysis, theme: 'purple' },
  { field: 'avgVdaf', label: '平均挥发分 %', icon: Odometer, theme: 'green' }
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
    sampleLocation: q.sampleLocation,
    pageNo: unref(tp?.pageIndex) ?? initialPageNo,
    pageSize: unref(tp?.pageSize) ?? initialPageSize
  })
}

async function onImportDone(d) {
  const verified = d?.verified ?? 0
  if (!verified) return
  const range = applyImportDateRange(d)
  q.sampleLocation = ''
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
    await ElMessageBox.confirm('确定删除该化验记录？', '提示', { type: 'warning' })
    const res = await coalQualityDelete(row.id)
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

const CHART_COLORS = ['#1890ff', '#00c9d0', '#52c41a']

function buildAreaGradient(colorRgb) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${colorRgb}, 0.28)` },
    { offset: 1, color: `rgba(${colorRgb}, 0.02)` }
  ])
}

function buildChartOption(trend) {
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }
  const dates = trend.map((t) => t.date)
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
      data: ['平均灰分 Ad%', '平均低位热值', '平均全硫 St,d%'],
      top: 6,
      left: 'center',
      itemWidth: 16,
      itemHeight: 8,
      itemGap: 18,
      icon: 'roundRect',
      textStyle: { color: '#3d5a73', fontSize: 12 }
    },
    grid: { left: 56, right: 56, bottom: 64, top: 48 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { ...axisLabelStyle, rotate: 30 }
    },
    yAxis: [
      {
        type: 'value',
        name: '灰分/硫 %',
        position: 'left',
        nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: axisLabelStyle,
        splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
      },
      {
        type: 'value',
        name: '热值 kcal/kg',
        position: 'right',
        nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: axisLabelStyle,
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '平均灰分 Ad%',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        data: trend.map((t) => t.ad ?? null),
        lineStyle: { width: 2.5, shadowColor: 'rgba(24, 144, 255, 0.45)', shadowBlur: 10 },
        itemStyle: { color: CHART_COLORS[0], borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('24, 144, 255') },
        emphasis: { focus: 'series', showSymbol: true }
      },
      {
        name: '平均低位热值',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        data: trend.map((t) => t.qnetAr ?? null),
        lineStyle: { width: 2.5, shadowColor: 'rgba(0, 201, 208, 0.45)', shadowBlur: 10 },
        itemStyle: { color: CHART_COLORS[1], borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('0, 201, 208') },
        emphasis: { focus: 'series', showSymbol: true }
      },
      {
        name: '平均全硫 St,d%',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        data: trend.map((t) => t.stD ?? null),
        lineStyle: { width: 2.5, shadowColor: 'rgba(82, 196, 26, 0.45)', shadowBlur: 10 },
        itemStyle: { color: CHART_COLORS[2], borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('82, 196, 26') },
        emphasis: { focus: 'series', showSymbol: true }
      }
    ]
  }
}

async function loadChart() {
  const r = await coalQualityStatistics({
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    sampleLocation: q.sampleLocation || undefined
  })
  if (r?.code !== 200) {
    ElMessage.error(r?.msg || '统计加载失败')
    return
  }
  const d = r?.data
  const sum = d?.summary ?? {}
  Object.assign(s, sum)
  const trend = d?.trendData ?? []
  await nextTick()
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildChartOption(trend), true)
  chart.resize()
}

async function doDownloadTemplate() {
  try {
    await coalQualityDownloadTemplate()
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
      '/api/quality/export',
      {
        startDate: q.startDate || undefined,
        endDate: q.endDate || undefined,
        sampleLocation: q.sampleLocation || undefined
      },
      `煤质化验_${tag}.xlsx`
    )
    ElMessage.success(`导出成功，共 ${total} 条`)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

const sectionActionButtons = [
  { key: 'add', tip: '新增填报', className: 'cq-icon-btn--add', icon: Plus, handler: openCreate },
  {
    key: 'template',
    tip: '下载模板',
    className: 'cq-icon-btn--template',
    icon: Document,
    handler: doDownloadTemplate
  },
  { key: 'import', tip: '导入', className: 'cq-icon-btn--import', icon: Upload, handler: pickImport },
  { key: 'export', tip: '导出', className: 'cq-icon-btn--export', icon: Download, handler: doExportExcel }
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
.cq-page {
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

.coal-quality-analysis {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.coal-quality-analysis--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .cq-section,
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
}

.coal-quality-analysis--chart {
  .cq-section__title {
    flex-shrink: 0;
  }

  .cq-kpi-row {
    flex-shrink: 0;
  }

  .cq-chart-wrap {
    flex: 1;
    min-height: 0;
  }
}

.cq-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.cq-section {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.cq-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.cq-section__title {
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

.cq-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.cq-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.cq-icon-btn {
  --cq-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --cq-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--cq-icon-btn-size) !important;
  height: var(--cq-icon-btn-size) !important;
  min-width: var(--cq-icon-btn-size) !important;
  padding: var(--cq-icon-btn-inset) !important;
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

.cq-icon-btn--add,
.cq-icon-btn--template {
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

.cq-icon-btn--import {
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

.cq-icon-btn--export {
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

.cq-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.cq-kpi-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.cq-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(72 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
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

.cq-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .cq-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .cq-kpi__value {
    color: #096dd9;
  }
}

.cq-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .cq-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(0, 201, 208, 0.32);
  }

  .cq-kpi__value {
    color: #08979c;
  }
}

.cq-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .cq-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(82, 196, 26, 0.32);
  }

  .cq-kpi__value {
    color: #389e0d;
  }
}

.cq-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .cq-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .cq-kpi__value {
    color: #d48806;
  }
}

.cq-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .cq-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.32);
  }

  .cq-kpi__value {
    color: #531dab;
  }
}

.cq-kpi--orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fffcf5 52%, #fff1d6 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 140, 22, 0.2) 0%, transparent 72%);
  }

  .cq-kpi__icon {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 140, 22, 0.35);
  }

  .cq-kpi__value {
    color: #d46b08;
  }
}

.cq-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.cq-kpi__icon {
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

.cq-kpi__label {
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

.cq-kpi__value {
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

@media (max-width: 1600px) {
  .cq-kpi-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1200px) {
  .cq-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.cq-chart-wrap {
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

.cq-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.cq-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.cq-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.cq-chart {
  position: relative;
  z-index: 0;
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}

.cq-hidden-input {
  display: none;
}

.coal-quality-analysis--data :deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

.coal-quality-analysis--data :deep(.v-tablepage__tool-cell) {
  flex-wrap: nowrap;
  white-space: nowrap;
}
</style>
