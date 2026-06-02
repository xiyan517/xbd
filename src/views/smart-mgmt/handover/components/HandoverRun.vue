<template>
  <div class="handover-run">
    <div class="handover-header">
      <el-form :inline="true" :model="runForm" class="handover-header-form">
        <el-form-item label="日期">
          <el-date-picker
            v-model="runForm.shiftDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="日期"
            class="hrb-date"
            @change="loadRunDetailForFilter"
          />
        </el-form-item>
        <el-form-item label="班次">
          <el-radio-group v-model="runForm.shift" class="hrb-shift-radio" @change="setRunShift">
            <el-radio v-for="opt in shiftOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item class="handover-header-actions no-print">
          <el-button type="primary" @click="openRunMainDialog">
            <el-icon class="mr-4px">
              <EditPen />
            </el-icon>
            更新记录
          </el-button>
          <el-button type="danger" plain :disabled="!isRunShiftDateToday" @click="clearRunBoard">
            <el-icon class="mr-4px">
              <Delete />
            </el-icon>
            清空记录
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 集控运行交接看板 -->
    <div class="handover-run-wrap">
      <section class="handover-run-basic">
        <div class="handover-run-basic__head">
          <div class="handover-run-basic__title">基本信息</div>
          <div class="handover-run-toolbar no-print">
            <div class="handover-run-tools">
              <el-button type="primary" @click="openHandoverPrintWindow()">
                <el-icon><Printer /></el-icon>
              </el-button>
              <el-button @click="exportRunExcel">
                <el-icon><Download /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
        <div class="handover-run-basic__body">
          <section class="handover-run-section">
            <div class="wrap-title"> {{ shiftDisplayName(runForm.shift) }}交接</div>
            <div class="hrb-desc">
              <el-descriptions :column="3" border>
                <el-descriptions-item label="交班人">
                  {{ runForm.handoverPerson || '—' }}
                </el-descriptions-item>
                <el-descriptions-item label="接班人">
                  {{ runForm.receivePerson || '—' }}
                </el-descriptions-item>
                <el-descriptions-item label="存在问题" :span="2">
                  {{ uiIssue || '—' }}
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </section>
          <section class="handover-run-section">
            <div class="wrap-title">产品统计</div>
            <div class="hrb-desc">
              <el-descriptions :column="5" border>
                <el-descriptions-item label="原煤">
                  {{ formatStatValue(productShift.raw) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="精煤">
                  {{ formatStatValue(productShift.clean) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="煤泥">
                  {{ formatStatValue(productShift.slime) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="矸石">
                  {{ formatStatValue(productShift.gangue) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="原煤仓">
                  {{ formatStatValue(binRaw) }} 米
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </section>
          <section class="handover-run-section">
            <div class="wrap-title">产品总量统计</div>
            <div class="hrb-desc">
              <el-descriptions :column="4" border>
                <el-descriptions-item label="原煤总量">
                  {{ formatStatValue(productTotal.raw) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="精煤总量">
                  {{ formatStatValue(productTotal.clean) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="煤泥总量">
                  {{ formatStatValue(productTotal.slime) }} 吨
                </el-descriptions-item>
                <el-descriptions-item label="矸石总量">
                  {{ formatStatValue(productTotal.gangue) }} 吨
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </section>
        </div>
      </section>
    </div>
    <div>
      <div class="handover-run-board">
        <div class="hrb-detail-list">
          <div v-for="(b, idx) in runDetailBlocks" :key="b.key" class="hrb-detail-row">
            <div class="hrb-detail-head">
              <span class="handover-run-basic__title">{{ b.title }}</span>
              <div class="hrb-detail-actions no-print">
                <el-button
                  link
                  type="primary"
                  @click="isMetricBlock(b) ? openMetricAppend(idx) : openRunAppendDialog(idx)"
                >
                  + 新增记录
                </el-button>
                <el-button link type="danger" @click="clearDetailRecord(idx)">清空记录</el-button>
              </div>
            </div>
            <div class="hrb-detail-body">
              <template v-if="isMetricBlock(b)">
                <el-table :data="metricTableRowsForDisplay(b)" size="small" class="hrb-inner-table">
                  <el-table-column
                    label="时间"
                    min-width="120"
                    align="center"
                    header-align="center"
                  >
                    <template #default="{ row }"
                      ><span>{{ row.time || '—' }}</span></template
                    >
                  </el-table-column>
                  <el-table-column label="值" min-width="100" align="center" header-align="center">
                    <template #default="{ row }"
                      ><span>{{ row.value !== '' ? row.value : '—' }}</span></template
                    >
                  </el-table-column>
                  <el-table-column
                    label="备注"
                    min-width="160"
                    align="center"
                    header-align="center"
                  >
                    <template #default="{ row }"
                      ><span>{{ row.remark || '—' }}</span></template
                    >
                  </el-table-column>
                  <el-table-column
                    label="操作"
                    width="150"
                    align="center"
                    header-align="center"
                    class-name="no-print hrb-table-col-ops"
                  >
                    <template #default="{ row }">
                      <template v-if="!row._isPlaceholder">
                        <el-button
                          link
                          type="primary"
                          class="hrb-table-link"
                          @click="openMetricEdit(idx, row._entryIdx)"
                          >编辑</el-button
                        >
                        <el-button
                          link
                          type="danger"
                          class="hrb-table-link hrb-table-link--danger"
                          @click="removeBlockEntry(idx, row._entryIdx)"
                          >删除</el-button
                        >
                      </template>
                    </template>
                  </el-table-column>
                </el-table>
              </template>
              <template v-else>
                <el-table :data="detailTableRowsForDisplay(b)" size="small" class="hrb-inner-table">
                  <el-table-column
                    label="运行情况详情"
                    min-width="280"
                    align="left"
                    header-align="center"
                    class-name="hrb-table-col-detail"
                  >
                    <template #default="{ row }">
                      <span class="hrb-detail-cell">{{ row.content || '—' }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column
                    label="操作"
                    width="150"
                    align="center"
                    header-align="center"
                    class-name="no-print hrb-table-col-ops"
                  >
                    <template #default="{ row }">
                      <template v-if="!row._isPlaceholder">
                        <el-button
                          link
                          type="primary"
                          class="hrb-table-link"
                          @click="openRunEntryEdit(idx, row._entryIdx)"
                          >编辑</el-button
                        >
                        <el-button
                          link
                          type="danger"
                          class="hrb-table-link hrb-table-link--danger"
                          @click="removeBlockEntry(idx, row._entryIdx)"
                          >删除</el-button
                        >
                      </template>
                    </template>
                  </el-table-column>
                </el-table>
              </template>
            </div>
          </div>
        </div>
      </div>
      <!-- 集控：更新主要信息 -->
      <Dialog
        v-model="runMainDialogVisible"
        class="hrb-handover-dialog hrb-handover-dialog--main"
        width="min(680px, 92vw)"
        :fullscreen="false"
        destroy-on-close
        :close-on-click-modal="false"
        :draggable="true"
        :title="runMainDialogTitle"
        append-to-body
      >
        <el-form label-width="110px" :inline="true" class="hrb-main-dialog-form">
          <div class="wrap-title">基本信息</div>
          <div class="hrb-main-dialog-person-row">
            <el-form-item label="交班人">
              <el-select
                v-model="runMainDialog.handoverUserId"
                filterable
                clearable
                placeholder="请选择交班人"
                :loading="userLoading"
                :fit-input-width="false"
                popper-class="handover-user-select-popper"
                class="handover-user-select"
                @change="onRunHandoverUserChange"
              >
                <el-option
                  v-for="u in userOptions"
                  :key="u.value"
                  :label="u.label"
                  :value="u.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="接班人">
              <el-select
                v-model="runMainDialog.receiveUserId"
                filterable
                clearable
                placeholder="请选择接班人"
                :loading="userLoading"
                :fit-input-width="false"
                popper-class="handover-user-select-popper"
                class="handover-user-select"
                @change="onRunReceiveUserChange"
              >
                <el-option
                  v-for="u in userOptions"
                  :key="u.value"
                  :label="u.label"
                  :value="u.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <div class="wrap-title">产品统计（吨）</div>
          <div class="hrb-main-dialog-grid">
            <el-form-item label="原煤">
              <el-input-number
                v-model="runMainDialog.productShift.raw"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
            <el-form-item label="精煤">
              <el-input-number
                v-model="runMainDialog.productShift.clean"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              /> </el-form-item
            ><el-form-item label="煤泥">
              <el-input-number
                v-model="runMainDialog.productShift.slime"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
            <el-form-item label="矸石">
              <el-input-number
                v-model="runMainDialog.productShift.gangue"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
            <el-form-item label="原煤仓（米）">
              <el-input-number
                v-model="runMainDialog.binRaw"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
          </div>

          <div class="wrap-title">产品总量统计（吨）</div>

          <div class="hrb-main-dialog-grid">
            <el-form-item label="原煤总量">
              <el-input-number
                v-model="runMainDialog.productTotal.raw"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
            <el-form-item label="精煤总量">
              <el-input-number
                v-model="runMainDialog.productTotal.clean"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
            <el-form-item label="煤泥总量">
              <el-input-number
                v-model="runMainDialog.productTotal.slime"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
            <el-form-item label="矸石总量">
              <el-input-number
                v-model="runMainDialog.productTotal.gangue"
                :min="0"
                :precision="2"
                controls-position="right"
                class="hrb-main-dialog-number-input"
              />
            </el-form-item>
          </div>
          <div class="hrb-main-dialog-issue">
            <div class="wrap-title">存在问题</div>
            <el-input
              v-model="runMainDialog.issue"
              type="textarea"
              :rows="4"
              class="hrb-main-dialog-issue__input"
              placeholder="请输入存在问题"
            />
          </div>
        </el-form>
        <template #footer>
          <el-button @click="runMainDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmRunMainDialog">保存</el-button>
        </template>
      </Dialog>

      <Dialog
        v-model="runEntryDialogVisible"
        class="hrb-handover-dialog hrb-handover-dialog--entry"
        title="编辑运行情况记录"
        width="min(max(420px, 20vw), 92vw)"
        :fullscreen="false"
        :draggable="true"
        :close-on-click-modal="false"
        destroy-on-close
        append-to-body
      >
        <el-input
          v-model="runEntryDialog.content"
          type="textarea"
          :rows="8"
          placeholder="记录内容"
        />
        <template #footer>
          <el-button @click="runEntryDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmRunEntryDialog">保存</el-button>
        </template>
      </Dialog>

      <Dialog
        v-model="runAppendDialogVisible"
        class="hrb-handover-dialog hrb-handover-dialog--entry"
        title="新增运行情况记录"
        width="min(max(420px, 20vw), 92vw)"
        :fullscreen="false"
        :draggable="true"
        :close-on-click-modal="false"
        destroy-on-close
        append-to-body
      >
        <el-input
          v-model="runAppendDialog.content"
          type="textarea"
          :rows="6"
          placeholder="留空则自动带时间戳"
        />
        <template #footer>
          <el-button @click="runAppendDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmRunAppendDialog">确定</el-button>
        </template>
      </Dialog>

      <Dialog
        v-model="metricDialogVisible"
        class="hrb-handover-dialog hrb-handover-dialog--metric"
        :title="metricDialogTitle"
        width="min(max(420px, 18.75vw), 92vw)"
        :fullscreen="false"
        append-to-body
      >
        <el-form label-width="72px">
          <el-form-item label="时间">
            <el-select
              v-model="metricDialogTime"
              filterable
              allow-create
              clearable
              default-first-option
              placeholder="每半小时可选，也可输入如 08:07"
              style="width: 100%"
              @change="onMetricTimeChange"
            >
              <el-option v-for="t in metricTimeOptions" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
          <el-form-item label="值"
            ><el-input v-model="metricDialog.value" placeholder="数值或描述"
          /></el-form-item>
          <el-form-item label="备注"
            ><el-input
              v-model="metricDialog.remark"
              type="textarea"
              :rows="3"
              placeholder="补充说明"
          /></el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="metricDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmMetricDialog">保存</el-button>
        </template>
      </Dialog>
    </div>
  </div>
</template>

<script setup>
import '../handover-user-select.less'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import * as XLSX from 'xlsx'
import {
  ElMessage,
  ElMessageBox,
  ElRadioGroup,
  ElRadio,
  ElDescriptions,
  ElDescriptionsItem
} from 'element-plus'
import { Delete, Download, EditPen, Printer } from '@element-plus/icons-vue'
import { Dialog } from '@/components/Dialog'
import { useHandoverUserSelect, watchUsersReady } from '../useHandoverUserSelect.js'
import {
  plantHandoverRunUpsert,
  plantHandoverRunList,
  plantHandoverRunDelete,
  plantHandoverRunBlockList,
  plantHandoverRunBlockAdd,
  plantHandoverRunBlockUpdate,
  plantHandoverRunBlockDelete,
  plantHandoverRunBlockClear
} from '@/api/plantProduction.js'

/** 库表班次：晚班 / 早班 / 中班 */
const HANDOVER_SHIFT_ORDER = ['晚班', '早班', '中班']
function shiftDisplayName(shiftKey) {
  return shiftKey ?? ''
}

const shift = ref('早班')
const {
  userOptions,
  userLoading,
  usersLoaded,
  loadUsers,
  labelByUserId,
  ensureUserOption,
  applyNamesFromIds
} = useHandoverUserSelect()

watchUsersReady(usersLoaded, userOptions, () => applyNamesFromIds(runForm))

const shiftOptions = computed(() =>
  HANDOVER_SHIFT_ORDER.map((key) => ({
    label: key,
    value: key
  }))
)

const RUN_BLOCK_KEYS = ['sys', 'water', 'ash']

function todayYmd() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${da}`
}

function formatStatValue(val) {
  if (val === null || val === undefined || val === '') return '—'
  const n = Number(val)
  return Number.isFinite(n) ? n.toFixed(2) : '—'
}

const runForm = reactive({
  id: null,
  shiftDate: '',
  shift: '早班',
  handoverPerson: '',
  receivePerson: '',
  systemStatus: '',
  waterSupply: '',
  remark: ''
})

const isRunShiftDateToday = computed(() => !!runForm.shiftDate && runForm.shiftDate === todayYmd())

function isMetricBlock(block) {
  return block?.key === 'water' || block?.key === 'ash'
}

function defaultMetricRow() {
  return { time: '', value: '', remark: '' }
}

/** 统一为 HH:mm，兼容 Date、dayjs、全角冒号、HH:mm:ss */
function normalizeMetricTime(time) {
  if (time == null || time === '') return ''
  if (time instanceof Date && !Number.isNaN(time.getTime())) {
    return `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(
      2,
      '0'
    )}`
  }
  if (typeof time === 'object' && time.$d instanceof Date) {
    const d = time.$d
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  const s = String(time).trim().replace(/：/g, ':')
  const m = s.match(/(\d{1,2}):(\d{2})/)
  if (!m) return ''
  const h = String(Number(m[1])).padStart(2, '0')
  const min = String(Number(m[2])).padStart(2, '0')
  return `${h}:${min}`
}

function buildMetricRowFromDialog() {
  return {
    time: normalizeMetricTime(metricDialogTime.value),
    value: metricDialog.value ?? '',
    remark: metricDialog.remark ?? ''
  }
}

/** 每 30 分钟一档；支持手动输入任意 HH:mm */
const metricTimeOptions = (() => {
  const list = []
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      list.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    }
  }
  return list
})()

function onMetricTimeChange(val) {
  metricDialogTime.value = normalizeMetricTime(val || '')
}

function parseMetricRow(content) {
  if (content == null || content === '') return defaultMetricRow()
  const s = String(content).trim()
  if (s.startsWith('{')) {
    try {
      const o = JSON.parse(s)
      return {
        time: normalizeMetricTime(o.time ?? ''),
        value: o.value != null ? String(o.value) : o.ash != null ? String(o.ash) : '',
        remark: o.remark ?? ''
      }
    } catch {
      /* legacy plain text */
    }
  }
  return { time: '', value: '', remark: s }
}

function serializeMetricRow(row) {
  return JSON.stringify({
    time: normalizeMetricTime(row.time ?? ''),
    value: row.value ?? '',
    remark: row.remark ?? ''
  })
}

function metricTableRows(block) {
  return (block.entries || [])
    .filter((e) => (e.content ?? '').trim() || e.id)
    .map((e, ei) => ({ ...parseMetricRow(e.content), _entryIdx: ei, id: e.id }))
}

/** 看板表格至少展示行数（不足时用空行占位，不参与保存） */
const HANDOVER_TABLE_MIN_ROWS = 3

function metricTableRowsForDisplay(block) {
  const rows = metricTableRows(block)
  if (rows.length >= HANDOVER_TABLE_MIN_ROWS) return rows
  const padded = [...rows]
  while (padded.length < HANDOVER_TABLE_MIN_ROWS) {
    padded.push({
      time: '',
      value: '',
      remark: '',
      _entryIdx: -1,
      _isPlaceholder: true
    })
  }
  return padded
}

function detailTableRows(block) {
  return (block.entries || [])
    .filter((e) => (e.content ?? '').trim() || e.id)
    .map((e, ei) => ({
      content: e.content ?? '',
      _entryIdx: ei,
      id: e.id
    }))
}

function detailTableRowsForDisplay(block) {
  const rows = detailTableRows(block)
  if (rows.length >= HANDOVER_TABLE_MIN_ROWS) return rows
  const padded = [...rows]
  while (padded.length < HANDOVER_TABLE_MIN_ROWS) {
    padded.push({
      content: '',
      _entryIdx: -1,
      _isPlaceholder: true
    })
  }
  return padded
}

function quickAshToEntries(raw) {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    const arr = Array.isArray(parsed) ? parsed : [parsed]
    return arr
      .filter((item) => item != null)
      .map((item) => ({
        id: null,
        content: serializeMetricRow(
          typeof item === 'object' ? parseMetricRow(JSON.stringify(item)) : parseMetricRow(item)
        )
      }))
  } catch {
    return []
  }
}

function ashEntriesToQuickAshTest() {
  const ashB = runDetailBlocks.value.find((b) => b.key === 'ash')
  return (ashB?.entries || []).map((e) => parseMetricRow(e.content))
}

/** 集控运行交接看板（Remark JSON v2 + systemStatus/waterSupply 同步） */
const uiIssue = ref('')
const productShift = reactive({ raw: 0, clean: 0, slime: 0, gangue: 0 })
const productTotal = reactive({ raw: 0, clean: 0, slime: 0, gangue: 0 })
const binRaw = ref(0)
const runDetailBlocks = ref([
  {
    key: 'sys',
    title: '系统运行情况',
    entries: []
  },
  { key: 'water', title: '补水', entries: [] },
  { key: 'ash', title: '快灰检测', entries: [] }
])

function linesToEntries(text) {
  if (!text || !String(text).trim()) return []
  return String(text)
    .split('\n')
    .map((c) => ({ id: null, content: c }))
}

function defaultDetailBlocks() {
  runDetailBlocks.value = [
    {
      key: 'sys',
      title: '系统运行情况',
      entries: []
    },
    { key: 'water', title: '补水', entries: [] },
    { key: 'ash', title: '快灰检测', entries: [] }
  ]
}

function applyDefaultBoardNumbers() {
  Object.assign(productShift, { raw: 0, clean: 0, slime: 0, gangue: 0 })
  Object.assign(productTotal, { raw: 0, clean: 0, slime: 0, gangue: 0 })
  binRaw.value = 0
  uiIssue.value = ''
  defaultDetailBlocks()
}

function syncBoardToFormFields() {
  const blocks = runDetailBlocks.value.map(({ key, title, entries }) => ({
    key,
    title,
    content: (entries || []).map((e) => e.content ?? '').join('\n')
  }))
  const ext = {
    v: 2,
    issue: uiIssue.value,
    productShift: { ...productShift },
    productTotal: { ...productTotal },
    binRaw: binRaw.value,
    blocks
  }
  runForm.remark = JSON.stringify(ext)
  runForm.systemStatus = blocks[0]?.content || ''
  const waterBlock = runDetailBlocks.value.find((b) => b.key === 'water')
  runForm.waterSupply = (waterBlock?.entries || [])
    .map((e) => e.content ?? '')
    .filter(Boolean)
    .join('\n---\n')
}

function tryParseRemarkJson(raw) {
  if (!raw || typeof raw !== 'string') return null
  const s = raw.trim()
  if (!s.startsWith('{')) return null
  try {
    return JSON.parse(s)
  } catch {
    return null
  }
}

function applyRowToBoard(row) {
  const sd = row.shiftDate ?? row.ShiftDate
  runForm.shiftDate = sd ? String(sd).slice(0, 10) : ''
  runForm.id = row.id ?? row.Id
  runForm.shift = row.shift ?? row.Shift
  if (runForm.shift) shift.value = runForm.shift
  runForm.handoverPerson = row.handoverPerson || row.HandoverPerson || ''
  runForm.receivePerson = row.receivePerson || row.ReceivePerson || ''
  applyNamesFromIds(runForm)
  runForm.systemStatus = row.systemStatus || row.SystemStatus || ''
  runForm.waterSupply = row.waterSupply || row.WaterSupply || ''
  runForm.remark = row.remark || row.Remark || ''

  const ext = tryParseRemarkJson(runForm.remark)
  if (ext?.v === 2) {
    uiIssue.value = ext.issue ?? ''
    Object.assign(productShift, ext.productShift || { raw: 0, clean: 0, slime: 0, gangue: 0 })
    Object.assign(productTotal, ext.productTotal || { raw: 0, clean: 0, slime: 0, gangue: 0 })
    binRaw.value = Number(ext.binRaw ?? 0)
    if (Array.isArray(ext.blocks) && ext.blocks.length >= 2) {
      const sysB = ext.blocks.find((b) => b.key === 'sys') ?? ext.blocks[0]
      const waterB =
        ext.blocks.find((b) => b.key === 'water' || b.title === '补水') ?? ext.blocks[1]
      const ashB = ext.blocks.find(
        (b) => b.key === 'ash' || b.title === '快灰检测' || b.title === '供煤检测'
      )
      let ashEntries = linesToEntries(ashB?.content ?? '')
      const qa = row.quickAshTest ?? row.QuickAshTest
      if (!ashEntries.some((e) => (e.content ?? '').trim()) && qa) {
        ashEntries = quickAshToEntries(qa)
      }
      runDetailBlocks.value = [
        {
          key: 'sys',
          title: '系统运行情况',
          entries: linesToEntries(sysB?.content ?? '')
        },
        {
          key: 'water',
          title: '补水',
          entries: linesToEntries(waterB?.content ?? '')
        },
        {
          key: 'ash',
          title: '快灰检测',
          entries: ashEntries
        }
      ]
    }
  } else {
    const plainRemark = row.remark && !tryParseRemarkJson(row.remark) ? row.remark : ''
    uiIssue.value = plainRemark || ''
    runDetailBlocks.value[0].entries = linesToEntries(
      row.systemStatus || runDetailBlocks.value[0].entries.map((e) => e.content).join('\n')
    )
    const ws = (row.waterSupply || '').split(/\n---\n/)
    runDetailBlocks.value[1].entries = linesToEntries(ws[0] || '')
    let ashEntries = linesToEntries(ws[1] || '')
    const qa = row.quickAshTest ?? row.QuickAshTest
    if (!ashEntries.some((e) => (e.content ?? '').trim()) && qa) {
      ashEntries = quickAshToEntries(qa)
    }
    if (runDetailBlocks.value[2]) {
      runDetailBlocks.value[2].entries = ashEntries
    } else {
      runDetailBlocks.value.push({ key: 'ash', title: '快灰检测', entries: ashEntries })
    }
  }
}

function setRunShift(shiftKey) {
  if (!shiftKey) return
  shift.value = shiftKey
  runForm.shift = shiftKey
  loadRunDetailForFilter()
}

async function loadRunDetailForFilter() {
  if (!runForm.shiftDate || !runForm.shift) return
  const r = await plantHandoverRunList({
    pageIndex: 1,
    pageSize: 8,
    shiftDate: runForm.shiftDate,
    shift: runForm.shift
  })
  const { rows } = parsePage(r)
  if (rows.length) {
    applyRowToBoard(rows[0])
    await mergeBlockEntriesFromServer()
    const ashB = runDetailBlocks.value.find((b) => b.key === 'ash')
    const qa = rows[0].quickAshTest ?? rows[0].QuickAshTest
    if (ashB && !metricTableRows(ashB).length && qa) {
      ashB.entries = quickAshToEntries(qa)
    }
  } else {
    runForm.id = null
    runForm.handoverPerson = ''
    runForm.receivePerson = ''
    runForm.systemStatus = ''
    runForm.waterSupply = ''
    runForm.remark = ''
    applyDefaultBoardNumbers()
  }
}

function getArrayData(res) {
  const d = res?.data
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.data)) return d.data
  if (Array.isArray(d?.Data)) return d.Data
  return []
}

async function mergeBlockEntriesFromServer() {
  const rid = runForm.id
  if (!rid) return
  const res = await plantHandoverRunBlockList({ handoverRunId: rid })
  const rows = getArrayData(res)
  if (!rows.length) return
  for (const b of runDetailBlocks.value) {
    const dbRows = rows.filter((r) => (r.blockKey ?? r.BlockKey) === b.key)
    if (dbRows.length) {
      b.entries = dbRows.map((r) => ({
        id: r.id ?? r.Id,
        content: r.content ?? r.Content ?? ''
      }))
    }
  }
}

function extractUpsertId(res) {
  const d = res?.data
  if (d == null) return null
  return d.id ?? d.Id ?? null
}

async function ensureRunPersisted() {
  if (!runForm.shiftDate || !runForm.shift) {
    ElMessage.warning('请先选择交接日期与班次')
    return false
  }
  syncBoardToFormFields()
  const payload = {
    ...runForm,
    quickAshTest: JSON.stringify(ashEntriesToQuickAshTest()),
    equipmentStatus: '[]'
  }
  if (runForm.id) payload.id = runForm.id
  const res = await plantHandoverRunUpsert(payload)
  const nid = extractUpsertId(res)
  if (nid != null) runForm.id = nid
  return true
}

function onRunHandoverUserChange() {
  runMainDialog.handoverPerson =
    labelByUserId(runMainDialog.handoverUserId) || runMainDialog.handoverPerson
}

function onRunReceiveUserChange() {
  runMainDialog.receivePerson =
    labelByUserId(runMainDialog.receiveUserId) || runMainDialog.receivePerson
}

async function openRunMainDialog() {
  if (!runForm.shiftDate || !runForm.shift) {
    ElMessage.warning('请先选择交接日期与班次')
    return
  }
  if (!usersLoaded.value) await loadUsers()
  runMainDialog.handoverPerson = runForm.handoverPerson || ''
  runMainDialog.receivePerson = runForm.receivePerson || ''
  runMainDialog.handoverUserId = ensureUserOption(null, runForm.handoverPerson)
  runMainDialog.receiveUserId = ensureUserOption(null, runForm.receivePerson)
  if (runMainDialog.handoverUserId != null) {
    runMainDialog.handoverPerson =
      labelByUserId(runMainDialog.handoverUserId) || runMainDialog.handoverPerson
  }
  if (runMainDialog.receiveUserId != null) {
    runMainDialog.receivePerson =
      labelByUserId(runMainDialog.receiveUserId) || runMainDialog.receivePerson
  }
  runMainDialog.issue = uiIssue.value
  Object.assign(runMainDialog.productShift, productShift)
  Object.assign(runMainDialog.productTotal, productTotal)
  runMainDialog.binRaw = binRaw.value
  runMainDialogVisible.value = true
}

async function confirmRunMainDialog() {
  runForm.handoverPerson = runMainDialog.handoverPerson
  runForm.receivePerson = runMainDialog.receivePerson
  uiIssue.value = runMainDialog.issue
  Object.assign(productShift, runMainDialog.productShift)
  Object.assign(productTotal, runMainDialog.productTotal)
  binRaw.value = runMainDialog.binRaw
  runMainDialogVisible.value = false
  await submitRun()
}

const metricDialogVisible = ref(false)
const metricDialogTime = ref('')
const metricDialog = reactive({ target: '', blockIdx: 0, entryIdx: -1, value: '', remark: '' })
const metricDialogTitle = computed(() => {
  const b = runDetailBlocks.value[metricDialog.blockIdx]
  const title = b?.title || '记录'
  if (metricDialog.target === 'metric-append') return `新增${title}`
  return `编辑${title}`
})

function openMetricEdit(blockIdx, entryIdx) {
  const e = runDetailBlocks.value[blockIdx]?.entries?.[entryIdx]
  if (!e) return
  const row = parseMetricRow(e.content)
  Object.assign(metricDialog, {
    target: 'metric-edit',
    blockIdx,
    entryIdx,
    value: row.value,
    remark: row.remark
  })
  metricDialogTime.value = row.time || ''
  metricDialogVisible.value = true
}

function openMetricAppend(blockIdx) {
  Object.assign(metricDialog, {
    target: 'metric-append',
    blockIdx,
    entryIdx: -1,
    value: '',
    remark: ''
  })
  metricDialogTime.value = ''
  metricDialogVisible.value = true
}

async function confirmMetricDialog() {
  const payload = serializeMetricRow(buildMetricRowFromDialog())
  const b = runDetailBlocks.value[metricDialog.blockIdx]
  if (!b) return
  if (metricDialog.target === 'metric-append') {
    const ok = await ensureRunPersisted()
    if (!ok || !runForm.id) return
    await plantHandoverRunBlockAdd({
      handoverRunId: runForm.id,
      blockKey: b.key,
      content: payload
    })
    await mergeBlockEntriesFromServer()
    metricDialogVisible.value = false
    ElMessage.success(`已新增${b.title}记录`)
    return
  }
  const e = b.entries?.[metricDialog.entryIdx]
  if (!e) return
  e.content = payload
  metricDialogVisible.value = false
  if (e.id && runForm.id) {
    await persistBlockEntry(e)
  }
  ElMessage.success('已保存')
}

function openRunEntryEdit(blockIdx, entryIdx) {
  const e = runDetailBlocks.value[blockIdx]?.entries?.[entryIdx]
  if (!e) return
  runEntryDialog.blockIdx = blockIdx
  runEntryDialog.entryIdx = entryIdx
  runEntryDialog.content = e.content ?? ''
  runEntryDialogVisible.value = true
}

async function confirmRunEntryDialog() {
  const b = runDetailBlocks.value[runEntryDialog.blockIdx]
  const e = b?.entries?.[runEntryDialog.entryIdx]
  if (!e) return
  e.content = runEntryDialog.content
  runEntryDialogVisible.value = false
  if (e.id && runForm.id) await persistBlockEntry(e)
}

function openRunAppendDialog(blockIdx) {
  runAppendDialog.blockIdx = blockIdx
  runAppendDialog.content = ''
  runAppendDialogVisible.value = true
}

async function confirmRunAppendDialog() {
  const b = runDetailBlocks.value[runAppendDialog.blockIdx]
  if (!b) return
  const line =
    runAppendDialog.content.trim() ||
    `${new Date().toLocaleString('zh-CN', { hour12: false })} 新增记录`
  const ok = await ensureRunPersisted()
  if (!ok || !runForm.id) return
  await plantHandoverRunBlockAdd({
    handoverRunId: runForm.id,
    blockKey: b.key,
    content: line
  })
  await mergeBlockEntriesFromServer()
  runAppendDialogVisible.value = false
  ElMessage.success('已新增数据库记录')
}

async function clearDetailRecord(idx) {
  const b = runDetailBlocks.value[idx]
  try {
    await ElMessageBox.confirm('确定清空该分项下所有已保存记录？', '提示', { type: 'warning' })
  } catch {
    return
  }
  if (runForm.id) {
    await plantHandoverRunBlockClear(runForm.id, b.key)
    await mergeBlockEntriesFromServer()
  }
  b.entries = []
}

async function persistBlockEntry(entry) {
  if (!entry?.id || !runForm.id) return
  await plantHandoverRunBlockUpdate(entry.id, { content: entry.content ?? '' })
}

async function removeBlockEntry(blockIdx, entryIdx) {
  console.log(blockIdx, entryIdx)
  const b = runDetailBlocks.value[blockIdx]
  const e = b.entries[entryIdx]
  if (!e) return
  if (e.id) {
    await plantHandoverRunBlockDelete(e.id)
    await mergeBlockEntriesFromServer()
    return
  }
  b.entries.splice(entryIdx, 1)
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 新开窗口写入可打印 HTML，避免 body visibility 导致整页空白 */
function openHandoverPrintWindow() {
  const docTitle = `集控运行交接 ${shiftDisplayName(runForm.shift)} ${runForm.shiftDate || ''}`
  const prodShiftRows = [
    ['原煤', productShift.raw, '精煤', productShift.clean],
    ['煤泥', productShift.slime, '矸石', productShift.gangue]
  ]
    .map(
      ([a, va, b, vb]) =>
        `<tr><td>${escHtml(a)}</td><td>${escHtml(va)}</td><td>${escHtml(b)}</td><td>${escHtml(
          vb
        )}</td></tr>`
    )
    .join('')
  const prodTotRows = [
    ['原煤总量', productTotal.raw, '精煤总量', productTotal.clean],
    ['煤泥总量', productTotal.slime, '矸石总量', productTotal.gangue]
  ]
    .map(
      ([a, va, b, vb]) =>
        `<tr><td>${escHtml(a)}</td><td>${escHtml(va)}</td><td>${escHtml(b)}</td><td>${escHtml(
          vb
        )}</td></tr>`
    )
    .join('')
  const blocks = runDetailBlocks.value
    .map((b) => {
      if (isMetricBlock(b)) {
        const rows = metricTableRows(b)
        if (!rows.length) return ''
        const trs = rows
          .map(
            (r) =>
              `<tr><td>${escHtml(r.time)}</td><td>${escHtml(r.value)}</td><td>${escHtml(
                r.remark
              )}</td></tr>`
          )
          .join('')
        return `<h3 style="margin:12px 0 4px;font-size:14px;">${escHtml(
          b.title
        )}</h3><table border="1" cellpadding="6" style="border-collapse:collapse;width:100%"><tr><th>时间</th><th>值</th><th>备注</th></tr>${trs}</table>`
      }
      const rows = detailTableRows(b)
      if (!rows.length) return ''
      const trs = rows
        .map((r) => `<tr><td style="white-space:pre-wrap;">${escHtml(r.content)}</td></tr>`)
        .join('')
      return `<h3 style="margin:12px 0 4px;font-size:14px;">${escHtml(
        b.title
      )}</h3><table border="1" cellpadding="6" style="border-collapse:collapse;width:100%"><tr><th>运行情况详情</th></tr>${trs}</table>`
    })
    .join('')
  const inner = `
      <h1 style="font-size:18px;">集控运行交接</h1>
      <p style="margin:4px 0 12px;">${escHtml(shiftDisplayName(runForm.shift))}　${escHtml(
    runForm.shiftDate
  )}</p>
      <table border="1" cellpadding="8" style="border-collapse:collapse;width:100%;margin-bottom:12px;">
        <tr><th width="12%">交班人</th><td>${escHtml(
          runForm.handoverPerson
        )}</td><th width="12%">接班人</th><td>${escHtml(runForm.receivePerson)}</td></tr>
        <tr><th>存在问题</th><td colspan="3" style="white-space:pre-wrap;">${escHtml(
          uiIssue.value
        )}</td></tr>
      </table>
      <h2 style="font-size:15px;">产品统计（吨）</h2>
      <table border="1" cellpadding="6" style="border-collapse:collapse;width:100%;margin-bottom:12px;">${prodShiftRows}</table>
      <p>原煤仓（米）：${escHtml(binRaw.value)}</p>
      <h2 style="font-size:15px;">产品总量统计（吨）</h2>
      <table border="1" cellpadding="6" style="border-collapse:collapse;width:100%;margin-bottom:12px;">${prodTotRows}</table>
      ${blocks}
    `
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
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${escHtml(
    docTitle
  )}</title>
    <style>body{font-family:system-ui,sans-serif;padding:16px;color:#111;} @media print { body { padding: 8px; } }</style></head><body>${inner}</body></html>`)
  w.document.close()
  w.focus()
  setTimeout(() => {
    try {
      w.print()
    } finally {
      setTimeout(() => {
        try {
          w.close()
        } catch {
          /* ignore */
        }
      }, 400)
    }
  }, 150)
}

async function clearRunBoard() {
  if (!runForm.shiftDate) {
    ElMessage.warning('请先选择交接日期')
    return
  }
  if (!isRunShiftDateToday.value) {
    ElMessage.warning('仅可清空当天（今天）的交接记录，历史日期不可清空')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定清空 ${runForm.shiftDate} 当日全部班次（晚班、早班、中班）的运行交接？已保存数据将永久删除。`,
      '提示',
      { type: 'warning' }
    )
  } catch {
    return
  }
  const r = await plantHandoverRunList({
    pageIndex: 1,
    pageSize: 32,
    shiftDate: runForm.shiftDate
  })
  const { rows } = parsePage(r)
  for (const row of rows) {
    const id = row.id ?? row.Id
    if (!id) continue
    for (const key of RUN_BLOCK_KEYS) {
      try {
        await plantHandoverRunBlockClear(id, key)
      } catch {
        /* 无分项记录时忽略 */
      }
    }
    await plantHandoverRunDelete(id)
  }
  runForm.id = null
  runForm.handoverPerson = ''
  runForm.receivePerson = ''
  runForm.systemStatus = ''
  runForm.waterSupply = ''
  runForm.remark = ''
  applyDefaultBoardNumbers()
  await loadRunDetailForFilter()
  ElMessage.success(
    rows.length ? `已清空当日 ${rows.length} 条交接记录` : '当日无已保存记录，已重置看板'
  )
}

function parsePage(res) {
  const inner = res?.data
  return { rows: inner?.data ?? inner?.Data ?? [], total: inner?.total ?? inner?.Total ?? 0 }
}

const runMainDialogVisible = ref(false)
const runMainDialog = reactive({
  handoverPerson: '',
  receivePerson: '',
  handoverUserId: null,
  receiveUserId: null,
  issue: '',
  productShift: { raw: 0, clean: 0, slime: 0, gangue: 0 },
  productTotal: { raw: 0, clean: 0, slime: 0, gangue: 0 },
  binRaw: 0
})
const runMainDialogTitle = computed(() => `更新${shiftDisplayName(runForm.shift)}基本信息`)

const runEntryDialogVisible = ref(false)
const runEntryDialog = reactive({ blockIdx: 0, entryIdx: 0, content: '' })

const runAppendDialogVisible = ref(false)
const runAppendDialog = reactive({ blockIdx: 0, content: '' })

async function submitRun() {
  if (!runForm.shiftDate) {
    ElMessage.warning('请选择交接日期')
    return
  }
  if (!runForm.shift) {
    ElMessage.warning('请选择班次')
    return
  }
  syncBoardToFormFields()
  const payload = {
    ...runForm,
    quickAshTest: JSON.stringify(ashEntriesToQuickAshTest()),
    equipmentStatus: '[]'
  }
  if (runForm.id) payload.id = runForm.id
  await plantHandoverRunUpsert(payload)
  ElMessage.success('已保存')
  await loadRunDetailForFilter()
}

function exportRunExcel() {
  const wb = XLSX.utils.book_new()
  const shiftShow = shiftDisplayName(runForm.shift)
  const ws1 = XLSX.utils.aoa_to_sheet([
    ['集控运行交接'],
    ['交接日期', runForm.shiftDate || ''],
    ['班次', shiftShow],
    [],
    ['交班人', runForm.handoverPerson || ''],
    ['接班人', runForm.receivePerson || ''],
    ['存在问题', String(uiIssue.value || '')],
    [],
    ['产品统计（吨）'],
    ['原煤', productShift.raw, '精煤', productShift.clean],
    ['煤泥', productShift.slime, '矸石', productShift.gangue],
    [],
    ['原煤仓（米）', binRaw.value],
    [],
    ['产品总量统计（吨）'],
    ['原煤总量', productTotal.raw],
    ['精煤总量', productTotal.clean],
    ['煤泥总量', productTotal.slime],
    ['矸石总量', productTotal.gangue]
  ])
  ws1['!cols'] = [{ wch: 16 }, { wch: 40 }]
  XLSX.utils.book_append_sheet(wb, ws1, '总览')

  const detail = [['分项', '序号', '时间', '值', '备注/内容']]
  runDetailBlocks.value.forEach((b) => {
    if (isMetricBlock(b)) {
      metricTableRows(b).forEach((r, i) =>
        detail.push([b.title, i + 1, r.time ?? '', r.value ?? '', r.remark ?? ''])
      )
    } else {
      detailTableRows(b).forEach((r, i) => detail.push([b.title, i + 1, '', '', r.content ?? '']))
    }
  })
  const ws2 = XLSX.utils.aoa_to_sheet(detail)
  ws2['!cols'] = [{ wch: 18 }, { wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 48 }]
  XLSX.utils.book_append_sheet(wb, ws2, '运行分项')

  XLSX.writeFile(wb, `集控运行交接_${runForm.shiftDate || 'nodate'}_${shiftShow}.xlsx`)
}

watch(shift, (s) => {
  if (!s || s === runForm.shift) return
  setRunShift(s)
})

onMounted(() => {
  const t = new Date()
  const y = t.getFullYear()
  const m = String(t.getMonth() + 1).padStart(2, '0')
  const da = String(t.getDate()).padStart(2, '0')
  if (!runForm.shiftDate) runForm.shiftDate = `${y}-${m}-${da}`
  runForm.shift = shift.value
  loadRunDetailForFilter()
})
</script>

<style scoped lang="less">
/* 本页稿面尺度（1920×1080 → vw/vh），看板与弹窗共用 */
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

/* 弹窗内略大于看板（稿面 px → vw/vh） */
.hrb-dialog-scale() {
  --hrb-font-size: calc(16 * 100vw / var(--design-w));
  --hrb-font-size-sm: calc(13 * 100vw / var(--design-w));
  --hrb-line-height: calc(24 * 100vh / var(--design-h));
  --hrb-input-height: calc(40 * 100vh / var(--design-h));
  --hrb-input-min-height-px: 34px;
  --hrb-input-padding-x: calc(14 * 100vw / var(--design-w));
  --hrb-input-padding-y: calc(10 * 100vh / var(--design-h));
  --hrb-label-width: calc(120 * 100vw / var(--design-w));
  --hrb-form-label-width-sm: calc(80 * 100vw / var(--design-w));
  --hrb-textarea-min-height: calc(100 * 100vh / var(--design-h));
  --hrb-icon-size: calc(18 * 100vw / var(--design-w));
  --hrb-number-btn-size: calc(32 * 100vw / var(--design-w));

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

.handover-run {
  .hrb-run-scale();
  font-size: var(--hrb-font-size);
  line-height: 1.4;
  color: var(--app-section-title-color);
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

.app-control-input-number-btns() {
  .el-input-number__decrease,
  .el-input-number__increase {
    width: var(--app-control-input-number-btn-size);
    font-size: var(--app-control-input-icon-size);

    .el-icon,
    svg {
      font-size: var(--app-control-input-icon-size);
    }
  }
}

/* 弹窗/看板内数字框统一尺度 */
.hrb-input-number-field() {
  width: 100%;
  max-width: calc(180 * 100vw / var(--design-w));
  font-size: var(--hrb-font-size);
  line-height: 1.4;

  .el-input__wrapper {
    .app-control-input-wrapper();
    padding-right: calc(var(--app-control-input-number-btn-size) + 4 * 100vw / var(--design-w));
  }

  .el-input__inner {
    .app-control-input-inner();
    font-size: var(--hrb-font-size) !important;
    text-align: left;
  }

  &.is-controls-right .el-input__wrapper {
    padding-left: var(--hrb-input-padding-x);
  }

  .el-input-number__decrease,
  .el-input-number__increase {
    width: var(--app-control-input-number-btn-size);
    height: 50%;
    font-size: var(--app-control-input-icon-size);
    background: var(--el-fill-color-light);
    border-left: 1px solid var(--el-border-color);

    .el-icon,
    svg {
      font-size: var(--app-control-input-icon-size);
    }
  }
}

.handover-header {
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

  :deep(.el-radio-group) {
    .el-radio {
      height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
      margin-right: var(--app-filter-radio-gap);

      &:last-child {
        margin-right: 0;
      }
    }

    .el-radio__label {
      font-size: var(--app-filter-control-font-size);
      line-height: 1.4;
      padding-left: calc(2 * 100vw / var(--design-w));
    }

    .el-radio__inner {
      width: calc(var(--app-filter-control-font-size) * 1.14);
      height: calc(var(--app-filter-control-font-size) * 1.14);
    }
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

.handover-run-toolbar {
  flex-shrink: 0;
  margin-left: auto;
}

.handover-run-tools {
  display: flex;
  align-items: center;
  gap: var(--app-control-btn-gap);

  :deep(.el-button) {
    .app-control-btn();
  }
}

.handover-run-board {
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
  margin-bottom: var(--app-filter-bar-margin-bottom);
  :deep(.el-input__wrapper),
  :deep(.el-input-number .el-input__wrapper) {
    .app-control-input-wrapper();
  }

  :deep(.el-input__inner) {
    .app-control-input-inner();
  }

  :deep(.el-input),
  :deep(.el-date-editor),
  :deep(.el-input-number) {
    .app-control-input-icons();
  }

  :deep(.el-input-number) {
    .hrb-input-number-field();
  }

  :deep(.el-textarea__inner) {
    font-size: var(--hrb-font-size);
    min-height: max(var(--hrb-input-min-height-px), var(--hrb-textarea-min-height));
    padding: var(--hrb-input-padding-y) var(--hrb-input-padding-x);
    line-height: 1.4;
    box-sizing: border-box;
  }
}

:deep(.el-dialog.hrb-handover-dialog) {
  .hrb-dialog-scale();
  font-size: var(--hrb-font-size);
  line-height: 1.4;
  color: var(--app-section-title-color);

  /* Element Plus 弹窗内组件尺度 */
  --el-font-size-base: var(--hrb-font-size);
  --el-font-size-small: var(--hrb-font-size-sm);
  --el-form-label-font-size: var(--hrb-font-size);
  --el-component-size: var(--hrb-input-height);

  .el-dialog__header {
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  }

  .el-dialog__title,
  .app-dialog__header-title {
    font-size: var(--hrb-font-size);
    line-height: var(--hrb-line-height);
    color: var(--app-section-title-color);
  }

  .el-dialog__body,
  .app-dialog__body {
    font-size: var(--hrb-font-size);
    line-height: 1.4;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  }

  .el-dialog__footer,
  .app-dialog__footer {
    padding: calc(10 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));

    .el-button {
      .app-control-btn();
    }
  }

  .el-form-item {
    margin-bottom: calc(12 * 100vh / var(--design-h));
  }

  .el-form-item__label {
    font-size: var(--hrb-font-size) !important;
    line-height: var(--hrb-line-height);
    color: var(--app-section-title-color);
    height: auto;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  .el-form-item__content {
    font-size: var(--hrb-font-size);
    line-height: 1.4;
  }

  .el-divider__text {
    font-size: var(--hrb-font-size);
    color: var(--app-section-title-color);
  }

  .wrap-title {
    font-size: var(--hrb-font-size);
  }

  .el-select {
    font-size: var(--hrb-font-size);
  }

  .el-select__wrapper {
    min-height: max(var(--hrb-input-min-height-px), var(--hrb-input-height));
    font-size: var(--hrb-font-size);
    padding: var(--hrb-input-padding-y) calc(10 * 100vw / var(--design-w));
  }

  .el-select__selected-item,
  .el-select__placeholder,
  .el-select__input {
    font-size: var(--hrb-font-size) !important;
    line-height: 1.4;
  }

  .el-input {
    font-size: var(--hrb-font-size);
  }

  .el-input__wrapper {
    .app-control-input-wrapper();
    font-size: var(--hrb-font-size);
  }

  .el-input__inner {
    .app-control-input-inner();
    font-size: var(--hrb-font-size) !important;
  }

  .el-input__prefix,
  .el-input__suffix {
    font-size: var(--hrb-icon-size);

    .el-icon,
    svg {
      font-size: var(--hrb-icon-size);
    }
  }

  .el-input__count {
    font-size: var(--hrb-font-size-sm);
    line-height: 1.4;
  }

  .el-input-number {
    .hrb-input-number-field();
  }

  .el-textarea {
    font-size: var(--hrb-font-size);
  }

  .el-textarea__inner {
    font-size: var(--hrb-font-size) !important;
    min-height: max(var(--hrb-input-min-height-px), var(--hrb-textarea-min-height));
    padding: var(--hrb-input-padding-y) var(--hrb-input-padding-x);
    line-height: 1.4;
    box-sizing: border-box;
  }

  .el-button {
    .app-control-btn();
  }
}

:deep(.el-dialog.hrb-handover-dialog--main) {
  .hrb-handover-dialog__title,
  .app-dialog__header-title {
    font-weight: var(--app-section-title-font-weight);
    font-size: var(--hrb-font-size);
    color: var(--el-color-primary);
    line-height: 1.4;
  }

  .el-form-item__label {
    width: var(--hrb-label-width) !important;
  }

  .wrap-title {
    margin-top: 0;
    margin-bottom: calc(8 * 100vh / var(--design-h));
    font-size: var(--hrb-font-size);
  }

  .hrb-main-dialog-form {
    display: flex;
    flex-direction: column;
    gap: calc(10 * 100vh / var(--design-h));

    :deep(.el-form-item) {
      display: flex;
      align-items: center;
      margin-right: 0;
      margin-bottom: 0;
    }

    :deep(.el-form-item__content) {
      flex: 1;
      min-width: 0;
    }
  }

  .hrb-main-dialog-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    box-sizing: border-box;
    width: 100%;
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    background-color: var(--app-dialog-muted-bg-color);
    border: 1px solid var(--app-dialog-muted-border-color);
    border-radius: var(--app-dialog-content-radius);

    @media (max-width: 720px) {
      grid-template-columns: 1fr;
    }

    :deep(.el-form-item) {
      margin-bottom: 0;
    }
  }

  .hrb-main-dialog-person-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: calc(12 * 100vw / var(--design-w)) calc(16 * 100vw / var(--design-w));
    width: 100%;
    margin-bottom: calc(8 * 100vh / var(--design-h));

    @media (max-width: 720px) {
      grid-template-columns: 1fr;
    }

    :deep(.handover-user-select) {
      width: 100% !important;
      min-width: 0;
    }

    :deep(.el-form-item) {
      margin-bottom: 0;
    }
  }

  .hrb-main-dialog-number-input {
    .hrb-input-number-field();
    width: 100%;
    max-width: none;
  }

  .hrb-main-dialog-issue {
    display: flex;
    align-items: flex-start;
    width: 100%;
    clear: both;
    box-sizing: border-box;
    margin-top: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    gap: calc(12 * 100vw / var(--design-w));
    background-color: var(--app-dialog-muted-bg-color);
    border: 1px solid var(--app-dialog-muted-border-color);
    border-radius: var(--app-dialog-content-radius);

    @media (max-width: 720px) {
      flex-direction: column;
    }
  }

  .hrb-main-dialog-issue__label {
    flex-shrink: 0;
    width: var(--hrb-label-width);
    padding-top: calc(6 * 100vh / var(--design-h));
    font-size: var(--hrb-font-size);
    line-height: var(--hrb-line-height);
    color: var(--app-section-title-color);
    text-align: right;

    @media (max-width: 720px) {
      width: auto;
      padding-top: 0;
      text-align: left;
    }
  }

  .hrb-main-dialog-issue__input {
    flex: 1;
    min-width: 0;
    width: 100%;
  }
}

:deep(.el-dialog.hrb-handover-dialog--metric) {
  .el-form-item__label {
    width: var(--hrb-form-label-width-sm) !important;
  }
}

:deep(.el-dialog.hrb-handover-dialog--entry) {
  .app-dialog__body {
    min-width: min(calc(420 * 100vw / var(--design-w)), 80vw);
  }

  .el-textarea__inner {
    min-height: calc(140 * 100vh / var(--design-h));
  }
}

.handover-run-wrap {
  border-radius: var(--app-filter-bar-radius);
  padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
  margin-bottom: var(--app-filter-bar-margin-bottom);
  overflow: hidden;

  &::after {
    content: '';
    display: block;
    clear: both;
  }
}

.handover-run-basic {
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(12 * 100vw / var(--design-w));
    margin-bottom: var(--app-section-title-margin-bottom);
  }

  &__title {
    .hrb-accent-bar();
    margin-top: 0;
    margin-bottom: 0;
    flex: 1;
    min-width: 0;
    font-size: var(--hrb-font-size);
  }

  &__body {
    padding-left: calc(24 * 100vw / var(--design-w));
  }
}

.handover-run-section {
  clear: both;
  margin-bottom: var(--app-filter-bar-margin-bottom);
}

.handover-run-basic .handover-run-section:last-child {
  margin-bottom: 0;
}

.hrb-accent-bar() {
  position: relative;
  display: inline-block;
  width: fit-content;
  max-width: 100%;
  padding-left: calc(12 * 100vw / var(--design-w));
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

.hrb-accent-title() {
  position: relative;
  display: inline-block;
  width: fit-content;
  max-width: 100%;
  padding-left: var(--app-section-title-padding-left);
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);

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

.handover-run-basic__body .handover-run-section:first-of-type .wrap-title {
  margin-top: 0;
}

.wrap-title {
  .hrb-accent-title();
  margin-top: calc(8 * 100vh / var(--design-h));
  margin-bottom: calc(8 * 100vh / var(--design-h));
  font-size: var(--hrb-font-size);
}

.hrb-detail-head {
  margin-top: calc(8 * 100vh / var(--design-h));
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));

  :deep(.hrb-detail-actions .el-button.is-link) {
    font-size: var(--hrb-font-size);
    padding: 0 calc(4 * 100vw / var(--design-w));
  }
}

.hrb-detail-body {
  padding-left: calc(24 * 100vw / var(--design-w));
}

.hrb-detail-cell {
  display: block;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.4;
  color: var(--app-section-title-color);
  font-size: var(--hrb-font-size);
}

.hrb-inner-table {
  width: 100%;
  max-width: 100%;

  :deep(.el-table) {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: var(--app-list-table-header-bg);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
    --el-table-tr-bg-color: var(--app-list-table-row-bg);
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell),
  :deep(.el-table__footer-wrapper .el-table__cell) {
    border: none !important;
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg) !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
    font-size: var(--hrb-font-size);
    text-align: center;
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--hrb-font-size);
    text-align: center;
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
    background-color: var(--app-list-table-row-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }

  :deep(.hrb-table-col-detail .cell) {
    text-align: left;
  }

  :deep(.hrb-table-col-ops .cell) {
    white-space: nowrap;
  }

  :deep(.hrb-table-link.el-button.is-link) {
    font-size: var(--hrb-font-size);
    padding: 0 calc(4 * 100vw / var(--design-w));
    vertical-align: middle;
  }

  :deep(.hrb-table-link.el-button.is-link:not(.hrb-table-link--danger)) {
    color: var(--app-list-table-link-color);

    &:hover,
    &:focus {
      color: color-mix(in srgb, var(--app-list-table-link-color) 80%, #000);
    }
  }

  :deep(.hrb-table-link--danger.el-button.is-link) {
    color: var(--el-color-danger);

    &:hover,
    &:focus {
      color: color-mix(in srgb, var(--el-color-danger) 85%, #000);
    }
  }
}

.handover-run-basic__title {
  .hrb-accent-bar();
  font-size: var(--hrb-font-size);
}

.hrb-detail-title {
  .hrb-accent-title();
  font-size: var(--hrb-font-size);
}

.hrb-desc {
  width: 100%;
  max-width: 100%;

  :deep(.el-descriptions),
  :deep(.el-descriptions__body),
  :deep(.el-descriptions__table) {
    width: auto;
    table-layout: auto;
  }

  :deep(.el-descriptions__label) {
    width: auto;
    min-width: calc(72 * 100vw / var(--design-w));
    background-color: #f5f8fc !important;
    font-size: var(--hrb-font-size);
    font-weight: var(--app-section-title-font-weight);
    color: var(--app-section-title-color);
  }

  :deep(.el-descriptions__content) {
    width: auto;
    max-width: none;
    font-size: var(--hrb-font-size);
    line-height: 1.4;
    color: var(--app-section-title-color);
    white-space: normal;
    word-break: keep-all;
  }

  :deep(.el-descriptions__cell[colspan='2'] .el-descriptions__content),
  :deep(.el-descriptions__cell[colspan='3'] .el-descriptions__content) {
    max-width: min(calc(480 * 100vw / var(--design-w)), 60vw);
  }
}
</style>
