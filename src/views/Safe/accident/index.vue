<template>
  <el-card shadow="never" class="page-card">
    <div class="si-header">
      <SearchBox
        class="si-header__search"
        :search-list="searchList"
        @search="onSearch"
        @reset="onReset"
      />
      <div class="si-header__actions">
        <el-button type="primary" class="si-add-btn" :icon="Plus" @click="openAdd" />
      </div>
    </div>

    <TablePage
      ref="tablepage"
      class="page-card__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />

    <AccidentAddDrawer v-model="dlg" :dept-options="deptOptions" @success="reloadTable" />

    <AccidentDetailDrawer v-model="detailDlg" :row="detailRow" />
  </el-card>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { GetDeptLists } from '@/api/common'
import { DANGER_TYPES } from '../_shared'
import { mergeSearchIntoQuery } from '../_searchSchemas'
import AccidentAddDrawer from './AccidentAddDrawer.vue'
import AccidentDetailDrawer from './AccidentDetailDrawer.vue'

const ACCIDENT_LEVELS = { 1: '一般', 2: '较大', 3: '重大' }

const tablepage = ref()
const deptOptions = ref([])
const dlg = ref(false)
const detailDlg = ref(false)
const detailRow = ref(null)

const SEARCH_FIELDS = ['location', 'accidentType', 'startDate', 'endDate']
const SEARCH_DEFAULTS = { location: '', accidentType: '', startDate: '', endDate: '' }

function levelTagType(level) {
  const map = { 1: 'info', 2: 'warning', 3: 'danger' }
  return map[Number(level)] ?? 'info'
}

function levelCell(row) {
  if (!row.level) return '<span class="si-muted">—</span>'
  const type = levelTagType(row.level)
  return `<span class="si-tag si-tag--${type}">${ACCIDENT_LEVELS[row.level] ?? '—'}</span>`
}

const tableParams = ref({
  url: '/api/safety/accident/list',
  requestMethod: 'get',
  pageParam: 'page',
  pageSizeParam: 'size',
  initialPageSize: 20,
  pageList: [10, 20, 50, 100],
  rowNumber: false,
  listQuery: { ...SEARCH_DEFAULTS },
  toolbar: [
    { methods: 'openDetail', name: '详情', type: 'primary', iconame: 'svg-icon:jurs-detail' }
  ],
  columns: [
    { name: '事故时间', key: 'accidentTime', width: '' },
    { name: '地点', key: 'location', width: '' },
    { name: '设备', key: 'deviceCode', width: '' },
    { name: '类型', key: 'accidentType', width: '' },
    { name: '等级', key: 'level', width: '', formatter: levelCell },
    {
      name: '描述',
      key: 'description',
      width: '',
      formatter: (row) => row.description || '—'
    },
    {
      name: '责任部门',
      key: 'responsibleDept',
      width: '',
      formatter: (row) => row.responsibleDept || '—'
    }
  ]
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'input',
      label: '地点',
      key: 'location',
      default: ''
    },
    {
      type: 'select',
      label: '类型',
      key: 'accidentType',
      placeholder: '全部',
      isclarable: true,
      options: DANGER_TYPES.map((t) => ({ label: t, value: t })),
      default: ''
    },
    {
      type: 'date',
      label: '日期起',
      key: 'startDate',
      isclarable: true,
      default: ''
    },
    {
      type: 'date',
      label: '日期止',
      key: 'endDate',
      isclarable: true,
      default: ''
    }
  ]
}))

const reloadTable = () => {
  nextTick(() => tablepage.value?.reloadTable())
}

const handleButtonEvent = (row, method) => {
  if (method === 'openDetail') openDetail(row)
}

const onSearch = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data, SEARCH_FIELDS, SEARCH_DEFAULTS)
  reloadTable()
}

const onReset = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data ?? {}, SEARCH_FIELDS, SEARCH_DEFAULTS)
  reloadTable()
}

const loadDepts = async () => {
  try {
    const res = await GetDeptLists()
    if (res.code === 200 && Array.isArray(res.data)) {
      deptOptions.value = res.data
        .filter((item) => item.departName)
        .map((item) => ({ label: item.departName, value: item.departName }))
    } else {
      deptOptions.value = []
    }
  } catch {
    deptOptions.value = []
  }
}

const openAdd = () => {
  dlg.value = true
}

const openDetail = (row) => {
  detailRow.value = row
  detailDlg.value = true
}

onMounted(async () => {
  await loadDepts()
})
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

  :deep(.si-tag) {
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

  :deep(.si-tag--success) {
    color: var(--el-color-success);
    background-color: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-8);
  }

  :deep(.si-tag--danger) {
    color: var(--el-color-danger);
    background-color: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-8);
  }

  :deep(.si-tag--warning) {
    color: var(--el-color-warning);
    background-color: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-8);
  }

  :deep(.si-tag--info) {
    color: var(--el-color-info);
    background-color: var(--el-color-info-light-9);
    border-color: var(--el-color-info-light-8);
  }

  :deep(.si-muted) {
    color: var(--el-text-color-placeholder);
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }
}

.si-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

.si-add-btn {
  --si-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --si-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--si-add-btn-size) !important;
  height: var(--si-add-btn-size) !important;
  min-width: var(--si-add-btn-size) !important;
  padding: var(--si-add-btn-inset) !important;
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
