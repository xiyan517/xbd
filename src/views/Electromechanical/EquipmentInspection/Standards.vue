<template>
  <div class="inspection-standards">
    <section class="inspection-standards__panel">
      <div class="inspection-standards__panel-head">
        <h3 class="inspection-standards__panel-title">检查标准</h3>
        <div class="inspection-standards__panel-head-actions">
          <div class="inspection-standards__panel-filter">
            <span class="inspection-standards__panel-filter-label">设备</span>
            <el-select
              v-model="deviceId"
              filterable
              placeholder="选择设备"
              class="inspection-standards__panel-filter-select"
              popper-class="inspection-standards-select-popper"
            >
              <el-option v-for="e in equipmentOptions" :key="e.value" :label="e.label" :value="e.value" />
            </el-select>
            <el-button type="primary" class="inspection-standards-action-btn" @click="loadData">查询</el-button>
          </div>
          <el-button type="primary" class="inspection-standards-action-btn" @click="openEdit(null)">新增</el-button>
        </div>
      </div>
      <div ref="tableWrapRef" class="inspection-standards__table-wrap">
        <el-table
          ref="tableRef"
          v-loading="loading"
          :data="rows"
          :height="tableBodyHeight"
          class="inspection-standards-table"
          show-overflow-tooltip
        >
          <el-table-column type="index" width="50" />
          <el-table-column prop="checkItem" label="检查部位/项目" min-width="" />
          <el-table-column prop="checkMethod" label="检测方法" min-width="" />
          <el-table-column prop="standardValue" label="标准值" min-width="" />
          <el-table-column prop="unit" label="单位" width="" />
          <el-table-column label="正常范围" min-width="">
            <template #default="{ row }">
              <span v-if="row.normalRangeMin != null || row.normalRangeMax != null">
                {{ row.normalRangeMin ?? '' }} ~ {{ row.normalRangeMax ?? '' }}
              </span>
              <span v-else>—</span>
            </template>
          </el-table-column>
          <el-table-column prop="sortOrder" label="排序" width="" />
          <el-table-column label="启用" width="88" align="center">
            <template #default="{ row }">
              <span
                class="inspection-standards-enabled"
                :class="row.isEnabled ? 'inspection-standards-enabled--success' : 'inspection-standards-enabled--info'"
              >
                <i class="inspection-standards-enabled__dot"></i>{{ row.isEnabled ? '是' : '否' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right" align="center" class-name="inspection-standards-table__tool-col">
            <template #default="{ row }">
              <div class="inspection-standards-table__tool-cell">
                <el-button text class="inspection-standards-table__tool-btn" @click="openEdit(row)">编辑</el-button>
                <el-button
                  text
                  class="inspection-standards-table__tool-btn inspection-standards-table__tool-btn--danger"
                  @click="onDel(row)"
                >
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </section>

    <Dialog
      v-model="visible"
      :title="dialogTitle"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetForm"
    >
      <el-form ref="formRef" class="inspection-standards-form" :model="form" :label-width="formLabelWidth">
        <el-form-item label="设备">
          <el-input :model-value="deviceLabel" disabled />
        </el-form-item>
        <el-form-item label="检查部位/项目" required>
          <el-input v-model="form.checkItem" placeholder="如：电机温度" />
        </el-form-item>
        <el-form-item label="检测方法">
          <el-input v-model="form.checkMethod" placeholder="如：测温枪" />
        </el-form-item>
        <el-form-item label="标准值">
          <el-input v-model="form.standardValue" placeholder="如：≤80℃" />
        </el-form-item>
        <el-form-item label="单位">
          <el-input v-model="form.unit" placeholder="如：℃" />
        </el-form-item>
        <el-form-item label="正常范围最小">
          <el-input-number v-model="form.normalRangeMin" class="inspection-standards-form__number" :controls="false" />
        </el-form-item>
        <el-form-item label="正常范围最大">
          <el-input-number v-model="form.normalRangeMax" class="inspection-standards-form__number" :controls="false" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sortOrder" class="inspection-standards-form__number" :min="0" />
        </el-form-item>
        <el-form-item label="是否启用">
          <el-switch v-model="form.isEnabled" />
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
import { ElMessage, ElMessageBox } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { GetEquipmentList } from '@/api/equipment'
import {
  GetInspectionStandards,
  SaveInspectionStandard,
  DeleteInspectionStandard
} from '@/api/inspection'

const dialogWidth = 'calc(560 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(130 * 100vw / var(--design-w))'

const formRef = ref()
const tableWrapRef = ref()
const tableRef = ref()
const tableBodyHeight = ref(400)
const loading = ref(false)
const rows = ref([])
const equipmentOptions = ref([])
const deviceId = ref(undefined)
const visible = ref(false)
const dialogTitle = ref('新增检查项目')

const form = reactive({
  id: 0,
  deviceId: undefined,
  checkItem: '',
  checkMethod: '',
  standardValue: '',
  unit: '',
  normalRangeMin: undefined,
  normalRangeMax: undefined,
  sortOrder: 0,
  isEnabled: true
})

const deviceLabel = computed(() => {
  const o = equipmentOptions.value.find((x) => x.value === deviceId.value)
  return o?.label ?? ''
})

function parseEquipmentListPayload(data) {
  if (data == null || data === '') return []
  let obj = data
  if (typeof data === 'string') {
    try {
      obj = JSON.parse(data)
    } catch {
      return []
    }
  }
  if (Array.isArray(obj)) return obj
  const list = obj?.Data ?? obj?.data
  return Array.isArray(list) ? list : []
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
    if (!deviceId.value && equipmentOptions.value.length) {
      deviceId.value = equipmentOptions.value[0].value
    }
    loadData()
  })
}

let tableResizeObserver = null

function updateTableBodyHeight() {
  const root = tableWrapRef.value
  if (!root?.clientHeight) return
  tableBodyHeight.value = Math.max(120, root.clientHeight)
  nextTick(() => tableRef.value?.doLayout?.())
}

function loadData() {
  if (!deviceId.value) {
    rows.value = []
    return
  }
  loading.value = true
  GetInspectionStandards(deviceId.value)
    .then((res) => {
      if (res.code !== 200) {
        ElMessage.error(res.msg || '加载失败')
        rows.value = []
        return
      }
      rows.value = Array.isArray(res.data) ? res.data : []
    })
    .finally(() => {
      loading.value = false
      nextTick(() => updateTableBodyHeight())
    })
}

function openEdit(row) {
  if (!deviceId.value) {
    ElMessage.warning('请先选择设备')
    return
  }
  dialogTitle.value = row ? '编辑检查项目' : '新增检查项目'
  Object.assign(form, {
    id: row?.id ?? 0,
    deviceId: deviceId.value,
    checkItem: row?.checkItem ?? '',
    checkMethod: row?.checkMethod ?? '',
    standardValue: row?.standardValue ?? '',
    unit: row?.unit ?? '',
    normalRangeMin: row?.normalRangeMin ?? undefined,
    normalRangeMax: row?.normalRangeMax ?? undefined,
    sortOrder: row?.sortOrder ?? 0,
    isEnabled: row?.isEnabled !== false
  })
  visible.value = true
}

function resetForm() {
  form.id = 0
}

function save() {
  if (!form.checkItem?.trim()) {
    ElMessage.warning('请填写检查部位/项目')
    return
  }
  SaveInspectionStandard({ ...form }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('保存成功')
      visible.value = false
      loadData()
    } else ElMessage.error(res.msg || '失败')
  })
}

function onDel(row) {
  ElMessageBox.confirm('确定删除该检查项目？', '提示', { type: 'warning' })
    .then(() => DeleteInspectionStandard(row.id))
    .then((res) => {
      if (res.code === 200) {
        ElMessage.success('已删除')
        loadData()
      } else ElMessage.error(res.msg || '失败')
    })
    .catch(() => {})
}

onMounted(() => {
  loadEquipment()
  nextTick(() => {
    updateTableBodyHeight()
    if (typeof ResizeObserver !== 'undefined' && tableWrapRef.value) {
      tableResizeObserver = new ResizeObserver(() => updateTableBodyHeight())
      tableResizeObserver.observe(tableWrapRef.value)
    }
  })
})

onUnmounted(() => {
  tableResizeObserver?.disconnect()
  tableResizeObserver = null
})

defineExpose({ reload: loadData })
</script>

<style lang="less">
.inspection-standards-select-popper {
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
@import url('../../../styles/element.less');

.app-control-btn() {
  .el-control-button();

  height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  font-size: max(13px, var(--app-control-btn-font-size)) !important;
  border-radius: var(--app-filter-bar-radius);
}

.inspection-standards {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-filter-control-min-height-px: 28px;
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(6 * 100vh / var(--design-h));

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.inspection-standards__panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border: 1px solid #e4e7ed;
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
}

.inspection-standards__panel-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid #ebeef5;
}

.inspection-standards__panel-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));
  flex: 1;
  min-width: 0;
}

.inspection-standards__panel-title {
  flex-shrink: 0;
  position: relative;
  margin: 0;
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

.inspection-standards__panel-filter {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.inspection-standards__panel-filter-label {
  flex-shrink: 0;
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  line-height: 1.4;
  color: #333333;
}

.inspection-standards__panel-filter-select {
  width: calc(240 * 100vw / var(--design-w));
  max-width: min(100%, calc(320 * 100vw / var(--design-w)));

  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: max(13px, var(--app-filter-control-font-size));
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}

.inspection-standards-action-btn {
  flex-shrink: 0;
  .app-control-btn();
}

.inspection-standards__table-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  .app-list-table();
}

.inspection-standards-table {
  width: 100%;

  :deep(.el-table__body .el-table__cell > .cell.el-tooltip) {
    width: 100% !important;
    max-width: 100%;
    box-sizing: border-box;
  }
}

.inspection-standards-table__tool-col .cell {
  white-space: nowrap;
}

.inspection-standards-table__tool-cell {
  .el-table-tool-cell(calc(6 * 100vw / var(--design-w)));
}

.inspection-standards-table__tool-btn.el-button.is-text {
  .el-table-tool-button(calc(13 * 100vw / var(--design-w)); 0; calc(4 * 100vw / var(--design-w)));
}

.inspection-standards-table__tool-btn--danger.el-button.is-text {
  .el-button-text-state(var(--el-color-danger));
}

.inspection-standards-enabled {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.4;
  white-space: nowrap;

  &__dot {
    flex-shrink: 0;
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
    font-style: normal;
  }

  &--success {
    color: var(--el-color-success);
  }

  &--info {
    color: var(--el-color-info);
  }
}

.inspection-standards-form {
  --inspection-standards-form-control-width: calc(280 * 100vw / var(--design-w));
  --inspection-standards-form-font-size: calc(13 * 100vw / var(--design-w));
  --inspection-standards-form-control-height: calc(32 * 100vh / var(--design-h));
  --inspection-standards-form-control-min-h: 28px;
  --inspection-standards-form-input-px: calc(10 * 100vw / var(--design-w));
  --inspection-standards-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--inspection-standards-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--inspection-standards-form-control-width);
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
    min-height: max(var(--inspection-standards-form-control-min-h), var(--inspection-standards-form-control-height));
    padding: var(--inspection-standards-form-input-py) var(--inspection-standards-form-input-px);
    font-size: var(--inspection-standards-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--inspection-standards-form-font-size);
    line-height: 1.4;
    color: #333333;
  }
}
</style>
