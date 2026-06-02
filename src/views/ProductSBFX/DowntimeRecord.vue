<template>
  <div class="downtime-record-page">
    <div class="downtime-header">
      <SearchBox
        class="downtime-header__search"
        :search-list="SearchList"
        @search="search"
        @reset="search"
      />
    </div>
    <TablePage ref="tablepage" class="page-card__table" :table-params="tableParams" />
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { defaultMonth, CAUSE_CATEGORIES } from './eqOpShared'

const tablepage = ref(null)

const causeOptions = CAUSE_CATEGORIES.map((c) => ({ label: c, value: c }))
const emergencyOptions = [
  { label: '是', value: true },
  { label: '否', value: false }
]

const SearchList = {
  quck: [
    {
      type: 'monthpick',
      label: '月份',
      key: 'month',
      placeholder: '选择月份',
      default: defaultMonth(),
      isclarable: false
    },
    {
      type: 'input',
      label: '设备/描述',
      key: 'equipmentKeyword',
      placeholder: '设备/故障描述',
      isclarable: true,
      default: ''
    },
    {
      type: 'select',
      label: '原因分类',
      key: 'causeCategory',
      placeholder: '原因分类',
      isclarable: true,
      options: causeOptions,
      default: ''
    },
    {
      type: 'select',
      label: '急停',
      key: 'isEmergencyStop',
      placeholder: '急停',
      isclarable: true,
      options: emergencyOptions,
      default: ''
    }
  ]
}

function formatDuration(minutes) {
  const m = minutes || 0
  const h = Math.floor(m / 60)
  const mins = m % 60
  return h > 0 ? `${h}小时${mins}分` : `${mins}分钟`
}

function formatEquipment(row) {
  return row.equipment || row.reason || '-'
}

function formatEmergency(row) {
  return row.isEmergencyStop ? '是' : '否'
}

const tableParams = ref({
  url: '/api/equipment-operation/downtime/records',
  requestMethod: 'get',
  pageParam: 'pageNo',
  pageSizeParam: 'pageSize',
  pageList: [10, 20, 50, 100],
  initialPageIndex: 1,
  initialPageSize: 20,
  listQuery: {
    month: defaultMonth(),
    equipmentKeyword: '',
    causeCategory: '',
    isEmergencyStop: undefined
  },
  toolbar: [],
  columns: [
    { name: '记录日期', key: 'recordDate',  },
    {
      name: '设备/描述',
      key: 'equipment',
      width: '',
      formatter: formatEquipment
    },
    { name: '车间', key: 'workshop',  },
    { name: '停机时间', key: 'startTime',  },
    { name: '恢复时间', key: 'endTime',  },
    {
      name: '影响时间',
      key: 'durationMinutes',
      
      formatter: (row) => formatDuration(row.durationMinutes)
    },
    {
      name: '停机原因分类',
      key: 'causeCategory',
      
      formatter: (row) => row.causeCategory || '-'
    },
    {
      name: '急停',
      key: 'isEmergencyStop',
      
      align: 'center',
      formatter: formatEmergency
    },
    { name: '备注', key: 'remark', width: '' }
  ]
})

function buildListQuery(data = {}) {
  const emergency = data.isEmergencyStop
  return {
    month: data.month || undefined,
    equipmentKeyword: data.equipmentKeyword || undefined,
    causeCategory: data.causeCategory || undefined,
    isEmergencyStop:
      emergency === true || emergency === false ? emergency : undefined
  }
}

function search(data) {
  tableParams.value.listQuery = buildListQuery(data)
  reloadTable()
}

function reloadTable() {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}
</script>

<style scoped lang="less">
@import './sbfx-typography.less';

.downtime-record-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));

  &__hint {
    flex-shrink: 0;
    margin: 0;
    border-radius: calc(6 * 100vw / var(--design-w));
  }
}

.downtime-header {
  flex-shrink: 0;
  width: 100%;

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }
}

.page-card__table {
  .sbfx-tablepage-typography();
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
</style>
