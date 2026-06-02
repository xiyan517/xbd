<template>
  <div class="handover-electric">
    <div class="handover-header">
      <el-form :inline="true" class="handover-header-form">
        <el-form-item label="日期">
          <el-date-picker
            v-model="subBoardDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="日期"
            class="hrb-date"
            @change="loadSubBoard"
          />
        </el-form-item>
        <el-form-item class="handover-header-actions no-print">
          <el-button type="primary" @click="openSubPrint">
            <el-icon class="mr-4px"><Printer /></el-icon>
            打印
          </el-button>
          <el-button @click="exportSubExcel">
            <el-icon class="mr-4px"><Download /></el-icon>
            导出 Excel
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="handover-electric-wrap">
      <div class="handover-electric-grid">
        <section v-for="col in subCols" :key="col.shift" class="handover-electric-col">
          <div class="handover-electric-col__head">
            <div class="wrap-title">{{ col.shift }}</div>
            <div class="handover-electric-col__actions no-print">
              <el-button type="primary" size="small" @click="openSubColDialog(col)">更新记录</el-button>
              <el-button type="danger" size="small" @click="clearSubColumn(col)">清空记录</el-button>
            </div>
          </div>
          <div class="hrb-desc">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="交班人">{{ col.handoverPerson || '—' }}</el-descriptions-item>
              <el-descriptions-item label="接班人">{{ col.receivePerson || '—' }}</el-descriptions-item>
              <el-descriptions-item label="存在问题" :span="2">{{ col.remark || '—' }}</el-descriptions-item>
            </el-descriptions>
          </div>
          <div class="handover-electric-panels">
            <div class="handover-electric-run">
              <div class="handover-electric-run__head">
                <div class="wrap-title">运行情况</div>
              </div>
              <div class="handover-electric-run__body">
                <div class="handover-electric-run__text">{{ col.powerSupplyStatus || '—' }}</div>
              </div>
            </div>
            <div class="handover-electric-run">
              <div class="handover-electric-run__head">
                <div class="wrap-title">用电记录</div>
                <div class="handover-electric-kwh">
                  用电总量：
                  <span class="handover-electric-kwh__val">{{ formatKwh(col.electricKwh) }}</span>
                  度
                </div>
              </div>
              <div class="handover-electric-run__body">
                <div class="handover-electric-run__text">{{ col.operationRecords || '—' }}</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <Dialog
      v-model="subMainDialogVisible"
      class="hrb-handover-dialog"
      :title="`更新${subColDialogShift}供配电交接`"
      width="min(680px, 92vw)"
      :fullscreen="false"
      :draggable="true"
      :close-on-click-modal="false"
      destroy-on-close
      append-to-body
    >
      <el-form label-width="120px">
        <el-form-item label="交接日期"><span>{{ subBoardDate }}</span></el-form-item>
        <el-form-item label="班次"><span>{{ subColDialogShift }}</span></el-form-item>
        <el-form-item label="交班人"><el-input v-model="subMainDialog.handoverPerson" /></el-form-item>
        <el-form-item label="接班人"><el-input v-model="subMainDialog.receivePerson" /></el-form-item>
        <el-form-item label="存在问题">
          <el-input v-model="subMainDialog.remark" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="运行情况">
          <el-input v-model="subMainDialog.powerSupplyStatus" type="textarea" :rows="5" />
        </el-form-item>
        <el-form-item label="用电总量(度)">
          <el-input-number
            v-model="subMainDialog.electricKwh"
            :min="0"
            :precision="2"
            controls-position="right"
            class="hrb-main-dialog-number-input"
          />
        </el-form-item>
        <el-form-item label="用电记录明细">
          <el-input v-model="subMainDialog.operationRecords" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="subMainDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSubMainDialog">保存</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import * as XLSX from 'xlsx'
import { ElMessage, ElMessageBox, ElDescriptions, ElDescriptionsItem } from 'element-plus'
import { Download, Printer } from '@element-plus/icons-vue'
import { Dialog } from '@/components/Dialog'
import { plantHandoverSubUpsert, plantHandoverSubList, plantHandoverSubDelete } from '@/api/plantProduction.js'

const HANDOVER_SHIFT_ORDER = ['晚班', '早班', '中班']

function todayYmd() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${da}`
}

function parsePage(res) {
  const inner = res?.data
  return { rows: inner?.data ?? inner?.Data ?? [], total: inner?.total ?? inner?.Total ?? 0 }
}

function extractUpsertId(res) {
  const d = res?.data
  if (d == null) return null
  return d.id ?? d.Id ?? null
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function openHandoverPrintHtml(docTitle, inner) {
  const w = window.open('', '_blank', 'width=960,height=720')
  if (!w || typeof w.document?.write !== 'function') {
    ElMessage.warning('无法打开打印窗口，请检查浏览器是否拦截了弹窗')
    return
  }
  try {
    w.opener = null
  } catch {
    /* ignore */
  }
  w.document.open()
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${escHtml(docTitle)}</title>
    <style>body{font-family:system-ui,sans-serif;padding:16px;color:#111;} @media print { body { padding: 8px; } }</style></head><body>${inner}</body></html>`)
  w.document.close()
  w.focus()
  setTimeout(() => {
    try {
      w.print()
    } catch {
      /* ignore */
    }
  }, 300)
}

const subBoardDate = ref('')
const subCols = reactive(
  HANDOVER_SHIFT_ORDER.map((shift) => ({
    shift,
    id: null,
    handoverPerson: '',
    receivePerson: '',
    remark: '',
    powerSupplyStatus: '',
    operationRecords: '',
    electricKwh: 0
  }))
)

const subMainDialogVisible = ref(false)
const subColDialogShift = ref('')
const subMainDialog = reactive({
  handoverPerson: '',
  receivePerson: '',
  remark: '',
  powerSupplyStatus: '',
  operationRecords: '',
  electricKwh: 0
})

function formatKwh(val) {
  const n = Number(val)
  return Number.isFinite(n) ? n.toFixed(2) : '0.00'
}

function resetSubCol(col) {
  col.id = null
  col.handoverPerson = ''
  col.receivePerson = ''
  col.remark = ''
  col.powerSupplyStatus = ''
  col.operationRecords = ''
  col.electricKwh = 0
}

function applySubOperationRecordsToCol(col, raw) {
  const s = raw == null ? '' : String(raw)
  const m = s.match(/^\s*用电总量[:：]\s*([\d.]+)\s*(?:\r?\n|\r)([\s\S]*)$/m)
  if (m) {
    col.electricKwh = Number.parseFloat(m[1]) || 0
    col.operationRecords = (m[2] || '').replace(/^\s+/, '')
    return
  }
  const m2 = s.match(/^\s*用电总量[:：]\s*([\d.]+)\s*$/m)
  if (m2) {
    col.electricKwh = Number.parseFloat(m2[1]) || 0
    col.operationRecords = ''
    return
  }
  col.electricKwh = 0
  col.operationRecords = s
}

function applySubRowToCol(col, row) {
  col.id = row.id ?? row.Id ?? null
  col.handoverPerson = row.handoverPerson ?? row.HandoverPerson ?? ''
  col.receivePerson = row.receivePerson ?? row.ReceivePerson ?? ''
  col.powerSupplyStatus = row.powerSupplyStatus ?? row.PowerSupplyStatus ?? ''
  applySubOperationRecordsToCol(col, row.operationRecords ?? row.OperationRecords ?? '')
  col.remark = row.remark ?? row.Remark ?? ''
}

function buildSubOperationRecordsForCol(col) {
  const tail = (col.operationRecords || '').trim()
  if (col.electricKwh != null && col.electricKwh > 0) {
    return `用电总量:${col.electricKwh}${tail ? `\n${tail}` : ''}`
  }
  return tail
}

async function loadSubBoard() {
  if (!subBoardDate.value) return
  for (const col of subCols) {
    const r = await plantHandoverSubList({
      pageIndex: 1,
      pageSize: 8,
      shiftDate: subBoardDate.value,
      shift: col.shift
    })
    const { rows } = parsePage(r)
    if (rows.length) {
      applySubRowToCol(col, rows[0])
    } else {
      resetSubCol(col)
    }
  }
}

function openSubColDialog(col) {
  if (!subBoardDate.value) {
    ElMessage.warning('请先选择交接日期')
    return
  }
  subColDialogShift.value = col.shift
  subMainDialog.handoverPerson = col.handoverPerson
  subMainDialog.receivePerson = col.receivePerson
  subMainDialog.remark = col.remark
  subMainDialog.powerSupplyStatus = col.powerSupplyStatus
  subMainDialog.operationRecords = col.operationRecords
  subMainDialog.electricKwh = col.electricKwh
  subMainDialogVisible.value = true
}

async function confirmSubMainDialog() {
  const col = subCols.find((c) => c.shift === subColDialogShift.value)
  if (!col) return
  col.handoverPerson = subMainDialog.handoverPerson
  col.receivePerson = subMainDialog.receivePerson
  col.remark = subMainDialog.remark
  col.powerSupplyStatus = subMainDialog.powerSupplyStatus
  col.operationRecords = subMainDialog.operationRecords
  col.electricKwh = subMainDialog.electricKwh
  subMainDialogVisible.value = false
  await saveSubColumn(col)
}

async function saveSubColumn(col) {
  if (!subBoardDate.value) {
    ElMessage.warning('请选择交接日期')
    return
  }
  const payload = {
    id: col.id,
    shiftDate: subBoardDate.value,
    shift: col.shift,
    handoverPerson: col.handoverPerson || '',
    receivePerson: col.receivePerson || '',
    remark: col.remark || '',
    powerSupplyStatus: col.powerSupplyStatus || '',
    operationRecords: buildSubOperationRecordsForCol(col),
    equipmentStatus: '',
    alarmRecords: '',
    toolsStatus: ''
  }
  if (col.id) payload.id = col.id
  const res = await plantHandoverSubUpsert(payload)
  const nid = extractUpsertId(res)
  if (nid != null) col.id = nid
  ElMessage.success('已保存')
  await loadSubBoard()
}

async function clearSubColumn(col) {
  try {
    await ElMessageBox.confirm(`确定清空${col.shift}供配电交接？若已保存将删除该条记录。`, '提示', {
      type: 'warning'
    })
  } catch {
    return
  }
  if (col.id) {
    await plantHandoverSubDelete(col.id)
    ElMessage.success('已删除')
  }
  resetSubCol(col)
}

function openSubPrint() {
  const docTitle = `供配电运行交接 ${subBoardDate.value || ''}`
  const blocks = subCols
    .map((col) => {
      return `<td style="vertical-align:top;width:33%;border:1px solid #333;padding:10px;">
          <h2 style="margin:0 0 8px;font-size:15px;">${escHtml(col.shift)}</h2>
          <p><b>交班人</b> ${escHtml(col.handoverPerson)}</p>
          <p><b>接班人</b> ${escHtml(col.receivePerson)}</p>
          <p style="white-space:pre-wrap;"><b>存在问题</b><br/>${escHtml(col.remark)}</p>
          <h3 style="font-size:14px;">运行情况</h3>
          <div style="white-space:pre-wrap;margin-bottom:8px;">${escHtml(col.powerSupplyStatus)}</div>
          <p><b>用电总量</b> ${escHtml(col.electricKwh)} 度</p>
          <h3 style="font-size:14px;">用电记录</h3>
          <div style="white-space:pre-wrap;">${escHtml(col.operationRecords)}</div>
        </td>`
    })
    .join('')
  const inner = `<h1 style="font-size:18px;">供配电运行交接</h1>
      <p style="margin:4px 0 12px;">交接日期：${escHtml(subBoardDate.value)}</p>
      <table style="width:100%;border-collapse:collapse;"><tr>${blocks}</tr></table>`
  openHandoverPrintHtml(docTitle, inner)
}

function exportSubExcel() {
  const wb = XLSX.utils.book_new()
  const d = subBoardDate.value || ''
  const overview = [
    ['供配电运行交接'],
    ['交接日期', d],
    [],
    ['班次', '交班人', '接班人', '存在问题', '用电总量(度)', '运行情况', '用电记录明细'],
    ...subCols.map((c) => [
      c.shift,
      c.handoverPerson || '',
      c.receivePerson || '',
      c.remark || '',
      c.electricKwh,
      c.powerSupplyStatus || '',
      c.operationRecords || ''
    ])
  ]
  const ws = XLSX.utils.aoa_to_sheet(overview)
  ws['!cols'] = [{ wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 24 }, { wch: 12 }, { wch: 32 }, { wch: 40 }]
  XLSX.utils.book_append_sheet(wb, ws, '供配电总览')
  subCols.forEach((c) => {
    const name = String(c.shift).replace(/[\[\]\\/?:*]/g, '').slice(0, 28) || '班次'
    const rows = [
      ['供配电运行交接', c.shift],
      ['交接日期', d],
      [],
      ['交班人', c.handoverPerson || ''],
      ['接班人', c.receivePerson || ''],
      ['存在问题', c.remark || ''],
      [],
      ['用电总量(度)', c.electricKwh],
      [],
      ['运行情况', c.powerSupplyStatus || ''],
      [],
      ['用电记录明细', c.operationRecords || '']
    ]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name)
  })
  XLSX.writeFile(wb, `供配电交接_${d || 'all'}.xlsx`)
}

onMounted(() => {
  if (!subBoardDate.value) subBoardDate.value = todayYmd()
  loadSubBoard()
})
</script>

<style scoped lang="less">
.hrb-run-scale() {
  --hrb-font-size: calc(14 * 100vw / var(--design-w));
  --hrb-font-size-sm: calc(12 * 100vw / var(--design-w));
  --hrb-line-height: calc(22 * 100vh / var(--design-h));
  --hrb-input-height: calc(35 * 100vh / var(--design-h));
  --hrb-input-min-height-px: 31px;
  --hrb-input-padding-x: calc(12 * 100vw / var(--design-w));
  --hrb-input-padding-y: calc(8 * 100vh / var(--design-h));
  --hrb-label-width: calc(110 * 100vw / var(--design-w));
  --hrb-form-label-width-sm: calc(72 * 100vw / var(--design-w));
  --hrb-textarea-min-height: calc(88 * 100vh / var(--design-h));
  --hrb-icon-size: calc(16 * 100vw / var(--design-w));
  --hrb-number-btn-size: calc(28 * 100vw / var(--design-w));

  --app-filter-label-font-size: var(--hrb-font-size);
  --app-filter-label-line-height: var(--hrb-line-height);
  --app-filter-control-font-size: var(--hrb-font-size);
  --app-filter-control-height: var(--hrb-input-height);
  --app-filter-control-min-height-px: var(--hrb-input-min-height-px);
  --app-section-title-font-size: var(--hrb-font-size);
  --app-control-input-font-size: var(--hrb-font-size);
  --app-control-input-height: var(--hrb-input-height);
  --app-control-input-min-height-px: var(--hrb-input-min-height-px);
  --app-control-input-padding-x: var(--hrb-input-padding-x);
  --app-control-input-padding-y: var(--hrb-input-padding-y);
  --app-control-input-icon-size: var(--hrb-icon-size);
  --app-control-input-number-btn-size: var(--hrb-number-btn-size);
  --app-control-textarea-min-height: var(--hrb-textarea-min-height);
  --app-control-btn-font-size: var(--hrb-font-size);
  --app-control-btn-icon-size: var(--hrb-icon-size);
  --app-control-btn-min-height-px: var(--hrb-input-min-height-px);
}

.app-control-btn() {
  --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  height: auto !important;
  padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
  font-size: var(--app-control-btn-font-size);
  line-height: 1.4;

  .el-icon {
    font-size: var(--app-control-btn-icon-size);
    margin-right: calc(2 * 100vw / var(--design-w));
  }
}

.app-control-input-wrapper() {
  min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
  padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
  box-sizing: border-box;
}

.app-control-input-inner() {
  font-size: var(--app-control-input-font-size);
  height: auto;
  line-height: 1.4;
  padding: 0;
  box-sizing: border-box;
}

.app-control-input-icons() {
  .el-input__prefix,
  .el-input__suffix {
    font-size: var(--app-control-input-icon-size);

    .el-icon,
    svg {
      width: 1em;
      height: 1em;
      font-size: var(--app-control-input-icon-size);
    }
  }
}

.handover-electric {
  .hrb-run-scale();
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 100%;
  box-sizing: border-box;
  font-size: var(--hrb-font-size);
  line-height: 1.4;
  color: var(--app-section-title-color);
}

.handover-header {
  flex-shrink: 0;
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
  margin-bottom: var(--app-filter-bar-margin-bottom);
}

.handover-header-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  width: 100%;

  :deep(.el-form-item) {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    margin-bottom: 0;
    margin-right: var(--app-filter-bar-item-gap);
  }

  :deep(.el-form-item__label) {
    display: flex;
    align-items: center;
    height: auto;
    font-size: var(--app-filter-label-font-size);
    line-height: 1.4;
    padding-right: var(--app-filter-label-padding-right);
  }

  :deep(.el-form-item__content) {
    display: flex;
    align-items: center;
    line-height: normal;
  }

  :deep(.el-date-editor) {
    width: var(--app-filter-date-width);
    height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));

    .el-input__wrapper {
      .app-control-input-wrapper();
    }

    .el-input__inner {
      .app-control-input-inner();
    }

    .app-control-input-icons();
  }

  .handover-header-actions {
    margin-left: auto;
    margin-right: 0;

    :deep(.el-form-item__content) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--app-control-btn-gap);
    }

    :deep(.el-button) {
      .app-control-btn();
    }
  }
}

.wrap-title {
  position: relative;
  display: inline-block;
  padding-left: var(--app-section-title-padding-left);
  font-weight: var(--app-section-title-font-weight);
  font-size: var(--hrb-font-size);
  line-height: 1.4;
  color: var(--app-section-title-color);
  margin-top: calc(8 * 100vh / var(--design-h));
  margin-bottom: calc(8 * 100vh / var(--design-h));

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-dot-size);
    height: var(--app-section-title-dot-size);
    transform: translateY(-50%);
    border-radius: 50%;
    background-color: var(--app-section-title-dot-color);
  }
}

.handover-electric-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: stretch;
  gap: calc(14 * 100vw / var(--design-w));
  height: 100%;
}

@media (max-width: 1100px) {
  .handover-electric-grid {
    grid-template-columns: 1fr;
  }
}

.handover-electric-col .hrb-desc {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(8 * 100vh / var(--design-h));

  :deep(.el-descriptions),
  :deep(.el-descriptions__body),
  :deep(.el-descriptions__table) {
    width: 100%;
    table-layout: fixed;
  }

  :deep(.el-descriptions__label) {
    width: calc(96 * 100vw / var(--design-w));
    min-width: calc(72 * 100vw / var(--design-w));
    max-width: 40%;
    box-sizing: border-box;
    background-color: #f5f8fc !important;
    font-size: var(--hrb-font-size);
    font-weight: var(--app-section-title-font-weight);
    color: var(--app-section-title-color);
    line-height: 1.4;
  }

  :deep(.el-descriptions__content) {
    width: auto;
    font-size: var(--hrb-font-size);
    line-height: 1.4;
    color: var(--app-section-title-color);
    white-space: pre-wrap;
    word-break: break-word;
  }

  :deep(.el-descriptions__cell[colspan='2'] .el-descriptions__content) {
    max-width: none;
  }
}

:deep(.el-dialog.hrb-handover-dialog) {
  font-size: var(--hrb-dialog-font-size);
  line-height: 1.4;
  --el-font-size-base: var(--hrb-dialog-font-size);
  --el-component-size: var(--hrb-dialog-input-height);

  .el-dialog__title,
  .app-dialog__header-title,
  .el-form-item__label {
    font-size: var(--hrb-dialog-font-size);
    color: var(--app-section-title-color);
  }

  .el-input__inner,
  .el-textarea__inner {
    font-size: var(--hrb-dialog-font-size) !important;
  }

  .el-textarea__inner {
    min-height: max(var(--hrb-dialog-input-min-height-px), var(--hrb-dialog-textarea-min-height));
    padding: var(--hrb-dialog-input-padding-y) var(--hrb-dialog-input-padding-x);
  }

  .app-dialog__body > .el-form {
    display: flex;
    flex-direction: column;
    gap: calc(12 * 100vh / var(--design-h));
  }

  .el-form-item {
    margin-bottom: 0;
  }

  .el-form-item__content {
    min-width: 0;
  }

  .el-input,
  .el-input-number,
  .el-textarea {
    width: 100%;
  }

  .el-button {
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    font-size: var(--app-control-btn-font-size);
  }

  .hrb-main-dialog-number-input {
    width: 100%;
    max-width: none;
  }
}

.handover-electric-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
}

.handover-electric-col {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
  background: var(--el-fill-color-blank);
  box-sizing: border-box;
}

.handover-electric-col__head {
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
  padding-bottom: calc(10 * 100vh / var(--design-h));
  border-bottom: 1px solid var(--el-border-color-lighter);

  .wrap-title {
    margin-top: 0;
  }
}

.handover-electric-col__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: calc(4 * 100vh / var(--design-h));

  :deep(.el-button) {
    --el-button-size: calc(26 * 100vh / var(--design-h));
    min-height: max(26px, calc(26 * 100vh / var(--design-h))) !important;
    height: auto !important;
    padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w)) !important;
    font-size: calc(12 * 100vw / var(--design-w));
    line-height: 1.3;
  }
}

.handover-electric-panels {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
}

.handover-electric-run {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.handover-electric-run__head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));

  .wrap-title {
    margin-top: 0;
  }
}

.handover-electric-run__body {
  flex: 1 1 0;
  min-height: 0;
  height: 0;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: calc(8 * 100vw / var(--design-w));
  padding: calc(10 * 100vw / var(--design-w));
  background: var(--el-fill-color-light);
  overflow: auto;
}

.handover-electric-run__text {
  white-space: pre-wrap;
  font-size: var(--hrb-font-size);
  line-height: 1.5;
  color: var(--app-section-title-color);
  min-height: 100%;
}

.handover-electric-kwh {
  font-size: var(--hrb-font-size);
  color: var(--app-section-title-color);
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));

  &__val {
    font-weight: 600;
    color: var(--el-color-primary);
  }
}
</style>
