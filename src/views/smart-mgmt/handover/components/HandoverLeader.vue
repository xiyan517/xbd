<template>
  <div class="handover-leader">
    <div class="handover-header">
      <el-form :inline="true" class="handover-header-form">
        <el-form-item label="日期">
          <el-date-picker
            v-model="leaderBoardDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="日期"
            class="hrb-date"
            @change="loadLeaderBoard"
          />
        </el-form-item>
        <el-form-item class="handover-header-actions no-print">
          <el-button type="primary" @click="openLeaderPrint">
            <el-icon class="mr-4px"><Printer /></el-icon>
            打印
          </el-button>
          <el-button @click="exportLeaderExcel">
            <el-icon class="mr-4px"><Download /></el-icon>
            导出 Excel
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="handover-leader-wrap">
      <div class="handover-leader-grid">
        <section v-for="col in leaderCols" :key="col.shift" class="handover-leader-col">
          <div class="handover-leader-col__head">
            <div class="wrap-title">{{ col.shift }}</div>
            <div class="handover-leader-col__actions no-print">
              <el-button type="primary" size="small" @click="openLeaderColDialog(col)">交接内容</el-button>
              <el-button type="danger" size="small" @click="clearLeaderColumn(col)">清空内容</el-button>
            </div>
          </div>
          <div class="hrb-desc">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="交班人">{{ col.handoverPerson || '—' }}</el-descriptions-item>
              <el-descriptions-item label="接班人">{{ col.receivePerson || '—' }}</el-descriptions-item>
              <el-descriptions-item label="存在问题" :span="2">{{ col.issue || '—' }}</el-descriptions-item>
            </el-descriptions>
          </div>
          <div class="handover-leader-run">
            <div class="handover-leader-run__head">
              <div class="wrap-title">运行情况</div>
              <div class="handover-leader-run__tools no-print">
                <el-button link type="primary" @click="openLeaderOpAppendDialog(col)">+ 添加记录</el-button>
                <el-button link type="danger" @click="clearLeaderOpRecords(col)">清空记录</el-button>
              </div>
            </div>
            <div class="handover-leader-run__body">
              <template v-if="col.runEntries.length">
                <div
                  v-for="(en, ei) in col.runEntries"
                  :key="en.id ?? `lop-${col.shift}-${ei}`"
                  class="handover-leader-run__row"
                >
                  <div class="handover-leader-run__text">{{ en.content || '—' }}</div>
                  <div class="handover-leader-run__row-actions no-print">
                    <el-button link type="primary" @click="openLeaderOpEditDialog(col, ei)">编辑</el-button>
                    <el-button link type="danger" @click="removeLeaderOpEntry(col, ei)">删除</el-button>
                  </div>
                </div>
              </template>
              <el-empty v-else description="暂无信息" :image-size="64" />
            </div>
          </div>
        </section>
      </div>
    </div>

    <Dialog
      v-model="leaderColDialogVisible"
      class="hrb-handover-dialog"
      :title="`${leaderColDialogTitle}交接内容`"
      width="min(680px, 92vw)"
      :fullscreen="false"
      :draggable="true"
      :close-on-click-modal="false"
      destroy-on-close
      append-to-body
    >
    
      <el-form label-width="88px" class="handover-user-form">
        <el-form-item label="交班人">
          <el-select
            v-model="leaderColDialog.handoverUserId"
            filterable
            clearable
            placeholder="请选择交班人"
            :loading="userLoading"
            :fit-input-width="false"
            popper-class="handover-user-select-popper"
            class="handover-user-select"
            @change="onLeaderHandoverUserChange"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="接班人">
          <el-select
            v-model="leaderColDialog.receiveUserId"
            filterable
            clearable
            placeholder="请选择接班人"
            :loading="userLoading"
            :fit-input-width="false"
            popper-class="handover-user-select-popper"
            class="handover-user-select"
            @change="onLeaderReceiveUserChange"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="存在问题">
          <el-input v-model="leaderColDialog.issue" type="textarea" :rows="5" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="leaderColDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmLeaderColDialog">保存</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="leaderOpAppendVisible"
      class="hrb-handover-dialog hrb-handover-dialog--entry"
      title="添加运行情况记录"
      width="min(max(420px, 20vw), 92vw)"
      :fullscreen="false"
      :draggable="true"
      :close-on-click-modal="false"
      destroy-on-close
      append-to-body
    >
      <el-input v-model="leaderOpAppendContent" type="textarea" :rows="6" placeholder="记录内容（可留空带时间）" />
      <template #footer>
        <el-button @click="leaderOpAppendVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmLeaderOpAppend">保存</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="leaderOpEditVisible"
      class="hrb-handover-dialog hrb-handover-dialog--entry"
      title="编辑运行情况记录"
      width="min(max(420px, 20vw), 92vw)"
      :fullscreen="false"
      :draggable="true"
      :close-on-click-modal="false"
      destroy-on-close
      append-to-body
    >
      <el-input v-model="leaderOpEditContent" type="textarea" :rows="6" />
      <template #footer>
        <el-button @click="leaderOpEditVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmLeaderOpEdit">保存</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import '../handover-user-select.less'
import { computed, onMounted, reactive, ref } from 'vue'
import * as XLSX from 'xlsx'
import { ElMessage, ElMessageBox, ElDescriptions, ElDescriptionsItem,ElEmpty } from 'element-plus'
import { Download, Printer } from '@element-plus/icons-vue'
import { Dialog } from '@/components/Dialog'
import { useHandoverUserSelect, watchUsersReady } from '../useHandoverUserSelect.js'
import {
  plantHandoverLeaderUpsert,
  plantHandoverLeaderList,
  plantHandoverLeaderDelete,
  plantHandoverLeaderOpList,
  plantHandoverLeaderOpAdd,
  plantHandoverLeaderOpUpdate,
  plantHandoverLeaderOpDelete,
  plantHandoverLeaderOpClear
} from '@/api/plantProduction.js'

const HANDOVER_SHIFT_LABEL = { 晚班: '0点', 早班: '8点', 中班: '16点' }
const HANDOVER_SHIFT_ORDER = ['晚班', '早班', '中班']

const {
  userOptions,
  userLoading,
  usersLoaded,
  loadUsers,
  labelByUserId,
  ensureUserOption,
  applyNamesFromIds
} = useHandoverUserSelect()

function syncLeaderColDisplayNames() {
  for (const col of leaderCols) applyNamesFromIds(col)
}

watchUsersReady(usersLoaded, userOptions, syncLeaderColDisplayNames)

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

function getArrayData(res) {
  const d = res?.data
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.data)) return d.data
  if (Array.isArray(d?.Data)) return d.Data
  return []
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

const leaderBoardDate = ref('')
const leaderCols = reactive(
  HANDOVER_SHIFT_ORDER.map((shift) => ({
    shift,
    id: null,
    handoverPerson: '',
    receivePerson: '',
    handoverUserId: null,
    receiveUserId: null,
    issue: '',
    runEntries: []
  }))
)

const leaderColDialogVisible = ref(false)
const leaderColDialogShift = ref('')
const leaderColDialog = reactive({
  handoverPerson: '',
  receivePerson: '',
  handoverUserId: null,
  receiveUserId: null,
  issue: ''
})
const leaderColDialogTitle = computed(() => {
  const c = leaderCols.find((x) => x.shift === leaderColDialogShift.value)
  return c?.title ?? ''
})

const leaderOpAppendVisible = ref(false)
const leaderOpAppendShift = ref('')
const leaderOpAppendContent = ref('')

const leaderOpEditVisible = ref(false)
const leaderOpEditColShift = ref('')
const leaderOpEditEntryIdx = ref(0)
const leaderOpEditContent = ref('')

async function mergeLeaderOpEntries(col) {
  if (!col.id) {
    col.runEntries = []
    return
  }
  const res = await plantHandoverLeaderOpList({ handoverShiftLeaderId: col.id })
  const list = getArrayData(res)
  col.runEntries = list.map((r) => ({
    id: r.id ?? r.Id,
    content: r.content ?? r.Content ?? ''
  }))
}

async function loadLeaderBoard() {
  if (!leaderBoardDate.value) return
  for (const col of leaderCols) {
    const r = await plantHandoverLeaderList({
      pageIndex: 1,
      pageSize: 4,
      shiftDate: leaderBoardDate.value,
      shift: col.shift
    })
    const { rows } = parsePage(r)
    if (rows.length) {
      const row = rows[0]
      col.id = row.id ?? row.Id ?? null
      col.handoverPerson = row.handoverPerson ?? row.HandoverPerson ?? ''
      col.receivePerson = row.receivePerson ?? row.ReceivePerson ?? ''
      col.handoverUserId = row.handoverUserId ?? row.HandoverUserId ?? null
      col.receiveUserId = row.receiveUserId ?? row.ReceiveUserId ?? null
      col.issue = row.issueSummary ?? row.IssueSummary ?? row.issue ?? row.remark ?? row.Remark ?? ''
      applyNamesFromIds(col)
      await mergeLeaderOpEntries(col)
    } else {
      col.id = null
      col.handoverPerson = ''
      col.receivePerson = ''
      col.handoverUserId = null
      col.receiveUserId = null
      col.issue = ''
      col.runEntries = []
    }
  }
}

async function ensureLeaderColumnPersisted(col) {
  if (!leaderBoardDate.value) {
    ElMessage.warning('请先选择交接日期')
    return false
  }
  const payload = {
    shiftDate: leaderBoardDate.value,
    shift: col.shift,
    handoverPerson: col.handoverPerson || '',
    receivePerson: col.receivePerson || '',
    handoverUserId: col.handoverUserId ?? undefined,
    receiveUserId: col.receiveUserId ?? undefined,
    issueSummary: col.issue || '',
    remark: col.issue || '',
    productionSummary: '',
    qualitySummary: '',
    safetySummary: '',
    taskHandover: ''
  }
  if (col.id) payload.id = col.id
  const res = await plantHandoverLeaderUpsert(payload)
  const nid = extractUpsertId(res)
  if (nid != null) col.id = nid
  return !!col.id
}

async function submitLeaderColumn(col) {
  await ensureLeaderColumnPersisted(col)
  ElMessage.success('已保存')
  await mergeLeaderOpEntries(col)
}

async function clearLeaderColumn(col) {
  try {
    await ElMessageBox.confirm('确定清空该班次班组长交接？若已保存将删除主记录及运行情况明细。', '提示', {
      type: 'warning'
    })
  } catch {
    return
  }
  if (col.id) {
    await plantHandoverLeaderDelete(col.id)
    ElMessage.success('已删除')
  }
  col.id = null
  col.handoverPerson = ''
  col.receivePerson = ''
  col.issue = ''
  col.runEntries = []
  await loadLeaderBoard()
}

function onLeaderHandoverUserChange() {
  leaderColDialog.handoverPerson = labelByUserId(leaderColDialog.handoverUserId)
}

function onLeaderReceiveUserChange() {
  leaderColDialog.receivePerson = labelByUserId(leaderColDialog.receiveUserId)
}

async function openLeaderColDialog(col) {
  if (!usersLoaded.value) await loadUsers()
  leaderColDialogShift.value = col.shift
  leaderColDialog.handoverPerson = col.handoverPerson || ''
  leaderColDialog.receivePerson = col.receivePerson || ''
  leaderColDialog.handoverUserId = ensureUserOption(col.handoverUserId, col.handoverPerson)
  leaderColDialog.receiveUserId = ensureUserOption(col.receiveUserId, col.receivePerson)
  if (leaderColDialog.handoverUserId != null) {
    leaderColDialog.handoverPerson =
      labelByUserId(leaderColDialog.handoverUserId) || leaderColDialog.handoverPerson
  }
  if (leaderColDialog.receiveUserId != null) {
    leaderColDialog.receivePerson =
      labelByUserId(leaderColDialog.receiveUserId) || leaderColDialog.receivePerson
  }
  leaderColDialog.issue = col.issue
  leaderColDialogVisible.value = true
}

async function confirmLeaderColDialog() {
  const col = leaderCols.find((c) => c.shift === leaderColDialogShift.value)
  if (!col) return
  col.handoverPerson = leaderColDialog.handoverPerson
  col.receivePerson = leaderColDialog.receivePerson
  col.handoverUserId = leaderColDialog.handoverUserId
  col.receiveUserId = leaderColDialog.receiveUserId
  col.issue = leaderColDialog.issue
  leaderColDialogVisible.value = false
  await submitLeaderColumn(col)
}

function openLeaderOpAppendDialog(col) {
  leaderOpAppendShift.value = col.shift
  leaderOpAppendContent.value = ''
  leaderOpAppendVisible.value = true
}

async function confirmLeaderOpAppend() {
  const col = leaderCols.find((c) => c.shift === leaderOpAppendShift.value)
  if (!col) return
  const line =
    leaderOpAppendContent.value.trim() ||
    `${new Date().toLocaleString('zh-CN', { hour12: false })} 添加记录`
  const ok = await ensureLeaderColumnPersisted(col)
  if (!ok || !col.id) return
  await plantHandoverLeaderOpAdd({ handoverShiftLeaderId: col.id, content: line })
  await mergeLeaderOpEntries(col)
  leaderOpAppendVisible.value = false
  ElMessage.success('已新增记录')
}

function openLeaderOpEditDialog(col, ei) {
  leaderOpEditColShift.value = col.shift
  leaderOpEditEntryIdx.value = ei
  const en = col.runEntries[ei]
  leaderOpEditContent.value = en?.content ?? ''
  leaderOpEditVisible.value = true
}

async function confirmLeaderOpEdit() {
  const col = leaderCols.find((c) => c.shift === leaderOpEditColShift.value)
  if (!col) return
  const en = col.runEntries[leaderOpEditEntryIdx.value]
  if (!en) return
  en.content = leaderOpEditContent.value
  leaderOpEditVisible.value = false
  if (en.id) {
    await plantHandoverLeaderOpUpdate(en.id, { content: en.content ?? '' })
    ElMessage.success('已保存')
  }
}

async function clearLeaderOpRecords(col) {
  try {
    await ElMessageBox.confirm('确定清空该班次「运行情况」全部明细？', '提示', { type: 'warning' })
  } catch {
    return
  }
  if (!col.id) {
    col.runEntries = []
    return
  }
  await plantHandoverLeaderOpClear(col.id)
  col.runEntries = []
  ElMessage.success('已清空')
}

async function removeLeaderOpEntry(col, entryIdx) {
  const en = col.runEntries[entryIdx]
  if (!en) return
  if (en.id) {
    await plantHandoverLeaderOpDelete(en.id)
    await mergeLeaderOpEntries(col)
    return
  }
  col.runEntries.splice(entryIdx, 1)
}

function openLeaderPrint() {
  const docTitle = `班组长交接 ${leaderBoardDate.value || ''}`
  const cols = leaderCols
    .map((col) => {
      const runs = (col.runEntries || [])
        .map((e) => `<div style="margin-bottom:6px;white-space:pre-wrap;">${escHtml(e.content)}</div>`)
        .join('')
      return `<td style="vertical-align:top;width:33%;border:1px solid #333;padding:10px;">
          <h2 style="margin:0 0 8px;font-size:15px;">${escHtml(col.shift)}</h2>
          <p><b>交班人</b> ${escHtml(col.handoverPerson)}</p>
          <p><b>接班人</b> ${escHtml(col.receivePerson)}</p>
          <p style="white-space:pre-wrap;"><b>存在问题</b><br/>${escHtml(col.issue)}</p>
          <h3 style="font-size:14px;">运行情况</h3>
          ${runs || '<p>（无）</p>'}
        </td>`
    })
    .join('')
  const inner = `<h1 style="font-size:18px;">集控班组长交接</h1>
      <p style="margin:4px 0 12px;">交接日期：${escHtml(leaderBoardDate.value)}</p>
      <table style="width:100%;border-collapse:collapse;"><tr>${cols}</tr></table>`
  openHandoverPrintHtml(docTitle, inner)
}

function exportLeaderExcel() {
  const wb = XLSX.utils.book_new()
  const d = leaderBoardDate.value || ''
  const overview = [
    ['集控班组长交接'],
    ['交接日期', d],
    [],
    ['班次', '交班人', '接班人', '存在问题'],
    ...leaderCols.map((c) => [c.shift, c.handoverPerson || '', c.receivePerson || '', c.issue || ''])
  ]
  const ws = XLSX.utils.aoa_to_sheet(overview)
  ws['!cols'] = [{ wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 48 }]
  XLSX.utils.book_append_sheet(wb, ws, '班组长总览')
  leaderCols.forEach((c) => {
    const name = String(c.shift).replace(/[\[\]\\/?:*]/g, '').slice(0, 28) || '班次'
    const rows = [['运行情况'], ['序号', '内容'], ...(c.runEntries || []).map((e, i) => [i + 1, e.content ?? ''])]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name)
  })
  XLSX.writeFile(wb, `班组长交接_${d || 'all'}.xlsx`)
}

onMounted(() => {
  if (!leaderBoardDate.value) leaderBoardDate.value = todayYmd()
  loadLeaderBoard()
})
</script>

<style scoped lang="less">
/* 与 HandoverRun 看板尺度一致（1920×1080 → vw/vh） */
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

.handover-leader {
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

.handover-leader-col .hrb-desc {
  flex-shrink: 0;
  width: 100%;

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

  .handover-user-form {
    display: flex;
    flex-direction: column;
    gap: calc(12 * 100vh / var(--design-h));
  }

  .handover-user-form .el-form-item {
    margin-bottom: 0;
  }

  .handover-user-form .el-form-item__content {
    min-width: 0;
  }

  .handover-user-form .el-select,
  .handover-user-form .handover-user-select,
  .handover-user-form .el-textarea,
  .handover-user-form .el-input {
    width: 100% !important;
  }

  .el-button {
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    font-size: var(--app-control-btn-font-size);
  }
}

:deep(.el-dialog.hrb-handover-dialog--entry) {
  .app-dialog__body {
    min-width: min(calc(420 * 100vw / var(--design-w)), 80vw);
  }

  .el-textarea__inner {
    min-height: var(--hrb-dialog-entry-textarea-min-height);
  }
}

.handover-leader-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
}

.handover-leader-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: stretch;
  gap: calc(14 * 100vw / var(--design-w));
  height: 100%;
}

@media (max-width: 1100px) {
  .handover-leader-grid {
    grid-template-columns: 1fr;
  }
}

.handover-leader-col {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
  background: var(--el-fill-color-blank);
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
}

.handover-leader-col__head {
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
  padding-bottom: calc(10 * 100vh / var(--design-h));
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.handover-leader-col__actions {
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

.handover-leader-run {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  margin-top: calc(12 * 100vh / var(--design-h));
}

.handover-leader-run__head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
}

.handover-leader-run__tools {
  display: flex;
  align-items: center;
  gap: calc(4 * 100vw / var(--design-w));

  :deep(.el-button.is-link) {
    font-size: var(--hrb-font-size);
  }
}

.handover-leader-run__body {
  flex: 1 1 0;
  min-height: 0;
  height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: calc(8 * 100vw / var(--design-w));
  padding: calc(10 * 100vw / var(--design-w));
  background: var(--el-fill-color-light);
  overflow: auto;

  :deep(.el-empty) {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: calc(16 * 100vh / var(--design-h)) 0;
  }
}

.handover-leader-run__row {
  display: flex;
  align-items: flex-start;
  gap: calc(6 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
}

.handover-leader-run__text {
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
  font-size: var(--hrb-font-size);
  line-height: 1.5;
  color: var(--app-section-title-color);
}

.handover-leader-run__row-actions {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: calc(2 * 100vh / var(--design-h));
}

.handover-user-form :deep(.handover-user-select) {
  width: 100%;
  min-width: 280px;
}

:deep(.el-descriptions__content) {
  word-break: keep-all;
  white-space: normal;
  max-width: none;
}
</style>
