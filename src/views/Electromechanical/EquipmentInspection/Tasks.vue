<template>
  <div class="inspection-tasks">
    <section class="inspection-tasks__panel">
      <div class="inspection-tasks__panel-head">
        <h3 class="inspection-tasks__panel-title">任务下发</h3>
        <div class="inspection-tasks__panel-head-actions">
          <div class="inspection-tasks__panel-filter">
            <span class="inspection-tasks__panel-filter-label">状态</span>
            <el-select
              v-model="listQuery.status"
              clearable
              placeholder="全部"
              class="inspection-tasks__panel-filter-select"
              popper-class="inspection-tasks-select-popper"
              @change="onStatusChange"
            >
              <el-option label="待执行" value="待执行" />
              <el-option label="执行中" value="执行中" />
              <el-option label="已完成" value="已完成" />
              <el-option label="已撤销" value="已撤销" />
            </el-select>
            <el-button type="primary" class="inspection-tasks-action-btn" @click="loadTasks">查询</el-button>
          </div>
          <el-button type="primary" class="inspection-tasks-action-btn" @click="openDispatch">下发任务</el-button>
        </div>
      </div>
      <div ref="tableWrapRef" class="inspection-tasks__table-wrap">
        <el-table
          ref="tableRef"
          v-loading="loading"
          :data="taskRows"
          :height="tableBodyHeight"
          class="inspection-tasks-table"
          show-overflow-tooltip
        >
        <el-table-column type="index" width="50" />
        <el-table-column prop="routeName" label="路线名称" min-width="" />
        <el-table-column prop="assigneeName" label="执行人" width="" />
        <el-table-column label="下发时间" width="">
          <template #default="{ row }">{{ fmt(row.assignedAt) }}</template>
        </el-table-column>
        <el-table-column label="计划时间" min-width="">
          <template #default="{ row }">{{ fmt(row.planStartTime) }} ~ {{ fmt(row.planEndTime) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="" align="center">
          <template #default="{ row }">
            <span class="inspection-tasks-status" :class="statusClass(row.status)">
              <i class="inspection-tasks-status__dot"></i>{{ row.status || '—' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right" align="center" class-name="inspection-tasks-table__tool-col">
          <template #default="{ row }">
            <div class="inspection-tasks-table__tool-cell">
              <el-button
                v-if="row.status === '待执行'"
                text
                class="inspection-tasks-table__tool-btn inspection-tasks-table__tool-btn--warning"
                @click="openCancel(row)"
              >
                撤销
              </el-button>
              <el-button
                v-if="row.status === '已完成'"
                text
                class="inspection-tasks-table__tool-btn"
                @click="openDetail(row)"
              >
                查看详情
              </el-button>
            </div>
          </template>
        </el-table-column>
        </el-table>
      </div>
      <div class="inspection-tasks__pager">
        <el-pagination
          v-model:current-page="listQuery.pageIndex"
          v-model:page-size="listQuery.pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next"
          :page-sizes="[10, 15, 30, 50]"
          @current-change="loadTasks"
          @size-change="onSizeChange"
        />
      </div>
    </section>

    <Dialog
      v-model="dispatchDlg"
      title="下发新任务"
      :width="dispatchDialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetDispatchForm"
    >
      <el-form class="inspection-tasks-dispatch-form" :model="taskForm" :label-width="dispatchFormLabelWidth">
        <el-form-item label="选择路线" required>
          <el-select
            v-model="taskForm.routeId"
            filterable
            placeholder="请选择巡检路线"
            class="inspection-tasks-dispatch-form__control"
            popper-class="inspection-tasks-select-popper"
          >
            <el-option v-for="r in routeOptions" :key="r.id" :label="r.routeName" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="指派给" required>
          <el-select
            v-model="taskForm.assigneeId"
            filterable
            placeholder="请选择执行人"
            class="inspection-tasks-dispatch-form__control"
            popper-class="inspection-tasks-select-popper"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划开始">
          <el-date-picker
            v-model="taskForm.planStartTime"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm:ss"
            placeholder="可选"
            class="inspection-tasks-dispatch-form__control"
          />
        </el-form-item>
        <el-form-item label="计划结束">
          <el-date-picker
            v-model="taskForm.planEndTime"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm:ss"
            placeholder="可选"
            class="inspection-tasks-dispatch-form__control"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dispatchDlg = false">取消</el-button>
        <el-button type="primary" @click="submitTask">下发任务</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="cancelDlg"
      title="撤销任务"
      :width="cancelDialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-input
        v-model="cancelReason"
        type="textarea"
        :rows="3"
        placeholder="请填写撤销原因"
        class="inspection-tasks-cancel-input"
      />
      <template #footer>
        <el-button @click="cancelDlg = false">取消</el-button>
        <el-button type="warning" @click="confirmCancel">确定撤销</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="detailDlg"
      title="任务巡检明细"
      :width="detailDialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <div v-if="detailTask" class="inspection-tasks-detail-head">
        <span>路线：{{ detailTask.routeName }}</span>
        <span>执行人：{{ detailTask.assigneeName }}</span>
        <span
          >状态：<span class="inspection-tasks-status" :class="statusClass(detailTask.status)">
            <i class="inspection-tasks-status__dot"></i>{{ detailTask.status || '—' }}
          </span></span
        >
      </div>
      <div class="inspection-tasks-detail-table">
        <el-table :data="detailRecords" :height="detailTableHeight" class="inspection-tasks-table" show-overflow-tooltip>
          <el-table-column prop="deviceName" label="设备" width="120" />
          <el-table-column prop="checkItem" label="检查部位" width="120" />
          <el-table-column prop="checkMethod" label="方法" width="100" />
          <el-table-column prop="standardValue" label="标准值" width="100" />
          <el-table-column prop="checkValue" label="检查值" width="100" />
          <el-table-column label="正常" width="72" align="center">
            <template #default="{ row }">
              <span
                v-if="row.isNormal === true"
                class="inspection-tasks-status inspection-tasks-status--success"
              >
                <i class="inspection-tasks-status__dot"></i>是
              </span>
              <span
                v-else-if="row.isNormal === false"
                class="inspection-tasks-status inspection-tasks-status--danger"
              >
                <i class="inspection-tasks-status__dot"></i>否
              </span>
              <span v-else>—</span>
            </template>
          </el-table-column>
          <el-table-column prop="defectDesc" label="异常描述" min-width="120" />
          <el-table-column label="检查时间" width="160">
            <template #default="{ row }">{{ fmt(row.checkTime) }}</template>
          </el-table-column>
          <el-table-column prop="checker" label="检查人" width="90" />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="detailDlg = false">关闭</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import moment from 'moment'
import { ElMessage } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { GetUserList } from '@/api/equipment'
import {
  GetInspectionRoutes,
  CreateInspectionTask,
  GetInspectionTasks,
  CancelInspectionTask,
  GetInspectionTaskDetail
} from '@/api/inspection'

const cancelDialogWidth = 'calc(480 * 100vw / var(--design-w))'
const detailDialogWidth = 'calc(900 * 100vw / var(--design-w))'
const dispatchDialogWidth = 'calc(520 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const dispatchFormLabelWidth = 'calc(100 * 100vw / var(--design-w))'
const detailTableHeight = 420

const tableWrapRef = ref()
const tableRef = ref()
const tableBodyHeight = ref(400)

const routeOptions = ref([])
const userOptions = ref([])
const taskRows = ref([])
const loading = ref(false)
const total = ref(0)

const taskForm = reactive({
  routeId: undefined,
  assigneeId: undefined,
  planStartTime: '',
  planEndTime: ''
})

const listQuery = reactive({
  pageIndex: 1,
  pageSize: 15,
  status: ''
})

const dispatchDlg = ref(false)
const cancelDlg = ref(false)
const cancelReason = ref('')
const cancelRow = ref(null)

const detailDlg = ref(false)
const detailTask = ref(null)
const detailRecords = ref([])

const STATUS_CLASS_MAP = {
  待执行: 'inspection-tasks-status--warning',
  执行中: 'inspection-tasks-status--primary',
  已完成: 'inspection-tasks-status--success',
  已撤销: 'inspection-tasks-status--info'
}

function statusClass(status) {
  return STATUS_CLASS_MAP[status] || 'inspection-tasks-status--info'
}

function fmt(v) {
  if (!v) return '-'
  return moment(v).format('YYYY-MM-DD HH:mm')
}

function resetDispatchForm() {
  Object.assign(taskForm, {
    routeId: undefined,
    assigneeId: undefined,
    planStartTime: '',
    planEndTime: ''
  })
}

function openDispatch() {
  resetDispatchForm()
  dispatchDlg.value = true
}

function loadRoutes() {
  GetInspectionRoutes().then((res) => {
    if (res.code !== 200) return
    routeOptions.value = (Array.isArray(res.data) ? res.data : []).filter((r) => r.isEnabled)
  })
}

/** 后端 GetUserList 常把列表序列化成 JSON 字符串放在 data 里 */
function parseUserSelectList(data) {
  if (data == null || data === '') return []
  if (Array.isArray(data)) return data
  if (typeof data === 'string') {
    try {
      const arr = JSON.parse(data)
      return Array.isArray(arr) ? arr : []
    } catch {
      return []
    }
  }
  return []
}

function loadUsers() {
  GetUserList().then((res) => {
    if (res.code !== 200) return
    userOptions.value = parseUserSelectList(res.data).filter((u) => u.value != null && u.value !== '')
  })
}

let tableResizeObserver = null

function updateTableBodyHeight() {
  const root = tableWrapRef.value
  if (!root?.clientHeight) return
  tableBodyHeight.value = Math.max(120, root.clientHeight)
  nextTick(() => tableRef.value?.doLayout?.())
}

function loadTasks() {
  loading.value = true
  const params = {
    pageIndex: listQuery.pageIndex,
    pageSize: listQuery.pageSize,
    status: listQuery.status || undefined
  }
  GetInspectionTasks(params)
    .then((res) => {
      if (res.code !== 200) {
        taskRows.value = []
        total.value = 0
        return
      }
      const payload = res.data
      const data = payload?.data ?? payload?.Data
      const tot = payload?.total ?? payload?.Total
      taskRows.value = Array.isArray(data) ? data : []
      total.value = typeof tot === 'number' ? tot : 0
    })
    .finally(() => {
      loading.value = false
      nextTick(() => updateTableBodyHeight())
    })
}

function onStatusChange() {
  listQuery.pageIndex = 1
  loadTasks()
}

function onSizeChange() {
  listQuery.pageIndex = 1
  loadTasks()
}

function submitTask() {
  if (!taskForm.routeId || !taskForm.assigneeId) {
    ElMessage.warning('请选择路线与执行人')
    return
  }
  CreateInspectionTask({
    routeId: taskForm.routeId,
    assigneeId: taskForm.assigneeId,
    planStartTime: taskForm.planStartTime || null,
    planEndTime: taskForm.planEndTime || null
  }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('下发成功')
      dispatchDlg.value = false
      loadTasks()
    } else ElMessage.error(res.msg || '失败')
  })
}

function openCancel(row) {
  cancelRow.value = row
  cancelReason.value = ''
  cancelDlg.value = true
}

function confirmCancel() {
  if (!cancelReason.value?.trim()) {
    ElMessage.warning('请填写撤销原因')
    return
  }
  CancelInspectionTask(cancelRow.value.id, { reason: cancelReason.value }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('已撤销')
      cancelDlg.value = false
      loadTasks()
    } else ElMessage.error(res.msg || '失败')
  })
}

function openDetail(row) {
  GetInspectionTaskDetail(row.id).then((res) => {
    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载失败')
      return
    }
    const d = res.data
    detailTask.value = d?.task ?? d?.Task ?? null
    detailRecords.value = d?.records ?? d?.Records ?? []
    detailDlg.value = true
  })
}

onMounted(() => {
  loadRoutes()
  loadUsers()
  loadTasks()
  nextTick(() => {
    updateTableBodyHeight()
    if (tableWrapRef.value && typeof ResizeObserver !== 'undefined') {
      tableResizeObserver = new ResizeObserver(() => updateTableBodyHeight())
      tableResizeObserver.observe(tableWrapRef.value)
    }
  })
})

onBeforeUnmount(() => {
  tableResizeObserver?.disconnect()
  tableResizeObserver = null
})
</script>

<style lang="less">
.inspection-tasks-select-popper {
  .el-select-dropdown__item {
    box-sizing: border-box;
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

.inspection-tasks {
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

.inspection-tasks__panel {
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

.inspection-tasks__panel-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid #ebeef5;
}

.inspection-tasks__panel-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));
  flex: 1;
  min-width: 0;
}

.inspection-tasks__panel-title {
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

.inspection-tasks__panel-filter {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.inspection-tasks__panel-filter-label {
  flex-shrink: 0;
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  line-height: 1.4;
  color: #333333;
}

.inspection-tasks__panel-filter-select {
  width: calc(140 * 100vw / var(--design-w));
  max-width: min(100%, calc(200 * 100vw / var(--design-w)));

  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: max(13px, var(--app-filter-control-font-size));
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}

.inspection-tasks-action-btn {
  flex-shrink: 0;
  .app-control-btn();
}

.inspection-tasks-dispatch-form {
  :deep(.el-form-item__label) {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    color: #333333;
  }

  &__control {
    width: 100%;
  }
}

.inspection-tasks__table-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  .app-list-table();
}

.inspection-tasks-table {
  width: 100%;

  :deep(.el-table__body .el-table__cell > .cell.el-tooltip) {
    width: 100% !important;
    max-width: 100%;
    box-sizing: border-box;
  }
}

.inspection-tasks-table__tool-col .cell {
  white-space: nowrap;
}

.inspection-tasks-table__tool-cell {
  .el-table-tool-cell(calc(6 * 100vw / var(--design-w)));
}

.inspection-tasks-table__tool-btn.el-button.is-text {
  .el-table-tool-button(calc(13 * 100vw / var(--design-w)); 0; calc(4 * 100vw / var(--design-w)));
}

.inspection-tasks-table__tool-btn--warning.el-button.is-text {
  .el-button-text-state(var(--el-color-warning));
}

.inspection-tasks-status {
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

  &--primary {
    color: var(--el-color-primary);
  }

  &--warning {
    color: var(--el-color-warning);
  }

  &--danger {
    color: var(--el-color-danger);
  }

  &--info {
    color: var(--el-color-info);
  }
}

.inspection-tasks__pager {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-top: 1px solid #ebeef5;
}

.inspection-tasks-detail-head {
  display: flex;
  flex-wrap: wrap;
  gap: calc(8 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  line-height: 1.6;
  color: var(--el-text-color-regular);
}

.inspection-tasks-detail-table {
  min-height: calc(280 * 100vh / var(--design-h));
  .app-list-table();
}

.inspection-tasks-cancel-input {
  width: 100%;
}
</style>
