<template>
  <div class="cm-page">
    <!-- 上：筛选 + 历史数据 -->
    <el-card shadow="never" class="page-card page-card--data">
      <div class="commercial-coal commercial-coal--data">
        <h2 class="cm-title">商品煤化验</h2>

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

    <!-- 下：图表展示 -->
    <el-card shadow="never" class="page-card page-card--chart">
      <div class="commercial-coal commercial-coal--chart">
        <div class="cm-block-title">图表展示</div>
        <div class="cm-chart-wrap">
          <div class="cm-chart-wrap__accent cm-chart-wrap__accent--tl"></div>
          <div class="cm-chart-wrap__accent cm-chart-wrap__accent--br"></div>
          <CoalInlineTrendChart ref="trendChartRef" data-type="commercial" :query="query" class="cm-inline-chart" />
        </div>
      </div>
    </el-card>

    <CommercialEntryDialog ref="entryDialogRef" @saved="reloadTableAndChart" />

    <Dialog v-model="auditDlgVisible" title="审核" width="480px" destroy-on-close @closed="auditRemark = ''">
      <p v-if="auditTarget" class="cm-audit-tip">批次号：<strong>{{ auditTarget.batchNo }}</strong></p>
      <el-input v-model="auditRemark" type="textarea" :rows="3" placeholder="审核意见（通过选填；驳回必填）" />
      <template #footer>
        <el-button @click="auditDlgVisible = false">取消</el-button>
        <el-button type="danger" @click="submitAudit(2)">驳回</el-button>
        <el-button type="success" @click="submitAudit(1)">通过</el-button>
      </template>
    </Dialog>

    <CommercialImportDialog ref="importDialogRef" @done="onImportDone" />
  </div>
</template>

<script setup lang="ts">
import { Dialog } from '@/components/Dialog'
import { Document, Download, Plus, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElTooltip } from 'element-plus'
import moment from 'moment'
import CommercialImportDialog from './CommercialImportDialog.vue'
import CommercialEntryDialog from './CommercialEntryDialog.vue'
import CoalInlineTrendChart from '../components/CoalInlineTrendChart.vue'
import {
  coalCommercialDelete,
  coalAuditCommercial,
  coalAuditPermissionMe,
} from '@/api/coalQuality'
import {
  COMMERCIAL_COLUMN_DEFS,
  exportCommercialImportTemplate,
  downloadCoalBlob,
} from '@/utils/coalExcel'

const perm = reactive({
  canRecord: true,
})

const exportLoading = ref(false)
const tablepage = ref<any>(null)
const importInputRef = ref<HTMLInputElement | null>(null)
const importDialogRef = ref<InstanceType<typeof CommercialImportDialog> | null>(null)
const entryDialogRef = ref<InstanceType<typeof CommercialEntryDialog> | null>(null)
const trendChartRef = ref<InstanceType<typeof CoalInlineTrendChart> | null>(null)

const productOptionList = ref<string[]>([])
const specOptionList = ref<string[]>([])

const defaultStartDate = moment().startOf('month').format('YYYY-MM-DD')
const defaultEndDate = moment().format('YYYY-MM-DD')

const query = reactive({
  startDate: defaultStartDate as string | undefined,
  endDate: defaultEndDate as string | undefined,
  productType: '',
  specification: '',
  receiver: '',
  batchNo: '',
  auditStatus: undefined as number | undefined,
})

const auditStatusOptions = [
  { label: '待审核', value: 0 },
  { label: '已审核', value: 1 },
  { label: '已驳回', value: 2 },
]

const searchList = computed(() => ({
  quck: [
    {
      type: 'input',
      label: '批次',
      key: 'batchNo',
      placeholder: '请输入批次号',
      isclarable: true,
      default: '',
    },
    {
      type: 'select',
      label: '品种',
      key: 'productType',
      placeholder: '全部',
      isclarable: true,
      width: 140,
      options: productOptionList.value.map((p) => ({ label: p, value: p })),
      default: undefined,
    },
    {
      type: 'select',
      label: '规格',
      key: 'specification',
      placeholder: '全部',
      isclarable: true,
      width: 120,
      options: specOptionList.value.map((p) => ({ label: p, value: p })),
      default: undefined,
    },
    {
      type: 'timepick',
      label: '发运日期',
      key: 'shipDateRange',
      default: [defaultStartDate, defaultEndDate],
      isclarable: false,
    },
    {
      type: 'input',
      label: '收货人',
      key: 'receiver',
      placeholder: '模糊',
      isclarable: true,
      default: '',
    },
    {
      type: 'select',
      label: '审核状态',
      key: 'auditStatus',
      placeholder: '全部',
      isclarable: true,
      width: 120,
      options: auditStatusOptions,
      default: undefined,
    },
  ],
}))

function parseAuditStatus(v: unknown): number | undefined {
  if (v === 0 || v === 1 || v === 2) return v
  return undefined
}

function search(data: Record<string, unknown>) {
  const range = data.shipDateRange
  if (Array.isArray(range) && range.length >= 2) {
    query.startDate = String(range[0] ?? '')
    query.endDate = String(range[1] ?? '')
  }
  query.batchNo = String(data.batchNo ?? '').trim()
  query.productType = data.productType != null && data.productType !== '' ? String(data.productType) : ''
  query.specification =
    data.specification != null && data.specification !== '' ? String(data.specification) : ''
  query.receiver = String(data.receiver ?? '').trim()
  query.auditStatus = parseAuditStatus(data.auditStatus)
  onQuery()
}

const colWidthBase: Record<string, number> = {
  batchNo: 120,
  productType: 100,
  specification: 90,
  shipDate: 110,
  receiver: 110,
  grossWeight: 88,
  netWeight: 88,
  truckCount: 70,
  ash: 92,
  moisture: 100,
  volatileVd: 100,
  volatileVdaf: 108,
  calorificValue: 120,
  sulfur: 120,
  yValue: 118,
  gValue: 118,
  profitLoss: 90,
  remark: 120,
}

const NUMERIC_KEYS = new Set([
  'grossWeight',
  'netWeight',
  'truckCount',
  'ash',
  'moisture',
  'volatileVd',
  'volatileVdaf',
  'calorificValue',
  'sulfur',
  'yValue',
  'gValue',
  'profitLoss',
])

function designBaseW() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--design-w').trim()
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 1920
}

function scaleArtboardPx(px: number, floor?: number) {
  const base = designBaseW()
  const w = window.innerWidth
  return Math.max(floor ?? Math.round(px * 0.65), Math.round((px * w) / base))
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatCellValue(val: unknown) {
  if (val == null || val === '') return '—'
  return escapeHtml(String(val))
}

function formatCommercialCell(key: string) {
  return (row: any) => {
    let content: string
    if (key === 'remark') {
      const remarkText = row.remark ? escapeHtml(String(row.remark)) : '—'
      const mark = row.violationFieldKeys?.length
        ? ' <span title="存在超标项" style="color:#e6a23c"> ⚠️</span>'
        : ''
      content = remarkText + mark
    } else {
      content = formatCellValue(row[key])
    }
    const violated = Array.isArray(row.violationFieldKeys) && row.violationFieldKeys.includes(key)
    if (violated) {
      return `<span class="coal-violation-cell">${content}</span>`
    }
    return content
  }
}

function formatAuditStatus(row: any) {
  const s = row.auditStatus
  if (s === 0) return '<span class="cm-audit-tag cm-audit-tag--warning">待审核</span>'
  if (s === 1) return '<span class="cm-audit-tag cm-audit-tag--success">已审核</span>'
  if (s === 2) return '<span class="cm-audit-tag cm-audit-tag--danger">已驳回</span>'
  return '—'
}

function buildCommercialTableColumns() {
  return [
    ...COMMERCIAL_COLUMN_DEFS.map((col) => ({
      name: col.title,
      key: col.key,
      width: String(scaleArtboardPx(colWidthBase[col.key] ?? 90)),
      fixed: col.key === 'batchNo' ? true : undefined,
      align: NUMERIC_KEYS.has(col.key) ? 'right' : 'center',
      formatter: formatCommercialCell(col.key),
    })),
    {
      name: '审核状态',
      key: 'auditStatus',
      width: String(scaleArtboardPx(100, 88)),
      align: 'center',
      formatter: formatAuditStatus,
    },
  ]
}

const tableParams = ref({
  url: '/api/coal/commercial/list',
  requestMethod: 'get',
  pageParam: 'pageIndex',
  pageList: [20, 50, 100],
  initialPageIndex: 1,
  initialPageSize: 20,
  listQuery: {
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    productType: undefined as string | undefined,
    specification: undefined as string | undefined,
    receiver: undefined as string | undefined,
    batchNo: undefined as string | undefined,
    auditStatus: undefined as number | undefined,
  },
  toolbarWidth: scaleArtboardPx(220, 180),
  toolbar: [] as any[],
  columns: buildCommercialTableColumns(),
})

function syncTableListQuery() {
  tableParams.value.listQuery = {
    startDate: query.startDate || undefined,
    endDate: query.endDate || undefined,
    productType: query.productType || undefined,
    specification: query.specification || undefined,
    receiver: query.receiver || undefined,
    batchNo: query.batchNo || undefined,
    auditStatus: query.auditStatus,
  } as typeof tableParams.value.listQuery
}

function syncToolbar() {
  const items: any[] = []
  if (perm.canRecord) {
    items.push({
      methods: 'handleEdit',
      name: '编辑',
      type: 'primary',
      iconame: 'svg-icon:jurs-edit',
      visible: (row: any) => row.auditStatus !== 1,
    })
  }
  items.push({
    methods: 'handleAudit',
    name: '审核',
    type: 'success',
    visible: (row: any) =>  row.auditStatus !== 1,
  })
  if (perm.canRecord) {
    items.push({
      methods: 'handleDelete',
      name: '删除',
      type: 'danger',
      iconame: 'svg-icon:jurs-delete',
      visible: (row: any) => row.auditStatus !== 1,
    })
  }
  tableParams.value.toolbar = items
}

function syncSelectOptions() {
  const data = tablepage.value?.getTableDataByFa() ?? []
  const ps = new Set<string>()
  const ss = new Set<string>()
  data.forEach((r: any) => {
    if (r.productType) ps.add(String(r.productType))
    if (r.specification) ss.add(String(r.specification))
  })
  productOptionList.value = [...ps].sort()
  specOptionList.value = [...ss].sort()
}

async function reloadTable() {
  await nextTick()
  return tablepage.value?.reloadTable()
}

async function reloadTableAndChart() {
  syncTableListQuery()
  await reloadTable()
  await nextTick()
  syncSelectOptions()
  await trendChartRef.value?.refresh()
}

function handleButtonEvent(row: any, methods: string) {
  if (methods === 'handleEdit') openEdit(row)
  else if (methods === 'handleAudit') openAudit(row)
  else if (methods === 'handleDelete') removeRow(row)
}

const sectionActionButtons = computed(() => {
  const list: {
    key: string
    tip: string
    className: string
    icon: typeof Plus
    handler: () => void
    loading?: boolean
  }[] = []
  if (perm.canRecord) {
    list.push({
      key: 'add',
      tip: '新增批次',
      className: 'cm-icon-btn--add',
      icon: Plus,
      handler: openCreate,
    })
    list.push({
      key: 'import',
      tip: '批量导入',
      className: 'cm-icon-btn--import',
      icon: Upload,
      handler: () => importInputRef.value?.click(),
    })
  }
  list.push(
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
    }
  )
  return list
})

async function loadPerm() {
  try {
    const r: any = await coalAuditPermissionMe()
    const d = r?.data ?? r
    perm.canRecord = d?.canRecordCommercial !== false
  } catch {
    /* 默认不限制 */
  }
  syncToolbar()
}

const auditDlgVisible = ref(false)
const auditTarget = ref<any>(null)
const auditRemark = ref('')

async function onQuery() {
  await reloadTableAndChart()
}

function openCreate() {
  entryDialogRef.value?.openCreate()
}

function openEdit(row: any) {
  if (row.auditStatus === 1) {
    ElMessage.warning('已审核的记录不可修改')
    return
  }
  entryDialogRef.value?.openEdit(row)
}

function openAudit(row: any) {
  auditTarget.value = row
  auditRemark.value = ''
  auditDlgVisible.value = true
}

async function submitAudit(status: 1 | 2) {
  if (!auditTarget.value?.id) return
  const remark = auditRemark.value?.trim() ?? ''
  if (status === 2 && !remark) {
    ElMessage.warning('驳回时请填写审核意见')
    return
  }
  try {
    await coalAuditCommercial(auditTarget.value.id, { status, remark: remark || undefined })
    ElMessage.success(status === 1 ? '已通过审核' : '已驳回')
    auditDlgVisible.value = false
    onQuery()
  } catch (e: any) {
    ElMessage.error(e?.message || '审核失败')
  }
}

async function exportExcel() {
  exportLoading.value = true
  try {
    await downloadCoalBlob(
      '/api/coal/commercial/export',
      { ...query } as Record<string, unknown>,
      `商品煤灰水质量表_${moment().format('YYYYMMDDHHmm')}.xlsx`
    )
    ElMessage.success('已导出 Excel')
  } catch (e: any) {
    ElMessage.error(e?.message || '导出失败')
  } finally {
    exportLoading.value = false
  }
}

function downloadTpl() {
  exportCommercialImportTemplate()
}

function onImportFile(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  importDialogRef.value?.open(file)
}

function onImportDone(d: any) {
  if (d?.dateMin && d?.dateMax) {
    query.startDate = d.dateMin
    query.endDate = d.dateMax
  }
  reloadTableAndChart()
}

async function removeRow(row: any) {
  try {
    await coalCommercialDelete(row.id)
    ElMessage.success('已删除')
    await reloadTableAndChart()
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  }
}

onMounted(async () => {
  syncTableListQuery()
  await loadPerm()
  await nextTick()
  await trendChartRef.value?.refresh()
  window.setTimeout(syncSelectOptions, 400)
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

.commercial-coal {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.commercial-coal--chart {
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

.commercial-coal--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.coal-violation-cell) {
    color: #f56c6c;
    font-weight: 600;
  }

  :deep(.cm-audit-tag) {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(18px, calc(20 * 100vh / var(--design-h)));
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    line-height: 1.2;
    border-radius: calc(4 * 100vw / var(--design-w));
    border: 1px solid transparent;
    white-space: nowrap;
  }

  :deep(.cm-audit-tag--warning) {
    color: var(--el-color-warning);
    background-color: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-5);
  }

  :deep(.cm-audit-tag--success) {
    color: var(--el-color-success);
    background-color: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-5);
  }

  :deep(.cm-audit-tag--danger) {
    color: var(--el-color-danger);
    background-color: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-5);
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

  :deep(.coal-inline-trend) {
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

.cm-audit-tip {
  margin: 0 0 calc(12 * 100vh / var(--design-h));
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  color: #606266;
}
</style>
