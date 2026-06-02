<template>
  <div class="periodic-config">
    <div class="periodic-config-header">
      <SearchBox class="periodic-config-header__search" :search-list="searchList" @search="onSearch" />
      <div class="periodic-config-header__actions">
        <el-button v-if="canAdd" type="primary" class="periodic-config-add-btn" :icon="Plus" @click="openEdit({})" />
      </div>
    </div>
    <TablePage
      ref="tableRef"
      class="periodic-config__table page-card__table"
      :table-params="tableParams"
      @button-handle="onBtn"
    />

    <Dialog
      v-model="visible"
      :title="dialogTitle"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetForm"
    >
      <el-form ref="formRef" class="periodic-config-form" :model="form" :label-width="formLabelWidth">
        <el-form-item label="设备" required>
          <el-select
            v-model="form.EquipmentId"
            filterable
            placeholder="选择设备档案"
            class="periodic-config-form__select"
            popper-class="periodic-config-form-select-popper"
          >
            <el-option v-for="e in equipmentOptions" :key="e.value" :label="e.label" :value="e.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="维护类型">
          <el-select
            v-model="form.MaintainType"
            class="periodic-config-form__select"
            popper-class="periodic-config-form-select-popper"
          >
            <el-option label="润滑" value="润滑" />
            <el-option label="检修" value="检修" />
          </el-select>
        </el-form-item>
        <el-form-item label="周期依据">
          <el-select
            v-model="form.CycleBasis"
            class="periodic-config-form__select"
            popper-class="periodic-config-form-select-popper"
          >
            <el-option label="运行小时" value="运行小时" />
            <el-option label="自然日" value="自然日" />
          </el-select>
        </el-form-item>
        <el-form-item label="周期值">
          <div class="periodic-config-form__inline">
            <el-input-number v-model="form.CycleValue" class="periodic-config-form__number" :min="1" />
            <span class="periodic-config-form__tip">{{ form.CycleBasis === '自然日' ? '天' : '小时' }}</span>
          </div>
        </el-form-item>
        <el-form-item label="提前报警(天)">
          <el-input-number v-model="form.WarningDays" class="periodic-config-form__number" :min="0" />
        </el-form-item>
        <el-form-item label="维护内容" class="periodic-config-form__item--top">
          <el-input v-model="form.Content" type="textarea" :rows="3" placeholder="具体维护说明" />
        </el-form-item>
        <el-form-item label="是否启用">
          <el-switch v-model="form.IsEnabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="save">保存配置</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { SavePeriodicConfig, DelPeriodicConfig } from '@/api/maintenance'
import { GetEquipmentList } from '@/api/equipment'
import { useMaintenanceJur } from '@/composables/useMaintenanceJur'

const { canAdd, filterToolbar, ensureAdd, ensureEdit, ensureDelete } = useMaintenanceJur()

const dialogWidth = 'calc(580 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(130 * 100vw / var(--design-w))'

const formRef = ref()
const tableRef = ref()
const visible = ref(false)
const dialogTitle = ref('新增定期维护配置')
const equipmentOptions = ref([])

const form = reactive({
  Id: null,
  EquipmentId: undefined,
  MaintainType: '润滑',
  CycleBasis: '运行小时',
  CycleValue: 100,
  WarningDays: 3,
  Content: '',
  IsEnabled: true
})

const searchList = {
  quck: [{ label: '设备名称', key: 'equipmentName', type: 'input', default: '' }]
}

function formatIsEnabled(row) {
  const enabled = row.IsEnabled !== false && row.IsEnabled !== 0 && row.IsEnabled !== '0'
  const mod = enabled ? 'success' : 'info'
  const text = enabled ? '是' : '否'
  return `<span class="periodic-enabled-status periodic-enabled-status--${mod}"><i class="periodic-enabled-status__dot"></i>${text}</span>`
}

const listQuery = reactive({ equipmentName: '' })

const tableParams = computed(() => ({
  url: '/api/Maintenance/GetPeriodicConfigList',
  listQuery,
  toolbar: filterToolbar([
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ]),
  columns: [
    { name: '设备名称', key: 'EquipmentName', width: '' },
    { name: '维护类型', key: 'MaintainType', width: '' },
    { name: '周期依据', key: 'CycleBasis', width: '' },
    { name: '周期值', key: 'CycleValue', width: '' },
    { name: '提前报警(天)', key: 'WarningDays', width: '' },
    {
      name: '下次维护',
      key: 'NextMaintainTime',
      width: '',
      formatter: (row) => (row.NextMaintainTime ? String(row.NextMaintainTime).replace('T', ' ').slice(0, 19) : '—')
    },
    {
      name: '启用',
      key: 'IsEnabled',
      width: '',
      align: 'center',
      formatter: (row) => formatIsEnabled(row)
    }
  ]
}))

function parseEquipmentListPayload(raw) {
  if (raw == null || raw === '') return []
  let obj = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (Array.isArray(obj)) return obj
  const rows = obj?.Data ?? obj?.data
  return Array.isArray(rows) ? rows : []
}

function loadEquipment() {
  GetEquipmentList().then((res) => {
    if (res.code !== 200) return
    const list = parseEquipmentListPayload(res.data)
    equipmentOptions.value = (list || []).map((r) => {
      const name = r.Name ?? r.name ?? ''
      const code = r.Code ?? r.code ?? ''
      const id = r.Id ?? r.id
      return { label: `${name}${code ? ' (' + code + ')' : ''}`, value: id }
    })
  })
}

function reload() {
  nextTick(() => tableRef.value?.reloadTable())
}

function onSearch(data) {
  listQuery.equipmentName = data.equipmentName ?? ''
  reload()
}

function openEdit(row) {
  if (row?.Id) {
    if (!ensureEdit()) return
  } else if (!ensureAdd()) {
    return
  }
  dialogTitle.value = row.Id ? '编辑定期维护配置' : '新增定期维护配置'
  Object.assign(form, {
    Id: row.Id ?? null,
    EquipmentId: row.EquipmentId ?? undefined,
    MaintainType: row.MaintainType ?? '润滑',
    CycleBasis: row.CycleBasis ?? '运行小时',
    CycleValue: row.CycleValue ?? 100,
    WarningDays: row.WarningDays ?? 3,
    Content: row.Content ?? '',
    IsEnabled: row.IsEnabled !== false
  })
  visible.value = true
}

function resetForm() {
  form.Id = null
}

function save() {
  if (!form.EquipmentId) {
    ElMessage.warning('请选择设备')
    return
  }
  if (form.Id ? !ensureEdit() : !ensureAdd()) return
  SavePeriodicConfig({ ...form }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('保存成功')
      visible.value = false
      reload()
    } else ElMessage.error(res.msg || '失败')
  })
}

function onBtn(row, method) {
  if (method === 'handleEdit') openEdit(row)
  if (method === 'handleDel') {
    if (!ensureDelete()) return
    DelPeriodicConfig({ rowId: row.Id }).then((res) => {
      if (res.code === 200) {
        ElMessage.success('已删除')
        reload()
      }
    })
  }
}

onMounted(() => loadEquipment())

defineExpose({ reload })
</script>

<style lang="less">
.periodic-config-form-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(34px, calc(38 * 100vh / var(--design-h)));
    margin: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    color: #333333;
    border-radius: calc(4 * 100vw / var(--design-w));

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

  .el-select-dropdown__empty {
    box-sizing: border-box;
    min-height: max(34px, calc(38 * 100vh / var(--design-h)));
    margin: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    color: #909399;
  }
}
</style>

<style scoped lang="less">
.periodic-config {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.periodic-config-header {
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

.periodic-config__table {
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

  :deep(.periodic-enabled-status) {
    display: inline-flex;
    align-items: center;
    gap: calc(6 * 100vw / var(--design-w));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.4;
    white-space: nowrap;
  }

  :deep(.periodic-enabled-status__dot) {
    flex-shrink: 0;
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
    font-style: normal;
  }

  :deep(.periodic-enabled-status--success) {
    color: var(--el-color-success);
  }

  :deep(.periodic-enabled-status--info) {
    color: var(--el-color-info);
  }
}

.periodic-config-add-btn {
  --periodic-config-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --periodic-config-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--periodic-config-add-btn-size) !important;
  height: var(--periodic-config-add-btn-size) !important;
  min-width: var(--periodic-config-add-btn-size) !important;
  padding: var(--periodic-config-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.periodic-config-form {
  --periodic-config-form-control-width: calc(280 * 100vw / var(--design-w));
  --periodic-config-form-font-size: calc(13 * 100vw / var(--design-w));
  --periodic-config-form-control-height: calc(32 * 100vh / var(--design-h));
  --periodic-config-form-control-min-h: 28px;
  --periodic-config-form-input-px: calc(10 * 100vw / var(--design-w));
  --periodic-config-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.periodic-config-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  :deep(.el-form-item__label) {
    font-size: var(--periodic-config-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--periodic-config-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper),
  :deep(.el-input-number .el-input__wrapper) {
    min-height: max(var(--periodic-config-form-control-min-h), var(--periodic-config-form-control-height));
    padding: var(--periodic-config-form-input-py) var(--periodic-config-form-input-px);
    font-size: var(--periodic-config-form-font-size);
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
    font-size: var(--periodic-config-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.el-textarea__inner) {
    padding: var(--periodic-config-form-input-py) var(--periodic-config-form-input-px);
    min-height: max(72px, calc(80 * 100vh / var(--design-h)));
  }

  &__inline {
    display: flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    width: 100%;
  }

  &__number {
    flex: 1;
    min-width: 0;
  }

  &__tip {
    flex-shrink: 0;
    font-size: var(--periodic-config-form-font-size);
    line-height: 1.4;
    color: var(--el-text-color-secondary);
  }
}
</style>
