<template>
  <div class="periodic-alarm">
    <div class="periodic-alarm-header">
      <SearchBox class="periodic-alarm-header__search" :search-list="searchList" @search="onSearch" />
    </div>
    <TablePage
      ref="tableRef"
      class="periodic-alarm__table page-card__table"
      :table-params="tableParams"
      @button-handle="onBtn"
    />

    <Dialog
      v-model="dispatchVisible"
      title="派发维护任务"
      class="periodic-alarm-dialog"
      :width="dispatchDialogWidth"
      destroy-on-close
      append-to-body
      @open="loadCandidates"
    >
      <el-form class="periodic-alarm-form" :model="dispatchForm" :label-width="formLabelWidth">
        <el-form-item label="执行人" required>
          <el-select
            v-model="dispatchForm.AssigneeId"
            filterable
            placeholder="请选择系统用户"
            class="periodic-alarm-form__select"
            popper-class="periodic-alarm-form-select-popper"
          >
            <el-option
              v-for="u in userCandidates"
              :key="u.id"
              :label="u.userName || u.UserName"
              :value="u.id ?? u.Id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="periodic-alarm-dialog__footer">
          <el-button @click="dispatchVisible = false">取消</el-button>
          <el-button type="primary" @click="doDispatch">确定派发</el-button>
        </div>
      </template>
    </Dialog>

    <Dialog
      v-model="confirmVisible"
      title="确认完成"
      class="periodic-alarm-dialog"
      :width="confirmDialogWidth"
      destroy-on-close
      append-to-body
    >
      <div class="periodic-alarm-form periodic-alarm-form--plain">
        <el-input v-model="confirmNote" type="textarea" :rows="4" placeholder="完成说明" />
      </div>
      <template #footer>
        <div class="periodic-alarm-dialog__footer">
          <el-button @click="confirmVisible = false">取消</el-button>
          <el-button type="primary" @click="doConfirm">确认完成</el-button>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ElMessage } from 'element-plus'
import { SaveAlarmDispatch, ConfirmMaintenanceAlarm } from '@/api/maintenance'
import { GetRectifyCandidates } from '@/api/defect'
import { useMaintenanceJur } from '@/composables/useMaintenanceJur'

const { filterToolbar, ensureEdit, currentUserId } = useMaintenanceJur()

const dispatchDialogWidth = 'calc(460 * 100vw / var(--design-w))'
const confirmDialogWidth = 'calc(480 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'

const tableRef = ref()
const dispatchVisible = ref(false)
const confirmVisible = ref(false)
const confirmNote = ref('')
const confirmTaskId = ref(null)
const dispatchForm = reactive({ Id: null, AssigneeId: undefined })
const userCandidates = ref([])

const searchList = {
  quck: [
    {
      key: 'statusTab',
      type: 'radiobtn',
      changeSearch: true,
      options: [
        { label: '全部', value: '' },
        { label: '待派发', value: '待派发' },
        { label: '进行中', value: '进行中' },
        { label: '已完成', value: '已完成' }
      ],
      default: ''
    },
    { label: '设备名称', key: 'equipmentName', type: 'input', default: '' }
  ]
}

const STATUS_MOD = {
  待派发: 'info',
  进行中: 'warning',
  已完成: 'success'
}

const ALARM_MOD = {
  预警: 'warning',
  超期: 'danger',
  正常: 'success'
}

function formatStatus(row) {
  const status = row.Status ?? ''
  if (!status) return '—'
  const mod = STATUS_MOD[status] || 'default'
  return `<span class="periodic-alarm-status periodic-alarm-status--${mod}"><i class="periodic-alarm-status__dot"></i>${status}</span>`
}

function formatAlarmLevel(row) {
  const level = row.AlarmLevel ?? ''
  if (!level) return '—'
  const mod = ALARM_MOD[level] || 'default'
  return `<span class="periodic-alarm-status periodic-alarm-status--${mod}"><i class="periodic-alarm-status__dot"></i>${level}</span>`
}

const listQuery = reactive({ equipmentName: '', statusTab: '' })

const tableParams = computed(() => ({
  url: '/api/Maintenance/GetPeriodicAlarmList',
  listQuery,
  toolbar: filterToolbar([
    { methods: 'handleDispatch', name: '派发', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleConfirm', name: '确认完成', type: 'success', iconame: 'svg-icon:jurs-detail' }
  ]),
  columns: [
    { name: '设备名称', key: 'EquipmentName', width: '' },
    { name: '维护类型', key: 'MaintainType', width: '' },
    {
      name: '下次应维护',
      key: 'DueTime',
      width: '',
      formatter: (row) => (row.DueTime ? String(row.DueTime).replace('T', ' ').slice(0, 19) : '—')
    },
    {
      name: '报警',
      key: 'AlarmLevel',
      width: '',
      align: 'center',
      formatter: (row) => formatAlarmLevel(row)
    },
    {
      name: '状态',
      key: 'Status',
      width: '',
      align: 'center',
      formatter: (row) => formatStatus(row)
    },
    { name: '接收人', key: 'AssignedTo', width: '' },
    {
      name: '确认时间',
      key: 'LastConfirmTime',
      width: '',
      formatter: (row) => row.LastConfirmTime || '—'
    }
  ]
}))

function unwrapApiData(data) {
  if (data == null || data === '') return null
  if (typeof data === 'string') {
    try {
      return JSON.parse(data)
    } catch {
      return null
    }
  }
  return data
}

function loadCandidates() {
  GetRectifyCandidates().then((res) => {
    if (res.code !== 200) return
    let rows = unwrapApiData(res.data)
    if (typeof rows === 'string') {
      try {
        rows = JSON.parse(rows)
      } catch {
        rows = []
      }
    }
    userCandidates.value = Array.isArray(rows) ? rows : []
  })
}

function reload() {
  nextTick(() => tableRef.value?.reloadTable())
}

function onSearch(data) {
  listQuery.equipmentName = data.equipmentName ?? ''
  listQuery.statusTab = data.statusTab ?? ''
  reload()
}

function onBtn(row, method) {
  if (method === 'handleDispatch') {
    if (!ensureEdit()) return
    if (row.Status !== '待派发') {
      ElMessage.warning('仅「待派发」可派发')
      return
    }
    dispatchForm.Id = row.Id
    dispatchForm.AssigneeId = undefined
    dispatchVisible.value = true
  }
  if (method === 'handleConfirm') {
    const assignee = row.AssigneeId ?? row.assigneeId
    if (
      assignee != null &&
      currentUserId.value != null &&
      Number(assignee) !== currentUserId.value
    ) {
      ElMessage.warning('仅被指派的执行人可确认完成')
      return
    }
    if (row.Status !== '进行中') {
      ElMessage.warning('仅「进行中」可确认完成')
      return
    }
    confirmTaskId.value = row.Id
    confirmNote.value = ''
    confirmVisible.value = true
  }
}

function doDispatch() {
  if (!dispatchForm.AssigneeId) {
    ElMessage.warning('请选择执行人')
    return
  }
  SaveAlarmDispatch({ Id: dispatchForm.Id, AssigneeId: dispatchForm.AssigneeId }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('派发成功')
      dispatchVisible.value = false
      reload()
    } else if (res.msg) ElMessage.error(res.msg)
  })
}

function doConfirm() {
  ConfirmMaintenanceAlarm({ Id: confirmTaskId.value, CompletionNote: confirmNote.value }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('已确认完成')
      confirmVisible.value = false
      reload()
    } else if (res.msg) ElMessage.error(res.msg)
  })
}

defineExpose({ reload })
</script>

<style lang="less">
.periodic-alarm-dialog {
  border-radius: calc(8 * 100vw / var(--design-w));

  .el-dialog__header {
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }

  .el-dialog__title {
    font-size: calc(16 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1.4;
    color: #000000;
  }

  .el-dialog__body {
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .el-dialog__footer {
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .periodic-alarm-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --periodic-alarm-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --periodic-alarm-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--periodic-alarm-dialog-btn-h));
      min-height: max(26px, var(--periodic-alarm-dialog-btn-h)) !important;
      height: max(26px, var(--periodic-alarm-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--periodic-alarm-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

.periodic-alarm-form-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(4 * 100vh / var(--design-h)) 0;
  }

  .el-select-dropdown__item {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
      background-color: #eef4ff;
    }

    &.is-disabled {
      color: #c0c4cc;
      cursor: not-allowed;
      background-color: transparent;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }
}
</style>

<style scoped lang="less">
.periodic-alarm {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.periodic-alarm-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }
}

.periodic-alarm__table {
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

  :deep(.periodic-alarm-status) {
    display: inline-flex;
    align-items: center;
    gap: calc(6 * 100vw / var(--design-w));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.4;
    white-space: nowrap;
  }

  :deep(.periodic-alarm-status__dot) {
    flex-shrink: 0;
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
    font-style: normal;
  }

  :deep(.periodic-alarm-status--info) {
    color: var(--el-color-info);
  }

  :deep(.periodic-alarm-status--warning) {
    color: var(--el-color-warning);
  }

  :deep(.periodic-alarm-status--success) {
    color: var(--el-color-success);
  }

  :deep(.periodic-alarm-status--danger) {
    color: var(--el-color-danger);
  }

  :deep(.periodic-alarm-status--default) {
    color: var(--el-text-color-regular);
  }
}

.periodic-alarm-form {
  --periodic-alarm-form-control-width: calc(280 * 100vw / var(--design-w));
  --periodic-alarm-form-font-size: calc(13 * 100vw / var(--design-w));
  --periodic-alarm-form-control-height: calc(32 * 100vh / var(--design-h));
  --periodic-alarm-form-control-min-h: 28px;
  --periodic-alarm-form-input-px: calc(10 * 100vw / var(--design-w));
  --periodic-alarm-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--periodic-alarm-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--periodic-alarm-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--periodic-alarm-form-control-min-h), var(--periodic-alarm-form-control-height));
    padding: var(--periodic-alarm-form-input-py) var(--periodic-alarm-form-input-px);
    font-size: var(--periodic-alarm-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-select__caret),
  :deep(.el-select__clear) {
    font-size: calc(14 * 100vw / var(--design-w));
    color: #909399;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item),
  :deep(.el-textarea__inner) {
    font-size: var(--periodic-alarm-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.el-textarea__inner) {
    padding: var(--periodic-alarm-form-input-py) var(--periodic-alarm-form-input-px);
    min-height: max(72px, calc(80 * 100vh / var(--design-h)));
  }

  &--plain {
    width: 100%;
  }
}
</style>
