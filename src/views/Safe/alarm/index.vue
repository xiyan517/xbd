<template>
  <el-card shadow="never" class="page-card">
    <div class="alarm-header">
      <SearchBox
        class="alarm-header__search"
        :search-list="searchList"
        @search="onSearch"
        @reset="onReset"
      />
    </div>

    <TablePage
      :key="currentTab"
      ref="tableRef"
      class="page-card__table"
      :table-params="tableParams"
      @button-handle="onToolbar"
    />
  </el-card>
</template>

<script setup>
import { ElMessage } from 'element-plus'
import { safeAlarmRealtime, safeAlarmConfirm } from '@/api/safeHealth'
import { ALARM_LEVEL } from '../_shared'
import { mergeSearchIntoQuery } from '../_searchSchemas'

const tableRef = ref()
const currentTab = ref('realtime')
const realtimeRows = ref([])

const HIST_SEARCH_FIELDS = ['alarmType', 'deviceCode', 'startDate', 'endDate']
const HIST_SEARCH_DEFAULTS = { alarmType: '', deviceCode: '', startDate: '', endDate: '' }

const histListQuery = reactive({
  alarmType: '',
  deviceCode: '',
  startDate: '',
  endDate: ''
})

function formatAlarmLevel(row) {
  const lv = Number(row.level) || 0
  if (!lv) return '<span class="alarm-muted">—</span>'
  const mod = { 1: 'info', 2: 'warning', 3: 'danger' }[lv] || 'default'
  const label = ALARM_LEVEL[lv] || '未知'
  return `<span class="alarm-level alarm-level--${mod}"><i class="alarm-level__dot"></i>${label}</span>`
}

function formatAlarmStatus(row) {
  if (row.status === 1) {
    return '<span class="alarm-level alarm-level--success"><i class="alarm-level__dot"></i>已确认</span>'
  }
  if (row.status === 0) {
    return '<span class="alarm-level alarm-level--warning"><i class="alarm-level__dot"></i>未确认</span>'
  }
  return '<span class="alarm-muted">—</span>'
}

function buildColumns(includeStatus) {
  const cols = [
    { name: '时间', key: 'alarmTime', width: '' },
    { name: '类型', key: 'alarmType', width: '' },
    { name: '来源', key: 'alarmSource', width: '' },
    { name: '设备', key: 'deviceCode', width: '' },
    { name: '区域', key: 'areaName', width: '' },
    { name: '等级', key: 'level', width: '', align: 'center', formatter: formatAlarmLevel }
  ]
  if (includeStatus) {
    cols.push({ name: '状态', key: 'status', width: '', align: 'center', formatter: formatAlarmStatus })
  }
  cols.push({ name: '内容', key: 'content', width: '' })
  return cols
}

const tableParams = computed(() => {
  if (currentTab.value === 'realtime') {
    return {
      rowNumber: false,
      rows: realtimeRows.value,
      toolbar: [{ methods: 'confirm', name: '确认', type: 'primary' }],
      columns: buildColumns(false)
    }
  }
  return {
    url: '/api/safety/alarm/history',
    requestMethod: 'get',
    pageParam: 'page',
    pageSizeParam: 'size',
    initialPageSize: 20,
    pageList: [10, 20, 50, 100],
    rowNumber: false,
    listQuery: { ...histListQuery },
    toolbar: [],
    columns: buildColumns(true)
  }
})

const searchList = computed(() => {
  const quck = [
    {
      key: 'alarmTab',
      type: 'radiobtn',
      hideLabel: true,
      changeSearch: true,
      options: [
        { label: '实时报警', value: 'realtime' },
        { label: '历史报警', value: 'history' }
      ],
      default: currentTab.value
    }
  ]
  if (currentTab.value === 'history') {
    quck.push(
      { label: '类型', key: 'alarmType', type: 'input', default: '', isclarable: true },
      { label: '设备', key: 'deviceCode', type: 'input', default: '', isclarable: true },
      { label: '日期起', key: 'startDate', type: 'date', isclarable: true, default: '' },
      { label: '日期止', key: 'endDate', type: 'date', isclarable: true, default: '' }
    )
  }
  return { quck }
})

const loadRealtime = async () => {
  const res = await safeAlarmRealtime()
  realtimeRows.value = res.data || []
}

const reload = () => {
  nextTick(() => tableRef.value?.reloadTable())
}

const onSearch = (data) => {
  const tab = data.alarmTab ?? 'realtime'
  currentTab.value = tab

  if (tab === 'history') {
    mergeSearchIntoQuery(histListQuery, data, HIST_SEARCH_FIELDS, HIST_SEARCH_DEFAULTS)
    reload()
  } else {
    loadRealtime()
  }
}

const onReset = (data) => {
  if (currentTab.value === 'history') {
    mergeSearchIntoQuery(histListQuery, data ?? {}, HIST_SEARCH_FIELDS, HIST_SEARCH_DEFAULTS)
    reload()
  }
}

const onToolbar = (row, method) => {
  if (method === 'confirm') confirm(row)
}

const confirm = async (row) => {
  await safeAlarmConfirm(row.id, { confirmUser: 'admin' })
  ElMessage.success('已确认')
  loadRealtime()
}

onMounted(loadRealtime)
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
    border-radius: inherit;
  }

  .alarm-header__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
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

  :deep(.alarm-level) {
    display: inline-flex;
    align-items: center;
    gap: calc(6 * 100vw / var(--design-w));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.4;
    white-space: nowrap;
  }

  :deep(.alarm-level__dot) {
    flex-shrink: 0;
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
    font-style: normal;
  }

  :deep(.alarm-level--info) {
    color: var(--el-color-info);
  }

  :deep(.alarm-level--warning) {
    color: var(--el-color-warning);
  }

  :deep(.alarm-level--danger) {
    color: var(--el-color-danger);
  }

  :deep(.alarm-level--success) {
    color: var(--el-color-success);
  }

  :deep(.alarm-level--default) {
    color: var(--el-text-color-regular);
  }

  :deep(.alarm-muted) {
    color: var(--el-text-color-placeholder);
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }
}

.alarm-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }
}
</style>
