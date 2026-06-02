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
    <div v-loading="loading || saving" class="pc-import-dlg">
      <template v-if="invalidRows.length">
        <div class="app-dialog__section-title pc-import-dlg__section-title--danger">
          错误信息（{{ invalidRows.length }} 条）
        </div>
        <div class="pc-import-dlg__invalid-table">
          <el-table
            :data="invalidRows"
            class="pc-import-dlg__list-table"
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
      <div class="pc-import-dlg__table-wrap">
        <el-table
          :data="editableRows"
          class="pc-import-dlg__list-table"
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
import { parseProcessCoalImportRows, processCoalUniqueKey, normalizeProcessCoalTime } from '@/utils/coalExcel'
import {
  GetQualityProcessCoalPage,
  ImportQualityProcessCoalCommit,
  parseQualityProcessCoalPage,
} from '@/api/quality'

const importColumns = [
  { prop: 'date', label: '日期', type: 'date', width: 120, fixed: true },
  { prop: 'time', label: '时间', width: 90, fixed: true },
  { prop: 'coalName', label: '检测产品', width: 110, fixed: true },
  { prop: 'sf', label: '水分', type: 'number', width: 88, precision: 2 },
  { prop: 'hf', label: '灰分', type: 'number', width: 88, precision: 2 },
  { prop: 'cw', label: '沉物', type: 'number', width: 88, precision: 2 },
  { prop: 'fw', label: '浮物', type: 'number', width: 88, precision: 2 },
  { prop: 'zjw', label: '中间物', type: 'number', width: 88, precision: 2 },
  { prop: 'remark', label: '备注', width: 120 },
]

const emit = defineEmits(['done'])

const dialogWidth = 'calc(1680 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(900 * 100vh / var(--design-h))'
const previewTableMaxHeight = 'calc(520 * 100vh / var(--design-h))'
const invalidTableMaxHeight = 'calc(120 * 100vh / var(--design-h))'
const importDialogTitle = '生产过程检测 · 导入预览'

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
  return processCoalUniqueKey(r.date, r.time, r.coalName)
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
  if (row.duplicateInFile) return 'pc-import-dlg__row--dup'
  if (row.willOverwrite) return 'pc-import-dlg__row--over'
  return 'pc-import-dlg__row--new'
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
  if (!row.date) return '日期必填'
  if (!String(row.time ?? '').trim()) return '时间必填'
  if (!String(row.coalName ?? '').trim()) return '检测产品必填'
  return null
}

function toPayload(row) {
  return {
    Date: row.date,
    Time: normalizeProcessCoalTime(row.time),
    CoalName: String(row.coalName ?? '').trim(),
    Sf: row.sf ?? null,
    Hf: row.hf ?? null,
    Cw: row.cw ?? null,
    Fw: row.fw ?? null,
    Zjw: row.zjw ?? null,
    Remark: row.remark ? String(row.remark).trim() : null,
  }
}

async function loadExistingKeys(dateMin, dateMax) {
  const keys = new Set()
  let pageIndex = 1
  const pageSize = 500
  while (true) {
    const r = await GetQualityProcessCoalPage({
      CoalName: '',
      DateRange: [dateMin, dateMax],
      PageIndex: pageIndex,
      PageSize: pageSize,
    })
    const page = parseQualityProcessCoalPage(r)
    page.rows.forEach((row) => {
      const k = processCoalUniqueKey(row.Date, row.Time, row.CoalName)
      if (k) keys.add(k)
    })
    if (page.rows.length < pageSize || pageIndex * pageSize >= page.total) break
    pageIndex++
  }
  return keys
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
    const buf = await file.arrayBuffer()
    const parsed = parseProcessCoalImportRows(buf)
    const valid = []
    const invalid = []
    parsed.forEach((rec, idx) => {
      const sheetRow = idx + 2
      const row = { sheetRow, ...rec }
      const err = validateRow(row)
      if (err) invalid.push({ sheetRow, error: err })
      else valid.push(row)
    })
    invalidRows.value = invalid
    if (!valid.length) {
      ElMessage.warning('没有可写入的有效行，请检查 Excel 或使用「下载模板」')
      return
    }
    const dates = valid.map((r) => r.date).filter(Boolean).sort()
    const dateMin = dates[0]
    const dateMax = dates[dates.length - 1]
    dbKeySet.value = await loadExistingKeys(dateMin, dateMax)
    editableRows.value = valid
    summary.value = {
      dateMin,
      dateMax,
      newCount: 0,
      overwriteCount: 0,
    }
    refreshRowMeta()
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
  saving.value = true
  try {
    const dedup = new Map()
    editableRows.value.forEach((row) => {
      const k = rowKey(row)
      if (k) dedup.set(k, row)
    })
    const rows = Array.from(dedup.values())
    for (let i = 0; i < rows.length; i++) {
      const err = validateRow(rows[i])
      if (err) {
        ElMessage.warning(`第 ${rows[i]?.sheetRow ?? i + 1} 行：${err}`)
        return
      }
    }
    const records = rows.map(toPayload)
    const r = await ImportQualityProcessCoalCommit(records)
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return
    }
    ElMessage.success(`保存成功，已写入 ${records.length} 条`)
    visible.value = false
    emit('done', summary.value)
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

.el-dialog.app-dialog .pc-import-dlg {
  --pc-import-gap: calc(12 * 100vh / var(--design-h));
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
    margin-bottom: var(--pc-import-gap);
  }

  &__table-wrap {
    flex: 1 1 auto;
    min-height: calc(280 * 100vh / var(--design-h));
    overflow: auto;
  }

  &__list-table {
    .app-list-table();
  }

  &__list-table :deep(.el-table__body tr.pc-import-dlg__row--new > .el-table__cell) {
    background-color: #f6ffed !important;
  }

  &__list-table :deep(.el-table__body tr.pc-import-dlg__row--over > .el-table__cell) {
    background-color: #fffbe6 !important;
  }

  &__list-table :deep(.el-table__body tr.pc-import-dlg__row--dup > .el-table__cell) {
    background-color: #fff1f0 !important;
  }

  &__list-table :deep(.el-table__body tr.pc-import-dlg__row--new:hover > .el-table__cell),
  &__list-table :deep(.el-table__body tr.pc-import-dlg__row--over:hover > .el-table__cell),
  &__list-table :deep(.el-table__body tr.pc-import-dlg__row--dup:hover > .el-table__cell) {
    filter: brightness(0.98);
  }
}
</style>
