<template>
  <div class="maintenance-query">
    <div class="maintenance-query-header">
      <SearchBox class="maintenance-query-header__search" :search-list="searchList" @search="onSearch" />
      <div class="maintenance-query-header__actions">
        <el-button v-if="canView" type="success" class="maintenance-query-export-btn" :icon="Download" @click="exportData" />
      </div>
    </div>
    <TablePage ref="tableRef" class="maintenance-query__table page-card__table" :table-params="tableParams" />
  </div>
</template>

<script setup>
import { Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import { ExportMaintenanceQuery } from '@/api/maintenance'
import { useMaintenanceJur } from '@/composables/useMaintenanceJur'

const { canView, warnNoJur } = useMaintenanceJur()

const tableRef = ref()

const searchList = {
  quck: [
    {
      label: '记录类型',
      key: 'recordType',
      type: 'select',
      default: '',
      isclarable: true,
      options: [
        { label: '全部', value: '' },
        { label: '定时维护', value: '定时维护' },
        { label: '常规维护', value: '常规维护' },
        { label: '大修', value: '大修' },
        { label: '事故', value: '事故' }
      ]
    },
    { label: '设备名称', key: 'equipmentName', type: 'input', default: '' },
    { label: '人员', key: 'personName', type: 'input', default: '' },
    {
      label: '日期范围',
      key: 'dateRange',
      type: 'timepick',
      default: [moment().subtract(89, 'days').format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]
    }
  ]
}

function fmtTime(v) {
  if (!v) return '—'
  return String(v).replace('T', ' ').slice(0, 19)
}

const tableParams = ref({
  url: '/api/Maintenance/GetMaintenanceQueryList',
  listQuery: {
    recordType: '',
    equipmentName: '',
    personName: '',
    dateRange: [moment().subtract(89, 'days').format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]
  },
  columns: [
    { name: '记录类型', key: 'RecordType', width: '' },
    { name: '设备名称', key: 'EquipmentName', width: '' },
    { name: '发生/登记时间', key: 'OccurTime', width: '', formatter: (row) => fmtTime(row.OccurTime) },
    { name: '摘要', key: 'Summary', width: '' },
    { name: '相关人员', key: 'PersonName', width: '' }
  ]
})

function reload() {
  nextTick(() => tableRef.value?.reloadTable())
}

function onSearch(data) {
  tableParams.value.listQuery = {
    recordType: data.recordType ?? '',
    equipmentName: data.equipmentName ?? '',
    personName: data.personName ?? '',
    dateRange: data.dateRange
  }
  reload()
}

function exportData() {
  if (!canView.value) {
    warnNoJur('查看')
    return
  }
  const q = tableParams.value.listQuery
  ExportMaintenanceQuery(q).then((res) => {
    if (res.code !== 200) {
      ElMessage.error(res.msg || '导出失败')
      return
    }
    const csv = typeof res.data === 'string' ? res.data : String(res.data ?? '')
    if (!csv) {
      ElMessage.warning('无数据可导出')
      return
    }
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `维护记录汇总_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  })
}

defineExpose({ reload })
</script>

<style scoped lang="less">
.maintenance-query {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.maintenance-query-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

.maintenance-query__table {
  flex: 1;
  min-height: 0;
  width: 100%;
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
}

.maintenance-query-export-btn {
  --maintenance-query-export-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --maintenance-query-export-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--maintenance-query-export-btn-size) !important;
  height: var(--maintenance-query-export-btn-size) !important;
  min-width: var(--maintenance-query-export-btn-size) !important;
  padding: var(--maintenance-query-export-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}
</style>
