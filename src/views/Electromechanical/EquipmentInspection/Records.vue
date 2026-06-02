<template>
  <div class="inspection-records">
    <section class="inspection-records__panel">
      <div class="inspection-records__panel-head">
        <h3 class="inspection-records__panel-title">记录查询</h3>
      </div>

      <div class="inspection-records__panel-filter">
        <div class="inspection-records__filter-item">
          <span class="inspection-records__filter-label">设备</span>
          <el-select
            v-model="filters.deviceId"
            clearable
            filterable
            placeholder="全部"
            class="inspection-records__filter-select inspection-records__filter-select--device"
            popper-class="inspection-records-select-popper"
          >
            <el-option v-for="e in equipmentOptions" :key="e.value" :label="e.label" :value="e.value" />
          </el-select>
        </div>
        <div class="inspection-records__filter-item">
          <span class="inspection-records__filter-label">下发时间</span>
          <el-date-picker
            v-model="filters.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始"
            end-placeholder="结束"
            class="inspection-records__filter-daterange"
          />
        </div>
        <div class="inspection-records__filter-item">
          <span class="inspection-records__filter-label">任务状态</span>
          <el-select
            v-model="filters.taskStatus"
            clearable
            placeholder="全部"
            class="inspection-records__filter-select inspection-records__filter-select--status"
            popper-class="inspection-records-select-popper"
          >
            <el-option label="待执行" value="待执行" />
            <el-option label="执行中" value="执行中" />
            <el-option label="已完成" value="已完成" />
            <el-option label="已撤销" value="已撤销" />
          </el-select>
        </div>
        <div class="inspection-records__filter-item">
          <span class="inspection-records__filter-label">执行人</span>
          <el-select
            v-model="filters.assigneeId"
            clearable
            filterable
            placeholder="全部"
            class="inspection-records__filter-select inspection-records__filter-select--user"
            popper-class="inspection-records-select-popper"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.value" />
          </el-select>
        </div>
        <div class="inspection-records__filter-actions">
          <el-button type="primary" class="inspection-records-action-btn" @click="query">查询</el-button>
          <el-button class="inspection-records-action-btn" @click="reset">重置</el-button>
          <el-button type="success" class="inspection-records-action-btn" @click="exportCsv">导出Excel</el-button>
        </div>
      </div>

      <div v-loading="loading" class="inspection-records__body">
        <el-empty v-if="!grouped.length && !loading" class="inspection-records__empty" description="暂无数据" />
        <div v-for="[name, list] in grouped" :key="name" class="inspection-records__group">
          <div class="inspection-records__group-head">设备：{{ name }}</div>
          <div class="inspection-records__table-wrap">
            <el-table :data="list" class="inspection-records-table" show-overflow-tooltip>
              <el-table-column label="检查时间" width="160">
                <template #default="{ row }">{{ fmt(row.checkTime) }}</template>
              </el-table-column>
              <el-table-column prop="checkItem" label="检查部位" width="120" />
              <el-table-column prop="checkMethod" label="检查方法" width="110" />
              <el-table-column prop="standardValue" label="标准值" width="100" />
              <el-table-column prop="unit" label="单位" width="72" />
              <el-table-column prop="checkValue" label="检查值" width="100" />
              <el-table-column label="是否正常" width="96" align="center">
                <template #default="{ row }">
                  <span
                    v-if="row.isNormal === true"
                    class="inspection-records-status inspection-records-status--success"
                  >
                    <i class="inspection-records-status__dot"></i>正常
                  </span>
                  <span
                    v-else-if="row.isNormal === false"
                    class="inspection-records-status inspection-records-status--danger"
                  >
                    <i class="inspection-records-status__dot"></i>异常
                  </span>
                  <span v-else>—</span>
                </template>
              </el-table-column>
              <el-table-column prop="defectDesc" label="异常描述" min-width="140" />
              <el-table-column prop="checker" label="检查人" width="90" />
              <el-table-column prop="assigneeName" label="任务执行人" width="100" />
            </el-table>
          </div>
        </div>
      </div>

      <div class="inspection-records__panel-foot">
        <el-pagination
          v-model:current-page="pageIndex"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next"
          :page-sizes="[10, 15, 30, 50]"
          @current-change="query"
          @size-change="onSizeChange"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import moment from 'moment'
import { ElMessage } from 'element-plus'
import { GetEquipmentList, GetUserList } from '@/api/equipment'
import { QueryInspectionRecords, ExportInspectionRecords } from '@/api/inspection'

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const pageIndex = ref(1)
const pageSize = ref(15)

const equipmentOptions = ref([])
const userOptions = ref([])

const filters = reactive({
  deviceId: undefined,
  dateRange: [],
  taskStatus: '',
  assigneeId: undefined
})

const grouped = computed(() => {
  const m = new Map()
  for (const r of rows.value) {
    const name = r.deviceName || '未知设备'
    if (!m.has(name)) m.set(name, [])
    m.get(name).push(r)
  }
  return [...m.entries()]
})

function fmt(v) {
  if (!v) return '-'
  return moment(v).format('YYYY-MM-DD HH:mm:ss')
}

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
  })
}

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

function buildParams() {
  const dr = filters.dateRange
  return {
    pageIndex: pageIndex.value,
    pageSize: pageSize.value,
    deviceId: filters.deviceId || undefined,
    taskStatus: filters.taskStatus || undefined,
    assigneeId: filters.assigneeId || undefined,
    dateFrom: dr?.[0] ? `${dr[0]}T00:00:00` : undefined,
    dateTo: dr?.[1] ? `${dr[1]}T23:59:59` : undefined
  }
}

function query() {
  loading.value = true
  QueryInspectionRecords(buildParams())
    .then((res) => {
      if (res.code !== 200) {
        rows.value = []
        total.value = 0
        return
      }
      const payload = res.data
      const data = payload?.data ?? payload?.Data
      const tot = payload?.total ?? payload?.Total
      rows.value = Array.isArray(data) ? data : []
      total.value = typeof tot === 'number' ? tot : 0
    })
    .finally(() => {
      loading.value = false
    })
}

function reset() {
  filters.deviceId = undefined
  filters.dateRange = []
  filters.taskStatus = ''
  filters.assigneeId = undefined
  pageIndex.value = 1
  query()
}

function onSizeChange() {
  pageIndex.value = 1
  query()
}

function exportCsv() {
  ExportInspectionRecords(buildParams()).then((res) => {
    if (res.code !== 200) {
      ElMessage.error(res.msg || '导出失败')
      return
    }
    const csv = typeof res.data === 'string' ? res.data : String(res.data ?? '')
    if (!csv) {
      ElMessage.warning('无数据可导出')
      return
    }
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `巡检记录_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  })
}

onMounted(() => {
  loadEquipment()
  loadUsers()
  query()
})
</script>

<style lang="less">
.inspection-records-select-popper {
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

.inspection-records {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(5 * 100vh / var(--design-h));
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

.inspection-records__panel {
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

.inspection-records__panel-head {
  flex-shrink: 0;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid #ebeef5;
}

.inspection-records__panel-title {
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

.inspection-records__panel-filter {
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid #ebeef5;
}

.inspection-records__filter-item {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
}

.inspection-records__filter-label {
  flex-shrink: 0;
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  line-height: 1.4;
  color: #333333;
}

.inspection-records__filter-select {
  &--device {
    width: calc(220 * 100vw / var(--design-w));
    max-width: 100%;
  }

  &--status {
    width: calc(130 * 100vw / var(--design-w));
    max-width: 100%;
  }

  &--user {
    width: calc(140 * 100vw / var(--design-w));
    max-width: 100%;
  }

  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: max(13px, var(--app-filter-control-font-size));
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}

.inspection-records__filter-daterange {
  width: calc(260 * 100vw / var(--design-w));
  max-width: 100%;
  height: max(var(--app-control-input-min-height-px), var(--app-control-input-height)) !important;
  box-sizing: border-box;
  vertical-align: middle;

  :deep(.el-input__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: max(13px, var(--app-filter-control-font-size));
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }

  :deep(.el-range-input) {
    height: auto;
    font-size: max(13px, var(--app-filter-control-font-size));
    line-height: 1.4;
  }

  :deep(.el-range-separator) {
    font-size: max(13px, var(--app-filter-control-font-size));
    line-height: 1.4;
  }

  :deep(.el-range__icon),
  :deep(.el-range__close-icon) {
    font-size: calc(14 * 100vw / var(--design-w));
  }
 
}

.inspection-records__filter-actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;
}

.inspection-records-action-btn {
  flex-shrink: 0;
  .app-control-btn();
}

.inspection-records__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

.inspection-records__empty {
  padding: calc(24 * 100vh / var(--design-h)) 0;
}

.inspection-records__group {
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &:last-child {
    margin-bottom: 0;
  }
}

.inspection-records__group-head {
  margin-bottom: calc(8 * 100vh / var(--design-h));
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  font-weight: 500;
  line-height: 1.4;
  color: var(--app-section-title-color);
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: calc(4 * 100vw / var(--design-w));
}

.inspection-records__table-wrap {
  .app-list-table();
}

.inspection-records-table {
  width: 100%;
}

.inspection-records__panel-foot {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-top: 1px solid #ebeef5;
}

.inspection-records-status {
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

  &--danger {
    color: var(--el-color-danger);
  }
}
:deep(.el-range-editor.el-input__wrapper) {
    align-items: center;
    display: inline-flex;
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    vertical-align: middle;
  }
</style>
