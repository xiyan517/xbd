<template>
  <div class="inspection-fill">
    <section class="inspection-fill__panel">
      <div class="inspection-fill__panel-head">
        <h3 class="inspection-fill__panel-title">巡检填报</h3>
        <div class="inspection-fill__panel-head-actions">
          <div class="inspection-fill__panel-filter">
            <span class="inspection-fill__panel-filter-label">我的任务</span>
            <el-select
              v-model="selectedTaskId"
              filterable
              clearable
              :disabled="!myTasks.length"
              :placeholder="myTasks.length ? '请选择待执行或执行中的任务' : '暂无需要巡检任务'"
              class="inspection-fill__panel-filter-select"
              popper-class="inspection-fill-select-popper"
              @change="onTaskChange"
            >
              <el-option
                v-for="t in myTasks"
                :key="t.id"
                :label="`${t.routeName || ''} · ${fmtShort(t.assignedAt)} · ${t.status}`"
                :value="t.id"
              />
            </el-select>
            <el-button type="primary" class="inspection-fill-action-btn" @click="loadMyTasks">刷新</el-button>
          </div>
        </div>
      </div>

      <div v-if="taskInfo" class="inspection-fill__task-meta">
        <span>路线：{{ taskInfo.routeName }}</span>
        <span
          >状态：<span class="inspection-fill-status" :class="statusClass(taskInfo.status)">
            <i class="inspection-fill-status__dot"></i>{{ taskInfo.status }}
          </span></span
        >
        <span>计划：{{ fmtShort(taskInfo.planStartTime) }} ~ {{ fmtShort(taskInfo.planEndTime) }}</span>
      </div>

      <div v-loading="formLoading || tasksLoading" class="inspection-fill__body">
        <template v-if="tasksLoaded && !myTasks.length">
          <el-empty class="inspection-fill__empty" description="暂无需要巡检任务" />
        </template>
        <template v-else-if="!selectedTaskId">
          <el-empty class="inspection-fill__empty" description="请先选择任务" />
        </template>
        <template v-else-if="groups.length === 0 && !formLoading">
          <el-empty class="inspection-fill__empty" description="该路线下暂无设备或未配置检查标准" />
        </template>
        <template v-else>
          <p class="inspection-fill__hint">按路线顺序逐项填写检查值；可先保存进度，全部完成后点击「完成巡检」。</p>
          <el-collapse v-model="activeNames" class="inspection-fill-collapse">
            <el-collapse-item
              v-for="g in groups"
              :key="g.deviceId"
              :title="`顺序 ${g.orderNum} · ${g.deviceName || '设备'}`"
              :name="String(g.deviceId)"
            >
              <div class="inspection-fill__table-wrap">
                <el-table :data="g.rows" class="inspection-fill-table" show-overflow-tooltip>
                  <el-table-column prop="checkItem" label="检查部位" width="" />
                  <el-table-column prop="checkMethod" label="方法" width="" />
                  <el-table-column prop="standardValue" label="标准值" width="" />
                  <el-table-column prop="unit" label="单位" width="" />
                  <el-table-column label="检查值" min-width="120">
                    <template #default="{ row }">
                      <el-input
                        v-model="row.checkValue"
                        placeholder="实测值"
                        class="inspection-fill-table__input"
                        :disabled="readonly"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="是否正常" width="">
                    <template #default="{ row }">
                      <el-select
                        v-model="row.isNormal"
                        placeholder="选择"
                        clearable
                        class="inspection-fill-table__select"
                        popper-class="inspection-fill-select-popper"
                        :disabled="readonly"
                      >
                        <el-option label="正常" :value="true" />
                        <el-option label="异常" :value="false" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column label="异常描述" min-width="">
                    <template #default="{ row }">
                      <el-input
                        v-model="row.defectDesc"
                        placeholder="异常时填写"
                        class="inspection-fill-table__input"
                        :disabled="readonly"
                      />
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </el-collapse-item>
          </el-collapse>
        </template>
      </div>

      <div v-if="selectedTaskId && groups.length > 0" class="inspection-fill__panel-foot">
        <el-button
          type="primary"
          class="inspection-fill-action-btn"
          :loading="saving"
          :disabled="readonly"
          @click="saveProgress"
        >
          保存进度
        </el-button>
        <el-button
          type="success"
          class="inspection-fill-action-btn"
          :loading="saving"
          :disabled="readonly"
          @click="completeTask"
        >
          完成巡检
        </el-button>
      </div>
    </section>
  </div>
</template>

<script setup>
import moment from 'moment'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  GetMyInspectionTasks,
  GetInspectionFillForm,
  SaveInspectionTaskRecords
} from '@/api/inspection'

const myTasks = ref([])
const selectedTaskId = ref(undefined)
const taskInfo = ref(null)
const groups = ref([])
const formLoading = ref(false)
const tasksLoading = ref(false)
const tasksLoaded = ref(false)
const saving = ref(false)
const activeNames = ref([])

const readonly = computed(() => taskInfo.value?.status === '已完成' || taskInfo.value?.status === '已撤销')

const STATUS_CLASS_MAP = {
  待执行: 'inspection-fill-status--warning',
  执行中: 'inspection-fill-status--primary',
  已完成: 'inspection-fill-status--success',
  已撤销: 'inspection-fill-status--info'
}

function statusClass(status) {
  return STATUS_CLASS_MAP[status] || 'inspection-fill-status--info'
}

function fmtShort(v) {
  if (!v) return '-'
  return moment(v).format('MM-DD HH:mm')
}

function parseTaskList(resData) {
  const payload = resData
  const data = payload?.data ?? payload?.Data
  return Array.isArray(data) ? data : []
}

function loadMyTasks() {
  tasksLoading.value = true
  GetMyInspectionTasks({ pageIndex: 1, pageSize: 200 })
    .then((res) => {
      if (res.code !== 200) {
        ElMessage.error(res.msg || '加载任务失败')
        return
      }
      const list = parseTaskList(res.data)
      myTasks.value = list.filter((t) => ['待执行', '执行中'].includes(t.status))
      if (!myTasks.value.length) {
        selectedTaskId.value = undefined
        taskInfo.value = null
        groups.value = []
        return
      }
      const exists = myTasks.value.some((t) => t.id === selectedTaskId.value)
      if (!exists) {
        selectedTaskId.value = myTasks.value[0].id
      }
      loadFillForm()
    })
    .finally(() => {
      tasksLoading.value = false
      tasksLoaded.value = true
    })
}

function loadFillForm() {
  if (!selectedTaskId.value) {
    groups.value = []
    taskInfo.value = null
    return
  }
  formLoading.value = true
  GetInspectionFillForm(selectedTaskId.value)
    .then((res) => {
      if (res.code !== 200) {
        ElMessage.error(res.msg || '无法加载填报表单')
        groups.value = []
        taskInfo.value = null
        return
      }
      const d = res.data || {}
      taskInfo.value = d.task ?? d.Task ?? null
      const rawGroups = d.groups ?? d.Groups ?? []
      groups.value = Array.isArray(rawGroups) ? rawGroups : []
      activeNames.value = groups.value.map((g) => String(g.deviceId))
    })
    .finally(() => {
      formLoading.value = false
    })
}

function onTaskChange() {
  if (!selectedTaskId.value) {
    taskInfo.value = null
    groups.value = []
    return
  }
  loadFillForm()
}

function collectItems() {
  const items = []
  for (const g of groups.value) {
    const deviceId = g.deviceId ?? g.DeviceId
    const rows = g.rows ?? g.Rows ?? []
    for (const row of rows) {
      const sid = row.standardId ?? row.StandardId
      const cv = (row.checkValue ?? row.CheckValue ?? '').toString().trim()
      const abnormal = row.defectDesc ?? row.DefectDesc ?? ''
      const normal = row.isNormal ?? row.IsNormal
      const touched =
        cv.length > 0 || abnormal.length > 0 || normal === true || normal === false
      if (touched) {
        items.push({
          deviceId,
          standardId: sid,
          checkValue: cv,
          isNormal: normal === true || normal === false ? normal : null,
          defectDesc: abnormal || null
        })
      }
    }
  }
  return items
}

function saveProgress() {
  if (!selectedTaskId.value) return
  saving.value = true
  SaveInspectionTaskRecords(selectedTaskId.value, {
    items: collectItems(),
    completeTask: false
  })
    .then((res) => {
      if (res.code === 200) {
        ElMessage.success('保存成功')
        loadMyTasks()
        loadFillForm()
      } else ElMessage.error(res.msg || '保存失败')
    })
    .finally(() => {
      saving.value = false
    })
}

function completeTask() {
  if (!selectedTaskId.value) return
  const items = collectItems()
  ElMessageBox.confirm(
    '提交后将把任务标记为「已完成」，是否确认本次巡检已全部结束？',
    '完成巡检',
    { type: 'warning' }
  )
    .then(() => {
      saving.value = true
      return SaveInspectionTaskRecords(selectedTaskId.value, {
        items,
        completeTask: true
      })
    })
    .then((res) => {
      if (res?.code === 200) {
        ElMessage.success('巡检已完成')
        selectedTaskId.value = undefined
        groups.value = []
        taskInfo.value = null
        loadMyTasks()
      } else if (res) ElMessage.error(res.msg || '提交失败')
    })
    .catch(() => {})
    .finally(() => {
      saving.value = false
    })
}

onMounted(() => loadMyTasks())
</script>

<style lang="less">
.inspection-fill-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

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

.inspection-fill {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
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

.inspection-fill__panel {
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

.inspection-fill__panel-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid #ebeef5;
}

.inspection-fill__panel-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex: 1;
  min-width: 0;
}

.inspection-fill__panel-title {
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

.inspection-fill__panel-filter {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.inspection-fill__panel-filter-label {
  flex-shrink: 0;
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  line-height: 1.4;
  color: #333333;
}

.inspection-fill__panel-filter-select {
  width: calc(360 * 100vw / var(--design-w));
  max-width: min(100%, calc(420 * 100vw / var(--design-w)));

  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: max(13px, var(--app-filter-control-font-size));
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}

.inspection-fill-action-btn {
  flex-shrink: 0;
  .app-control-btn();
}

.inspection-fill__task-meta {
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  gap: calc(8 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  line-height: 1.6;
  color: var(--el-text-color-regular);
  border-bottom: 1px solid #ebeef5;
  background: #fafbfc;
}

.inspection-fill__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

.inspection-fill__empty {
  padding: calc(24 * 100vh / var(--design-h)) 0;
}

.inspection-fill__hint {
  margin: 0 0 calc(10 * 100vh / var(--design-h));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.inspection-fill-collapse {
  border: none;

  :deep(.el-collapse-item__header) {
    box-sizing: border-box;
    min-height: calc(40 * 100vh / var(--design-h));
    padding: 0 calc(8 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 500;
    color: var(--app-section-title-color);
    background: #f5f7fa;
    border: 1px solid #ebeef5;
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  :deep(.el-collapse-item) {
    margin-bottom: calc(8 * 100vh / var(--design-h));
    border: none;
  }

  :deep(.el-collapse-item__wrap) {
    border: none;
  }

  :deep(.el-collapse-item__content) {
    padding: calc(8 * 100vh / var(--design-h)) 0 0;
  }
}

.inspection-fill__table-wrap {
  .app-list-table();
}

.inspection-fill-table {
  width: 100%;

  &__input,
  &__select {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: max(13px, var(--app-filter-control-font-size));
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}

.inspection-fill__panel-foot {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-top: 1px solid #ebeef5;
}

.inspection-fill-status {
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

  &--info {
    color: var(--el-color-info);
  }
}
</style>
