<template>
  <div class="overhaul-record">
    <div class="overhaul-record-header">
      <SearchBox class="overhaul-record-header__search" :search-list="searchList" @search="onSearch" />
      <div class="overhaul-record-header__actions">
        <el-button v-if="canAdd" type="primary" class="overhaul-record-add-btn" :icon="Plus" @click="openEdit({})" />
      </div>
    </div>
    <TablePage
      ref="tableRef"
      class="overhaul-record__table page-card__table"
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
      <el-form ref="formRef" class="overhaul-record-form" :model="form" :label-width="formLabelWidth">
        <el-form-item label="设备" required>
          <el-select
            v-model="form.EquipmentId"
            filterable
            placeholder="选择设备档案"
            class="overhaul-record-form__select"
            popper-class="overhaul-record-form-select-popper"
          >
            <el-option v-for="e in equipmentOptions" :key="e.value" :label="e.label" :value="e.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="form.StartTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="请选择开始时间"
            class="overhaul-record-form__date"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="form.EndTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="请选择结束时间"
            class="overhaul-record-form__date"
          />
        </el-form-item>
        <el-form-item label="修前情况" class="overhaul-record-form__item--top">
          <el-input v-model="form.BeforeCondition" type="textarea" :rows="2" placeholder="请填写修前情况" />
        </el-form-item>
        <el-form-item label="大修内容" class="overhaul-record-form__item--top">
          <el-input v-model="form.OverhaulContent" type="textarea" :rows="3" placeholder="请填写大修内容" />
        </el-form-item>
        <el-form-item label="修后情况" class="overhaul-record-form__item--top">
          <el-input v-model="form.AfterCondition" type="textarea" :rows="2" placeholder="请填写修后情况" />
        </el-form-item>
        <el-form-item label="维修班组">
          <el-input v-model="form.TeamName" placeholder="请输入维修班组" />
        </el-form-item>
        <el-form-item label="维修人员">
          <el-input v-model="form.Maintainers" placeholder="多人逗号分隔" />
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="form.Leader" placeholder="请输入负责人" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { SaveOverhaul, DelOverhaul } from '@/api/maintenance'
import { GetEquipmentList } from '@/api/equipment'
import { useMaintenanceJur } from '@/composables/useMaintenanceJur'

const { canAdd, filterToolbar, ensureAdd, ensureEdit, ensureDelete } = useMaintenanceJur()

const dialogWidth = 'calc(620 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(110 * 100vw / var(--design-w))'

const formRef = ref()
const tableRef = ref()
const visible = ref(false)
const dialogTitle = ref('大修记录')
const equipmentOptions = ref([])

const form = reactive({
  Id: null,
  EquipmentId: undefined,
  StartTime: '',
  EndTime: '',
  BeforeCondition: '',
  OverhaulContent: '',
  AfterCondition: '',
  TeamName: '',
  Maintainers: '',
  Leader: ''
})

const searchList = {
  quck: [{ label: '设备名称', key: 'equipmentName', type: 'input', default: '' }]
}

function fmtTime(v) {
  if (!v) return '—'
  return String(v).replace('T', ' ').slice(0, 19)
}

const listQuery = reactive({ equipmentName: '' })

const tableParams = computed(() => ({
  url: '/api/Maintenance/GetOverhaulList',
  listQuery,
  toolbar: filterToolbar([
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ]),
  columns: [
    { name: '设备名称', key: 'EquipmentName', width: '' },
    { name: '开始时间', key: 'StartTime', width: '', formatter: (row) => fmtTime(row.StartTime) },
    { name: '结束时间', key: 'EndTime', width: '', formatter: (row) => fmtTime(row.EndTime) },
    { name: '大修内容', key: 'OverhaulContent', width: '' },
    { name: '维修班组', key: 'TeamName', width: '' },
    { name: '负责人', key: 'Leader', width: '' }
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
    equipmentOptions.value = (list || []).map((r) => ({
      label: `${r.Name ?? r.name ?? ''}${r.Code ? ' (' + r.Code + ')' : ''}`,
      value: r.Id ?? r.id
    }))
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
  dialogTitle.value = row.Id ? '编辑大修记录' : '新增大修记录'
  Object.assign(form, {
    Id: row.Id ?? null,
    EquipmentId: row.EquipmentId ?? undefined,
    StartTime: row.StartTime ?? '',
    EndTime: row.EndTime ?? '',
    BeforeCondition: row.BeforeCondition ?? '',
    OverhaulContent: row.OverhaulContent ?? '',
    AfterCondition: row.AfterCondition ?? '',
    TeamName: row.TeamName ?? '',
    Maintainers: row.Maintainers ?? '',
    Leader: row.Leader ?? ''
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
  SaveOverhaul({ ...form }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('保存成功')
      visible.value = false
      reload()
    } else if (res.msg) ElMessage.error(res.msg)
  })
}

function onBtn(row, method) {
  if (method === 'handleEdit') openEdit(row)
  if (method === 'handleDel') {
    if (!ensureDelete()) return
    DelOverhaul({ rowId: row.Id }).then((res) => {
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
.overhaul-record-form-select-popper {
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
.overhaul-record {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.overhaul-record-header {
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

.overhaul-record__table {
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

.overhaul-record-add-btn {
  --overhaul-record-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --overhaul-record-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--overhaul-record-add-btn-size) !important;
  height: var(--overhaul-record-add-btn-size) !important;
  min-width: var(--overhaul-record-add-btn-size) !important;
  padding: var(--overhaul-record-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.overhaul-record-form {
  --overhaul-record-form-control-width: calc(280 * 100vw / var(--design-w));
  --overhaul-record-form-font-size: calc(13 * 100vw / var(--design-w));
  --overhaul-record-form-control-height: calc(32 * 100vh / var(--design-h));
  --overhaul-record-form-control-min-h: 28px;
  --overhaul-record-form-input-px: calc(10 * 100vw / var(--design-w));
  --overhaul-record-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.overhaul-record-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  :deep(.el-form-item__label) {
    font-size: var(--overhaul-record-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--overhaul-record-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--overhaul-record-form-control-min-h), var(--overhaul-record-form-control-height));
    padding: var(--overhaul-record-form-input-py) var(--overhaul-record-form-input-px);
    font-size: var(--overhaul-record-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-date-editor.el-input) {
    height: max(var(--overhaul-record-form-control-min-h), var(--overhaul-record-form-control-height));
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
    font-size: var(--overhaul-record-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.el-textarea__inner) {
    padding: var(--overhaul-record-form-input-py) var(--overhaul-record-form-input-px);
    min-height: max(72px, calc(80 * 100vh / var(--design-h)));
  }
}
</style>
