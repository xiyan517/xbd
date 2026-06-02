<template>
  <div class="cm-page">
    <el-card shadow="never" class="page-card">
      <div class="coal-dashboard">
        <h2 class="cm-title">煤质分析看板</h2>
        <div class="coal-dashboard__nav">
          <div class="db-tabs db-tabs--main">
            <button
              v-for="item in mainTabs"
              :key="item.name"
              type="button"
              class="db-tab"
              :class="{ 'db-tab--active': tab === item.name }"
              :title="item.label"
              @click="switchMainTab(item.name)"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        

        <div class="coal-dashboard__body">
      <section v-show="tab === 'compare'" class="coal-dashboard__panel">
        <CoalManualPairCompare ref="pairCompareRef" />
      </section>

      <section v-show="tab === 'rate'" class="coal-dashboard__panel">
        <p class="coal-dashboard__hint">
          仅统计商品煤化验数据。合格与否按「商品煤判定标准」中<strong>已启用</strong>的指标核对（可在标准页只启用灰分，或多项组合）。
          若尚未配置，请先到
          <el-button link type="primary" @click="tab = 'standards'">商品煤判定标准</el-button>
          页签维护并保存。
        </p>
        <div class="db-toolbar">
          <div class="db-tabs">
            <button type="button" class="db-tab" :class="{ 'db-tab--active': rateDim === 'product' }" @click="setRateDim('product')">按品种</button>
            <button type="button" class="db-tab" :class="{ 'db-tab--active': rateDim === 'month' }" @click="setRateDim('month')">按月份</button>
            <button type="button" class="db-tab" :class="{ 'db-tab--active': rateDim === 'receiver' }" @click="setRateDim('receiver')">按收货人</button>
          </div>
          <div class="db-toolbar__actions">
            <el-button plain class="db-toolbar__btn db-toolbar__btn--export" @click="exportRateExcel">导出</el-button>
            <el-button plain class="db-toolbar__btn db-toolbar__btn--config" @click="tab = 'standards'">配置标准</el-button>
          </div>
        </div>
        <SearchBox
          class="coal-dashboard__rate-search"
          :search-list="rateSearchList"
          @search="onRateSearch"
          @reset="onRateReset"
        />
        <div class="coal-dashboard__rate-body">
          <div class="coal-dashboard__rate-section">
            <div class="cm-section__head">
              <div class="cm-section__title">合格率趋势</div>
            </div>
            <div class="cm-chart-wrap coal-dashboard__rate-chart-wrap">
              <div class="cm-chart-wrap__accent cm-chart-wrap__accent--tl"></div>
              <div class="cm-chart-wrap__accent cm-chart-wrap__accent--br"></div>
              <div ref="rateChartRef" class="coal-dashboard__rate-chart"></div>
            </div>
          </div>

          <div class="coal-dashboard__rate-section">
            <div class="cm-section__head">
              <div class="cm-section__title">统计明细</div>
            </div>
            <div class="coal-dashboard__rate-table-wrap">
              <TablePage
                ref="rateTableRef"
                class="coal-dashboard__rate-table cm-table-area page-card__table"
                :table-params="rateTableParams"
                :row-number="false"
              />
            </div>
          </div>
        </div>
      </section>

      <section v-show="tab === 'alarm'" class="coal-dashboard__panel coal-dashboard__panel--alarm">
        <div class="db-toolbar">
          <div class="db-toolbar__actions">
            <el-button plain class="db-toolbar__btn db-toolbar__btn--export" @click="exportAlarmExcel">导出</el-button>
          </div>
        </div>
        <SearchBox
          :key="alarmFilter.dataType"
          class="coal-dashboard__alarm-search"
          :search-list="alarmSearchList"
          @search="onAlarmSearch"
          @reset="onAlarmReset"
        />
        <div v-if="topViolationKeys.length || topProducts.length" class="coal-dashboard__alarm-summary">
          <div v-if="topViolationKeys.length" class="coal-dashboard__alarm-summary-row">
            <span class="coal-dashboard__alarm-summary-label">超标 TOP 指标</span>
            <div class="coal-dashboard__alarm-summary-tags">
              <el-tag
                v-for="t in topViolationKeys"
                :key="t.key"
                size="small"
                class="coal-dashboard__alarm-tag"
              >
                {{ formatViolationFieldLabel(t.key) }} ({{ t.count }})
              </el-tag>
            </div>
          </div>
          <div v-if="topProducts.length" class="coal-dashboard__alarm-summary-row">
            <span class="coal-dashboard__alarm-summary-label">超标 TOP 品种</span>
            <div class="coal-dashboard__alarm-summary-tags">
              <el-tag
                v-for="t in topProducts"
                :key="t.productType"
                type="warning"
                size="small"
                class="coal-dashboard__alarm-tag"
              >
                {{ t.productType }} ({{ t.count }})
              </el-tag>
            </div>
          </div>
        </div>
        <div class="coal-dashboard__alarm-table-wrap">
          <TablePage
            ref="alarmTableRef"
            class="coal-dashboard__alarm-table cm-table-area page-card__table"
            :table-params="alarmTableParams"
            :row-number="false"
          />
        </div>
      </section>

      <section v-show="tab === 'forecast'" class="coal-dashboard__panel">
        <CoalForecastPanel ref="forecastRef" />
      </section>


      <section v-show="tab === 'standards'" class="coal-dashboard__panel">
        <CoalStandardsPanel ref="standardsRef" />
      </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import moment from 'moment'
import { ElMessage } from 'element-plus'
import {
  coalQualifiedRate,
  coalAlarms,
} from '@/api/coalQuality'
import { exportToExcel } from '@/utils/coalExcel'
import {
  formatCoalDataType,
  formatViolationFieldKeys,
  formatViolationFieldLabel,
} from '@/utils/coalStandardMetrics'
import CoalManualPairCompare from './CoalManualPairCompare.vue'
import CoalStandardsPanel from './CoalStandardsPanel.vue'
import CoalForecastPanel from './CoalForecastPanel.vue'

type DataType = 'commercial' | 'raw'

function defaultDateRange() {
  return {
    startDate: moment().startOf('month').format('YYYY-MM-DD'),
    endDate: moment().format('YYYY-MM-DD'),
  }
}

function makeScopeFilter() {
  const d = defaultDateRange()
  return reactive({
    dataType: 'commercial' as DataType,
    startDate: d.startDate,
    endDate: d.endDate,
    keyword: '',
    specification: '',
    receiver: '',
    batchNo: '',
  })
}

function buildScopeQuery(f: ReturnType<typeof makeScopeFilter>): Record<string, unknown> {
  const q: Record<string, unknown> = {
    dataType: f.dataType,
    startDate: f.startDate || undefined,
    endDate: f.endDate || undefined,
    batchNo: f.batchNo?.trim() || undefined,
  }
  if (f.dataType === 'commercial') {
    q.productType = f.keyword?.trim() || undefined
    q.specification = f.specification?.trim() || undefined
    q.receiver = f.receiver?.trim() || undefined
  } else {
    q.mineName = f.keyword?.trim() || undefined
  }
  return q
}

const tab = ref('compare')

const mainTabs = [
  { name: 'compare', label: '对比分析' },
  { name: 'rate', label: '合格率统计' },
  { name: 'alarm', label: '超标预警' },
  { name: 'forecast', label: '月度预测' },
  { name: 'standards', label: '商品煤判定标准' },
]

function switchMainTab(name) {
  tab.value = name
}
const pairCompareRef = ref<InstanceType<typeof CoalManualPairCompare> | null>(null)
const standardsRef = ref<InstanceType<typeof CoalStandardsPanel> | null>(null)
const forecastRef = ref<InstanceType<typeof CoalForecastPanel> | null>(null)
const rateChartRef = ref<HTMLElement | null>(null)
const rateTableRef = ref<any>(null)
const alarmTableRef = ref<any>(null)
let rateChart: echarts.ECharts | null = null

const rateFilter = reactive({
  ...defaultDateRange(),
  keyword: '',
  specification: '',
  receiver: '',
  batchNo: '',
})
const alarmFilter = makeScopeFilter()

const rateDim = ref('product')

const rateSearchList = computed(() => {
  const d = defaultDateRange()
  return {
    quck: [
      {
        type: 'timepick',
        label: '发运日期',
        key: 'shipDateRange',
        default: [d.startDate, d.endDate],
        isclarable: false,
      },
      {
        type: 'input',
        label: '品种',
        key: 'keyword',
        placeholder: '模糊',
        isclarable: true,
        default: '',
      },
      {
        type: 'input',
        label: '规格',
        key: 'specification',
        placeholder: '模糊',
        isclarable: true,
        default: '',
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
        type: 'input',
        label: '批次',
        key: 'batchNo',
        placeholder: '模糊',
        isclarable: true,
        default: '',
      },
    ],
  }
})

function onRateSearch(data) {
  const range = data.shipDateRange
  if (Array.isArray(range) && range.length >= 2) {
    rateFilter.startDate = String(range[0] ?? '')
    rateFilter.endDate = String(range[1] ?? '')
  }
  rateFilter.keyword = String(data.keyword ?? '').trim()
  rateFilter.specification = String(data.specification ?? '').trim()
  rateFilter.receiver = String(data.receiver ?? '').trim()
  rateFilter.batchNo = String(data.batchNo ?? '').trim()
  loadRate()
}

function onRateReset() {
  rateDim.value = 'product'
  const d = defaultDateRange()
  rateFilter.startDate = d.startDate
  rateFilter.endDate = d.endDate
  rateFilter.keyword = ''
  rateFilter.specification = ''
  rateFilter.receiver = ''
  rateFilter.batchNo = ''
}

function setRateDim(dim) {
  rateDim.value = dim
  loadRate()
}
const rateRows = ref<any[]>([])

const rateTableParams = computed(() => ({
  hidePagination: true,
  rows: rateRows.value,
  columns: [
    { name: '维度', key: 'key', align: 'center' },
    { name: '条数', key: 'total', align: 'right' },
    { name: '合格条数', key: 'qualified', align: 'right' },
    { name: '合格率%', key: 'rate', align: 'right' },
  ],
}))

const alarmMetricOptions = [
  { label: '灰分', value: 'ash' },
  { label: '全水分', value: 'moisture' },
  { label: '硫分', value: 'sulfur' },
  { label: '发热量', value: 'calorificValue' },
  { label: 'G值', value: 'gValue' },
  { label: 'Y值', value: 'yValue' },
]

const alarmSearchList = computed(() => {
  const d = defaultDateRange()
  const isRaw = alarmFilter.dataType === 'raw'
  const quck: Record<string, unknown>[] = [
    {
      type: 'select',
      label: '数据类型',
      key: 'dataType',
      isclarable: false,
      default: alarmFilter.dataType,
      options: [
        { label: '商品煤', value: 'commercial' },
        { label: '原煤', value: 'raw' },
      ],
    },
    {
      type: 'timepick',
      label: isRaw ? '日期' : '发运日期',
      key: 'dateRange',
      default: [alarmFilter.startDate || d.startDate, alarmFilter.endDate || d.endDate],
      isclarable: false,
    },
  ]
  // if (!isRaw) {
  //   quck.push(
  //     {
  //       type: 'input',
  //       label: '规格',
  //       key: 'specification',
  //       placeholder: '模糊',
  //       isclarable: true,
  //       default: alarmFilter.specification,
  //     },
  //     {
  //       type: 'input',
  //       label: '收货人',
  //       key: 'receiver',
  //       placeholder: '模糊',
  //       isclarable: true,
  //       default: alarmFilter.receiver,
  //     }
  //   )
  // }
  quck.push(
    {
      type: 'input',
      label: '批次',
      key: 'batchNo',
      placeholder: '模糊',
      isclarable: true,
      default: alarmFilter.batchNo,
    },
    {
      type: 'select',
      label: '超标字段',
      key: 'violationMetric',
      placeholder: '全部',
      isclarable: true,
      default: alarmMetricFilter.value,
      options: alarmMetricOptions,
    }
  )
  return { quck }
})

function onAlarmSearch(data: Record<string, unknown>) {
  alarmFilter.dataType = data.dataType === 'raw' ? 'raw' : 'commercial'
  const range = data.dateRange
  if (Array.isArray(range) && range.length >= 2) {
    alarmFilter.startDate = String(range[0] ?? '')
    alarmFilter.endDate = String(range[1] ?? '')
  }
  alarmFilter.keyword = String(data.keyword ?? '').trim()
  alarmFilter.specification = String(data.specification ?? '').trim()
  alarmFilter.receiver = String(data.receiver ?? '').trim()
  alarmFilter.batchNo = String(data.batchNo ?? '').trim()
  alarmMetricFilter.value = data.violationMetric ? String(data.violationMetric) : ''
  loadAlarms()
}

function onAlarmReset() {
  alarmFilter.dataType = 'commercial'
  resetScopeFilter(alarmFilter)
  alarmMetricFilter.value = ''
}

const alarmTableParams = computed(() => {
  const columns: Record<string, unknown>[] = [
    {
      name: '类型',
      key: 'dataType',
      width: 90,
      align: 'center',
      formatter: (row: any) => formatCoalDataType(row.dataType),
    },
  ]
  if (alarmFilter.dataType === 'commercial') {
    columns.push({ name: '品种', key: 'productType', width: 120, align: 'center' })
  }
  columns.push(
    { name: '批次', key: 'batchNo', width: 140, align: 'center' },
    {
      name: '日期',
      key: '_date',
      width: 120,
      align: 'center',
      formatter: (row: any) => row.shipDate || row.testDate || '-',
    },
    { name: '矿别', key: 'mineName', width: 100, align: 'center' },
    {
      name: '超标指标',
      key: 'violationFieldKeys',
      width: 140,
      align: 'center',
      formatter: (row: any) => formatViolationFieldKeys(row.violationFieldKeys),
    },
    {
      name: '超标说明',
      key: 'messages',
      minWidth: 280,
      align: 'left',
      formatter: (row: any) => (row.messages || []).join('；') || '—',
    }
  )
  return {
    hidePagination: true,
    rows: alarmRows.value,
    columns,
  }
})

const alarmRows = ref<any[]>([])
const alarmMetricFilter = ref('')
const topViolationKeys = ref<{ key: string; count: number }[]>([])
const topProducts = ref<{ productType: string; count: number }[]>([])
function unwrap(res: any) {
  if (res?.code != null && res.code !== 200) throw new Error(res.msg || '请求失败')
  return res?.data ?? res
}

function resetScopeFilter(f: ReturnType<typeof makeScopeFilter>) {
  const d = defaultDateRange()
  f.startDate = d.startDate
  f.endDate = d.endDate
  f.keyword = ''
  f.specification = ''
  f.receiver = ''
  f.batchNo = ''
}

async function loadRate() {
  const q: Record<string, unknown> = {
    dataType: 'commercial',
    dimension: rateDim.value,
    startDate: rateFilter.startDate || undefined,
    endDate: rateFilter.endDate || undefined,
    productType: rateFilter.keyword?.trim() || undefined,
    specification: rateFilter.specification?.trim() || undefined,
    receiver: rateFilter.receiver?.trim() || undefined,
    batchNo: rateFilter.batchNo?.trim() || undefined,
  }
  const res = unwrap(await coalQualifiedRate(q))
  rateRows.value = Array.isArray(res) ? res : []
  await nextTick()
  rateTableRef.value?.reloadTable?.()
  if (!rateChartRef.value) return
  if (!rateChart) rateChart = echarts.init(rateChartRef.value)
  const keys = rateRows.value.map((r: any) => r.key)
  const rates = rateRows.value.map((r: any) => r.rate)
  rateChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 24, bottom: keys.some((k) => String(k).length > 6) ? 72 : 48 },
    xAxis: { type: 'category', data: keys, axisLabel: { rotate: keys.some((k) => String(k).length > 6) ? 35 : 0 } },
    yAxis: { type: 'value', name: '合格率%', max: 100 },
    series: [{ type: 'bar', name: '合格率%', data: rates, itemStyle: { color: '#409eff' } }],
  })
  rateChart.resize()
}

function exportRateExcel() {
  exportToExcel(`合格率统计_${moment().format('YYYYMMDDHHmm')}`, '合格率', [
    { key: 'key', title: '维度' },
    { key: 'total', title: '条数' },
    { key: 'qualified', title: '合格条数' },
    { key: 'rate', title: '合格率%' },
  ], rateRows.value as any[])
  ElMessage.success('已导出')
}

async function loadAlarms() {
  const res = unwrap(
    await coalAlarms({
      ...buildScopeQuery(alarmFilter),
      pageIndex: 1,
      pageSize: 500,
      violationMetric: alarmMetricFilter.value || undefined,
    })
  )
  alarmRows.value = (res?.alarms ?? []).map((r: any) => ({
    ...r,
    bgClass: r?.violationFieldKeys?.length ? 'alarm-row-warn' : '',
  }))
  topViolationKeys.value = res?.topViolationKeys ?? []
  topProducts.value = res?.topProductTypes ?? []
  await nextTick()
  alarmTableRef.value?.reloadTable?.()
}

function exportAlarmExcel() {
  const rows = alarmRows.value.map((r: any) => ({
    dataType: formatCoalDataType(r.dataType),
    productType: r.productType ?? '',
    batchNo: r.batchNo,
    date: r.shipDate || r.testDate || '',
    mineName: r.mineName ?? '',
    violationFieldKeys: formatViolationFieldKeys(r.violationFieldKeys),
    messages: (r.messages || []).join('；'),
  }))
  exportToExcel(`超标预警_${moment().format('YYYYMMDDHHmm')}`, '预警', [
    { key: 'dataType', title: '类型' },
    { key: 'productType', title: '品种' },
    { key: 'batchNo', title: '批次' },
    { key: 'date', title: '日期' },
    { key: 'mineName', title: '矿别' },
    { key: 'violationFieldKeys', title: '超标指标' },
    { key: 'messages', title: '超标说明' },
  ], rows)
  ElMessage.success('已导出')
}

watch(tab, (v) => {
  if (v === 'rate') loadRate()
  if (v === 'alarm') loadAlarms()
  if (v === 'forecast') forecastRef.value?.queryForecastTab()
  if (v === 'standards') standardsRef.value?.loadAll()
})

onMounted(() => {
  if (tab.value === 'rate') loadRate()
  else if (tab.value === 'alarm') loadAlarms()
  else if (tab.value === 'forecast') forecastRef.value?.queryForecastTab()
})

onBeforeUnmount(() => {
  rateChart?.dispose()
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

.coal-dashboard {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.cm-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.coal-dashboard__nav {
  flex-shrink: 0;
  min-width: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.db-tabs--main {
  display: inline-flex;
  align-items: stretch;
  align-self: flex-start;
  flex-shrink: 0;
  max-width: 100%;
  flex-wrap: wrap;
}

.db-tabs--main .db-tab {
  flex: 0 1 auto;
  min-width: calc(88 * 100vw / var(--design-w));
  max-width: calc(160 * 100vw / var(--design-w));
  overflow: hidden;
  text-overflow: ellipsis;
}

.coal-dashboard__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.coal-dashboard__panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
}

.coal-dashboard__panel--alarm {
  .db-toolbar,
  .coal-dashboard__alarm-search,
  .coal-dashboard__alarm-summary {
    flex-shrink: 0;
  }
}

.coal-dashboard__hint {
  margin: 0 0 calc(12 * 100vh / var(--design-h));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.coal-dashboard__rate-search {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.coal-dashboard__alarm-search {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.coal-dashboard__alarm-summary {
  display: flex;
  flex-direction: column;
  margin: 0 0 calc(12 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.12);
  border-radius: calc(6 * 100vw / var(--design-w));
  background: #f8fafc;
}

.coal-dashboard__alarm-summary-row {
  display: flex;
  align-items: flex-start;
  gap: calc(12 * 100vw / var(--design-w));
  min-width: 0;

  & + & {
    margin-top: calc(10 * 100vh / var(--design-h));
    padding-top: calc(10 * 100vh / var(--design-h));
    border-top: 1px solid #ebeef5;
  }
}

.coal-dashboard__alarm-summary-label {
  flex-shrink: 0;
  width: calc(92 * 100vw / var(--design-w));
  min-width: 7em;
  padding-top: calc(2 * 100vh / var(--design-h));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.coal-dashboard__alarm-summary-tags {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(6 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.coal-dashboard__alarm-tag {
  margin: 0;
  height: auto;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.4;
  border-radius: calc(3 * 100vw / var(--design-w));
}

.coal-dashboard__alarm-table-wrap {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;

  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.el-table),
  :deep(.el-table__header),
  :deep(.el-table__body) {
    width: 100% !important;
  }
}

.coal-dashboard__alarm-table {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.coal-dashboard__rate-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  min-height: 0;
  min-width: 0;
}

.coal-dashboard__rate-section {
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  min-width: 0;

  &:last-child {
    flex: 1;
    min-height: 0;
  }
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

.coal-dashboard__rate-chart-wrap {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-height: calc(280 * 100vh / var(--design-h));
}

.coal-dashboard__rate-chart {
  position: relative;
  z-index: 0;
  width: 100%;
  height: calc(280 * 100vh / var(--design-h));
  min-height: 200px;
}

.coal-dashboard__rate-table-wrap {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: calc(200 * 100vh / var(--design-h));
  min-width: 0;

  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.el-table),
  :deep(.el-table__header),
  :deep(.el-table__body) {
    width: 100% !important;
  }
}

.coal-dashboard__rate-table {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.cm-chart-wrap {
  position: relative;
  box-sizing: border-box;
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

.coal-dashboard__chart {
  width: 100%;
  height: calc(280 * 100vh / var(--design-h));
  min-height: 200px;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.db-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.db-toolbar__actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;
  flex-shrink: 0;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.db-toolbar__btn {
  --el-button-size: max(26px, calc(28 * 100vh / var(--design-h)));
  box-sizing: border-box;
  min-height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  padding: 0 calc(12 * 100vw / var(--design-w)) !important;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  border-radius: calc(4 * 100vw / var(--design-w));
  border-width: 1px;
  font-weight: 400;
}

.db-toolbar__btn--export {
  background: #edf9f0;
  border-color: #8fd4a0;
  color: #2e7d32;

  &:hover,
  &:focus {
    background: #dff5e6;
    border-color: #5cb86e;
    color: #256628;
  }
}

.db-toolbar__btn--config {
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

.db-tabs {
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

.db-tab {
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

  &:hover:not(.db-tab--active) {
    color: #606266;
  }
}

.db-tab--active {
  background: #e8f4ff;
  color: #1890ff;
  font-weight: 500;

  &:first-child {
    border-radius: calc(3 * 100vw / var(--design-w)) 0 0 calc(3 * 100vw / var(--design-w));
  }

  &:last-child {
    border-radius: 0 calc(3 * 100vw / var(--design-w)) calc(3 * 100vw / var(--design-w)) 0;
  }
}

.dashboard-title {
  margin: 0 0 12px;
  font-size: 20px;
  font-weight: 600;
}
:deep(.alarm-row-warn) {
  background-color: #fef0f0 !important;
}
</style>
