<template>
  <div class="asset-center-page" v-loading="pageLoading">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="page-tip"
      title="档案来自机电设备台账；健康分来自本模块评分；检修计划来自全厂检修维护；使用率来自设备运行时间日汇总。"
    />
    <div class="asset-center__head">
      <div class="db-tabs db-tabs--sub">
        <button
          v-for="item in assetTabs"
          :key="item.name"
          type="button"
          class="db-tab"
          :class="{ 'db-tab--active': assetTab === item.name }"
          :title="item.label"
          @click="assetTab = item.name"
        >
          <span class="db-tab__label">{{ item.label }}</span>
        </button>
      </div>
      <SearchBox
        v-if="assetTab === 'archive'"
        class="asset-center__search"
        :search-list="archiveSearchList"
        :show-reset="true"
        :reset-search="true"
        @search="onArchiveSearch"
        @reset="onArchiveReset"
      />
      <SearchBox
        v-else-if="assetTab === 'maintain'"
        class="asset-center__search"
        :search-list="maintainSearchList"
        :show-reset="true"
        :reset-search="true"
        @search="onMaintainSearch"
        @reset="onMaintainReset"
      />
    </div>

    <div v-show="assetTab === 'archive'" class="asset-center__panel asset-center__panel--archive">
      <div class="sit-panel sit-panel--table asset-archive-table">
        <div class="asset-archive-table__body">
          <TablePage
            ref="archiveTableRef"
            class="asset-archive-table__page"
            :table-height="0"
            :table-params="archiveTableParams"
            @db-selected="openArchiveDetail"
            @button-handle="onArchiveTableAction"
          />
        </div>
      </div>

        <el-drawer
          v-model="archiveDetailVisible"
          title="设备数字档案"
          direction="rtl"
          :size="archiveDrawerSize"
          destroy-on-close
          class="archive-detail-drawer"
        >
          <div v-if="currentArchive" class="archive-detail-drawer__body">
            <div class="archive-detail-section">
              <div class="archive-detail-section__title">基本信息</div>
              <el-form
                class="archive-detail-form archive-detail-form--detail"
                :model="currentArchive"
                :label-width="archiveDetailLabelWidth"
                label-position="left"
              >
                <el-form-item label="编号：">
                  <span class="archive-detail-form__text">{{ currentArchive.code || '—' }}</span>
                </el-form-item>
                <el-form-item label="名称：">
                  <span class="archive-detail-form__text">{{ currentArchive.name || '—' }}</span>
                </el-form-item>
                <el-form-item label="型号：">
                  <span class="archive-detail-form__text">{{ currentArchive.model || '—' }}</span>
                </el-form-item>
                <el-form-item label="位置：">
                  <span class="archive-detail-form__text">{{ currentArchive.location || '—' }}</span>
                </el-form-item>
                <el-form-item label="投用日期：">
                  <span class="archive-detail-form__text">{{ currentArchive.commissionDate || '—' }}</span>
                </el-form-item>
                <el-form-item label="健康指数：">
                  <span class="archive-detail-form__text archive-detail-form__text--score">
                    {{ currentArchive.score ?? '—' }}
                  </span>
                </el-form-item>
                <el-form-item label="风险等级：">
                  <el-tag :type="statusTagType(currentArchive.healthStatus)" size="small" effect="plain">
                    {{ currentArchive.healthStatus || '—' }}
                  </el-tag>
                </el-form-item>
              </el-form>
            </div>

            <div class="archive-detail-section">
              <div class="archive-detail-section__title">当前测点（评分用）</div>
              <el-form
                class="archive-detail-form archive-detail-form--detail"
                :model="currentArchive"
                :label-width="archiveDetailLabelWidth"
                label-position="left"
              >
                <el-form-item label="温度：">
                  <span class="archive-detail-form__text">
                    {{ formatMetricValue(currentArchive._raw?.temperature, '℃') }}
                  </span>
                </el-form-item>
                <el-form-item label="振动：">
                  <span class="archive-detail-form__text">
                    {{ formatMetricValue(currentArchive._raw?.vibration, 'mm/s') }}
                  </span>
                </el-form-item>
                <el-form-item label="电流：">
                  <span class="archive-detail-form__text">
                    {{ formatMetricValue(currentArchive._raw?.current, 'A') }}
                  </span>
                </el-form-item>
                <el-form-item label="告警次数：">
                  <span class="archive-detail-form__text">
                    {{ currentArchive._raw?.alarmCount ?? 0 }} 次
                  </span>
                </el-form-item>
              </el-form>
            </div>

            <div class="archive-detail-section archive-detail-section--table">
              <div class="archive-detail-section__title">近期维护记录</div>
              <el-table
                :data="maintainRecords"
                class="archive-detail-drawer__table"
                size="small"
                empty-text="暂无维护记录"
              >
                <el-table-column prop="date" label="日期" align="center" header-align="center" width="110" />
                <el-table-column prop="type" label="类型" align="center" header-align="center" width="90" />
                <el-table-column prop="content" label="内容" align="center" header-align="center" min-width="160">
                  <template #default="{ row }">
                    <span class="archive-detail-drawer__cell-text" :title="row.content">
                      {{ row.content }}
                    </span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-drawer>
    </div>

    <div v-show="assetTab === 'report'" class="asset-center__panel asset-center__panel--report">
      <div class="report-charts-stack">
        <div class="sit-panel sit-panel--chart">
          <div class="ms-section__title ms-section__title--sub">
            停车次数 TOP
            <!-- （设备运行分析 · 停机统计） -->
          </div>
          <div class="ms-chart-wrap">
            <div ref="mtbfChartRef" class="ms-chart-slot chart-dom"></div>
          </div>
        </div>
        <div class="sit-panel sit-panel--chart">
          <div class="ms-section__title ms-section__title--sub">
            设备运行时间使用率
            <!-- （equipment_runtime_daily） -->
          </div>
          <div class="ms-chart-wrap">
            <div ref="oeeChartRef" class="ms-chart-slot chart-dom"></div>
          </div>
        </div>
      </div>
    </div>

    <div v-show="assetTab === 'maintain'" class="asset-center__panel asset-center__panel--maintain">
      <div class="sit-panel sit-panel--maintain asset-maintain-table">
        <div class="ms-section__title ms-section__title--sub">
          全厂检修计划
          <!-- （只读，数据来自 maintenance_plan） -->
        </div>
        <div class="asset-maintain-table__body">
          <TablePage
            ref="maintainTableRef"
            class="asset-maintain-table__page"
            :table-height="0"
            :table-params="maintainTableParams"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { ElDrawer } from 'element-plus'
import { healthDevices, downtimeFaultTop } from '../healthMonitoring'
import { fetchMaintenancePlans, fetchRuntimeUsageRows } from '../healthDataService'
import { emptyChart } from '../../ProductSBFX/eqOpShared'

const archiveDrawerSize = 'calc(800 * 100vw / var(--design-w))'
const archiveDetailLabelWidth = 'calc(108 * 100vw / var(--design-w))'

const RISK_LEVEL_OPTIONS = [
  { label: '高风险', value: '高风险' },
  { label: '中风险', value: '中风险' },
  { label: '低风险', value: '低风险' },
]

const assetTabs = [
  { name: 'archive', label: '设备全生命周期档案' },
  { name: 'report', label: '多维统计分析报表' },
  { name: 'maintain', label: '检修计划' },
]

const archiveSearchList = {
  quck: [
    {
      label: '设备类型',
      key: 'type',
      type: 'input',
      default: '',
      isclarable: true,
      placeholder: '请输入设备类型',
    },
    {
      label: '位置',
      key: 'location',
      type: 'input',
      default: '',
      isclarable: true,
      placeholder: '请输入位置',
    },
    {
      label: '风险等级',
      key: 'status',
      type: 'select',
      default: '',
      isclarable: true,
      placeholder: '请选择风险等级',
      options: RISK_LEVEL_OPTIONS,
    },
  ],
}

const maintainSearchList = {
  quck: [
    {
      label: '筛选月份',
      key: 'planMonth',
      type: 'monthpick',
      default: '',
      isclarable: true,
    },
  ],
}

const pageLoading = ref(false)
const assetTab = ref('archive')
const runtimeRows = ref([])
const archiveFilters = ref({ type: '', location: '', status: '' })
const archiveList = computed(() => {
  let rows = healthDevices.value.map((d) => ({
    code: d.code || d.id || '-',
    name: d.name,
    model: d.model || '-',
    location: d.location,
    commissionDate: d.commissionDate || '-',
    statLife: '-',
    remainLife: '-',
    score: d.score,
    healthStatus: d.riskLabel,
    _raw: d
  }))
  const f = archiveFilters.value
  if (f.status) rows = rows.filter((r) => r.healthStatus === f.status)
  if (f.location) {
    const loc = String(f.location).trim()
    rows = rows.filter((r) => r.location?.includes(loc))
  }
  if (f.type) {
    const t = String(f.type).trim()
    rows = rows.filter(
      (r) =>
        String(r._raw?.type || '').includes(t) ||
        String(r.model || '').includes(t) ||
        String(r.name || '').includes(t),
    )
  }
  return rows
})

function escapeAttr(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}

function formatAbbrevCell(value, maxLen = DISPLAY_NAME_MAX_LEN) {
  const full = value == null || value === '' ? '—' : String(value)
  const short = abbreviateDisplayName(full, maxLen)
  if (short === full) return short
  return `<span class="cell-abbrev" title="${escapeAttr(full)}">${short}</span>`
}

function formatMaintainStatusCell(row) {
  const label = row.status || '—'
  if (label === '—') return label
  const type = workOrderStatusType(label)
  return `<span class="el-tag el-tag--${type} el-tag--small">${label}</span>`
}

function formatHealthStatusCell(row) {
  const label = row.healthStatus || '—'
  if (label === '—') return label
  const type = statusTagType(label)
  return `<span class="el-tag el-tag--${type} el-tag--small el-tag--plain">${label}</span>`
}

const archiveTableParams = computed(() => ({
  rowNumber: true,
  rows: archiveList.value,
  toolbar: [
    {
      methods: 'detail',
      name: '档案',
      type: 'primary',
      iconame: 'svg-icon:jurs-detail',
    },
  ],
  columns: [
    { name: '编号', key: 'code', width: '' },
    { name: '名称', key: 'name', align: 'left', formatter: (row) => formatAbbrevCell(row.name) },
    { name: '型号', key: 'model', width: '', formatter: (row) => formatAbbrevCell(row.model) },
    { name: '位置', key: 'location', width: '', formatter: (row) => formatAbbrevCell(row.location) },
    { name: '投用日', key: 'commissionDate', width: '' },
    { name: '统计寿命', key: 'statLife', width: '' },
    { name: '剩余寿命', key: 'remainLife', width: '' },
    { name: '健康分', key: 'score', width: '' },
    {
      name: '风险',
      key: 'healthStatus',
      width: '',
      formatter: (row) => formatHealthStatusCell(row),
    },
  ],
}))

const archiveTableRef = ref(null)
const maintainTableRef = ref(null)

const archiveDetailVisible = ref(false)
const currentArchive = ref(null)
const maintainRecords = ref([])
const planMonth = ref('')
const allMaintPlans = ref([])

const filteredMaintPlans = computed(() => {
  if (!planMonth.value) return allMaintPlans.value
  return allMaintPlans.value.filter((p) => String(p.planDate || '').startsWith(planMonth.value))
})

const maintainTableParams = computed(() => ({
  rowNumber: true,
  rows: filteredMaintPlans.value,
  columns: [
    { name: '计划日', key: 'planDate', width: '' },
    { name: '车间', key: 'workshop', width: '', formatter: (row) => formatAbbrevCell(row.workshop) },
    {
      name: '检修内容',
      key: 'content',
      align: 'left',
      formatter: (row) => formatAbbrevCell(row.content, 8),
    },
    { name: '人员', key: 'personnel', width: '', formatter: (row) => formatAbbrevCell(row.personnel, 4) },
    { name: '状态', key: 'status', width: '', formatter: (row) => formatMaintainStatusCell(row) },
    { name: '时长', key: 'actualDuration', width: '' },
    { name: '验收', key: 'verifier', width: '', formatter: (row) => formatAbbrevCell(row.verifier, 4) },
  ],
}))

const mtbfChartRef = ref(null)
const oeeChartRef = ref(null)
let chartInstances = {}

function statusTagType(s) {
  const m = { 低风险: 'success', 中风险: 'warning', 高风险: 'danger' }
  return m[s] || 'info'
}

function formatMetricValue(value, unit) {
  if (value == null || value === '') return '—'
  return `${value} ${unit}`
}

function workOrderStatusType(s) {
  const m = {
    待派发: 'info',
    执行中: 'primary',
    已完成: 'success',
    完成: 'success',
    未完成: 'warning',
    进行中: 'primary'
  }
  return m[s] || 'info'
}

function reloadArchiveTable() {
  nextTick(() => archiveTableRef.value?.reloadTable())
}

function reloadMaintainTable() {
  nextTick(() => maintainTableRef.value?.reloadTable())
}

function onArchiveSearch(data) {
  archiveFilters.value = {
    type: data?.type ?? '',
    location: data?.location ?? '',
    status: data?.status ?? '',
  }
  reloadArchiveTable()
}

function onArchiveReset() {
  archiveFilters.value = { type: '', location: '', status: '' }
}

function onArchiveTableAction(row, methods) {
  if (methods === 'detail') openArchiveDetail(row)
}

function onMaintainSearch(data) {
  planMonth.value = data?.planMonth ?? ''
  reloadMaintainTable()
}

function onMaintainReset() {
  planMonth.value = ''
}

function openArchiveDetail(row) {
  currentArchive.value = row
  const name = row.name || ''
  maintainRecords.value = allMaintPlans.value
    .filter((p) => !name || String(p.content || '').includes(name))
    .map((p) => ({
      date: p.planDate,
      type: p.workshop || '检修',
      content: p.content || '-'
    }))
  archiveDetailVisible.value = true
}

async function loadMaintenance() {
  allMaintPlans.value = await fetchMaintenancePlans(80)
}

async function loadReportData() {
  runtimeRows.value = await fetchRuntimeUsageRows()
}

/** 轴标签 / 表格单元格展示用缩写长度（悬停可看全称） */
const DISPLAY_NAME_MAX_LEN = 6

function abbreviateDisplayName(name, maxLen = DISPLAY_NAME_MAX_LEN) {
  if (name == null || name === '') return '—'
  const s = String(name).trim()
  if (s.length <= maxLen) return s
  return `${s.slice(0, maxLen)}…`
}

const CHART_CATEGORY_AXIS_LABEL = {
  color: '#5b7c9d',
  fontSize: 11,
  interval: 0,
  hideOverlap: true,
  width: 52,
  overflow: 'truncate',
  formatter: (value) => abbreviateDisplayName(value),
}

const CHART_AXIS_LABEL = { color: '#5b7c9d', fontSize: 11 }
const CHART_SPLIT_LINE = { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
const CHART_TOOLTIP_BASE = {
  trigger: 'axis',
  backgroundColor: 'rgba(255, 255, 255, 0.96)',
  borderColor: 'rgba(24, 144, 255, 0.35)',
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: '#303133', fontSize: 12 },
  axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(24, 144, 255, 0.08)' } },
}
const CHART_BAR_SHADOW = 'rgba(24, 144, 255, 0.22)'
const CHART_BAR_EMPHASIS_SHADOW = 'rgba(24, 144, 255, 0.35)'

function linearGradient(x0, y0, x1, y1, stops) {
  return { type: 'linear', x: x0, y: y0, x2: x1, y2: y1, colorStops: stops }
}

/** 与看板 TOP10 一致：按占比三档蓝色渐变 */
function sbjkBarGradientByRatio(ratio) {
  if (ratio >= 0.66) {
    return linearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#69b1ff' },
      { offset: 1, color: '#1890ff' },
    ])
  }
  if (ratio >= 0.33) {
    return linearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#91d5ff' },
      { offset: 1, color: '#40a9ff' },
    ])
  }
  return linearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#bae7ff' },
    { offset: 1, color: '#69c0ff' },
  ])
}

function buildReportBarSeries(items, getValue, maxVal) {
  const safeMax = Math.max(maxVal, 1)
  return {
    type: 'bar',
    barMaxWidth: 32,
    data: items.map((item) => {
      const value = getValue(item)
      const ratio = value / safeMax
      return {
        value,
        itemStyle: {
          color: sbjkBarGradientByRatio(ratio),
          borderRadius: [6, 6, 0, 0],
          shadowColor: CHART_BAR_SHADOW,
          shadowBlur: 6,
          shadowOffsetY: 2,
        },
      }
    }),
    emphasis: {
      itemStyle: { shadowBlur: 10, shadowColor: CHART_BAR_EMPHASIS_SHADOW },
    },
  }
}

function reportTooltipFormatter(valueLabel, valueSuffix = '') {
  return (params) => {
    const p = params[0]
    if (!p) return ''
    return `${p.name}<br/><span style="opacity:0.85">${valueLabel}</span> ${p.value}${valueSuffix}`
  }
}

function buildReportBarChartOption({
  categories,
  yName,
  yMax,
  items,
  getValue,
  tooltipValueLabel,
  tooltipSuffix = '',
}) {
  const maxVal = Math.max(...items.map((x) => getValue(x)), 1)
  const valueLabel = tooltipValueLabel ?? yName
  return {
    tooltip: {
      ...CHART_TOOLTIP_BASE,
      formatter: reportTooltipFormatter(valueLabel, tooltipSuffix),
    },
    grid: { left: '3%', right: '4%', top: '12%', bottom: '16%', containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: CHART_CATEGORY_AXIS_LABEL,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      name: yName,
      max: yMax,
      nameTextStyle: { color: '#096dd9', fontSize: 11 },
      axisLabel: CHART_AXIS_LABEL,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: CHART_SPLIT_LINE,
    },
    series: [buildReportBarSeries(items, getValue, maxVal)],
  }
}

function buildDowntimeChartOption(faultTop) {
  return buildReportBarChartOption({
    categories: faultTop.map((x) => x.name),
    yName: '停车次数',
    tooltipValueLabel: '停车次数',
    items: faultTop,
    getValue: (x) => x.count,
  })
}

function buildUsageChartOption(rows) {
  return buildReportBarChartOption({
    categories: rows.map((x) => x.name),
    yName: '使用率 %',
    tooltipValueLabel: '使用率',
    tooltipSuffix: '%',
    yMax: 100,
    items: rows,
    getValue: (x) => x.usageRate,
  })
}

function initMtbfChart() {
  const faultTop = downtimeFaultTop.value
  if (!mtbfChartRef.value) return
  if (!chartInstances.mtbf) chartInstances.mtbf = echarts.init(mtbfChartRef.value)
  chartInstances.mtbf.setOption(
    faultTop.length ? buildDowntimeChartOption(faultTop) : emptyChart('暂无停机统计数据'),
    true,
  )
  chartInstances.mtbf.resize()
}

function initOeeChart() {
  const rt = runtimeRows.value
  if (!oeeChartRef.value) return
  if (!chartInstances.oee) chartInstances.oee = echarts.init(oeeChartRef.value)
  chartInstances.oee.setOption(
    rt.length ? buildUsageChartOption(rt) : emptyChart('暂无运行时间数据'),
    true,
  )
  chartInstances.oee.resize()
}

/** Tab 未展示时容器宽高为 0，须在切换到「多维统计分析报表」后再初始化 */
function refreshReportCharts() {
  if (assetTab.value !== 'report') return
  initMtbfChart()
  initOeeChart()
}

let chartResizeObserver = null

function resizeReportCharts() {
  chartInstances.mtbf?.resize()
  chartInstances.oee?.resize()
}

function bindChartResizeObserver() {
  chartResizeObserver?.disconnect()
  chartResizeObserver = null
  if (assetTab.value !== 'report') return
  const targets = [mtbfChartRef.value, oeeChartRef.value].filter(Boolean)
  if (!targets.length) return
  chartResizeObserver = new ResizeObserver(() => {
    resizeReportCharts()
  })
  targets.forEach((el) => chartResizeObserver.observe(el))
}

function scheduleReportCharts() {
  nextTick(() => {
    requestAnimationFrame(() => {
      refreshReportCharts()
      bindChartResizeObserver()
    })
  })
}

onMounted(async () => {
  pageLoading.value = true
  await Promise.all([loadMaintenance(), loadReportData()])
  pageLoading.value = false
  if (assetTab.value === 'report') scheduleReportCharts()
  if (assetTab.value === 'archive') reloadArchiveTable()
  if (assetTab.value === 'maintain') reloadMaintainTable()
})

onBeforeUnmount(() => {
  chartResizeObserver?.disconnect()
  chartResizeObserver = null
  Object.values(chartInstances).forEach((c) => c?.dispose?.())
  chartInstances = {}
})

watch(assetTab, (tab) => {
  if (tab === 'report') scheduleReportCharts()
  if (tab === 'archive') reloadArchiveTable()
  if (tab === 'maintain') reloadMaintainTable()
})

watch([downtimeFaultTop, runtimeRows], () => {
  if (assetTab.value === 'report') scheduleReportCharts()
})

watch(archiveList, () => {
  if (assetTab.value === 'archive') reloadArchiveTable()
})

watch(
  () => healthDevices.value.length,
  () => {
    if (assetTab.value === 'archive') reloadArchiveTable()
  },
)

watch(filteredMaintPlans, () => {
  if (assetTab.value === 'maintain') reloadMaintainTable()
})

watch(allMaintPlans, () => {
  if (assetTab.value === 'maintain') reloadMaintainTable()
})
</script>

<style scoped lang="less">
@import '../sbjk-scroll.less';
@import '../sbjk-db-tabs.less';

.asset-center-page {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 0;
}

.page-tip {
  flex-shrink: 0;
  margin: 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8f4ff;
  background: linear-gradient(90deg, #f8fbff 0%, #fff 100%);

  :deep(.el-alert__title) {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.5;
  }
}

.ms-section__title {
  position: relative;
  min-width: 0;
  padding-left: var(--app-section-title-padding-left);
  font-size: var(--app-section-title-font-size);
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);
  margin: 0 0 calc(10 * 100vh / var(--design-h));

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

  &--sub {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 600;
  }
}

.asset-center__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  min-width: 0;
  flex-shrink: 0;

  > .db-tabs {
    flex-shrink: 0;
  }
}

.asset-center__search {
  flex: 1;
  min-width: calc(320 * 100vw / var(--design-w));

  :deep(.v-searchbox) {
    width: 100%;
    flex-wrap: nowrap;
  }

  :deep(.v-searchbox__fields) {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  :deep(.v-searchbox__actions) {
    flex-shrink: 0;
  }
}

.report-charts-stack {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
  height: 100%;

  .sit-panel--chart {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .ms-section__title--sub {
    flex-shrink: 0;
    margin-bottom: calc(8 * 100vh / var(--design-h));
  }

  .ms-chart-wrap {
    flex: 1;
    min-height: 0;
  }

  .ms-chart-slot.chart-dom {
    width: 100%;
    height: 100%;
    min-height: 0;
  }
}

.report-charts-stack .sit-panel--chart {
  border-color: rgba(24, 144, 255, 0.12);
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.report-charts-stack .ms-chart-wrap {
  border-color: #e8eef4;
  background: linear-gradient(165deg, #fcfdfe 0%, #f5f8fb 100%);
}

.asset-center__panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
}

.asset-center__panel--archive,
.asset-center__panel--maintain {
  .sit-panel {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}

.asset-center__panel--archive .sit-panel--table,
.asset-center__panel--maintain .sit-panel--maintain {
  overflow: hidden;
}

.asset-center__panel--maintain .asset-maintain-table__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.asset-center__panel--report {
  min-height: 0;
}

.sit-panel {
  box-sizing: border-box;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
}

.asset-archive-table,
.asset-maintain-table {
  padding: 0;
  border: none;
  background: transparent;
  box-shadow: none;
}

.asset-archive-table__body,
.asset-maintain-table__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);

  .asset-archive-table__page,
  .asset-maintain-table__page,
  :deep(.v-tablepage) {
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100% !important;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #f0f7ff;
  }

  :deep(.v-tablepage__table .el-table__header-wrapper .el-table__cell) {
    color: #606266 !important;
    font-weight: 600;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }

  :deep(.v-tablepage__table .el-table__body .el-table__cell) {
    color: #303133;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }

  :deep(.v-tablepage__table .el-table__body tr) {
    cursor: pointer;
  }

  :deep(.cell-abbrev) {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
  }
}

.sit-panel--maintain {
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: calc(4 * 100vh / var(--design-h));
}

.ms-chart-wrap {
  position: relative;
  box-sizing: border-box;
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(165deg, #fcfdfe 0%, #f5f8fb 100%);
  overflow: hidden;
}

.maintain-hint {
  margin: calc(10 * 100vh / var(--design-h)) 0 0;
  padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.55;
  border-radius: calc(6 * 100vw / var(--design-w));
  background: #f8fafc;
  border: 1px dashed #e4e7ed;
}

.asset-center-page :deep(.spaced-table) {
  --el-table-border-color: #e8eef4;
  --el-table-header-bg-color: #f5f8fb;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;
}

</style>

<style lang="less">
.archive-detail-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.archive-detail-drawer.el-drawer {
  --archive-drawer-title-font-size: max(14px, calc(18 * 100vw / var(--design-w)));
  --archive-detail-section-title-font-size: max(12px, var(--app-section-title-font-size));
  --archive-detail-form-label-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --archive-detail-form-value-font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  --archive-detail-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));

  .el-drawer__header,
  .el-drawer__body {
    background: transparent;
  }

  .el-drawer__header {
    margin-bottom: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(12 * 100vh / var(--design-h));
  }

  .el-drawer__title {
    font-size: var(--archive-drawer-title-font-size);
    font-weight: 600;
    line-height: 1.4;
    color: #000;
  }

  .el-drawer__body {
    display: flex;
    flex-direction: column;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow: hidden;
  }
}
</style>

<style scoped lang="less">
@import '../sbjk-scroll.less';

.archive-detail-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  .sbjk-scroll-y();
}

.archive-detail-section {
  margin-bottom: calc(16 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  background: transparent;
  box-sizing: border-box;

  &:last-child {
    margin-bottom: 0;
  }

  &--table {
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }
}

.archive-detail-section__title {
  position: relative;
  display: inline-block;
  padding-left: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: var(--archive-detail-section-title-font-size);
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

.archive-detail-form {
  &--detail {
    max-width: 100%;

    :deep(.el-form-item) {
      align-items: flex-start;
      margin-bottom: calc(10 * 100vh / var(--design-h));
      margin-right: 0;
    }

    :deep(.el-form-item__label) {
      height: auto;
      line-height: 1.5;
      font-size: var(--archive-detail-form-label-font-size);
      font-weight: 500;
      color: #666;
    }

    :deep(.el-form-item__content) {
      width: auto;
      flex: 1;
      line-height: 1.5;
      font-size: var(--archive-detail-form-value-font-size);
    }

    :deep(.el-tag) {
      height: auto;
      padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
      font-size: var(--archive-detail-form-value-font-size);
      line-height: 1.4;
    }
  }

  &__text {
    display: inline-block;
    font-size: var(--archive-detail-form-value-font-size);
    line-height: 1.5;
    color: #000;
    word-break: break-all;

    &--score {
      font-weight: 600;
      color: #096dd9;
    }
  }
}

.archive-detail-drawer__table {
  --archive-detail-table-cell-py: calc(6 * 100vh / var(--design-h));
  --archive-detail-table-cell-px: calc(8 * 100vw / var(--design-w));

  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table) {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: transparent;
    --el-table-row-hover-bg-color: rgba(24, 144, 255, 0.08);
    --el-table-tr-bg-color: transparent;
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell) {
    border: none !important;
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: transparent !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
    font-size: var(--archive-detail-table-font-size);
    padding: var(--archive-detail-table-cell-py) var(--archive-detail-table-cell-px);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--archive-detail-table-font-size);
    padding: var(--archive-detail-table-cell-py) var(--archive-detail-table-cell-px);
    background-color: transparent !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: rgba(24, 144, 255, 0.04) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: rgba(24, 144, 255, 0.08) !important;
  }

  :deep(.el-table .cell) {
    font-size: var(--archive-detail-table-font-size);
    line-height: 1.5;
    padding: var(--archive-detail-table-cell-py) var(--archive-detail-table-cell-px);
  }

  :deep(.el-table__empty-text) {
    font-size: var(--archive-detail-table-font-size);
    line-height: 1.5;
  }
}

.archive-detail-drawer__cell-text {
  display: inline-block;
  width: 100%;
  font-size: var(--archive-detail-table-font-size);
  line-height: 1.5;
  color: #333;
  word-break: break-all;
  text-align: center;
}
</style>
