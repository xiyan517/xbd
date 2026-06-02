<template>
  <div v-loading="metaLoading" class="process-effect-analysis">

    <div class="process-effect-analysis__search">
      <SearchBox :search-list="searchList" @search="onSearch" @reset="onReset" />
    </div>

    <TablePage
      ref="taskTable"
      class="process-effect-analysis__table"
      :tableParams="taskTableParams"
      @button-handle="handleTaskButton"
    />

    <el-dialog
      v-model="wizardVisible"
      fullscreen
      destroy-on-close
      append-to-body
      :close-on-click-modal="false"
      :show-close="true"
      class="pe-wizard-dialog"
      @closed="onWizardClosed"
    >
      <ProcessEffectTaskWizard
        v-if="wizardVisible && (wizardTaskId || wizardIsCreate)"
        :task-id="wizardTaskId"
        :is-create="wizardIsCreate"
        :readonly="wizardReadonly"
        :report-only="wizardReportOnly"
        @close="wizardVisible = false"
        @success="onWizardSuccess"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import moment from 'moment'
import { ElMessage } from 'element-plus'
import { GetProcessEffectEvalMeta } from '@/api/productPjfx'
import ProcessEffectTaskWizard from './ProcessEffectTaskWizard.vue'

const props = defineProps({
  tabVisible: { type: Boolean, default: true },
})

const PROCESS_SCOPES = ['破碎', '筛分', '破碎+筛分']

const defaultDateRange = [moment().format('YYYY-MM-01'), moment().format('YYYY-MM-DD')]

const taskTable = ref()
const metaLoading = ref(false)
const wizardVisible = ref(false)
const wizardTaskId = ref(0)
const wizardIsCreate = ref(false)
const wizardReadonly = ref(true)
const wizardReportOnly = ref(false)

const searchList = ref({
  quck: [
    {
      label: '任务编号',
      key: 'TaskNo',
      type: 'input',
      placeholder: '请输入任务编号',
      isclarable: true,
      width: '160px',
    },
    {
      label: '任务名称',
      key: 'TaskName',
      type: 'input',
      placeholder: '请输入任务名称',
      isclarable: true,
      width: '180px',
    },
    {
      label: '评价范围',
      key: 'ProcessScope',
      type: 'select',
      placeholder: '全部',
      isclarable: true,
      width: '130px',
      options: PROCESS_SCOPES.map((v) => ({ label: v, value: v })),
    },
    {
      label: '评价周期',
      key: 'DateRange',
      type: 'timepick',
      isclarable: true,
      width: '260px',
    },
  ],
})

function formatDate(val) {
  if (!val) return '—'
  return moment(val).format('YYYY-MM-DD')
}

function formatDateTime(val) {
  if (!val) return '—'
  return moment(val).format('YYYY-MM-DD HH:mm')
}

function formatScopeStats(row) {
  const c = row.crushingCount ?? 0
  const s = row.screeningCount ?? 0
  return `破碎 ${c} · 筛分 ${s}`
}

const taskTableParams = ref({
  url: '/api/ProductPJFX/GetEvaluationTaskPage',
  initialPageSize: 10,
  listQuery: {
    TaskNo: '',
    TaskName: '',
    ProcessScope: '',
    DateRange: [...defaultDateRange],
  },
  toolbar: [
    { methods: 'handleView', name: '查看报告', type: 'primary' },
    { methods: 'handleEdit', name: '填报修改', key: 2, type: 'primary' },
  ],
  /** 两个四字按钮并排，自动估算宽度偏窄会导致「填报修改」显示不全 */
  toolbarWidth: 220,
  columns: [
    { name: '任务编号', key: 'taskNo', width: '130' },
    { name: '任务名称', key: 'taskName', width: '' },
    { name: '任务类型', key: 'taskType', width: '100' },
    { name: '评价范围', key: 'processScope', width: '100' },
    {
      name: '评价周期',
      key: 'periodStart',
      width: '210',
      formatter: (row) => `${formatDate(row.periodStart)} ~ ${formatDate(row.periodEnd)}`,
    },
    { name: '数据概况', key: 'crushingCount', width: '120', formatter: (row) => formatScopeStats(row) },
    { name: '结果/问题', key: 'resultCount', width: '100', formatter: (row) => `${row.resultCount ?? 0} / ${row.problemCount ?? 0}` },
    { name: '报告数', key: 'reportCount', width: '80' },
    { name: '创建人', key: 'createdBy', width: '100' },
    { name: '更新时间', key: 'updatedAt', width: '160', formatter: (row) => formatDateTime(row.updatedAt) },
  ],
})

function reloadTable() {
  nextTick(() => taskTable.value?.reloadTable())
}

function onSearch(data = {}) {
  taskTableParams.value.listQuery = {
    TaskNo: (data.TaskNo || '').trim(),
    TaskName: (data.TaskName || '').trim(),
    ProcessScope: data.ProcessScope || '',
    DateRange: data.DateRange?.length ? [...data.DateRange] : [],
  }
  reloadTable()
}

function onReset() {
  onSearch({
    TaskNo: '',
    TaskName: '',
    ProcessScope: '',
    DateRange: [...defaultDateRange],
  })
}

function resolveRecordId(row) {
  const id = row?.id ?? row?.Id
  return id != null && id !== '' ? Number(id) : 0
}

async function loadMeta() {
  metaLoading.value = true
  try {
    await GetProcessEffectEvalMeta()
  } catch {
    // meta 仅预热，失败不影响任务列表
  } finally {
    metaLoading.value = false
  }
}

function openWizard(row, readonly = true, reportOnly = false) {
  const id = resolveRecordId(row)
  if (!id) {
    ElMessage.error('任务 ID 无效')
    return
  }
  wizardIsCreate.value = false
  wizardTaskId.value = id
  wizardReadonly.value = readonly
  wizardReportOnly.value = reportOnly
  wizardVisible.value = true
}

function onWizardClosed() {
  wizardTaskId.value = 0
  wizardIsCreate.value = false
  wizardReportOnly.value = false
}

function onWizardSuccess(payload = {}) {
  reloadTable()
  if (payload.id && wizardIsCreate.value) {
    wizardTaskId.value = payload.id
    wizardIsCreate.value = false
  }
}

function createTask() {
  wizardTaskId.value = 0
  wizardIsCreate.value = true
  wizardReadonly.value = false
  wizardReportOnly.value = false
  wizardVisible.value = true
}

defineExpose({ createTask })

function handleTaskButton(row, methods) {
  if (methods === 'handleView') {
    openWizard(row, true, true)
    return
  }
  if (methods === 'handleEdit') {
    openWizard(row, false, false)
  }
}

watch(
  () => props.tabVisible,
  (visible) => {
    if (visible) reloadTable()
  },
)

onMounted(() => {
  loadMeta()
  if (props.tabVisible) reloadTable()
})
</script>

<style scoped lang="less">
.process-effect-analysis {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.process-effect-analysis__search {
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
}

.process-effect-analysis__table,
:deep(.v-tablepage) {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.v-tablepage__table) {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
}

:deep(.v-tablepage .el-table) {
  width: 100% !important;
}

:deep(.v-tablepage__tool-col .cell) {
  overflow: visible;
}

:deep(.v-tablepage__tool-btn.el-button.is-text) {
  white-space: nowrap;
}

:deep(.pe-tag) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 calc(8 * 100vw / var(--design-w));
  height: calc(22 * 100vh / var(--design-h));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  white-space: nowrap;
}

:deep(.pe-tag--primary) {
  color: #096dd9;
  background: rgba(24, 144, 255, 0.12);
}

:deep(.pe-tag--success) {
  color: #389e0d;
  background: rgba(82, 196, 26, 0.12);
}

:deep(.pe-tag--warning) {
  color: #d48806;
  background: rgba(250, 173, 20, 0.14);
}

:deep(.pe-tag--info) {
  color: #595959;
  background: rgba(140, 140, 140, 0.12);
}
</style>

<style lang="less">
.pe-wizard-dialog.el-dialog {
  display: flex;
  flex-direction: column;
  margin: 0 !important;
  padding: 0;
  width: 100% !important;
  max-width: 100% !important;
  height: 100%;
}

.pe-wizard-dialog .el-dialog__header {
  display: none;
}

.pe-wizard-dialog .el-dialog__body {
  flex: 1;
  min-height: 0;
  padding: 0;
  overflow: hidden;
}
</style>
