<template>
  <div class="cm-page">
    <el-card shadow="never" class="page-card page-card--data">
      <div class="process-coal process-coal--data">
        <h2 class="cm-title">生产过程检测</h2>

        <SearchBox class="header__search" :search-list="searchList" @search="search" />

        <input
          ref="importInputRef"
          type="file"
          accept=".xlsx,.xls"
          class="cm-hidden-input"
          @change="onImportFile"
        />

        <div class="cm-section">
          <div class="cm-section__head">
            <div class="cm-section__title">历史数据</div>
            <div class="cm-section__actions">
              <el-tooltip
                v-for="btn in sectionActionButtons"
                :key="btn.key"
                :content="btn.tip"
                placement="top"
                effect="dark"
                :show-after="200"
              >
                <span class="cm-icon-btn-trigger">
                  <el-button
                    plain
                    class="cm-icon-btn"
                    :class="btn.className"
                    :icon="btn.icon"
                    :loading="btn.loading"
                    @click="btn.handler"
                  />
                </span>
              </el-tooltip>
            </div>
          </div>
          <TablePage
            ref="tablepage"
            class="cm-table-area page-card__table"
            :tableParams="tableParams"
            :row-number="false"
            @button-handle="handleButtonEvent"
          />
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="page-card page-card--chart">
      <div class="process-coal process-coal--chart">
        <div class="cm-block-title">图表展示</div>
        <div class="cm-chart-wrap">
          <div class="cm-chart-wrap__accent cm-chart-wrap__accent--tl"></div>
          <div class="cm-chart-wrap__accent cm-chart-wrap__accent--br"></div>
          <ProcessCoalInlineTrendChart ref="trendChartRef" :query="query" class="cm-inline-chart" />
        </div>
      </div>
    </el-card>

    <ProcessCoalEntryDialog ref="entryDialogRef" @saved="reloadTableAndChart" />
    <ProcessCoalImportDialog ref="importDialogRef" @done="onImportDone" />
  </div>
</template>

<script setup>
import { Document, Download, Plus, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElTooltip } from 'element-plus'
import moment from 'moment'
import ProcessCoalImportDialog from './ProcessCoalImportDialog.vue'
import ProcessCoalEntryDialog from './ProcessCoalEntryDialog.vue'
import ProcessCoalInlineTrendChart from '../components/ProcessCoalInlineTrendChart.vue'
import {
  GetQualityProcessCoalPage,
  DelQualityProcessCoal,
  parseQualityProcessCoalPage,
} from '@/api/quality'
import {
  exportProcessCoalImportTemplate,
  exportToExcel,
  PROCESS_COAL_COLUMN_DEFS,
} from '@/utils/coalExcel'

const exportLoading = ref(false)
const tablepage = ref(null)
const importInputRef = ref(null)
const importDialogRef = ref(null)
const entryDialogRef = ref(null)
const trendChartRef = ref(null)

const defaultStartDate = moment().startOf('month').format('YYYY-MM-DD')
const defaultEndDate = moment().format('YYYY-MM-DD')

const query = reactive({
  startDate: defaultStartDate,
  endDate: defaultEndDate,
  coalName: '',
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'timepick',
      label: '日期',
      key: 'dateRange',
      default: [defaultStartDate, defaultEndDate],
      isclarable: false,
    },
    {
      type: 'input',
      label: '检测产品',
      key: 'coalName',
      placeholder: '模糊',
      isclarable: true,
      default: '',
    },
  ],
}))

function search(data) {
  const range = data.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    query.startDate = String(range[0] ?? '')
    query.endDate = String(range[1] ?? '')
  }
  query.coalName = String(data.coalName ?? '').trim()
  reloadTableAndChart()
}

const colWidthBase = {
  Date: 110,
  Time: 80,
  CoalName: 100,
  Sf: 80,
  Hf: 80,
  Cw: 80,
  Fw: 80,
  Zjw: 80,
  Remark: 120,
  CreateDate: 160,
  UserName: 100,
}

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

function formatDateCell(row) {
  if (!row.Date) return '—'
  return moment(row.Date).format('YYYY-MM-DD')
}

function formatDateTimeCell(row) {
  if (!row.CreateDate) return '—'
  return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss')
}

function formatNumCell(key) {
  return (row) => {
    const v = row[key]
    if (v == null || v === '') return '—'
    const n = Number(v)
    return Number.isFinite(n) ? String(n) : String(v)
  }
}

function buildTableColumns() {
  return [
    {
      name: '日期',
      key: 'Date',
      width: String(scaleArtboardPx(colWidthBase.Date)),
      fixed: true,
      align: 'center',
      formatter: formatDateCell,
    },
    {
      name: '时间',
      key: 'Time',
      width: String(scaleArtboardPx(colWidthBase.Time)),
      fixed: true,
      align: 'center',
    },
    {
      name: '检测产品',
      key: 'CoalName',
      width: String(scaleArtboardPx(colWidthBase.CoalName)),
      fixed: true,
      tagtype: 'warning',
    },
    {
      name: '水分',
      key: 'Sf',
      width: String(scaleArtboardPx(colWidthBase.Sf)),
      align: 'right',
      formatter: formatNumCell('Sf'),
    },
    {
      name: '灰分',
      key: 'Hf',
      width: String(scaleArtboardPx(colWidthBase.Hf)),
      align: 'right',
      formatter: formatNumCell('Hf'),
    },
    {
      name: '浮沉',
      childrens: [
        {
          name: '沉物',
          key: 'Cw',
          width: String(scaleArtboardPx(colWidthBase.Cw)),
          align: 'right',
          formatter: formatNumCell('Cw'),
        },
        {
          name: '浮物',
          key: 'Fw',
          width: String(scaleArtboardPx(colWidthBase.Fw)),
          align: 'right',
          formatter: formatNumCell('Fw'),
        },
        {
          name: '中间物',
          key: 'Zjw',
          width: String(scaleArtboardPx(colWidthBase.Zjw)),
          align: 'right',
          formatter: formatNumCell('Zjw'),
        },
      ],
    },
    {
      name: '备注',
      key: 'Remark',
      width: String(scaleArtboardPx(colWidthBase.Remark)),
      align: 'center',
    },
    {
      name: '创建时间',
      key: 'CreateDate',
      width: String(scaleArtboardPx(colWidthBase.CreateDate)),
      align: 'center',
      formatter: formatDateTimeCell,
    },
    {
      name: '创建人',
      key: 'UserName',
      width: String(scaleArtboardPx(colWidthBase.UserName)),
      align: 'center',
    },
  ]
}

const tableParams = ref({
  url: '/api/Quality/GetQualityProcessCoalPage',
  pageParam: 'PageIndex',
  pageList: [20, 50, 100],
  initialPageIndex: 1,
  initialPageSize: 20,
  listQuery: {
    CoalName: '',
    DateRange: [defaultStartDate, defaultEndDate],
  },
  toolbarWidth: scaleArtboardPx(160, 140),
  toolbar: [
    {
      methods: 'handleEdit',
      name: '编辑',
      type: 'primary',
      iconame: 'svg-icon:jurs-edit',
    },
    {
      methods: 'handleDelete',
      name: '删除',
      type: 'danger',
      iconame: 'svg-icon:jurs-delete',
    },
  ],
  columns: buildTableColumns(),
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    CoalName: query.coalName || '',
    DateRange: [query.startDate || defaultStartDate, query.endDate || defaultEndDate],
  }
}

async function reloadTable() {
  await nextTick()
  return tablepage.value?.reloadTable()
}

async function reloadTableAndChart() {
  syncTableListQuery()
  await reloadTable()
  await trendChartRef.value?.refresh()
}

function handleButtonEvent(row, methods) {
  if (methods === 'handleEdit') entryDialogRef.value?.openEdit(row)
  else if (methods === 'handleDelete') removeRow(row)
}

const sectionActionButtons = computed(() => [
  {
    key: 'add',
    tip: '新增记录',
    className: 'cm-icon-btn--add',
    icon: Plus,
    handler: () => entryDialogRef.value?.openCreate(),
  },
  {
    key: 'import',
    tip: '批量导入',
    className: 'cm-icon-btn--import',
    icon: Upload,
    handler: () => importInputRef.value?.click(),
  },
  {
    key: 'template',
    tip: '下载导入模板',
    className: 'cm-icon-btn--template',
    icon: Document,
    handler: downloadTpl,
  },
  {
    key: 'export',
    tip: '导出 Excel',
    className: 'cm-icon-btn--export',
    icon: Download,
    handler: exportExcel,
    loading: exportLoading.value,
  },
])

async function fetchPage(pageIndex, pageSize) {
  const r = await GetQualityProcessCoalPage({
    CoalName: query.coalName || '',
    DateRange: [query.startDate, query.endDate],
    PageIndex: pageIndex,
    PageSize: pageSize,
  })
  return parseQualityProcessCoalPage(r)
}

function toExportRow(row) {
  return {
    date: row.Date ? moment(row.Date).format('YYYY-MM-DD') : '',
    time: row.Time,
    coalName: row.CoalName,
    sf: row.Sf,
    hf: row.Hf,
    cw: row.Cw,
    fw: row.Fw,
    zjw: row.Zjw,
    remark: row.Remark,
  }
}

async function exportExcel() {
  exportLoading.value = true
  try {
    const all = []
    let pageIndex = 1
    const pageSize = 500
    while (true) {
      const page = await fetchPage(pageIndex, pageSize)
      all.push(...page.rows)
      if (all.length >= page.total || page.rows.length < pageSize) break
      pageIndex++
    }
    exportToExcel(
      `生产过程检测_${moment().format('YYYYMMDDHHmm')}.xlsx`,
      '数据',
      PROCESS_COAL_COLUMN_DEFS,
      all.map(toExportRow)
    )
    ElMessage.success('已导出 Excel')
  } catch (e) {
    ElMessage.error(e?.message || '导出失败')
  } finally {
    exportLoading.value = false
  }
}

function downloadTpl() {
  exportProcessCoalImportTemplate()
}

function onImportFile(ev) {
  const input = ev.target
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  importDialogRef.value?.open(file)
}

function onImportDone(d) {
  if (d?.dateMin && d?.dateMax) {
    query.startDate = d.dateMin
    query.endDate = d.dateMax
  }
  reloadTableAndChart()
}

async function removeRow(row) {
  try {
    const r = await DelQualityProcessCoal(row.Id)
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '删除失败')
      return
    }
    ElMessage.success('已删除')
    await reloadTableAndChart()
  } catch (e) {
    ElMessage.error(e?.message || '删除失败')
  }
}

onMounted(async () => {
  syncTableListQuery()
  await nextTick()
  await trendChartRef.value?.refresh()
})
</script>

<style scoped lang="less">
.cm-page {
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
  flex: 0.9;
}

.process-coal {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.process-coal--chart {
  .cm-block-title {
    flex-shrink: 0;
  }

  .cm-chart-wrap {
    flex: 1;
    min-height: calc(200 * 100vh / var(--design-h));
  }
}

.cm-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.process-coal--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage .el-table),
  :deep(.v-tablepage .el-table__header),
  :deep(.v-tablepage .el-table__body) {
    width: 100% !important;
  }
}

.cm-hidden-input {
  display: none;
}

.cm-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.cm-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.cm-section__title {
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

.cm-section__actions {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.cm-icon-btn-trigger {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.cm-icon-btn {
  --cm-icon-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --cm-icon-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--cm-icon-btn-size) !important;
  height: var(--cm-icon-btn-size) !important;
  min-width: var(--cm-icon-btn-size) !important;
  padding: var(--cm-icon-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  border-width: 1px;
  border-style: solid;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.cm-icon-btn--add,
.cm-icon-btn--template {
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

.cm-icon-btn--import {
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

.cm-icon-btn--export {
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

.cm-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.cm-block-title {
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

.cm-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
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

.cm-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.cm-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.cm-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.cm-inline-chart {
  position: relative;
  z-index: 0;
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;

  :deep(.process-coal-inline-trend) {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: calc(180 * 100vh / var(--design-h));
  }

  :deep(.chart-hint) {
    flex-shrink: 0;
    margin: calc(4 * 100vh / var(--design-h)) 0 0;
    padding: 0 calc(12 * 100vw / var(--design-w));
    font-size: max(10px, calc(11 * 100vw / var(--design-w)));
    color: #909399;
    line-height: 1.35;
    text-align: center;
  }

  :deep(.ct-chart) {
    flex: 1;
    width: 100%;
    box-sizing: border-box;
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    min-height: calc(160 * 100vh / var(--design-h)) !important;
    height: 100% !important;
  }
}
</style>
