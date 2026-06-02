<template>
  <div class="ar-page" v-loading="loading">
    <div class="ar-header">
      <SearchBox
        class="ar-header__search"
        :search-list="searchList"
        @search="search"
        @reset="search"
      />
    </div>

    <section class="ar-section ar-section--stats">
      <div class="ar-section__head">
        <span class="ar-section__accent ar-section__accent--red" aria-hidden="true"></span>
        <h3 class="ar-section__title">
          <el-icon><DataAnalysis /></el-icon>
          报警统计
        </h3>
      </div>
      <div class="ar-stats-row">
        <div class="ar-panel ar-panel--chart ar-panel--equipment">
          <div class="ar-panel__title ar-panel__title--red">高频报警设备 TOP</div>
          <div class="ar-chart-wrap ar-chart-wrap--red">
            <span class="ar-chart-wrap__accent ar-chart-wrap__accent--tl" aria-hidden="true"></span>
            <span class="ar-chart-wrap__accent ar-chart-wrap__accent--br" aria-hidden="true"></span>
            <div class="ar-chart-body">
              <div ref="equipmentChartRef" class="ar-chart-dom ar-chart-dom--bar"></div>
            </div>
          </div>
        </div>
        <div class="ar-panel ar-panel--chart ar-panel--type">
          <div class="ar-panel__title ar-panel__title--gold">报警类型分布</div>
          <div class="ar-chart-wrap ar-chart-wrap--gold">
            <span class="ar-chart-wrap__accent ar-chart-wrap__accent--tl" aria-hidden="true"></span>
            <span class="ar-chart-wrap__accent ar-chart-wrap__accent--br" aria-hidden="true"></span>
            <div class="ar-chart-body">
              <div ref="typeChartRef" class="ar-chart-dom"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="ar-section ar-section--list">
      <div class="ar-section__head">
        <span class="ar-section__accent ar-section__accent--blue" aria-hidden="true"></span>
        <h3 class="ar-section__title">
          <el-icon><Bell /></el-icon>
          设备报警记录
        </h3>
      </div>
      <div class="ar-panel ar-panel--table">
        <TablePage
          ref="tablepage"
          class="ar-table-page"
          :table-height="0"
          :table-params="tableParams"
          @button-handle="handleButtonEvent"
        />
      </div>
    </section>

    <Dialog v-model="detailVisible" title="报警详情" width="640px" destroy-on-close>
      <el-descriptions v-if="current" :column="1" border>
        <el-descriptions-item label="报警名称">{{ current.alarmName }}</el-descriptions-item>
        <el-descriptions-item label="标签">{{ current.alarmTag }}</el-descriptions-item>
        <el-descriptions-item label="设备名称">{{
          current.equipmentName || current.equipment
        }}</el-descriptions-item>
        <el-descriptions-item label="触发原因">{{ current.triggerReason || '-' }}</el-descriptions-item>
        <el-descriptions-item label="报警时间">{{ current.alarmTime }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ alarmStatusText(current.status) }}</el-descriptions-item>
        <el-descriptions-item label="区域">{{ current.areaName || '-' }}</el-descriptions-item>
      </el-descriptions>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts'
import { ElMessage, ElMessageBox,ElDescriptions,ElDescriptionsItem } from 'element-plus'
import { Bell, DataAnalysis } from '@element-plus/icons-vue'
import { GetEquipmentList } from '@/api/equipment'
import { eqOpAlarmStatistics } from '@/api/equipmentOperation'
import { safeAlarmConfirm } from '@/api/safeHealth'
import {
  unwrapApi,
  defaultDateRange,
  emptyChart,
  disposeCharts,
  loadEquBaseEquipmentOptions,
  SBFX_CHART_FONT
} from './eqOpShared'

const ALARM_BAR = {
  unit: '次',
  rgb: '245, 34, 45',
  gradient: ['#ff9c9c', '#f5222d', '#cf1322']
}

const ALARM_PIE_COLORS = [
  '#f5222d',
  '#fa8c16',
  '#faad14',
  '#eb2f96',
  '#722ed1',
  '#1890ff',
  '#13c2c2',
  '#52c41a'
]

const loading = ref(false)
const equipmentOptions = ref([])
const tablepage = ref(null)

const filters = ref({
  dateRange: defaultDateRange(),
  equipmentName: '',
  status: '',
  keyword: ''
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'timepick',
      label: '日期',
      key: 'dateRange',
      default: defaultDateRange(),
      isclarable: false
    },
    {
      type: 'select',
      label: '设备名称',
      key: 'equipmentName',
      placeholder: '设备名称',
      isclarable: true,
      filterable: true,
      options: equipmentOptions.value.map((x) => ({
        label: x.equipmentName,
        value: x.equipmentName
      })),
      default: ''
    },
    {
      type: 'select',
      label: '状态',
      key: 'status',
      placeholder: '状态',
      isclarable: true,
      options: [
        { label: '未处理', value: 'pending' },
        { label: '已确认', value: 'confirmed' }
      ],
      default: ''
    },
    {
      type: 'input',
      label: '关键词',
      key: 'keyword',
      placeholder: '报警名称/内容',
      isclarable: true,
      default: ''
    }
  ]
}))

const tableParams = ref({
  url: '/api/equipment-operation/alarm/records',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageSizeParam: 'pageSize',
  pageList: [10, 20, 50],
  initialPageIndex: 1,
  initialPageSize: 20,
  listQuery: buildListQuery(filters.value),
  toolbarWidth: 140,
  toolbar: [
    {
      methods: 'handleConfirm',
      name: '确认',
      type: 'primary',
      key: 1,
      visible: (row) => row.status === 'pending'
    },
    { methods: 'handleDetail', name: '详情', type: 'primary', key: 2 }
  ],
  columns: [
    { name: '报警名称', key: 'alarmName', width: '' },
    { name: '报警标签', key: 'alarmTag', width: '' },
    { name: '设备名称', key: 'equipmentName', width: '' },
    { name: '触发原因', key: 'triggerReason', width: '' },
    { name: '报警时间', key: 'alarmTime', width: '' },
    {
      name: '状态',
      key: 'status',
      width: '',
      align: 'center',
      formatter: (row) => alarmStatusText(row.status)
    }
  ]
})

const equipmentChartRef = ref(null)
const typeChartRef = ref(null)
const chartInstances = []

const detailVisible = ref(false)
const current = ref(null)

function buildListQuery(data = {}) {
  const range = data.dateRange || filters.value.dateRange || []
  return {
    startDate: range[0] || undefined,
    endDate: range[1] || undefined,
    equipmentName: data.equipmentName || undefined,
    status: data.status || undefined,
    keyword: data.keyword || undefined
  }
}

function rangeParams() {
  return buildListQuery(filters.value)
}

function alarmStatusText(s) {
  return { pending: '未处理', confirmed: '已确认', resolved: '已处理' }[s] || s || '-'
}

function buildBarGradient(stops) {
  return new echarts.graphic.LinearGradient(0, 0, 1, 0, [
    { offset: 0, color: stops[0] },
    { offset: 0.55, color: stops[1] },
    { offset: 1, color: stops[2] }
  ])
}

function calcBarGridLeft(names) {
  const maxLen = Math.max(...names.map((n) => String(n).length), 2)
  return Math.min(168, Math.max(76, maxLen * 13 + 20))
}

function renderEquipmentBar(byEq) {
  if (!equipmentChartRef.value) return
  const names = byEq.map((x) => x.equipmentName || x.equipment || '-')
  const values = byEq.map((x) => x.count)
  const chart = echarts.init(equipmentChartRef.value)
  chartInstances.push(chart)
  const gridLeft = calcBarGridLeft(names)
  const axisLabel = { color: '#8c9bab', fontSize: SBFX_CHART_FONT.axis }
  const unit = ALARM_BAR.unit

  chart.setOption(
    names.length
      ? {
          tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow', shadowStyle: { color: `rgba(${ALARM_BAR.rgb}, 0.08)` } },
            formatter: (items) => {
              const p = items?.[0]
              if (!p) return ''
              return `${p.name}<br/><span style="font-weight:600">${p.value} ${unit}</span>`
            }
          },
          grid: { left: gridLeft, right: 44, top: 12, bottom: 16 },
          xAxis: {
            type: 'value',
            name: unit,
            nameTextStyle: { color: '#5b7c9d', fontSize: SBFX_CHART_FONT.axis },
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel,
            splitLine: { lineStyle: { color: `rgba(${ALARM_BAR.rgb}, 0.12)`, type: 'dashed' } }
          },
          yAxis: {
            type: 'category',
            data: names,
            inverse: true,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: {
              color: '#606266',
              fontSize: SBFX_CHART_FONT.axis,
              width: gridLeft - 12,
              overflow: 'truncate',
              ellipsis: '...'
            }
          },
          series: [
            {
              type: 'bar',
              data: values,
              barMaxWidth: 16,
              barCategoryGap: '36%',
              itemStyle: {
                color: buildBarGradient(ALARM_BAR.gradient),
                borderRadius: [0, 4, 4, 0],
                shadowColor: `rgba(${ALARM_BAR.rgb}, 0.2)`,
                shadowBlur: 4,
                shadowOffsetX: 2
              },
              label: {
                show: true,
                position: 'right',
                distance: 6,
                color: '#606266',
                fontSize: SBFX_CHART_FONT.axis,
                formatter: ({ value }) => `${value}${unit}`
              },
              emphasis: {
                itemStyle: { shadowBlur: 12, shadowColor: `rgba(${ALARM_BAR.rgb}, 0.35)` }
              }
            }
          ]
        }
      : emptyChart('暂无报警数据'),
    true
  )
}

function renderTypePie(byType) {
  if (!typeChartRef.value) return
  const chart = echarts.init(typeChartRef.value)
  chartInstances.push(chart)
  const data = byType.map((x, i) => ({
    name: x.type || '未分类',
    value: x.count,
    itemStyle: { color: ALARM_PIE_COLORS[i % ALARM_PIE_COLORS.length] }
  }))

  chart.setOption(
    data.length
      ? {
          tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 次 ({d}%)' },
          legend: { bottom: 0, type: 'scroll', textStyle: { color: '#606266', fontSize: SBFX_CHART_FONT.legend } },
          series: [
            {
              type: 'pie',
              radius: ['40%', '64%'],
              center: ['50%', '46%'],
              avoidLabelOverlap: true,
              itemStyle: { borderColor: '#fff', borderWidth: 2 },
              label: { color: '#606266', fontSize: SBFX_CHART_FONT.label },
              emphasis: {
                scale: true,
                scaleSize: 6,
                itemStyle: { shadowBlur: 12, shadowColor: 'rgba(0,0,0,0.12)' }
              },
              data
            }
          ]
        }
      : emptyChart('暂无报警数据'),
    true
  )
}

function renderStatsCharts(stats) {
  disposeCharts(chartInstances)
  const byEq = stats?.byEquipment || []
  const byType = stats?.byType || []
  renderEquipmentBar(byEq)
  renderTypePie(byType)
}

async function loadOptions() {
  try {
    equipmentOptions.value = await loadEquBaseEquipmentOptions(GetEquipmentList)
  } catch {
    equipmentOptions.value = []
  }
}

async function loadStats() {
  try {
    const stats = unwrapApi(await eqOpAlarmStatistics(rangeParams())) || {}
    await nextTick()
    setTimeout(() => {
      renderStatsCharts(stats)
      onResize()
    }, 150)
  } catch {
    renderStatsCharts(null)
  }
}

function search(data) {
  const range = data?.dateRange
  filters.value = {
    dateRange:
      Array.isArray(range) && range.length >= 2 ? [range[0], range[1]] : defaultDateRange(),
    equipmentName: data?.equipmentName || '',
    status: data?.status || '',
    keyword: data?.keyword || ''
  }
  loadAll()
}

async function loadAll() {
  loading.value = true
  tableParams.value.listQuery = buildListQuery(filters.value)
  try {
    await nextTick()
    await Promise.all([tablepage.value?.reloadTable?.() ?? Promise.resolve(), loadStats()])
  } finally {
    loading.value = false
  }
}

function handleButtonEvent(row, methods) {
  if (methods === 'handleConfirm') {
    handleConfirm(row)
  } else if (methods === 'handleDetail') {
    openDetail(row)
  }
}

function openDetail(row) {
  current.value = row
  detailVisible.value = true
}

async function handleConfirm(row) {
  try {
    await ElMessageBox.confirm('确认该报警？', '提示', { type: 'warning' })
    await safeAlarmConfirm(row.id, {})
    ElMessage.success('已确认')
    await loadAll()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e?.message || '确认失败')
  }
}

function onResize() {
  chartInstances.forEach((c) => c?.resize())
}

onMounted(async () => {
  await loadOptions()
  loadAll()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeCharts(chartInstances)
})
</script>

<style scoped lang="less">
@import './sbfx-typography.less';

.ar-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  min-height: 100%;
  padding-bottom: calc(8 * 100vh / var(--design-h));
}

.ar-header {
  flex-shrink: 0;
  width: 100%;

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }
}

.ar-section {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;

  &__head {
    display: flex;
    align-items: center;
    gap: calc(10 * 100vw / var(--design-w));
    flex-shrink: 0;
    min-width: 0;
  }

  &__accent {
    flex-shrink: 0;
    width: calc(3 * 100vw / var(--design-w));
    height: calc(16 * 100vh / var(--design-h));
    border-radius: calc(2 * 100vw / var(--design-w));

    &--red {
      background: linear-gradient(180deg, #ff9c9c 0%, #f5222d 100%);
    }

    &--blue {
      background: linear-gradient(180deg, #69b1ff 0%, #1890ff 100%);
    }
  }

  &__title {
    display: inline-flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    margin: 0;
    font-size: var(--sbfx-font-section);
    font-weight: 600;
    line-height: 1.4;
    color: #303133;

    .el-icon {
      flex-shrink: 0;
      font-size: var(--sbfx-font-section-icon);
    }
  }

  &--stats .ar-section__title .el-icon {
    color: #f5222d;
  }

  &--list {
    flex: 1;
    min-height: calc(360 * 100vh / var(--design-h));
    display: flex;
    flex-direction: column;

    .ar-section__title .el-icon {
      color: #1890ff;
    }
  }
}

.ar-stats-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(12 * 100vw / var(--design-w));
  min-width: 0;

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
}

.ar-panel {
  min-width: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;

  &--equipment {
    border-color: rgba(245, 34, 45, 0.12);
    background: linear-gradient(180deg, #fffafa 0%, #fff 100%);
  }

  &--type {
    border-color: rgba(250, 140, 22, 0.16);
    background: linear-gradient(180deg, #fffdf8 0%, #fff 100%);
  }

  &--table {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: calc(320 * 100vh / var(--design-h));
    border-color: rgba(24, 144, 255, 0.12);
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__title {
    margin-bottom: calc(10 * 100vh / var(--design-h));
    font-size: var(--sbfx-font-panel);
    font-weight: 600;
    line-height: 1.4;
    color: #303133;

    &--red {
      color: #cf1322;
    }

    &--gold {
      color: #d48806;
    }
  }
}

.ar-chart-wrap {
  position: relative;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  overflow: hidden;
  box-sizing: border-box;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 42%;
    height: 55%;
    pointer-events: none;
  }

  &--red {
    border-color: rgba(245, 34, 45, 0.12);
    background: linear-gradient(165deg, #fff1f0 0%, #fffafa 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(245, 34, 45, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(255, 156, 156, 0.18) 0%, transparent 70%);
    }

    .ar-chart-wrap__accent {
      border-color: rgba(245, 34, 45, 0.4);
    }
  }

  &--gold {
    border-color: rgba(250, 140, 22, 0.14);
    background: linear-gradient(165deg, #fffef8 0%, #fffaf5 48%, #f8f9fc 100%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
      rgba(250, 140, 22, 0.06);

    &::before {
      background: radial-gradient(ellipse at top right, rgba(255, 192, 105, 0.16) 0%, transparent 70%);
    }

    .ar-chart-wrap__accent {
      border-color: rgba(250, 140, 22, 0.45);
    }
  }
}

.ar-chart-wrap__accent {
  position: absolute;
  width: calc(12 * 100vw / var(--design-w));
  height: calc(12 * 100vw / var(--design-w));
  border-style: solid;
  pointer-events: none;
  z-index: 2;
  opacity: 0.85;

  &--tl {
    top: calc(6 * 100vh / var(--design-h));
    left: calc(6 * 100vw / var(--design-w));
    border-width: 2px 0 0 2px;
  }

  &--br {
    right: calc(6 * 100vw / var(--design-w));
    bottom: calc(6 * 100vh / var(--design-h));
    border-width: 0 2px 2px 0;
  }
}

.ar-chart-body {
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.55);
  box-sizing: border-box;
}

.ar-chart-dom {
  width: 100%;
  height: max(240px, calc(280 * 100vh / var(--design-h)));

  &--bar {
    height: max(260px, calc(300 * 100vh / var(--design-h)));
  }
}

.ar-panel--table {
  .ar-table-page,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: calc(280 * 100vh / var(--design-h));
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  .sbfx-tablepage-typography();

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #fff7e6;
  }
}
</style>
