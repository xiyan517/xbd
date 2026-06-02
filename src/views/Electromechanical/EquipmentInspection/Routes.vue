<template>
  <div class="inspection-routes">
    <section class="inspection-routes__panel">
        <div class="inspection-routes__panel-head">
          <h3 class="inspection-routes__panel-title">巡检路线</h3>
          <el-button type="primary" class="inspection-routes-action-btn" @click="openRouteEdit(null)">新增</el-button>
        </div>
        <div ref="routesTableWrapRef" class="inspection-routes__table-wrap">
          <el-table
            ref="routesTableRef"
            :data="routes"
            :height="routesTableHeight"
            class="inspection-routes-table"
            show-overflow-tooltip
          >
            <el-table-column prop="routeName" label="路线名称" min-width="140" />
            <el-table-column prop="description" label="描述" min-width="180" />
            <el-table-column label="状态" width="88" align="center">
              <template #default="{ row }">
                <span
                  class="inspection-routes-status"
                  :class="row.isEnabled ? 'inspection-routes-status--success' : 'inspection-routes-status--info'"
                >
                  <i class="inspection-routes-status__dot"></i>{{ row.isEnabled ? '启用' : '停用' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" fixed="right" align="center" class-name="inspection-routes-table__tool-col">
              <template #default="{ row }">
                <div class="inspection-routes-table__tool-cell">
                  <el-button text class="inspection-routes-table__tool-btn" @click="openRouteDevices(row)">配置</el-button>
                  <el-button text class="inspection-routes-table__tool-btn" @click="openRouteEdit(row)">编辑</el-button>
                  <el-button
                    text
                    class="inspection-routes-table__tool-btn inspection-routes-table__tool-btn--danger"
                    @click="onRouteDel(row)"
                  >
                    删除
                  </el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </section>

    <Dialog
      v-model="devicesDlg"
      :title="devicesDlgTitle"
      :width="devicesDialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @opened="onDevicesDlgOpened"
    >
      <div class="inspection-routes-devices-dialog">
        <div class="inspection-routes-devices-dialog__toolbar">
          <span class="inspection-routes-devices-dialog__hint">调整设备巡检顺序，支持上移/下移</span>
          <el-button type="primary" class="inspection-routes-action-btn" @click="openAddDevice">添加设备</el-button>
        </div>
        <div ref="devicesTableWrapRef" class="inspection-routes__table-wrap inspection-routes__table-wrap--dialog">
          <el-table
            ref="devicesTableRef"
            v-loading="devLoading"
            :data="routeDevices"
            :height="devicesTableHeight"
            class="inspection-routes-table"
            show-overflow-tooltip
          >
            <el-table-column type="index" label="顺序" width="120" :index="(i) => i + 1" />
            <el-table-column prop="deviceName" label="设备名称" min-width="160" />
            <el-table-column label="操作" width="200" fixed="right" align="center" class-name="inspection-routes-table__tool-col">
              <template #default="{ row, $index }">
                <div class="inspection-routes-table__tool-cell">
                  <el-button text :disabled="$index === 0" class="inspection-routes-table__tool-btn" @click="moveDevice($index, -1)">
                    上移
                  </el-button>
                  <el-button
                    text
                    :disabled="$index === routeDevices.length - 1"
                    class="inspection-routes-table__tool-btn"
                    @click="moveDevice($index, 1)"
                  >
                    下移
                  </el-button>
                  <el-button
                    text
                    class="inspection-routes-table__tool-btn inspection-routes-table__tool-btn--danger"
                    @click="removeDevice(row)"
                  >
                    移除
                  </el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="devicesDlg = false">关闭</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="routeDlg"
      :title="routeDlgTitle"
      :width="routeDialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form class="inspection-routes-form" :model="routeForm" :label-width="formLabelWidth">
        <el-form-item label="路线名称" required>
          <el-input v-model="routeForm.routeName" placeholder="请输入路线名称" />
        </el-form-item>
        <el-form-item label="描述" class="inspection-routes-form__item--top">
          <el-input v-model="routeForm.description" type="textarea" :rows="2" placeholder="可选填路线说明" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="routeForm.isEnabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="routeDlg = false">取消</el-button>
        <el-button type="primary" @click="saveRoute">保存</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="addDevDlg"
      title="添加设备到路线"
      :width="addDeviceDialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-select
        v-model="addDeviceId"
        filterable
        placeholder="选择设备"
        class="inspection-routes-form__select"
        popper-class="inspection-routes-select-popper"
      >
        <el-option v-for="e in equipmentOptions" :key="e.value" :label="e.label" :value="e.value" />
      </el-select>
      <template #footer>
        <el-button @click="addDevDlg = false">取消</el-button>
        <el-button type="primary" @click="confirmAddDevice">确定</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { GetEquipmentList } from '@/api/equipment'
import {
  GetInspectionRoutes,
  SaveInspectionRoute,
  DeleteInspectionRoute,
  GetRouteDevices,
  SetRouteDeviceOrder,
  AddRouteDevice,
  RemoveRouteDevice
} from '@/api/inspection'

const routeDialogWidth = 'calc(520 * 100vw / var(--design-w))'
const devicesDialogWidth = 'calc(640 * 100vw / var(--design-w))'
const addDeviceDialogWidth = 'calc(480 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'

const routesTableWrapRef = ref()
const devicesTableWrapRef = ref()
const routesTableRef = ref()
const devicesTableRef = ref()
const routesTableHeight = ref(400)
const devicesTableHeight = ref(320)

const routes = ref([])
const selectedRouteId = ref(null)
const selectedRouteName = ref('')
const routeDevices = ref([])
const devLoading = ref(false)
const equipmentOptions = ref([])

const routeDlg = ref(false)
const devicesDlg = ref(false)
const routeDlgTitle = ref('新增路线')
const routeForm = reactive({ id: 0, routeName: '', description: '', isEnabled: true })

const addDevDlg = ref(false)
const addDeviceId = ref(undefined)

const devicesDlgTitle = computed(() =>
  selectedRouteName.value ? `路线设备顺序 - ${selectedRouteName.value}` : '路线设备顺序'
)

let tableResizeObserver = null

function updateRoutesTableHeight() {
  const root = routesTableWrapRef.value
  if (!root?.clientHeight) return
  routesTableHeight.value = Math.max(120, root.clientHeight)
  nextTick(() => routesTableRef.value?.doLayout?.())
}

function updateDevicesTableHeight() {
  const root = devicesTableWrapRef.value
  if (!root?.clientHeight) return
  devicesTableHeight.value = Math.max(160, root.clientHeight)
  nextTick(() => devicesTableRef.value?.doLayout?.())
}

function onDevicesDlgOpened() {
  nextTick(() => updateDevicesTableHeight())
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
  const rows = obj?.Data ?? obj?.data
  return Array.isArray(rows) ? rows : []
}

function loadRoutes() {
  GetInspectionRoutes().then((res) => {
    if (res.code !== 200) return
    routes.value = Array.isArray(res.data) ? res.data : []
    nextTick(() => updateRoutesTableHeight())
  })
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

function loadRouteDevices() {
  if (!selectedRouteId.value) {
    routeDevices.value = []
    return
  }
  devLoading.value = true
  GetRouteDevices(selectedRouteId.value)
    .then((res) => {
      if (res.code !== 200) {
        routeDevices.value = []
        return
      }
      routeDevices.value = Array.isArray(res.data) ? res.data : []
    })
    .finally(() => {
      devLoading.value = false
      nextTick(() => updateDevicesTableHeight())
    })
}

function openRouteDevices(row) {
  if (!row?.id) return
  selectedRouteId.value = row.id
  selectedRouteName.value = row.routeName ?? ''
  devicesDlg.value = true
  loadRouteDevices()
}

function openRouteEdit(row) {
  routeDlgTitle.value = row ? '编辑路线' : '新增路线'
  Object.assign(routeForm, {
    id: row?.id ?? 0,
    routeName: row?.routeName ?? '',
    description: row?.description ?? '',
    isEnabled: row?.isEnabled !== false
  })
  routeDlg.value = true
}

function saveRoute() {
  if (!routeForm.routeName?.trim()) {
    ElMessage.warning('请填写路线名称')
    return
  }
  SaveInspectionRoute({ ...routeForm }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('保存成功')
      routeDlg.value = false
      loadRoutes()
    } else ElMessage.error(res.msg || '失败')
  })
}

function onRouteDel(row) {
  ElMessageBox.confirm('删除路线将移除其下设备关联，确定？', '提示', { type: 'warning' })
    .then(() => DeleteInspectionRoute(row.id))
    .then((res) => {
      if (res.code === 200) {
        ElMessage.success('已删除')
        if (selectedRouteId.value === row.id) {
          selectedRouteId.value = null
          selectedRouteName.value = ''
          routeDevices.value = []
          devicesDlg.value = false
        }
        loadRoutes()
      } else ElMessage.error(res.msg || '失败')
    })
    .catch(() => {})
}

function openAddDevice() {
  addDeviceId.value = undefined
  addDevDlg.value = true
}

function confirmAddDevice() {
  if (!addDeviceId.value) {
    ElMessage.warning('请选择设备')
    return
  }
  AddRouteDevice(selectedRouteId.value, { deviceId: addDeviceId.value }).then((res) => {
    if (res.code === 200) {
      ElMessage.success('已添加')
      addDevDlg.value = false
      loadRouteDevices()
    } else ElMessage.error(res.msg || '失败')
  })
}

function removeDevice(row) {
  RemoveRouteDevice(row.id).then((res) => {
    if (res.code === 200) {
      ElMessage.success('已移除')
      loadRouteDevices()
    } else ElMessage.error(res.msg || '失败')
  })
}

async function pushOrderToServer() {
  const items = routeDevices.value.map((x, i) => ({ id: x.id, orderNum: i + 1 }))
  const res = await SetRouteDeviceOrder({ items })
  if (res.code === 200) loadRouteDevices()
  else ElMessage.error(res.msg || '保存顺序失败')
}

function moveDevice(index, delta) {
  const arr = routeDevices.value
  const j = index + delta
  if (j < 0 || j >= arr.length) return
  const next = [...arr]
  const t = next[index]
  next[index] = next[j]
  next[j] = t
  routeDevices.value = next
  pushOrderToServer()
}

onMounted(() => {
  loadRoutes()
  loadEquipment()
  nextTick(() => {
    updateRoutesTableHeight()
    if (typeof ResizeObserver !== 'undefined' && routesTableWrapRef.value) {
      tableResizeObserver = new ResizeObserver(() => updateRoutesTableHeight())
      tableResizeObserver.observe(routesTableWrapRef.value)
    }
  })
})

onUnmounted(() => {
  tableResizeObserver?.disconnect()
  tableResizeObserver = null
})

defineExpose({ reload: loadRoutes })
</script>

<style lang="less">
.inspection-routes-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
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

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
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

.inspection-routes {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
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

.inspection-routes__panel {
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

.inspection-routes-devices-dialog {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  min-height: calc(320 * 100vh / var(--design-h));
}

.inspection-routes-devices-dialog__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(10 * 100vw / var(--design-w));
}

.inspection-routes-devices-dialog__hint {
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.inspection-routes__table-wrap--dialog {
  flex: 1;
  min-height: calc(280 * 100vh / var(--design-h));
  padding: 0;
}

.inspection-routes__panel-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(10 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid #ebeef5;
}

.inspection-routes__panel-title {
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

.inspection-routes-action-btn {
  flex-shrink: 0;
  .app-control-btn();
}

.inspection-routes__table-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  .app-list-table();

  :deep(.el-table__body tr.current-row > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }
}


.inspection-routes-table {
  width: 100%;
}

.inspection-routes-table__tool-col .cell {
  white-space: nowrap;
}

.inspection-routes-table__tool-cell {
  .el-table-tool-cell(calc(6 * 100vw / var(--design-w)));
}

.inspection-routes-table__tool-btn.el-button.is-text {
  .el-table-tool-button(calc(13 * 100vw / var(--design-w)); 0; calc(4 * 100vw / var(--design-w)));
}

.inspection-routes-table__tool-btn--danger.el-button.is-text {
  .el-button-text-state(var(--el-color-danger));
}

.inspection-routes-status {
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

  &--info {
    color: var(--el-color-info);
  }
}

.inspection-routes-form {
  :deep(.inspection-routes-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  &__select {
    width: 100%;
  }
}
</style>
