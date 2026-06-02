<template>
  <div class="mp-page">
    <!-- 上：数据展示 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="maintenance-plan-analysis maintenance-plan-analysis--data">
        <h2 class="mp-title">设备检修</h2>
        <SearchBox class="header__search" @search="search" :searchList="SearchList" />
        <input
          ref="importFileRef"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="mp-hidden-input"
          @change="onImportFile"
        />
        <div class="mp-section">
          <div class="mp-section__head">
            <div class="mp-section__title">历史记录</div>
            <div class="mp-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="mp-icon-btn-trigger">
                  <el-button
                    plain
                    class="mp-icon-btn"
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
            class="mp-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <!-- 下：图表展示 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="maintenance-plan-analysis maintenance-plan-analysis--chart">
        <div class="mp-section__title">图表展示</div>
        <div class="mp-kpi-row">
          <div
            v-for="item in kpiCards"
            :key="item.field"
            class="mp-kpi"
            :class="`mp-kpi--${item.theme}`"
          >
            <div class="mp-kpi__head">
              <div class="mp-kpi__icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <div class="mp-kpi__label">{{ item.label }}</div>
            </div>
            <div class="mp-kpi__value">{{ s[item.field] ?? '—' }}</div>
          </div>
        </div>
        <div class="mp-charts-wrap">
          <div class="mp-charts-wrap__accent mp-charts-wrap__accent--tl"></div>
          <div class="mp-charts-wrap__accent mp-charts-wrap__accent--br"></div>
          <div class="mp-charts-row">
            <div class="mp-chart-panel mp-chart-panel--workshop">
              <div class="mp-chart-panel__title">各车间检修条数</div>
              <div ref="pieWorkshopRef" class="mp-chart"></div>
            </div>
            <div class="mp-chart-panel mp-chart-panel--status">
              <div class="mp-chart-panel__title">完成情况分布</div>
              <div ref="pieStatusRef" class="mp-chart"></div>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
  <ProductionEntryDialog ref="entryDialogRef" module-key="maintenance" @saved="onEntrySaved" />
  <ProductionImportDialog ref="importDialogRef" module-key="maintenance" @done="onImportDone" />
</template>

<script setup>
import {
  DataAnalysis,
  DataLine,
  Document,
  Download,
  Plus,
  PieChart,
  Upload
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, ElTooltip } from 'element-plus'
import * as echarts from 'echarts'
import dayjs from 'dayjs'
import { ref, reactive, onMounted, onBeforeUnmount, nextTick, unref } from 'vue'
import { useRoute } from 'vue-router'
import {
  plantMaintStatistics,
  plantMaintDelete,
  plantMaintDownloadTemplate
} from '@/api/plantMaintenance'
import { downloadCoalBlob } from '@/utils/coalExcel'
import { loadProductionListQuery, saveProductionListQuery } from '@/utils/productionListQueryMemory'
import ProductionEntryDialog from '../components/ProductionEntryDialog.vue'
import ProductionImportDialog from '../components/ProductionImportDialog.vue'

const QUERY_STORAGE_KEY = 'maintenance-plan-analysis'
const defaultQuery = {
  startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
  endDate: dayjs().format('YYYY-MM-DD'),
  workshop: '',
  status: ''
}

const workshops = ['原煤车间', '主洗车间', '电工班组', '外委']
const workshopOptions = workshops.map((w) => ({ label: w, value: w }))
const statusOptions = [
  { label: '已完成', value: '已完成' },
  { label: '未完成', value: '未完成' }
]

const route = useRoute()
const tablepage = ref(null)
const entryDialogRef = ref(null)
const importDialogRef = ref(null)
const importFileRef = ref(null)

const savedQuery = loadProductionListQuery(QUERY_STORAGE_KEY, defaultQuery)
const q = reactive({
  startDate: savedQuery.startDate ?? defaultQuery.startDate,
  endDate: savedQuery.endDate ?? defaultQuery.endDate,
  workshop: savedQuery.workshop ?? defaultQuery.workshop,
  status: savedQuery.status ?? defaultQuery.status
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
      label: '车间',
      key: 'workshop',
      default: q.workshop || undefined,
      isclarable: true,
      options: workshopOptions
    },
    {
      type: 'select',
      placeholder: '全部',
      label: '完成情况',
      key: 'status',
      default: q.status || undefined,
      isclarable: true,
      options: statusOptions
    }
  ]
}

const initialPageNo = savedQuery.pageNo > 0 ? savedQuery.pageNo : 1
const initialPageSize = savedQuery.pageSize > 0 ? savedQuery.pageSize : 50

const tableParams = ref({
  url: '/api/maintenance/plans',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageList: [20, 50, 100],
  initialPageIndex: initialPageNo,
  initialPageSize,
  listQuery: {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    workshop: q.workshop || undefined,
    status: q.status || undefined
  },
  toolbarWidth: 168,
  toolbar: [
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDelete', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '日期', key: 'planDate', width: '', fixed: true },
    { name: '车间', key: 'workshop', width: '', fixed: true },
    { name: '检修内容（含风险等级）', key: 'content', width: '' },
    { name: '检修人员', key: 'personnel', width: '' },
    { name: '实际检修时间', key: 'actualDuration', width: '' },
    { name: '检修班次', key: 'shift', width: '' },
    { name: '验收人', key: 'verifier', width: '' },
    { name: '完成情况', key: 'completionStatus', width: '' }
  ]
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    workshop: q.workshop || undefined,
    status: q.status || undefined
  }
}

function search(data) {
  const range = data?.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    q.startDate = range[0]
    q.endDate = range[1]
  }
  q.workshop = data?.workshop ?? ''
  q.status = data?.status ?? ''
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
  completedCount: null,
  workshopCount: null
})

const kpiCards = [
  { field: 'rowCount', label: '记录条数', icon: DataLine, theme: 'blue' },
  { field: 'completedCount', label: '已完成', icon: PieChart, theme: 'green' },
  { field: 'workshopCount', label: '涉及车间数', icon: DataAnalysis, theme: 'purple' }
]

const pieWorkshopRef = ref(null)
const pieStatusRef = ref(null)
let chartWorkshop
let chartStatus

/** 车间固定色，保证同一车间在各次查询中颜色一致 */
const WORKSHOP_COLOR_MAP = {
  原煤车间: '#1890ff',
  主洗车间: '#00c9d0',
  电工班组: '#722ed1',
  外委: '#fa8c16'
}
const WORKSHOP_FALLBACK_COLORS = ['#13c2c2', '#52c41a', '#eb2f96', '#2f54eb', '#a0d911']

/** 完成情况语义色 */
const STATUS_COLOR_MAP = {
  已完成: '#52c41a',
  未完成: '#ff4d4f',
  进行中: '#faad14',
  待验收: '#1890ff',
  已取消: '#8c8c8c'
}
const STATUS_FALLBACK_COLORS = ['#52c41a', '#ff4d4f', '#faad14', '#1890ff']

const EMPTY_SLICE_COLOR = '#d9d9d9'

function mapPieSliceColors(data, colorMap, fallbackPalette) {
  return data.map((item, i) => ({
    name: item.name,
    value: item.value,
    itemStyle: {
      color: colorMap[item.name] ?? fallbackPalette[i % fallbackPalette.length]
    }
  }))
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
    workshop: q.workshop,
    status: q.status,
    pageNo: unref(tp?.pageIndex) ?? initialPageNo,
    pageSize: unref(tp?.pageSize) ?? initialPageSize
  })
}

async function onImportDone(d) {
  const verified = d?.verified ?? 0
  if (!verified) return
  const range = applyImportDateRange(d)
  q.workshop = ''
  q.status = ''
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
    const res = await plantMaintDelete(row.id)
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

function buildPieOption(data, { colorMap, fallbackPalette, emphasisShadow }) {
  const hasData = data.length > 0
  const seriesData = hasData
    ? mapPieSliceColors(data, colorMap, fallbackPalette)
    : [{ name: '无数据', value: 1, itemStyle: { color: EMPTY_SLICE_COLOR } }]

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(8, 32, 58, 0.9)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      formatter: '{b}: {c} ({d}%)'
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
        radius: ['38%', '68%'],
        center: ['50%', '46%'],
        data: seriesData,
        label: {
          color: '#3d5a73',
          fontSize: 11,
          formatter: '{b}\n{c}'
        },
        labelLine: { lineStyle: { color: 'rgba(90, 120, 150, 0.45)' } },
        emphasis: {
          itemStyle: {
            shadowBlur: 12,
            shadowColor: emphasisShadow
          }
        }
      }
    ]
  }
}

async function loadChart() {
  const r = await plantMaintStatistics({
    startDate: q.startDate || undefined,
    endDate: q.endDate || undefined,
    workshop: q.workshop || undefined,
    status: q.status || undefined
  })
  if (r?.code !== 200) {
    ElMessage.error(r?.msg || '统计失败')
    return
  }
  const d = r?.data ?? {}
  Object.assign(s, d.summary ?? {})
  await nextTick()

  const pieWs = (d.pieWorkshop ?? []).map((x) => ({ name: x.workshop, value: x.count }))
  if (pieWorkshopRef.value) {
    if (!chartWorkshop) chartWorkshop = echarts.init(pieWorkshopRef.value)
    chartWorkshop.setOption(
      buildPieOption(pieWs, {
        colorMap: WORKSHOP_COLOR_MAP,
        fallbackPalette: WORKSHOP_FALLBACK_COLORS,
        emphasisShadow: 'rgba(24, 144, 255, 0.4)'
      }),
      true
    )
    chartWorkshop.resize()
  }

  const pieSt = (d.pieStatus ?? []).map((x) => ({ name: x.status, value: x.count }))
  if (pieStatusRef.value) {
    if (!chartStatus) chartStatus = echarts.init(pieStatusRef.value)
    chartStatus.setOption(
      buildPieOption(pieSt, {
        colorMap: STATUS_COLOR_MAP,
        fallbackPalette: STATUS_FALLBACK_COLORS,
        emphasisShadow: 'rgba(82, 196, 26, 0.35)'
      }),
      true
    )
    chartStatus.resize()
  }
}

async function doDownloadTemplate() {
  try {
    await plantMaintDownloadTemplate()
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
      '/api/maintenance/export',
      {
        startDate: q.startDate || undefined,
        endDate: q.endDate || undefined,
        workshop: q.workshop || undefined,
        status: q.status || undefined
      },
      `设备检修_${tag}.xlsx`
    )
    ElMessage.success(`导出成功，共 ${total} 条`)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  }
}

const sectionActionButtons = [
  { key: 'add', tip: '新增填报', className: 'mp-icon-btn--add', icon: Plus, handler: openCreate },
  {
    key: 'template',
    tip: '下载模板',
    className: 'mp-icon-btn--template',
    icon: Document,
    handler: doDownloadTemplate
  },
  { key: 'import', tip: '导入', className: 'mp-icon-btn--import', icon: Upload, handler: pickImport },
  { key: 'export', tip: '导出', className: 'mp-icon-btn--export', icon: Download, handler: doExportExcel }
]

onMounted(async () => {
  await loadChart()
  persistListQuery()
  const id = route.query.id
  if (id) entryDialogRef.value?.openEdit(String(id))
  window.addEventListener('resize', onResize)
})

function onResize() {
  chartWorkshop?.resize()
  chartStatus?.resize()
}

onBeforeUnmount(() => {
  persistListQuery()
  window.removeEventListener('resize', onResize)
  chartWorkshop?.dispose()
  chartStatus?.dispose()
  chartWorkshop = null
  chartStatus = null
})
</script>

<style scoped lang="less">
.mp-page {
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

.maintenance-plan-analysis {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.maintenance-plan-analysis--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .mp-section,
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

.maintenance-plan-analysis--chart {
  .mp-section__title {
    flex-shrink: 0;
  }

  .mp-kpi-row {
    flex-shrink: 0;
  }

  .mp-charts-wrap {
    flex: 1;
    min-height: 0;
  }
}

.mp-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.mp-section {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.mp-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.mp-section__title {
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

.mp-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.mp-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.mp-icon-btn {
  --mp-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --mp-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--mp-icon-btn-size) !important;
  height: var(--mp-icon-btn-size) !important;
  min-width: var(--mp-icon-btn-size) !important;
  padding: var(--mp-icon-btn-inset) !important;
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

.mp-icon-btn--add,
.mp-icon-btn--template {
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

.mp-icon-btn--import {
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

.mp-icon-btn--export {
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

.mp-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.mp-kpi-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(calc(150 * 100vw / var(--design-w)), calc(220 * 100vw / var(--design-w))));
  justify-content: start;
  gap: calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
  width: 100%;
  max-width: 100%;
}

.mp-kpi {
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

.mp-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .mp-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .mp-kpi__value {
    color: #096dd9;
  }
}

.mp-kpi--green {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
  }

  .mp-kpi__icon {
    background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(82, 196, 26, 0.32);
  }

  .mp-kpi__value {
    color: #389e0d;
  }
}

.mp-kpi--purple {
  background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
  }

  .mp-kpi__icon {
    background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(114, 46, 209, 0.32);
  }

  .mp-kpi__value {
    color: #531dab;
  }
}

.mp-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.mp-kpi__icon {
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

.mp-kpi__label {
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

.mp-kpi__value {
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
  .mp-kpi-row {
    grid-template-columns: repeat(2, minmax(calc(140 * 100vw / var(--design-w)), 1fr));
  }

  .mp-kpi {
    max-width: none;
  }
}

@media (max-width: 576px) {
  .mp-kpi-row {
    grid-template-columns: 1fr;
  }
}

.mp-charts-wrap {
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

.mp-charts-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.mp-charts-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.mp-charts-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.mp-charts-row {
  position: relative;
  z-index: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  height: 100%;
  min-height: calc(200 * 100vh / var(--design-h));
}

.mp-chart-panel {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid transparent;
  display: flex;
  flex-direction: column;
  gap: calc(6 * 100vh / var(--design-h));
  overflow: hidden;
}

.mp-chart-panel--workshop {
  border-color: rgba(24, 144, 255, 0.35);
  background: linear-gradient(160deg, rgba(230, 247, 255, 0.95) 0%, rgba(245, 250, 255, 0.88) 100%);

  .mp-chart-panel__title {
    color: #096dd9;
  }

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: linear-gradient(180deg, #1890ff 0%, #00c9d0 100%);
    border-radius: 3px 0 0 3px;
  }
}

.mp-chart-panel--status {
  border-color: rgba(82, 196, 26, 0.35);
  background: linear-gradient(160deg, rgba(246, 255, 237, 0.95) 0%, rgba(252, 255, 248, 0.88) 100%);

  .mp-chart-panel__title {
    color: #389e0d;
  }

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: linear-gradient(180deg, #52c41a 0%, #faad14 50%, #ff4d4f 100%);
    border-radius: 3px 0 0 3px;
  }
}

.mp-chart-panel__title {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 500;
  text-align: center;
}

.mp-chart {
  flex: 1;
  min-height: 0;
  width: 100%;
}

@media (max-width: 992px) {
  .mp-charts-row {
    grid-template-columns: 1fr;
  }

  .mp-chart-panel {
    min-height: calc(240 * 100vh / var(--design-h));
  }
}

.mp-hidden-input {
  display: none;
}

.maintenance-plan-analysis--data :deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

.maintenance-plan-analysis--data :deep(.v-tablepage__tool-cell) {
  flex-wrap: nowrap;
  white-space: nowrap;
}
</style>
