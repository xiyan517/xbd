<template>
  <section class="pair-compare">
    <p class="pair-compare__hint">
      两侧分别查询并<strong>各选一条</strong>记录后生成对比。列名与「原煤化验」「商品煤化验」一致；对比关系由您确认。
    </p>

    <el-row :gutter="16" class="pair-compare__pick-row">
      <el-col :xs="24" :lg="12">
        <div class="pair-compare__panel">
          <div class="cm-section__head">
            <div class="cm-section__title">原煤化验</div>
            <div class="pair-compare__status">
              <el-tag v-if="rawSelected" type="success" size="small">已选 1 条</el-tag>
              <el-tag v-else-if="rawRowCount === 1" type="info" size="small">共 1 条，请点击选中</el-tag>
              <el-tag v-else-if="rawRowCount > 1" type="warning" size="small">共 {{ rawRowCount }} 条，请点选一条</el-tag>
            </div>
          </div>
          <SearchBox
            class="pair-compare__search"
            :search-list="rawSearchList"
            @search="onRawSearch"
          />
          <div class="pair-compare__table-wrap">
            <TablePage
              ref="rawTableRef"
              class="pair-compare__table cm-table-area page-card__table"
              :table-params="rawTableParams"
              :row-number="false"
              @select-change="onRawPick"
            />
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :lg="12">
        <div class="pair-compare__panel">
          <div class="cm-section__head">
            <div class="cm-section__title">商品煤化验</div>
            <div class="pair-compare__status">
              <el-tag v-if="commSelected" type="success" size="small">已选 1 条</el-tag>
              <el-tag v-else-if="commRowCount === 1" type="info" size="small">共 1 条，请点击选中</el-tag>
              <el-tag v-else-if="commRowCount > 1" type="warning" size="small">共 {{ commRowCount }} 条，请点选一条</el-tag>
            </div>
          </div>
          <SearchBox
            class="pair-compare__search"
            :search-list="commSearchList"
            @search="onCommSearch"
          />
          <div class="pair-compare__table-wrap">
            <TablePage
              ref="commTableRef"
              class="pair-compare__table cm-table-area page-card__table"
              :table-params="commTableParams"
              :row-number="false"
              @select-change="onCommPick"
            />
          </div>
        </div>
      </el-col>
    </el-row>

    <div v-if="rawSelected && commSelected" class="pair-compare__result">
      <div class="cm-section__head">
        <div class="cm-section__title">对比结果</div>
      </div>

      <div class="pair-compare__desc">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="原煤">
            {{ rawSelected.testDate }} . {{ rawSelected.mineName }} . 批次 {{ rawSelected.batchNo }}
          </el-descriptions-item>
          <el-descriptions-item label="商品煤">
            {{ commSelected.shipDate }} . {{ commSelected.productType }} . 批次 {{ commSelected.batchNo }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <div class="cm-chart-wrap pair-compare__chart-wrap">
        <div class="cm-chart-wrap__accent cm-chart-wrap__accent--tl"></div>
        <div class="cm-chart-wrap__accent cm-chart-wrap__accent--br"></div>
        <div ref="barRef" class="pair-compare__chart cm-inline-chart"></div>
      </div>

      <div class="pair-compare__compare-table">
        <el-table :data="compareRows" size="small" class="pair-compare__inner-table">
          <el-table-column prop="label" label="指标"  align="center" header-align="center" />
          <el-table-column prop="raw" label="原煤化验" width="120" align="right" header-align="center" />
          <el-table-column prop="comm" label="商品煤化验" width="120" align="right" header-align="center" />
          <el-table-column prop="diff" label="差值(原煤-商品煤)" width="130" align="right" header-align="center" />
          <el-table-column prop="note" label="说明" min-width="120" align="center" header-align="center" />
        </el-table>
      </div>
    </div>

    <el-empty v-else class="pair-compare__empty" description="请在左右两侧各选择一条化验记录" />
  </section>
</template>

<script setup>
import{ElEmpty,ElDescriptions,ElDescriptionsItem,ElTag} from 'element-plus'
import * as echarts from 'echarts'
import moment from 'moment'
import { RAW_COLUMN_DEFS, COMMERCIAL_COLUMN_DEFS, PAIR_COMPARE_METRICS } from '@/utils/coalExcel'

const defaultStartDate = moment().startOf('month').format('YYYY-MM-DD')
const defaultEndDate = moment().format('YYYY-MM-DD')

const RAW_NUMERIC_KEYS = new Set(['ash', 'volatileVd', 'sulfur', 'volatileVdaf', 'gValue', 'yValue'])
const COMM_NUMERIC_KEYS = new Set([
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

const rawQ = reactive({
  startDate: defaultStartDate,
  endDate: defaultEndDate,
  mineName: '',
  batchNo: '',
})
const commQ = reactive({
  startDate: defaultStartDate,
  endDate: defaultEndDate,
  batchNo: '',
  productType: '',
  specification: '',
})

const rawSearchList = computed(() => ({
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
      label: '矿别',
      key: 'mineName',
      placeholder: '请输入矿别',
      isclarable: true,
      default: '',
    },
    {
      type: 'input',
      label: '批次',
      key: 'batchNo',
      placeholder: '请输入批次',
      isclarable: true,
      default: '',
    },
  ],
}))

const commSearchList = computed(() => ({
  quck: [
    {
      type: 'timepick',
      label: '发运日期',
      key: 'shipDateRange',
      default: [defaultStartDate, defaultEndDate],
      isclarable: false,
    },
    {
      type: 'input',
      label: '批次',
      key: 'batchNo',
      placeholder: '请输入批次',
      isclarable: true,
      default: '',
    },
    {
      type: 'input',
      label: '品种',
      key: 'productType',
      placeholder: '请输入品种',
      isclarable: true,
      default: '',
    },
    {
      type: 'input',
      label: '规格',
      key: 'specification',
      placeholder: '请输入规格',
      isclarable: true,
      default: '',
    },
  ],
}))

function onRawSearch(data) {
  const range = data.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    rawQ.startDate = String(range[0] ?? '')
    rawQ.endDate = String(range[1] ?? '')
  }
  rawQ.mineName = String(data.mineName ?? '').trim()
  rawQ.batchNo = String(data.batchNo ?? '').trim()
  reloadRawTable()
}

function onCommSearch(data) {
  const range = data.shipDateRange
  if (Array.isArray(range) && range.length >= 2) {
    commQ.startDate = String(range[0] ?? '')
    commQ.endDate = String(range[1] ?? '')
  }
  commQ.batchNo = String(data.batchNo ?? '').trim()
  commQ.productType = String(data.productType ?? '').trim()
  commQ.specification = String(data.specification ?? '').trim()
  reloadCommTable()
}

const rawTableRef = ref(null)
const commTableRef = ref(null)
const rawRowCount = ref(0)
const commRowCount = ref(0)
const rawReloading = ref(false)
const commReloading = ref(false)
const rawSelected = ref(null)
const commSelected = ref(null)
const barRef = ref(null)
let barChart = null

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

function buildRawPickColumns() {
  return RAW_COLUMN_DEFS.map((col) => ({
    name: col.title,
    key: col.key,
    width: String(scaleArtboardPx(col.width ?? 88)),
    align: RAW_NUMERIC_KEYS.has(col.key) ? 'right' : 'center',
  }))
}

function buildCommPickColumns() {
  return COMMERCIAL_COLUMN_DEFS.map((col) => ({
    name: col.title,
    key: col.key,
    width: String(scaleArtboardPx(col.width ?? 88)),
    align: COMM_NUMERIC_KEYS.has(col.key) ? 'right' : 'center',
  }))
}

const rawTableParams = ref({
  url: '/api/coal/raw/list',
  requestMethod: 'get',
  pageParam: 'pageIndex',
  hidePagination: true,
  initialPageIndex: 1,
  initialPageSize: 100,
  listQuery: {
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    mineName: undefined,
    batchNo: undefined,
  },
  toolbar: [],
  columns: buildRawPickColumns(),
})

const commTableParams = ref({
  url: '/api/coal/commercial/list',
  requestMethod: 'get',
  pageParam: 'pageIndex',
  hidePagination: true,
  initialPageIndex: 1,
  initialPageSize: 100,
  listQuery: {
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    batchNo: undefined,
    productType: undefined,
    specification: undefined,
  },
  toolbar: [],
  columns: buildCommPickColumns(),
})

function normalizePickRow(row) {
  if (Array.isArray(row)) return row[0] ?? null
  return row || null
}

function syncRawTableListQuery() {
  rawTableParams.value.listQuery = {
    startDate: rawQ.startDate || undefined,
    endDate: rawQ.endDate || undefined,
    mineName: rawQ.mineName || undefined,
    batchNo: rawQ.batchNo || undefined,
  }
}

function syncCommTableListQuery() {
  commTableParams.value.listQuery = {
    startDate: commQ.startDate || undefined,
    endDate: commQ.endDate || undefined,
    batchNo: commQ.batchNo || undefined,
    productType: commQ.productType || undefined,
    specification: commQ.specification || undefined,
  }
}

async function reloadRawTable() {
  rawReloading.value = true
  rawSelected.value = null
  syncRawTableListQuery()
  await nextTick()
  await rawTableRef.value?.reloadTable()
  await nextTick()
  const rows = rawTableRef.value?.getTableDataByFa?.() ?? []
  rawRowCount.value = rows.length
  rawReloading.value = false
  if (rows.length === 1) onRawPick(rows[0])
}

async function reloadCommTable() {
  commReloading.value = true
  commSelected.value = null
  syncCommTableListQuery()
  await nextTick()
  await commTableRef.value?.reloadTable()
  await nextTick()
  const rows = commTableRef.value?.getTableDataByFa?.() ?? []
  commRowCount.value = rows.length
  commReloading.value = false
  if (rows.length === 1) onCommPick(rows[0])
}

function fmt(v) {
  if (v == null || v === '') return '—'
  const n = Number(v)
  return Number.isNaN(n) ? String(v) : n
}

function diffNum(a, b) {
  if (a == null || b == null || a === '' || b === '') return '—'
  const x = Number(a)
  const y = Number(b)
  if (Number.isNaN(x) || Number.isNaN(y)) return '—'
  return Math.round((x - y) * 100) / 100
}

function pctDrop(raw, comm) {
  const r = Number(raw)
  const c = Number(comm)
  if (!r || Number.isNaN(r) || Number.isNaN(c)) return ''
  const p = Math.round(((r - c) / r) * 10000) / 100
  return `相对原煤约 ${p}%`
}

function metricLabel(m) {
  if (m.commLabel && m.label !== m.commLabel) return `${m.label} / ${m.commLabel}`
  return m.label
}

const compareRows = computed(() => {
  const r = rawSelected.value
  const c = commSelected.value
  if (!r || !c) return []
  return PAIR_COMPARE_METRICS.map((m) => {
    const rawVal = m.commOnly ? null : r[m.key]
    const commVal = m.rawOnly ? null : c[m.key]
    return {
      key: m.key,
      label: metricLabel(m),
      raw: fmt(rawVal),
      comm: fmt(commVal),
      diff: rawVal != null && commVal != null && !m.commOnly && !m.rawOnly ? diffNum(rawVal, commVal) : '—',
      note: m.key === 'ash' || m.key === 'sulfur' ? pctDrop(rawVal, commVal) : '',
    }
  })
})

const barChartMetrics = computed(() =>
  PAIR_COMPARE_METRICS.filter((m) => !m.commOnly && !m.rawOnly)
)

function onRawPick(row) {
  if (rawReloading.value) return
  rawSelected.value = normalizePickRow(row)
}

function onCommPick(row) {
  if (commReloading.value) return
  commSelected.value = normalizePickRow(row)
}

watch(
  () => [rawSelected.value, commSelected.value],
  ([raw, comm]) => {
    if (!raw || !comm) return
    nextTick(() => {
      nextTick(() => renderBar())
    })
  },
)

function renderBar() {
  if (!barRef.value || !rawSelected.value || !commSelected.value) return
  if (!barChart) barChart = echarts.init(barRef.value)
  const r = rawSelected.value
  const c = commSelected.value
  const labels = barChartMetrics.value.map((m) => metricLabel(m))
  const keys = barChartMetrics.value.map((m) => m.key)
  barChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['原煤化验', '商品煤化验'] },
    grid: { left: 48, right: 24, bottom: keys.length > 4 ? 72 : 40 },
    xAxis: { type: 'category', data: labels, axisLabel: { rotate: 28, interval: 0 } },
    yAxis: { type: 'value' },
    series: [
      {
        name: '原煤化验',
        type: 'bar',
        itemStyle: { color: '#409eff' },
        data: keys.map((k) => (r[k] != null ? Number(r[k]) : null)),
      },
      {
        name: '商品煤化验',
        type: 'bar',
        itemStyle: { color: '#67c23a' },
        data: keys.map((k) => (c[k] != null ? Number(c[k]) : null)),
      },
    ],
  })
  barChart.resize()
}

onBeforeUnmount(() => {
  barChart?.dispose()
})

defineExpose({ searchRaw: reloadRawTable, searchComm: reloadCommTable })
</script>

<style scoped lang="less">
.pair-compare {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-height: 0;
}

.pair-compare__hint {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.pair-compare__pick-row {
  margin: 0 !important;
}

.pair-compare__panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  height: 100%;
  min-height: calc(360 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.18);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.06);
}

.cm-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  min-width: 0;
}

.cm-section__title {
  position: relative;
  min-width: 0;
  padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
  font-size: var(--app-section-title-font-size, max(14px, calc(15 * 100vw / var(--design-w))));
  font-weight: var(--app-section-title-font-weight, 600);
  line-height: 1.4;
  color: var(--app-section-title-color, #303133);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width, calc(3 * 100vw / var(--design-w)));
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.pair-compare__status {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: calc(6 * 100vw / var(--design-w));
}

.pair-compare__search {
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
}

.pair-compare__table-wrap {
  flex: 1;
  min-height: calc(180 * 100vh / var(--design-h));
  min-width: 0;
  display: flex;
  flex-direction: column;

  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.el-table),
  :deep(.el-table__header),
  :deep(.el-table__body) {
    width: 100% !important;
  }
}

.pair-compare__table {
  width: 100%;

  :deep(.el-table__body tr.current-row > .el-table__cell) {
    background-color: var(--el-color-danger-light-9) !important;
    color: var(--el-color-danger);
  }

  :deep(.el-table__body tr.current-row:hover > .el-table__cell) {
    background-color: var(--el-color-danger-light-8) !important;
  }
}

.pair-compare__result {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  padding-top: calc(4 * 100vh / var(--design-h));
}

.pair-compare__desc {
  width: fit-content;
  max-width: 100%;
  flex-shrink: 0;
  --pair-compare-desc-font-size: max(12px, calc(13 * 100vw / var(--design-w)));

  :deep(.el-descriptions),
  :deep(.el-descriptions__body),
  :deep(.el-descriptions__table) {
    width: auto;
    table-layout: auto;
  }

  :deep(.el-descriptions__label) {
    width: auto;
    min-width: calc(72 * 100vw / var(--design-w));
    background-color: #f5f8fc !important;
    font-size: var(--pair-compare-desc-font-size);
    font-weight: var(--app-section-title-font-weight, 600);
    color: var(--app-section-title-color, #303133);
  }

  :deep(.el-descriptions__content) {
    width: auto;
    max-width: calc(280 * 100vw / var(--design-w));
    font-size: var(--pair-compare-desc-font-size);
    line-height: 1.4;
    color: var(--app-section-title-color, #303133);
    white-space: pre-wrap;
    word-break: break-word;
  }
}

.pair-compare__chart-wrap {
  width: 100%;
}

.cm-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-height: calc(280 * 100vh / var(--design-h));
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

.cm-inline-chart,
.pair-compare__chart {
  position: relative;
  z-index: 0;
  flex: 1;
  width: 100%;
  min-height: calc(240 * 100vh / var(--design-h));
  height: calc(280 * 100vh / var(--design-h));
}

.pair-compare__compare-table {
  width: 100%;
  flex-shrink: 0;
}

.pair-compare__inner-table {
  width: 100%;
  max-width: 100%;
  --pair-compare-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));

  :deep(.el-table) {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: var(--app-list-table-header-bg);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
    --el-table-tr-bg-color: var(--app-list-table-row-bg);
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell),
  :deep(.el-table__footer-wrapper .el-table__cell) {
    border: none !important;
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg) !important;
    color: var(--app-section-title-color, #303133) !important;
    font-weight: var(--app-section-title-font-weight, 600);
    font-size: var(--pair-compare-table-font-size);
    text-align: center;
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color, #303133);
    font-size: var(--pair-compare-table-font-size);
    text-align: center;
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
    background-color: var(--app-list-table-row-bg) !important;
  }

  :deep(.el-table__body .el-table__cell.is-right > .cell) {
    text-align: right;
  }

  :deep(.el-table__body .el-table__cell.is-center > .cell) {
    text-align: center;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }
}

.pair-compare__empty {
  padding: calc(32 * 100vh / var(--design-h)) 0;
}
</style>
