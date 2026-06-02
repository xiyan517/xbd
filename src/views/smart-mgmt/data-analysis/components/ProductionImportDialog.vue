<template>
  <Dialog
    v-model="visible"
    :title="importDialogTitle"
    :width="dialogWidth"
    :max-height="dialogMaxHeight"
    :fullscreen="false"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <div v-loading="loading || saving" class="prod-import-dlg">
      <template v-if="invalidRows.length">
        <div class="app-dialog__section-title prod-import-dlg__section-title--danger">
          错误信息（{{ invalidRows.length }} 条）
        </div>
        <div class="prod-import-dlg__invalid-table">
          <el-table
            :data="invalidRows"
            class="prod-import-dlg__list-table"
            style="width: 100%"
            :max-height="invalidTableMaxHeight"
          >
            <el-table-column prop="sheetRow" label="行" :width="designColWidth(100)" align="center" />
            <el-table-column
              prop="error"
              label="原因"
              :min-width="designColWidth(280)"
              align="left"
              :show-overflow-tooltip="true"
            />
          </el-table>
        </div>
      </template>

      <div class="app-dialog__section-title">导入预览</div>
      <div class="prod-import-dlg__table-wrap">
        <el-table
          :data="editableRows"
          class="prod-import-dlg__list-table"
          style="width: 100%"
          :max-height="previewTableMaxHeight"
          empty-text="没有可写入的有效行"
          :row-class-name="rowClassName"
        >
          <el-table-column
            type="index"
            label=""
            :width="designColWidth(100)"
            align="center"
            fixed
            :index="previewRowIndex"
          />
          <el-table-column
            v-for="col in mod.columns"
            :key="col.prop"
            :prop="col.prop"
            :label="col.label"
            :width="designColWidth(col.width)"
            :min-width="designColWidth(col.width)"
            :fixed="col.fixed"
            :align="importColAlign(col)"
            :show-overflow-tooltip="true"
          >
            <template #default="{ row }">
              <span>{{ displayCellValue(row, col) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" :disabled="!editableRows.length" @click="doCommit">
        确认写入
      </el-button>
    </template>
  </Dialog>
</template>

<script setup>
import { ElMessage } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { Dialog } from '@/components/Dialog'
import { PRODUCTION_IMPORT_MODULES } from '@/config/productionImportModules'
import { createProductionImportApi } from '@/utils/productionImportApi'
import { formatTimeHm } from '@/utils/productionTimeFormat'

const props = defineProps({
  moduleKey: { type: String, required: true }
})

const emit = defineEmits(['done'])

const mod = computed(() => PRODUCTION_IMPORT_MODULES[props.moduleKey])
const api = computed(() => createProductionImportApi(mod.value.apiBase))

const dialogWidth = 'calc(1680 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(900 * 100vh / var(--design-h))'
const previewTableMaxHeight = 'calc(520 * 100vh / var(--design-h))'
const invalidTableMaxHeight = 'calc(120 * 100vh / var(--design-h))'

const importDialogTitle = computed(() => `${mod.value?.title || ''} · 导入预览`)

const visible = ref(false)
const loading = ref(false)
const saving = ref(false)
const summary = ref(null)
const editableRows = ref([])
const invalidRows = ref([])
const dbKeySet = ref(new Set())

const dupInFileCount = computed(() => {
  const cnt = new Map()
  editableRows.value.forEach((r) => {
    const k = mod.value.rowKey(r)
    cnt.set(k, (cnt.get(k) || 0) + 1)
  })
  let n = 0
  cnt.forEach((c) => {
    if (c > 1) n++
  })
  return n
})

function refreshRowMeta() {
  const cnt = new Map()
  editableRows.value.forEach((r) => {
    const k = mod.value.rowKey(r)
    cnt.set(k, (cnt.get(k) || 0) + 1)
  })
  let newCount = 0
  let overwriteCount = 0
  editableRows.value.forEach((r) => {
    const k = mod.value.rowKey(r)
    r.duplicateInFile = (cnt.get(k) || 0) > 1
    r.willOverwrite = dbKeySet.value.has(k)
    if (r.willOverwrite) overwriteCount++
    else newCount++
  })
  if (summary.value) {
    summary.value = { ...summary.value, newCount, overwriteCount }
  }
}

function designColWidth(px) {
  if (px == null || px === '') return undefined
  return `calc(${px} * 100vw / var(--design-w))`
}

function previewRowIndex(index) {
  return index + 1
}

function importColAlign(col) {
  if (col.align) return col.align
  return col.type === 'number' ? 'right' : 'center'
}

function rowClassName({ row }) {
  if (row.duplicateInFile) return 'prod-import-dlg__row--dup'
  if (row.willOverwrite) return 'prod-import-dlg__row--over'
  return 'prod-import-dlg__row--new'
}

function displayCellValue(row, col) {
  const v = row[col.prop]
  if (v === undefined || v === null || v === '') return '--'
  if (col.type === 'number') {
    const n = Number(v)
    if (Number.isNaN(n)) return String(v)
    const p = col.precision ?? 2
    return n.toFixed(p)
  }
  if (col.type === 'time') return formatTimeHm(v)
  return String(v)
}

function toPayload(row) {
  const o = {}
  mod.value.columns.forEach((c) => {
    if (row[c.prop] !== undefined && row[c.prop] !== '') o[c.prop] = row[c.prop]
  })
  return o
}

async function open(file) {
  if (!file) return
  summary.value = null
  editableRows.value = []
  invalidRows.value = []
  dbKeySet.value = new Set()
  visible.value = true
  loading.value = true
  try {
    const r = await api.value.importPreview(file)
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '预览解析失败')
      visible.value = false
      return
    }
    const d = r.data
    summary.value = d
    invalidRows.value = d?.invalidRows || []
    dbKeySet.value = new Set((d?.existingInDb || []).map((x) => mod.value.existingKey(x)))
    editableRows.value = (d?.records || []).map((rec) => ({ ...rec }))
    refreshRowMeta()
    if (!editableRows.value.length) {
      ElMessage.warning('没有可写入的有效行，请检查 Excel 或使用「下载模板」')
    }
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
    visible.value = false
  } finally {
    loading.value = false
  }
}

async function doCommit() {
  if (!editableRows.value.length) return
  if (dupInFileCount.value > 0) {
    ElMessage.warning('存在批内重复键，保存时将自动保留每组最后一行')
  }
  saving.value = true
  try {
    const records = editableRows.value.map(toPayload)
    const r = await api.value.importCommit(records)
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return
    }
    const d = r.data
    if (!d?.success || !d?.verified) {
      ElMessage.error(`保存失败：提交 ${records.length} 条，后台确认 ${d?.verified ?? 0} 条`)
      return
    }
    ElMessage.success(`保存成功，已写入并确认 ${d.verified} 条`)
    visible.value = false
    emit('done', d)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  } finally {
    saving.value = false
  }
}

function onClosed() {
  summary.value = null
  editableRows.value = []
  invalidRows.value = []
  dbKeySet.value = new Set()
}

watch(visible, (val) => {
  if (!val) onClosed()
})

defineExpose({ open })
</script>

<style lang="less">
@import url('../../../../styles/element.less');

/* 与 TablePage .app-list-table 一致 */
/* append-to-body，与 Dialog / 填报弹窗同一套缩放变量 */
.el-dialog.app-dialog .prod-import-dlg {
  --prod-import-gap: calc(12 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  font-size: var(--app-filter-control-font-size);
  color: var(--app-section-title-color);

  &__alert {
    margin-bottom: var(--prod-import-gap);
  }

  &__warn {
    color: var(--el-color-warning);
  }

  &__section-title--danger {
    color: var(--el-color-danger);
    margin-bottom: calc(8 * 100vh / var(--design-h));
  }

  &__invalid-table {
    margin-bottom: var(--prod-import-gap);
  }

  &__legend {
    display: flex;
    flex-wrap: wrap;
    gap: calc(12 * 100vw / var(--design-w));
    margin-top: calc(6 * 100vh / var(--design-h));
    font-size: calc(12 * 100vw / var(--design-w));
  }

  &__leg {
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    line-height: 1.4;
  }

  &__leg--new {
    background: #e8f8ef;
    color: #1e8449;
  }

  &__leg--over {
    background: #fef5e7;
    color: #b7950b;
  }

  &__leg--dup {
    background: #fdecea;
    color: #c0392b;
  }

  &__table-wrap {
    flex: 1 1 auto;
    min-height: calc(280 * 100vh / var(--design-h));
    overflow: auto;
  }

  &__list-table {
    .app-list-table();
  }

  &__list-table :deep(.el-table__body tr.prod-import-dlg__row--new > .el-table__cell) {
    background-color: #f6ffed !important;
  }

  &__list-table :deep(.el-table__body tr.prod-import-dlg__row--over > .el-table__cell) {
    background-color: #fffbe6 !important;
  }

  &__list-table :deep(.el-table__body tr.prod-import-dlg__row--dup > .el-table__cell) {
    background-color: #fff1f0 !important;
  }

  &__list-table :deep(.el-table__body tr.prod-import-dlg__row--new:hover > .el-table__cell),
  &__list-table :deep(.el-table__body tr.prod-import-dlg__row--over:hover > .el-table__cell),
  &__list-table :deep(.el-table__body tr.prod-import-dlg__row--dup:hover > .el-table__cell) {
    filter: brightness(0.98);
  }
}
</style>
