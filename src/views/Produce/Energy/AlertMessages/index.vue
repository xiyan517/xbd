<template>
  <el-card shadow="never" class="page-card">
    <div class="ea-alert ea-alert--messages">
      <div class="ea-head">
        <div class="ea-head__text">
          <h2 class="ea-title">能耗报警记录</h2>
          <p class="ea-desc">查看历史报警触发记录，可按报警时间筛选查询。</p>
        </div>
      </div>

      <SearchBox
        class="ea-filter__search"
        :search-list="searchList"
        @search="onSearch"
        @reset="onReset"
      />

      <div class="ea-section">
        <div class="ea-section__head">
          <div class="ea-section__title">报警列表</div>
        </div>
        <TablePage ref="tablepage" class="page-card__table" :tableParams="tableParams" />
      </div>
    </div>
  </el-card>
</template>

<script setup>
import moment from 'moment'
import { nextTick, ref } from 'vue'

const tablepage = ref()

function defaultDateRange() {
  return [
    moment().subtract(29, 'days').format('YYYY-MM-DD'),
    moment().format('YYYY-MM-DD')
  ]
}

function toQueryTimes(dateRange) {
  if (!dateRange || dateRange.length !== 2) {
    return { startTime: null, endTime: null }
  }
  return {
    startTime: moment(dateRange[0]).startOf('day').format('YYYY-MM-DD HH:mm:ss'),
    endTime: moment(dateRange[1]).endOf('day').format('YYYY-MM-DD HH:mm:ss')
  }
}

const initialTimes = toQueryTimes(defaultDateRange())

const searchList = {
  quck: [
    {
      type: 'timepick',
      label: '报警时间',
      key: 'dateRange',
      default: defaultDateRange(),
      isclarable: true
    }
  ]
}

const metricMap = {
  PowerPer: '吨煤电耗 kWh/t',
  WaterPer: '吨煤水耗',
  MediumPer: '吨煤介耗',
  OilPer: '吨煤油耗 L/t',
  FoamingPer: '吨煤药耗-起泡剂',
  CollectorPer: '吨煤药耗-捕收剂',
  FlocculantPer: '吨煤药耗-絮凝剂',
  CoagulantPer: '吨煤药耗-凝聚剂'
}

function metricLabel(code) {
  return metricMap[code] || code || '—'
}

function periodBadge(periodType) {
  const map = {
    1: { label: '班', mod: 'shift' },
    2: { label: '日', mod: 'day' },
    3: { label: '月', mod: 'month' },
    4: { label: '年', mod: 'year' }
  }
  const item = map[periodType] || { label: periodType ?? '—', mod: 'default' }
  return `<span class="ea-period ea-period--${item.mod}">${item.label}</span>`
}

function fmtTime(value) {
  if (!value) return '—'
  return moment(value).format('YYYY-MM-DD HH:mm:ss')
}

function actualValueCell(row) {
  const actual = row.actualValue
  const threshold = row.thresholdValue
  if (actual == null || actual === '') return '—'
  const exceeded =
    threshold != null && threshold !== '' && Number(actual) > Number(threshold)
  const cls = exceeded ? 'ea-value ea-value--exceeded' : 'ea-value'
  return `<span class="${cls}">${Number(actual)}</span>`
}

function thresholdCell(value) {
  if (value == null || value === '') return '—'
  return `<span class="ea-threshold">${Number(value)}</span>`
}

const tableParams = ref({
  url: '/api/EnergyAlert/GetAlertLogs',
  listQuery: {
    startTime: initialTimes.startTime,
    endTime: initialTimes.endTime
  },
  toolbar: [],
  columns: [
    {
      name: '报警时间',
      key: 'alarmTime',
      width: '170',
      formatter: (row) => fmtTime(row.alarmTime)
    },
    {
      name: '指标',
      key: 'metricCode',
      width: '160',
      formatter: (row) => metricLabel(row.metricCode)
    },
    {
      name: '周期',
      key: 'periodType',
      width: '80',
      align: 'center',
      formatter: (row) => periodBadge(row.periodType)
    },
    { name: '统计窗口', key: 'periodLabel', width: '' },
    {
      name: '实际值',
      key: 'actualValue',
      width: '110',
      align: 'right',
      formatter: (row) => actualValueCell(row)
    },
    {
      name: '阈值',
      key: 'thresholdValue',
      width: '110',
      align: 'right',
      formatter: (row) => thresholdCell(row.thresholdValue)
    },
    { name: '通知人', key: 'notifyUserNames', width: '160' },
    { name: '说明', key: 'message', width: '' }
  ]
})

const applyQuery = (data) => {
  const { startTime, endTime } = toQueryTimes(data?.dateRange)
  tableParams.value.listQuery = { startTime, endTime }
  reloadTable()
}

const onSearch = (data) => {
  applyQuery(data)
}

const onReset = (data) => {
  applyQuery(data)
}

const reloadTable = () => {
  nextTick(() => tablepage.value?.reloadTable())
}
</script>

<style scoped lang="less">
.page-card {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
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

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
  }
}

.ea-alert {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.ea-filter__search {
  flex-shrink: 0;
  width: 100%;
  height: auto;
  min-height: 0;
}

.ea-head {
  flex-shrink: 0;
}

.ea-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.35;
  color: #000;
}

.ea-desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.ea-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.ea-section__head {
  flex-shrink: 0;
}

.ea-section__title {
  position: relative;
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

:deep(.ea-period) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(28 * 100vw / var(--design-w));
  padding: 0 calc(8 * 100vw / var(--design-w));
  height: calc(22 * 100vh / var(--design-h));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  font-weight: 500;
}

:deep(.ea-period--shift) {
  color: #1890ff;
  background: rgba(24, 144, 255, 0.1);
}

:deep(.ea-period--day) {
  color: #36cfc9;
  background: rgba(54, 207, 201, 0.12);
}

:deep(.ea-period--month) {
  color: #597ef7;
  background: rgba(89, 126, 247, 0.12);
}

:deep(.ea-period--year) {
  color: #9254de;
  background: rgba(146, 84, 222, 0.12);
}

:deep(.ea-period--default) {
  color: #606266;
  background: #f4f4f5;
}

:deep(.ea-value) {
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  color: #303133;
}

:deep(.ea-value--exceeded) {
  font-weight: 600;
  color: #ff4d4f;
}

:deep(.ea-threshold) {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #fa8c16;
}
</style>
