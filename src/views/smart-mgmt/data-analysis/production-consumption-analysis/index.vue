<template>
  <div class="pc-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="production-consumption-analysis production-consumption-analysis--data">
        <h2 class="pc-title">生产消耗</h2>
        <SearchBox class="header__search" @search="search" :searchList="SearchList" />
        <input
          ref="importFileRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="pc-hidden-input"
          @change="onImportFile"
        />
        <div class="pc-section">
          <div class="pc-section__head">
            <div class="pc-section__title">历史记录</div>
            <div class="pc-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="pc-icon-btn-trigger">
                  <el-button
                    plain
                    class="pc-icon-btn"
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
            class="pc-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <!-- 下：图表展示 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="production-consumption-analysis production-consumption-analysis--chart">
        <div class="pc-section__title">图表展示</div>
        <div class="pc-kpi-row">
          <div
            v-for="item in kpiCards"
            :key="item.field"
            class="pc-kpi"
            :class="`pc-kpi--${item.theme}`"
          >
            <div class="pc-kpi__head">
              <div class="pc-kpi__icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="pc-kpi__label">{{ item.label }}</div>
            </div>
            <div class="pc-kpi__value">{{ s[item.field] ?? '--' }}</div>
          </div>
        </div>
        <div class="pc-chart-wrap">
          <div class="pc-chart-wrap__accent pc-chart-wrap__accent--tl"></div>
          <div class="pc-chart-wrap__accent pc-chart-wrap__accent--br"></div>
          <div ref="chartRef" class="pc-chart"></div>
        </div>
      </div>
    </el-card>
  </div>
  <ProductionEntryDialog ref="entryDialogRef" module-key="consumption" @saved="onEntrySaved" />
  <ProductionImportDialog ref="importDialogRef" module-key="consumption" @done="onImportDone" />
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
  productionConsumptionStatistics,
  productionConsumptionDelete,
  productionConsumptionDownloadTemplate
} from '@/api/productionConsumption'
import { downloadCoalBlob } from '@/utils/coalExcel'
import { loadProductionListQuery, saveProductionListQuery } from '@/utils/productionListQueryMemory'
import ProductionEntryDialog from '../components/ProductionEntryDialog.vue'
import ProductionImportDialog from '../components/ProductionImportDialog.vue'

const QUERY_STORAGE_KEY = 'production-consumption-analysis'
const defaultQuery = {
  startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD')
}

const route = useRoute()
const tablepage = ref(null)
const entryDialogRef = ref(null)
const importDialogRef = ref(null)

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
  url: '/api/consumption/records',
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
    { name: '日期', key: 'recordDate', width: '110', fixed: true, labelClassName: 'pc-h-green' },
    { name: '筛选量B(吨)', key: 'screening', width: '100', align: 'right', labelClassName: 'pc-h-green' },
    { name: '筛选量C(吨)', key: 'screeningExtra', width: '100', align: 'right', labelClassName: 'pc-h-green' },
    { name: '入洗量(吨)', key: 'washing', width: '96', align: 'right', labelClassName: 'pc-h-green' },
    { name: '精煤量(吨)', key: 'cleanCoal', width: '96', align: 'right', labelClassName: 'pc-h-green' },
    { name: '块精煤量(吨)', key: 'lumpCleanCoal', width: '104', align: 'right', labelClassName: 'pc-h-green' },
    { name: '922矸石量(吨)', key: 'gangue', width: '108', align: 'right', labelClassName: 'pc-h-green' },
    { name: '煤泥量(吨)', key: 'slime', width: '96', align: 'right', labelClassName: 'pc-h-green' },
    { name: '电耗(KW·h)', key: 'electricity', width: '100', align: 'right', labelClassName: 'pc-h-green' },
    { name: '药耗絮凝剂(袋)', key: 'flocculant', width: '108', align: 'right', labelClassName: 'pc-h-green' },
    { name: '药耗凝聚剂(袋)', key: 'coagulant', width: '108', align: 'right', labelClassName: 'pc-h-green' },
    { name: '介耗(t)', key: 'medium', width: '88', align: 'right', labelClassName: 'pc-h-green' },
    { name: '水耗(m3)', key: 'water', width: '88', align: 'right', labelClassName: 'pc-h-green' },
    {
      name: '吨煤电耗(KW·h/t)',
      key: 'electricityPerTon',
      width: '112',
      align: 'right',
      className: 'pc-col-rate',
      labelClassName: 'pc-h-rate'
    },
    {
      name: '吨煤介耗(kg/t)',
      key: 'mediumPerTonKg',
      width: '108',
      align: 'right',
      className: 'pc-col-rate',
      labelClassName: 'pc-h-rate'
    },
    {
      name: '药耗絮凝(g/t)',
      key: 'flocculantPerTonG',
      width: '108',
      align: 'right',
      className: 'pc-col-rate',
      labelClassName: 'pc-h-rate'
    },
    {
      name: '药耗凝聚(g/t)',
      key: 'coagulantPerTonG',
      width: '108',
      align: 'right',
      className: 'pc-col-rate',
      labelClassName: 'pc-h-rate'
    },
    {
      name: '吨煤水耗',
      key: 'waterPerTon',
      width: '96',
      align: 'right',
      className: 'pc-col-rate',
      labelClassName: 'pc-h-rate'
    },
    {
      name: '入洗率(%)',
      key: 'washRate',
      width: '88',
      align: 'right',
      className: 'pc-col-rate',
      labelClassName: 'pc-h-rate'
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
  count: null,
  totalScreening: null,
  totalWashing: null,
  avgWashRate: null,
  avgElectricityPerTon: null,
  avgMediumPerTonKg: null,
  avgFlocculantPerTonG: null,
  avgCoagulantPerTonG: null
})

const kpiCards = [
  { field: 'count', label: '记录条数', icon: DataLine, theme: 'blue' },
  { field: 'avgWashRate', label: '平均入洗率 %', icon: TrendCharts, theme: 'cyan' },
  { field: 'avgElectricityPerTon', label: '平均吨煤电耗', icon: Odometer, theme: 'gold' },
  { field: 'avgMediumPerTonKg', label: '平均吨煤介耗 kg/t', icon: DataAnalysis, theme: 'purple' },
  { field: 'avgFlocculantPerTonG', label: '平均絮凝剂 g/t', icon: DataAnalysis, theme: 'green' },
  { field: 'avgCoagulantPerTonG', label: '平均凝聚剂 g/t', icon: Odometer, theme: 'orange' }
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
    pageNo: unref(tp?.pageIndex) ?? initialPageNo,
    pageSize: unref(tp?.pageSize) ?? initialPageSize
  })
}

async function onImportDone(d) {
  const verified = d?.verified ?? 0
  if (!verified) return
  const range = applyImportDateRange(d)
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
    const res = await productionConsumptionDelete(row.id)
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
      data: ['入洗率%', '吨煤电耗', '吨煤介耗 kg/t'],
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
      axisLabel: { ...axisLabelStyle, rotate: 28 }
    },
    yAxis: [
      {
        type: 'value',
        name: '入洗率 %',
        position: 'left',
        nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: axisLabelStyle,
        splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
      },
      {
        type: 'value',
        name: 'kWh/t · kg/t',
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
        name: '入洗率%',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        data: trend.map((t) => t.washRate ?? null),
        lineStyle: { width: 2.5, shadowColor: 'rgba(24, 144, 255, 0.45)', shadowBlur: 10 },
        itemStyle: { color: CHART_COLORS[0], borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('24, 144, 255') },
        emphasis: { focus: 'series', showSymbol: true }
      },
      {
        name: '吨煤电耗',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        data: trend.map((t) => t.electricityPerTon ?? null),
        lineStyle: { width: 2.5, shadowColor: 'rgba(0, 201, 208, 0.45)', shadowBlur: 10 },
        itemStyle: { color: CHART_COLORS[1], borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('0, 201, 208') },
        emphasis: { focus: 'series', showSymbol: true }
      },
      {
        name: '吨煤介耗 kg/t',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        data: trend.map((t) => t.mediumPerTonKg ?? null),
        lineStyle: { width: 2.5, shadowColor: 'rgba(82, 196, 26, 0.45)', shadowBlur: 10 },
        itemStyle: { color: CHART_COLORS[2], borderColor: '#fff', borderWidth: 1 },
        areaStyle: { color: buildAreaGradient('82, 196, 26') },
        emphasis: { focus: 'series', showSymbol: true }
      }
    ]
  }
}

async function loadChart() {
  const r = await productionConsumptionStatistics({
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined
  })
  if (r?.code !== 200) {
    ElMessage.error(r?.msg || '统计失败')
    return
  }
  const d = r?.data
  Object.assign(s, d?.summary ?? {})
  const trend = d?.trendData ?? []
  await nextTick()
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildChartOption(trend), true)
  chart.resize()
}

async function doDownloadTemplate() {
  try {
    await productionConsumptionDownloadTemplate()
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
      '/api/consumption/export',
      {
        startDate: q.startDate || undefined,
        endDate: q.endDate || undefined
      },
      `生产消耗_${tag}.xlsx`
    )
    ElMessage.success(`导出成功，共 ${total} 条`)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

const sectionActionButtons = [
  { key: 'add', tip: '新增填报', className: 'pc-icon-btn--add', icon: Plus, handler: openCreate },
  {
    key: 'template',
    tip: '下载模板',
    className: 'pc-icon-btn--template',
    icon: Document,
    handler: doDownloadTemplate
  },
  { key: 'import', tip: '导入', className: 'pc-icon-btn--import', icon: Upload, handler: pickImport },
  { key: 'export', tip: '导出', className: 'pc-icon-btn--export', icon: Download, handler: doExportExcel }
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
.pc-page {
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

.production-consumption-analysis {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.production-consumption-analysis--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .pc-section,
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

.production-consumption-analysis--chart {
  .pc-section__title {
    flex-shrink: 0;
  }

  .pc-kpi-row {
    flex-shrink: 0;
  }

  .pc-chart-wrap {
    flex: 1;
    min-height: 0;
  }
}

.pc-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.pc-section {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.pc-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.pc-section__title {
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

.pc-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.pc-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.pc-icon-btn {
  --pc-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --pc-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--pc-icon-btn-size) !important;
  height: var(--pc-icon-btn-size) !important;
  min-width: var(--pc-icon-btn-size) !important;
  padding: var(--pc-icon-btn-inset) !important;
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

.pc-icon-btn--add,
.pc-icon-btn--template {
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

.pc-icon-btn--import {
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

.pc-icon-btn--export {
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

.pc-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.pc-kpi-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.pc-kpi {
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

.pc-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .pc-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .pc-kpi__value {
    color: #096dd9;
  }
}

.pc-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .pc-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(0, 201, 208, 0.32);
  }

  .pc-kpi__value {
    color: #08979c;
  }
}

.pc-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .pc-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(82, 196, 26, 0.32);
  }

  .pc-kpi__value {
    color: #389e0d;
  }
}

.pc-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .pc-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .pc-kpi__value {
    color: #d48806;
  }
}

.pc-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .pc-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.32);
  }

  .pc-kpi__value {
    color: #531dab;
  }
}

.pc-kpi--orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fffcf5 52%, #fff1d6 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 140, 22, 0.2) 0%, transparent 72%);
  }

  .pc-kpi__icon {
    background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 140, 22, 0.35);
  }

  .pc-kpi__value {
    color: #d46b08;
  }
}

.pc-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.pc-kpi__icon {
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

.pc-kpi__label {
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

.pc-kpi__value {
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
  .pc-kpi-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1200px) {
  .pc-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.pc-chart-wrap {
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

.pc-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.pc-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.pc-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.pc-chart {
  position: relative;
  z-index: 0;
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}

.pc-hidden-input {
  display: none;
}

.production-consumption-analysis--data :deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

.production-consumption-analysis--data :deep(.v-tablepage__tool-cell) {
  flex-wrap: nowrap;
  white-space: nowrap;
}

:deep(.pc-h-green) {
  background: #d4edda !important;
  color: #1b4332;
  font-weight: 600;
}

:deep(.pc-h-rate) {
  background: #fff3cd !important;
  color: #664d03;
  font-weight: 600;
}

:deep(.pc-col-rate) {
  background: #fffef8;
}
</style>
