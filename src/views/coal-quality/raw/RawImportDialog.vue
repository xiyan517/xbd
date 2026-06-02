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
    <div v-loading="loading || saving" class="raw-import-dlg">
      <template v-if="invalidRows.length">
        <div class="app-dialog__section-title raw-import-dlg__section-title--danger">
          错误信息（{{ invalidRows.length }} 条）
        </div>
        <div class="raw-import-dlg__invalid-table">
          <el-table
            :data="invalidRows"
            class="raw-import-dlg__list-table"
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
      <div class="raw-import-dlg__table-wrap">
        <el-table
          :data="editableRows"
          class="raw-import-dlg__list-table"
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
            v-for="col in importColumns"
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
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { coalRawImportPreview, coalRawImportCommit } from '@/api/coalQuality'

const importColumns = [
  { prop: 'testDate', label: '日期', type: 'date', width: 120, fixed: true },
  { prop: 'mineName', label: '矿别', width: 100, fixed: true },
  { prop: 'batchNo', label: '批次', width: 100, fixed: true },
  { prop: 'ash', label: '灰分(Ad)', type: 'number', width: 92, precision: 2 },
  { prop: 'volatileVd', label: '挥发分(Vd)', type: 'number', width: 100, precision: 2 },
  { prop: 'sulfur', label: '干燥基全硫(St,d)', type: 'number', width: 120, precision: 2 },
  { prop: 'volatileVdaf', label: '挥发分(Vdaf)', type: 'number', width: 108, precision: 2 },
  { prop: 'gValue', label: 'G', type: 'number', width: 72, precision: 0 },
  { prop: 'yValue', label: '胶质层厚度(Y)', type: 'number', width: 118, precision: 0 },
]

const emit = defineEmits(['done'])

const dialogWidth = 'calc(1680 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(900 * 100vh / var(--design-h))'
const previewTableMaxHeight = 'calc(520 * 100vh / var(--design-h))'
const invalidTableMaxHeight = 'calc(120 * 100vh / var(--design-h))'
const importDialogTitle = '原煤化验 · 导入预览'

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
    const k = rowKey(r)
    if (k) cnt.set(k, (cnt.get(k) || 0) + 1)
  })
  let n = 0
  cnt.forEach((c) => {
    if (c > 1) n++
  })
  return n
})

function rowKey(r) {
  const d = String(r.testDate ?? '').trim()
  const m = String(r.mineName ?? '').trim()
  const b = String(r.batchNo ?? '').trim()
  if (!d || !m || !b) return ''
  return `${d}|${m}|${b}`
}

function refreshRowMeta() {
  const cnt = new Map()
  editableRows.value.forEach((r) => {
    const k = rowKey(r)
    if (k) cnt.set(k, (cnt.get(k) || 0) + 1)
  })
  let newCount = 0
  let overwriteCount = 0
  editableRows.value.forEach((r) => {
    const k = rowKey(r)
    r.duplicateInFile = k ? (cnt.get(k) || 0) > 1 : false
    r.willOverwrite = k ? dbKeySet.value.has(k) : false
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
  if (row.duplicateInFile) return 'raw-import-dlg__row--dup'
  if (row.willOverwrite) return 'raw-import-dlg__row--over'
  return 'raw-import-dlg__row--new'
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
  return String(v)
}

function validateRow(row) {
  if (!row.testDate) return '日期必填'
  if (!String(row.mineName ?? '').trim()) return '矿别必填'
  if (!String(row.batchNo ?? '').trim()) return '批次必填'
  if (row.ash == null || row.ash === '') return '灰分(Ad)必填'
  if (row.sulfur == null || row.sulfur === '') return '干燥基全硫(St,d)必填'
  return null
}

function toPayload(row) {
  return {
    sheetRow: row.sheetRow,
    testDate: row.testDate,
    mineName: String(row.mineName ?? '').trim(),
    batchNo: String(row.batchNo ?? '').trim(),
    ash: row.ash,
    volatileVd: row.volatileVd ?? null,
    sulfur: row.sulfur,
    volatileVdaf: row.volatileVdaf ?? null,
    gValue: row.gValue ?? null,
    yValue: row.yValue ?? null,
  }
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
    const r = await coalRawImportPreview(file)
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '预览解析失败')
      visible.value = false
      return
    }
    const d = r.data
    summary.value = d
    invalidRows.value = d?.invalidRows || []
    dbKeySet.value = new Set(
      (d?.existingInDb || [])
        .filter((x) => x.canOverwrite !== false)
        .map((x) => String(x.importKey || '').trim())
        .filter(Boolean)
    )
    editableRows.value = (d?.records || []).map((rec) => ({ ...rec }))
    refreshRowMeta()
    if (!editableRows.value.length) {
      ElMessage.warning('没有可写入的有效行，请检查 Excel 或使用「下载模板」')
    }
  } catch (e) {
    ElMessage.error(e?.message || String(e))
    visible.value = false
  } finally {
    loading.value = false
  }
}

async function doCommit() {
  if (!editableRows.value.length) return
  if (dupInFileCount.value > 0) {
    ElMessage.warning('存在批内重复记录，保存时将自动保留每组最后一行')
  }
  for (let i = 0; i < editableRows.value.length; i++) {
    const err = validateRow(editableRows.value[i])
    if (err) {
      ElMessage.warning(`第 ${editableRows.value[i]?.sheetRow ?? i + 1} 行：${err}`)
      return
    }
  }
  saving.value = true
  try {
    const records = editableRows.value.map(toPayload)
    const r = await coalRawImportCommit(records)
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
    ElMessage.error(e?.message || String(e))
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
@import url('../../../styles/element.less');

.el-dialog.app-dialog .raw-import-dlg {
  --raw-import-gap: calc(12 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  font-size: var(--app-filter-control-font-size);
  color: var(--app-section-title-color);

  &__section-title--danger {
    color: var(--el-color-danger);
    margin-bottom: calc(8 * 100vh / var(--design-h));
  }

  &__invalid-table {
    margin-bottom: var(--raw-import-gap);
  }

  &__table-wrap {
    flex: 1 1 auto;
    min-height: calc(280 * 100vh / var(--design-h));
    overflow: auto;
  }

  &__list-table {
    .app-list-table();
  }

  &__list-table :deep(.el-table__body tr.raw-import-dlg__row--new > .el-table__cell) {
    background-color: #f6ffed !important;
  }

  &__list-table :deep(.el-table__body tr.raw-import-dlg__row--over > .el-table__cell) {
    background-color: #fffbe6 !important;
  }

  &__list-table :deep(.el-table__body tr.raw-import-dlg__row--dup > .el-table__cell) {
    background-color: #fff1f0 !important;
  }

  &__list-table :deep(.el-table__body tr.raw-import-dlg__row--new:hover > .el-table__cell),
  &__list-table :deep(.el-table__body tr.raw-import-dlg__row--over:hover > .el-table__cell),
  &__list-table :deep(.el-table__body tr.raw-import-dlg__row--dup:hover > .el-table__cell) {
    filter: brightness(0.98);
  }
}
</style>
