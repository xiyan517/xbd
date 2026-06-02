<template>
  <div class="ea-page">
    <header class="ea-page__head">
      <h1 class="ea-page__title">{{ pageTitle }}</h1>
      <el-button
        class="ea-page__camera-btn"
        type="primary"
        :title="monitorSlots.some(Boolean) ? '更换监控' : '选择监控'"
        @click="openCameraDialog"
      >
        <el-icon class="ea-page__camera-btn-icon"><VideoCamera /></el-icon>
        <span>{{ monitorSlots.some(Boolean) ? '更换监控' : '选择监控' }}</span>
      </el-button>
    </header>

    <div class="ea-monitors">
      <div
        v-for="slotIndex in [0, 1]"
        :key="`monitor-${slotIndex}`"
        class="ea-monitor"
        :class="[`ea-monitor--${slotIndex}`, { 'ea-monitor--empty': !monitorSlots[slotIndex] }]"
      >
        <div v-if="slotLoading[slotIndex]" class="ea-monitor__status ea-monitor__status--load">
          <div class="ea-monitor__load-ring"></div>
          <span>连接中…</span>
        </div>
        <div v-else-if="slotError[slotIndex]" class="ea-monitor__status ea-monitor__status--err">
          <el-icon><WarningFilled /></el-icon>
          <span>{{ slotError[slotIndex] }}</span>
        </div>
        <video
          :ref="(el) => bindMonitorVideo(slotIndex, el)"
          class="ea-monitor__video"
          :class="{ 'ea-monitor__video--idle': !monitorSlots[slotIndex] }"
          muted
          playsinline
          autoplay
        ></video>
        <div v-if="monitorSlots[slotIndex]" class="ea-monitor__shade"></div>
        <div v-if="monitorSlots[slotIndex]" class="ea-monitor__overlay">
          <span class="ea-monitor__room">{{ electricityRoomLabel }}</span>
          <span class="ea-monitor__time">{{ clockText }}</span>
        </div>
        <div v-if="monitorSlots[slotIndex]?.cameraName" class="ea-monitor__label">
          {{ monitorSlots[slotIndex].cameraName }}
        </div>
        <div v-else class="ea-monitor__placeholder" @click="openCameraDialog">
          <el-icon><VideoCamera /></el-icon>
        </div>
      </div>
    </div>

    <el-card shadow="never" class="ea-table-card">
      <TablePage
        ref="tablepage"
        class="ea-table-card__table"
        :tableParams="tableParams"
        @button-handle="handleButtonEvent"
      />
    </el-card>

    <ElectricityApplyDetailDialog ref="applyDetailRef" />

    <Dialog
      v-model="disconnectDialogVisible"
      title="选择甩线人"
      width="520px"
      :close-on-click-modal="false"
      :destroy-on-close="true"
      :append-to-body="true"
    >
      <el-form label-width="90px">
        <el-form-item label="甩线人">
          <el-select v-model="disconnectForm.userId" placeholder="请选择甩线人">
            <el-option
              v-for="option in disconnectUserOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="disconnectDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmDisconnect">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="connectDialogVisible"
      title="选择接线人"
      width="520px"
      :close-on-click-modal="false"
      :destroy-on-close="true"
      :append-to-body="true"
    >
      <el-form label-width="90px">
        <el-form-item label="接线人">
          <el-select v-model="connectForm.userId" placeholder="请选择接线人">
            <el-option
              v-for="option in connectUserOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="connectDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmConnect">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="cameraDialogVisible"
      width="820px"
      :close-on-click-modal="false"
      :destroy-on-close="false"
      :append-to-body="true"
      class="ea-camera-dialog"
      @open="onCameraDialogOpen"
    >
      <template #header>
        <div class="ea-camera-dialog__head">
          <span class="ea-camera-dialog__head-icon">
            <el-icon><VideoCamera /></el-icon>
          </span>
          <div class="ea-camera-dialog__head-text">
            <div class="ea-camera-dialog__title">监控摄像头</div>
            <div class="ea-camera-dialog__sub">为上方双路监控各指定一个摄像头，选满后即可开始播放</div>
          </div>
        </div>
      </template>

      <div v-loading="cameraListLoading" class="ea-camera-picker">
        <div class="ea-camera-picker__layout">
          <aside class="ea-camera-picker__aside">
            <div class="ea-camera-picker__aside-title">画面分配</div>
            <div class="ea-camera-picker__slots">
              <button
                v-for="(_, idx) in pickerSlots"
                :key="idx"
                type="button"
                class="ea-camera-picker__slot"
                :class="{
                  'is-active': pickerActiveSlot === idx,
                  'is-filled': !!pickerSlots[idx],
                }"
                @click="pickerActiveSlot = idx"
              >
                <div class="ea-camera-picker__slot-top">
                  <span class="ea-camera-picker__slot-badge">画面 {{ idx + 1 }}</span>
                  <span
                    v-if="pickerSlots[idx]"
                    class="ea-camera-picker__slot-clear"
                    @click.stop="clearPickerSlot(idx)"
                  >
                    清除
                  </span>
                </div>
                <div v-if="pickerSlots[idx]" class="ea-camera-picker__slot-body">
                  <span class="ea-camera-picker__slot-name">{{ pickerSlots[idx].cameraName }}</span>
                  <span class="ea-camera-picker__slot-loc">{{ pickerSlots[idx].location }}</span>
                </div>
                <div v-else class="ea-camera-picker__slot-empty">
                  <el-icon><Plus /></el-icon>
                  <span>点击右侧列表选择</span>
                </div>
              </button>
            </div>
            <div class="ea-camera-picker__hint">
              <p>1. 先点选左侧「画面 1 / 画面 2」</p>
              <p>2. 再点右侧摄像头名称完成分配</p>
            </div>
          </aside>

          <main class="ea-camera-picker__main">
            <div class="ea-camera-picker__toolbar">
              <el-input
                v-model="cameraKeyword"
                placeholder="搜索摄像头名称、位置或分组..."
                clearable
                class="ea-camera-picker__search"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
              <span class="ea-camera-picker__count">共 {{ filteredCameraList.length }} 个</span>
            </div>
            <div class="ea-camera-picker__list">
              <template v-if="cameraTreeGroups.length">
                <div v-for="group in cameraTreeGroups" :key="group.name" class="ea-camera-group">
                  <div class="ea-camera-group__title" @click="toggleCameraGroup(group.name)">
                    <el-icon class="ea-camera-group__twist" :class="{ open: expandedCameraGroups.has(group.name) }">
                      <ArrowRight />
                    </el-icon>
                    <span>{{ group.name }}</span>
                    <span class="ea-camera-group__count">{{ group.cams.length }}</span>
                  </div>
                  <ul v-show="expandedCameraGroups.has(group.name)" class="ea-camera-group__list">
                    <li
                      v-for="cam in group.cams"
                      :key="cam.id"
                      class="ea-camera-group__item"
                      :class="{
                        'is-selected': pickerSlots.some((item) => item?.id === cam.id),
                        'is-active': pickerSlots[pickerActiveSlot]?.id === cam.id,
                      }"
                      @click="pickCamera(cam)"
                    >
                      <div class="ea-camera-group__item-main">
                        <span class="ea-camera-group__name">{{ cam.cameraName }}</span>
                        <span class="ea-camera-group__loc">{{ cam.location }}</span>
                      </div>
                      <span v-if="getCameraAssignedLabel(cam.id)" class="ea-camera-group__tag">
                        {{ getCameraAssignedLabel(cam.id) }}
                      </span>
                    </li>
                  </ul>
                </div>
              </template>
              <div v-else class="ea-camera-picker__empty">
                <el-icon><VideoCamera /></el-icon>
                <span>{{ cameraKeyword.trim() ? '未找到匹配的摄像头' : '暂无摄像机' }}</span>
              </div>
            </div>
          </main>
        </div>
      </div>

      <template #footer>
        <div class="ea-camera-dialog__footer">
          <span class="ea-camera-dialog__footer-tip">{{ cameraPickerFooterTip }}</span>
          <div class="ea-camera-dialog__footer-actions">
            <el-button class="ea-camera-dialog__btn ea-camera-dialog__btn--cancel" @click="cameraDialogVisible = false">
              取消
            </el-button>
            <el-button
              class="ea-camera-dialog__btn ea-camera-dialog__btn--confirm"
              type="primary"
              :disabled="!cameraPickerReady"
              @click="confirmCameraSelection"
            >
              <el-icon><VideoCamera /></el-icon>
              开始播放
            </el-button>
          </div>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import moment from 'moment'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowRight, Plus, Search, VideoCamera, WarningFilled } from '@element-plus/icons-vue'
import { appCameraStreamGetGroupedList, appCameraStreamPlay } from '@/api/appCameraStream'
import { ElectricianApprovalOperate } from '@/api/electrician'
import { GetUserLists } from '@/api/common'
import { connectSrsWhepToVideo, srsPlayParamsFromBackendWebrtcUrl } from '@/utils/srsWhep'
import ElectricityApplyDetailDialog from '../components/ElectricityApplyDetailDialog.vue'
import {
  formatApplySignHtml,
  getListReasonText,
  getListApplyTime,
} from '../utils/electricityApply'

const route = useRoute()
const tablepage = ref()
const applyDetailRef = ref()
const disconnectDialogVisible = ref(false)
const disconnectForm = ref({ userId: undefined })
const disconnectUserOptions = ref([])
const currentDisconnectRow = ref(null)
const connectDialogVisible = ref(false)
const connectForm = ref({ userId: undefined })
const connectUserOptions = ref([])
const currentConnectRow = ref(null)
const clockText = ref('')
const electricityRoomLabel = ref('配电监控')
let clockTimer = null

const cameraDialogVisible = ref(false)
const cameraListLoading = ref(false)
const cameraKeyword = ref('')
const cameraListFlat = ref([])
const expandedCameraGroups = ref(new Set())
const pickerActiveSlot = ref(0)
const pickerSlots = ref([null, null])
const monitorSlots = ref([null, null])
const slotLoading = ref([false, false])
const slotError = ref(['', ''])
const monitorSessions = ref([null, null])
const monitorVideoEls = []

const routeEquId = computed(() => {
  const id = Number(route.query.equId ?? route.query.equBaseInfoId ?? 0)
  return id > 0 ? id : undefined
})

const routeEquipmentName = computed(() => String(route.query.equipmentName ?? route.query.name ?? '').trim())

const pageTitle = ref(routeEquipmentName.value || '电工审批')

const filteredCameraList = computed(() => {
  const keyword = cameraKeyword.value.trim().toLowerCase()
  if (!keyword) return cameraListFlat.value
  return cameraListFlat.value.filter(
    (cam) =>
      cam.cameraName.toLowerCase().includes(keyword) ||
      cam.location.toLowerCase().includes(keyword) ||
      cam.group.toLowerCase().includes(keyword),
  )
})

const cameraTreeGroups = computed(() => {
  const groupMap = new Map()
  for (const cam of filteredCameraList.value) {
    if (!groupMap.has(cam.group)) groupMap.set(cam.group, [])
    groupMap.get(cam.group).push(cam)
  }
  return Array.from(groupMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'))
    .map(([name, cams]) => ({ name, cams }))
})

const cameraPickerReady = computed(() => {
  const first = pickerSlots.value[0]
  const second = pickerSlots.value[1]
  return !!(first && second && first.id !== second.id)
})

const cameraPickerFooterTip = computed(() => {
  const selectedCount = pickerSlots.value.filter(Boolean).length
  if (selectedCount === 0) return '请先选择左侧画面槽位，再从列表中点选摄像头'
  if (selectedCount === 1) return '已选 1 个，请继续选择第 2 个摄像头'
  if (pickerSlots.value[0]?.id === pickerSlots.value[1]?.id) return '两个画面不能选择同一摄像头'
  return '已选满 2 个摄像头，可以开始播放'
})

function getCameraAssignedLabel(cameraId) {
  const idx = pickerSlots.value.findIndex((item) => item?.id === cameraId)
  return idx >= 0 ? `画面${idx + 1}` : ''
}

function clearPickerSlot(idx) {
  const next = [...pickerSlots.value]
  next[idx] = null
  pickerSlots.value = next
  pickerActiveSlot.value = idx
}

function updateClock() {
  const m = moment()
  const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][m.day()]
  clockText.value = `${m.format('YYYY年M月D日')} ${week} ${m.format('H:mm')}`
}

function bindMonitorVideo(idx, el) {
  if (el instanceof HTMLVideoElement) {
    monitorVideoEls[idx] = el
  }
}

function setSlotLoading(idx, val) {
  const next = [...slotLoading.value]
  next[idx] = val
  slotLoading.value = next
}

function setSlotError(idx, val) {
  const next = [...slotError.value]
  next[idx] = val
  slotError.value = next
}

async function waitForMonitorVideo(idx, retries = 8) {
  for (let i = 0; i < retries; i += 1) {
    const video = monitorVideoEls[idx]
    if (video instanceof HTMLVideoElement) return video
    await nextTick()
  }
  return null
}

function toggleCameraGroup(name) {
  const next = new Set(expandedCameraGroups.value)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  expandedCameraGroups.value = next
}

async function loadCameraList() {
  cameraListLoading.value = true
  try {
    const res = await appCameraStreamGetGroupedList()
    const groups = res?.data?.groups ?? res?.data?.data?.groups ?? res?.groups
    if (!groups) {
      ElMessage.error(res?.message || res?.msg || res?.data?.message || '加载摄像头列表失败')
      cameraListFlat.value = []
      return
    }
    const items = []
    for (const group of groups) {
      const groupName = (group.groupName || '').trim() || '未分组'
      for (const cam of group.cameras || []) {
        items.push({
          id: cam.id,
          cameraName: (cam.cameraName || `摄像头 ${cam.id}`).trim(),
          location: (cam.location || '—').trim(),
          group: groupName,
        })
      }
    }
    cameraListFlat.value = items
    expandedCameraGroups.value = new Set(items.map((item) => item.group))
  } catch (error) {
    cameraListFlat.value = []
    ElMessage.error(error?.message || '加载摄像头列表失败')
  } finally {
    cameraListLoading.value = false
  }
}

function openCameraDialog() {
  pickerSlots.value = [
    monitorSlots.value[0] ? { ...monitorSlots.value[0] } : null,
    monitorSlots.value[1] ? { ...monitorSlots.value[1] } : null,
  ]
  pickerActiveSlot.value = pickerSlots.value[0] ? (pickerSlots.value[1] ? 0 : 1) : 0
  cameraKeyword.value = ''
  cameraDialogVisible.value = true
}

async function onCameraDialogOpen() {
  if (!cameraListFlat.value.length) {
    await loadCameraList()
  }
}

function pickCamera(cam) {
  const next = [...pickerSlots.value]
  next[pickerActiveSlot.value] = cam
  pickerSlots.value = next
  if (pickerActiveSlot.value === 0 && !pickerSlots.value[1]) {
    pickerActiveSlot.value = 1
  }
}

function stopMonitorSlot(idx) {
  monitorSessions.value[idx]?.close()
  const nextSessions = [...monitorSessions.value]
  nextSessions[idx] = null
  monitorSessions.value = nextSessions
  const video = monitorVideoEls[idx]
  if (video) video.srcObject = null
  setSlotLoading(idx, false)
  setSlotError(idx, '')
}

async function connectMonitorStream(idx, cam) {
  setSlotLoading(idx, true)
  setSlotError(idx, '')
  const video = await waitForMonitorVideo(idx)
  if (!video) {
    setSlotLoading(idx, false)
    setSlotError(idx, '播放器未就绪')
    return
  }
  try {
    const res = await appCameraStreamPlay(cam.id)
    if (res?.code !== undefined && res?.code !== 0 && res?.code !== 200) {
      throw new Error(res?.message || res?.msg || 'Play 失败')
    }
    const webrtcUrl = res?.data?.webrtcUrl
    if (!webrtcUrl) {
      throw new Error('未返回 webrtcUrl')
    }
    const { playHttpUrl, webrtcStreamUrl } = srsPlayParamsFromBackendWebrtcUrl(webrtcUrl)
    const handle = await connectSrsWhepToVideo(playHttpUrl, webrtcStreamUrl, video)
    const nextSessions = [...monitorSessions.value]
    nextSessions[idx] = handle
    monitorSessions.value = nextSessions
    setSlotError(idx, '')
  } catch (error) {
    setSlotError(idx, error?.message || '播放失败')
    const nextSessions = [...monitorSessions.value]
    nextSessions[idx] = null
    monitorSessions.value = nextSessions
  } finally {
    setSlotLoading(idx, false)
  }
}

async function confirmCameraSelection() {
  if (!pickerSlots.value[0] || !pickerSlots.value[1]) {
    ElMessage.warning('请选择两个摄像头')
    return
  }
  if (pickerSlots.value[0].id === pickerSlots.value[1].id) {
    ElMessage.warning('请选择两个不同的摄像头')
    return
  }

  const cams = [pickerSlots.value[0], pickerSlots.value[1]]
  cameraDialogVisible.value = false
  await nextTick()

  stopMonitorSlot(0)
  stopMonitorSlot(1)
  monitorSlots.value = [...cams]
  setSlotLoading(0, true)
  setSlotLoading(1, true)
  setSlotError(0, '')
  setSlotError(1, '')
  await nextTick()
  await nextTick()

  await Promise.all([connectMonitorStream(0, cams[0]), connectMonitorStream(1, cams[1])])
}

const OUTAGE_APPROVAL_STATE = '电工停电-审批中'
const ENERGIZE_APPROVAL_STATE = '电工送电-审批中'
const OUTAGE_TAG_STATE = '停电挂牌中'
const OUTAGE_DISCONNECT_STATE = '电工停电-甩线中'
const OUTAGE_CONFIRM_DISCONNECT_STATE = '电工停电-确认甩线中'
const OUTAGE_SITE_CONFIRM_STATE = '现场确认中'
/** 送电侧：接线 → 确认接线 → 摘牌 → 确认送电 */
const ENERGIZE_CONNECT_STATE = '电工送电-接线中'
const ENERGIZE_CONFIRM_CONNECT_STATE = '电工送电-确认接线中'
const ENERGIZE_TAG_STATE = '送电摘牌中'
const ENERGIZE_CONFIRM_ENERGIZE_STATE = '电工送电-确认送电中'

const formatApplySign = formatApplySignHtml

function formatDateTime(val) {
  if (val == null || val === '') return '—'
  return moment(val).format('YYYY-MM-DD HH:mm')
}

function formatApplyTime(row) {
  return formatDateTime(getListApplyTime(row))
}

const tableParams = ref({
  url: '/api/Electrician/GetElectricianApprovalList',
  listQuery: {
    ApplyCode: '',
    Equipment: '',
    ApplySign: '',
    State: '',
    EquBaseInfoId: routeEquId.value,
  },
  rowNumber: true,
  toolbarFold: false,
  toolbarFoldThreshold: 99,
  toolbar: [
    {
      methods: 'handlePass',
      name: '通过',
      key: 1,
      type: 'success',
      visible: (row) =>
        row.State === OUTAGE_APPROVAL_STATE || row.State === ENERGIZE_APPROVAL_STATE,
    },
    {
      methods: 'handleReject',
      name: '驳回',
      key: 2,
      type: 'danger',
      visible: (row) =>
        row.State === OUTAGE_APPROVAL_STATE || row.State === ENERGIZE_APPROVAL_STATE,
    },
    {
      methods: 'handleVoid',
      name: '作废',
      key: 3,
      type: 'info',
      visible: (row) => row.State === OUTAGE_APPROVAL_STATE,
    },
    {
      methods: 'handleUntag',
      name: '摘牌',
      key: 4,
      type: 'primary',
      visible: (row) => row.State === ENERGIZE_TAG_STATE,
    },
    {
      methods: 'handleConfirmEnergize',
      name: '确认送电',
      key: 12,
      type: 'primary',
      visible: (row) => row.State === ENERGIZE_CONFIRM_ENERGIZE_STATE,
    },
    {
      methods: 'handleTag',
      name: '挂牌',
      key: 5,
      type: 'success',
      visible: (row) => row.State === OUTAGE_TAG_STATE,
    },
    {
      methods: 'handleDisconnect',
      name: '甩线',
      key: 6,
      type: 'success',
      visible: (row) =>
        row.State === OUTAGE_DISCONNECT_STATE && row.IsDisconnect,
    },
    {
      methods: 'handleConfirmDisconnect',
      name: '确认甩线',
      key: 8,
      type: 'success',
      visible: (row) =>
        row.State === OUTAGE_CONFIRM_DISCONNECT_STATE && row.IsDisconnect,
    },
    {
      methods: 'handleConnect',
      name: '接线',
      key: 10,
      type: 'success',
      visible: (row) => row.State === ENERGIZE_CONNECT_STATE,
    },
    {
      methods: 'handleConfirmConnect',
      name: '确认接线',
      key: 11,
      type: 'success',
      visible: (row) => row.State === ENERGIZE_CONFIRM_CONNECT_STATE,
    },
    {
      methods: 'handleConfirmTag',
      name: '确认挂牌',
      key: 9,
      type: 'primary',
      visible: (row) => row.State === OUTAGE_SITE_CONFIRM_STATE,
    },
    {
      methods: 'handleInfo',
      name: '详情',
      key: 7,
      type: 'primary',
      visible: () => true,
    },
  ],
  columns: [
    {
      name: '阶段',
      key: 'ApplySign',
      width: '110',
      formatter: formatApplySign,
    },
    { name: '申请编号', key: 'ApplyCode', width: '120' },
    { name: '设备编号', key: 'EquCode', width: '90' },
    { name: '设备名称', key: 'Equipment', width: '' },
    { name: '配电室', key: 'ElectricityRoom', width: '100' },
    { name: '部门', key: 'DepartmentName', width: '100' },
    { name: '班组', key: 'TeamName', width: '100' },
    {
      name: '事由',
      key: 'ApplyContent',
      width: '',
      formatter: (row) => getListReasonText(row),
    },
    {
      name: '申请时间',
      key: 'CreateDate',
      width: '150',
      formatter: formatApplyTime,
    },
    { name: '申请人', key: 'CreateName', width: '90' },
  ],
})

function reloadTable() {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}

function handleButtonEvent(row, methods) {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row)
  }
}

const normalizeUserOption = (item) => {
  if (!item) return null
  const value = item.value ?? item.id ?? item.userId ?? item.Id ?? item.UserId
  if (value == null) return null
  const label = item.label ?? item.name ?? item.userName ?? item.UserName ?? String(value)
  return { value: Number(value), label: String(label) }
}

const loadDisconnectUserOptions = async () => {
  try {
    const res = await GetUserLists(0)
    const list = Array.isArray(res?.data) ? res.data : []
    disconnectUserOptions.value = list
      .map(normalizeUserOption)
      .filter((item) => item && item.value != null)
  } catch {
    disconnectUserOptions.value = []
  }
}

const openDisconnectDialog = async (row) => {
  currentDisconnectRow.value = row
  disconnectForm.value.userId = row?.DisconnectUserId ? Number(row.DisconnectUserId) : undefined
  await loadDisconnectUserOptions()
  disconnectDialogVisible.value = true
}

const handleConfirmDisconnect = async () => {
  const userId = disconnectForm.value.userId
  if (!userId) {
    ElMessage.warning('请选择甩线人')
    return
  }
  const user = disconnectUserOptions.value.find((item) => item.value === userId)
  const userName = user?.label || '甩线人'

  ElMessageBox.confirm(`确定将【${userName}】设为甩线人并执行甩线操作？`, '甩线确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      if (
        await submitElectricianAction(currentDisconnectRow.value, 'disconnect', '', {
          DisconnectUserId: Number(userId),
        })
      ) {
        disconnectDialogVisible.value = false
        reloadTable()
      }
    })
    .catch(() => {})
}

const loadConnectUserOptions = async () => {
  try {
    const res = await GetUserLists(0)
    const list = Array.isArray(res?.data) ? res.data : []
    connectUserOptions.value = list
      .map(normalizeUserOption)
      .filter((item) => item && item.value != null)
  } catch {
    connectUserOptions.value = []
  }
}

const openConnectDialog = async (row) => {
  currentConnectRow.value = row
  connectForm.value.userId = row?.ConnectUserId ? Number(row.ConnectUserId) : undefined
  await loadConnectUserOptions()
  connectDialogVisible.value = true
}

const handleConfirmConnect = async () => {
  const userId = connectForm.value.userId
  if (!userId) {
    ElMessage.warning('请选择接线人')
    return
  }
  const user = connectUserOptions.value.find((item) => item.value === userId)
  const userName = user?.label || '接线人'

  ElMessageBox.confirm(`确定将【${userName}】设为接线人并执行接线操作？`, '接线确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      if (
        await submitElectricianAction(currentConnectRow.value, 'connect', '', {
          ConnectUserId: Number(userId),
        })
      ) {
        connectDialogVisible.value = false
        reloadTable()
      }
    })
    .catch(() => {})
}

async function submitElectricianAction(row, action, remark = '', extra = {}) {
  try {
    const payload = {
      Id: row.Id,
      Action: action,
      Remark: remark?.trim() || undefined,
      ...extra,
    }
    const res = await ElectricianApprovalOperate(payload)
    if (res.code !== 200) {
      ElMessage.error(res.msg || '操作失败')
      return false
    }
    ElMessage.success(res.msg || '操作成功')
    return true
  } catch {
    ElMessage.error('操作失败')
    return false
  }
}

const myMethods = {
  handleInfo(row) {
    applyDetailRef.value?.open(row)
  },
  handlePass(row) {
    const tip =
      row.State === ENERGIZE_APPROVAL_STATE
        ? '将进入「电工送电-接线中」'
        : '将进入「停电挂牌中」，请先完成挂牌'
    ElMessageBox.confirm(`确定通过申请【${row.ApplyCode}】？${tip}`, '审批确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'pass')) reloadTable()
      })
      .catch(() => {})
  },
  handleReject(row) {
    const rejectTitle =
      row.State === ENERGIZE_APPROVAL_STATE
        ? `驳回送电申请【${row.ApplyCode}】`
        : `驳回申请【${row.ApplyCode}】`
    const rejectHint =
      row.State === ENERGIZE_APPROVAL_STATE ? '驳回后将退回「待送电」，可重新提交送电申请' : ''
    ElMessageBox.prompt(
      rejectHint ? `请填写驳回理由。${rejectHint}` : '请填写驳回理由',
      rejectTitle,
      {
        confirmButtonText: '确定驳回',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputPlaceholder: '请输入驳回理由（必填）',
        inputValidator: (value) => {
          if (!value?.trim()) return '请填写驳回理由'
          return true
        },
      },
    )
      .then(async ({ value }) => {
        if (await submitElectricianAction(row, 'reject', value)) reloadTable()
      })
      .catch(() => {})
  },
  handleVoid(row) {
    ElMessageBox.confirm(`确定作废申请【${row.ApplyCode}】吗？`, '作废确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'void')) reloadTable()
      })
      .catch(() => {})
  },
  handleTag(row) {
    const tip = row.IsDisconnect
      ? '将进入「电工停电-甩线中」'
      : '将进入「现场确认中」'
    ElMessageBox.confirm(`确定对【${row.ApplyCode}】执行挂牌？${tip}`, '挂牌确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'tag')) reloadTable()
      })
      .catch(() => {})
  },
  handleDisconnect(row) {
    openDisconnectDialog(row)
  },
  handleConfirmDisconnect(row) {
    const tip = '将进入「现场确认中」'
    ElMessageBox.confirm(`确定对【${row.ApplyCode}】执行确认甩线？${tip}`, '确认甩线', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'disconnect')) reloadTable()
      })
      .catch(() => {})
  },
  handleConnect(row) {
    openConnectDialog(row)
  },
  handleConfirmConnect(row) {
    const tip = '将进入「送电摘牌中」'
    ElMessageBox.confirm(`确定对【${row.ApplyCode}】执行确认接线？${tip}`, '确认接线', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'connect')) reloadTable()
      })
      .catch(() => {})
  },
  handleConfirmTag(row) {
    const tip = '将进入「待送电」'
    ElMessageBox.confirm(`确定对【${row.ApplyCode}】执行确认挂牌？${tip}`, '确认挂牌', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'primary',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'confirmTag')) reloadTable()
      })
      .catch(() => {})
  },
  handleUntag(row) {
    const tip = '将进入「电工送电-确认送电中」'
    ElMessageBox.confirm(`确定对【${row.ApplyCode}】执行摘牌？${tip}`, '摘牌确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'primary',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'untag')) reloadTable()
      })
      .catch(() => {})
  },
  handleConfirmEnergize(row) {
    const tip = '将进入「已送电」'
    ElMessageBox.confirm(`确定对【${row.ApplyCode}】执行确认送电？${tip}`, '确认送电', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'primary',
    })
      .then(async () => {
        if (await submitElectricianAction(row, 'confirmEnergize')) reloadTable()
      })
      .catch(() => {})
  },
}

onMounted(() => {
  updateClock()
  clockTimer = setInterval(updateClock, 30_000)
  if (routeEquipmentName.value) pageTitle.value = routeEquipmentName.value
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
  for (let i = 0; i < monitorSessions.value.length; i++) {
    stopMonitorSlot(i)
  }
})
</script>

<style scoped lang="less">
.ea-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-height: 0;
}

.ea-page__head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
}

.ea-page__camera-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  height: calc(40 * 100vh / var(--design-h));
  min-height: 38px;
  padding: 0 calc(18 * 100vw / var(--design-w));
  border: none !important;
  border-radius: calc(8 * 100vw / var(--design-w));
  font-size: max(14px, calc(14 * 100vw / var(--design-w)));
  font-weight: 600;
  color: #fff !important;
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%) !important;
  box-shadow:
    0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.28),
    0 calc(1 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.18);

  &:hover,
  &:focus {
    color: #fff !important;
    background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%) !important;
    box-shadow:
      0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.34),
      0 calc(1 * 100vh / var(--design-h)) calc(3 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.2);
  }

  &:active {
    background: linear-gradient(135deg, #096dd9 0%, #0050b3 100%) !important;
  }
}

.ea-page__camera-btn-icon {
  font-size: calc(18 * 100vw / var(--design-w));
}

.ea-page__title {
  margin: 0;
  font-size: max(18px, calc(20 * 100vw / var(--design-w)));
  font-weight: 600;
  color: #303133;
  line-height: 1.3;
}

.ea-monitors {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(12 * 100vw / var(--design-w));
  width: 100%;
  /* 视频区高度：约 46% 视口，并限制上下界 */
  height: clamp(280px, calc(500 * 100vh / var(--design-h)), 46vh);
}

.ea-monitor {
  position: relative;
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;
  background: #1a2332 center / cover no-repeat;

  &--0 {
    background-color: #1a2332;
  }

  &--1 {
    background-color: #1a2332;
  }

  &--empty {
    cursor: pointer;
  }

  &__video {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #1a2332;
  }

  &__video--idle {
    opacity: 0;
    pointer-events: none;
  }

  &__status {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: calc(8 * 100vh / var(--design-h));
    padding: calc(12 * 100vh / var(--design-h));
    color: #fff;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    text-align: center;
    background: rgba(0, 0, 0, 0.45);
  }

  &__status--err {
    color: #ffd6d6;
  }

  &__load-ring {
    width: calc(28 * 100vw / var(--design-w));
    height: calc(28 * 100vw / var(--design-w));
    border: 2px solid rgba(255, 255, 255, 0.25);
    border-top-color: #fff;
    border-radius: 50%;
    animation: ea-monitor-spin 0.8s linear infinite;
  }

  &__placeholder {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #2c3e50 0%, #4a6741 40%, #3d5a80 100%);
    cursor: pointer;
    transition: opacity 0.2s ease;

    .el-icon {
      font-size: calc(36 * 100vw / var(--design-w));
      color: rgba(255, 255, 255, 0.75);
      transition:
        color 0.2s ease,
        transform 0.2s ease;
    }

    &:hover {
      opacity: 0.96;

      .el-icon {
        color: #fff;
        transform: scale(1.08);
      }
    }
  }

  &__shade {
    position: absolute;
    inset: 0;
    z-index: 1;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.08) 40%, rgba(0, 0, 0, 0.2) 100%);
    pointer-events: none;
  }

  &__overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    color: #fff;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
  }

  &__room {
    font-weight: 500;
  }

  &__time {
    opacity: 0.95;
  }

  &__label {
    position: absolute;
    bottom: calc(8 * 100vh / var(--design-h));
    left: calc(12 * 100vw / var(--design-w));
    z-index: 3;
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    background: rgba(0, 0, 0, 0.45);
    color: rgba(255, 255, 255, 0.9);
    font-size: max(11px, calc(11 * 100vw / var(--design-w)));
  }
}

@keyframes ea-monitor-spin {
  to {
    transform: rotate(360deg);
  }
}

.ea-table-card {
  flex: 1;
  min-height: 0;
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }

  &__table {
    flex: 1;
    min-height: 0;
  }
}

:deep(.ea-sign) {
  display: inline-block;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  font-weight: 500;
  line-height: 1.4;
}

:deep(.ea-sign--outage) {
  color: #1890ff;
  background: rgba(24, 144, 255, 0.12);
  border: 1px solid rgba(24, 144, 255, 0.25);
}

:deep(.ea-sign--energize) {
  color: #52c41a;
  background: rgba(82, 196, 26, 0.12);
  border: 1px solid rgba(82, 196, 26, 0.25);
}

:deep(.table-page__tool-btn--info) {
  color: #909399 !important;
}

:deep(.table-page__tool-btn--danger) {
  color: #ff4d4f !important;
}

:deep(.table-page__tool-btn--success) {
  color: #52c41a !important;
}

:deep(.table-page__tool-btn--primary) {
  color: #1890ff !important;
}

:deep(.table-page__tool-btn--success) {
  color: #52c41a !important;
}

:deep(.el-table th.el-table__cell) {
  background: #e8f4ff !important;
  color: #303133;
  font-weight: 600;
}

@media (max-width: 900px) {
  .ea-monitors {
    grid-template-columns: 1fr;
    height: auto;
  }

  .ea-monitor {
    height: auto;
    aspect-ratio: 16 / 9;
    min-height: clamp(220px, calc(360 * 100vh / var(--design-h)), 40vh);
  }
}
</style>

<style lang="less">
.ea-camera-dialog.el-dialog {
  border-radius: calc(12 * 100vw / var(--design-w));
  overflow: hidden;

  .el-dialog__header {
    margin-right: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    background: linear-gradient(180deg, #dbedf7 0%, #fff 100%);
    border-bottom: 1px solid rgba(24, 144, 255, 0.08);
  }

  .el-dialog__body {
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    background: #fff;
  }

  .el-dialog__footer {
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w)) calc(16 * 100vh / var(--design-h));
    border-top: 1px solid #eef2f6;
    background: #fafbfc;
  }
}

.ea-camera-dialog__head {
  display: flex;
  align-items: flex-start;
  gap: calc(12 * 100vw / var(--design-w));
}

.ea-camera-dialog__head-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: calc(40 * 100vw / var(--design-w));
  height: calc(40 * 100vw / var(--design-w));
  min-width: 36px;
  min-height: 36px;
  border-radius: calc(10 * 100vw / var(--design-w));
  color: #1890ff;
  background: rgba(24, 144, 255, 0.12);

  .el-icon {
    font-size: calc(20 * 100vw / var(--design-w));
  }
}

.ea-camera-dialog__title {
  font-size: max(16px, calc(17 * 100vw / var(--design-w)));
  font-weight: 600;
  line-height: 1.4;
  color: #1f2937;
}

.ea-camera-dialog__sub {
  margin-top: calc(4 * 100vh / var(--design-h));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #6b7280;
}

.ea-camera-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  width: 100%;
}

.ea-camera-dialog__footer-tip {
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
}

.ea-camera-dialog__footer-actions {
  display: flex;
  flex-shrink: 0;
  gap: calc(10 * 100vw / var(--design-w));
}

.ea-camera-dialog__btn {
  min-width: calc(96 * 100vw / var(--design-w));
  height: calc(40 * 100vh / var(--design-h));
  min-height: 38px;
  padding: 0 calc(20 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  font-size: max(14px, calc(14 * 100vw / var(--design-w)));
  font-weight: 600;
}

.ea-camera-dialog__btn--cancel {
  color: #606266;
  background: #fff;
  border: 1px solid #dcdfe6;

  &:hover {
    color: #1890ff;
    border-color: #91d5ff;
    background: #f0f8ff;
  }
}

.ea-camera-dialog__btn--confirm {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  min-width: calc(128 * 100vw / var(--design-w));
  border: none !important;
  color: #fff !important;
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%) !important;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.28);

  &:hover:not(:disabled) {
    color: #fff !important;
    background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%) !important;
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.34);
  }

  &:disabled {
    opacity: 0.55;
    box-shadow: none;
  }

  .el-icon {
    font-size: calc(16 * 100vw / var(--design-w));
  }
}

.ea-camera-picker__layout {
  display: flex;
  gap: calc(14 * 100vw / var(--design-w));
  min-height: calc(420 * 100vh / var(--design-h));
}

.ea-camera-picker__aside {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: calc(240 * 100vw / var(--design-w));
  min-width: 220px;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid #e8ecf2;
  border-radius: calc(10 * 100vw / var(--design-w));
  background: #f7f9fc;
}

.ea-camera-picker__aside-title {
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 600;
  color: #334155;
}

.ea-camera-picker__slots {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
}

.ea-camera-picker__slot {
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  width: 100%;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px dashed #c5cad3;
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;

  &:hover {
    border-color: rgba(24, 144, 255, 0.35);
    background: rgba(24, 144, 255, 0.02);
  }

  &.is-active {
    border-style: solid;
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 1px rgba(24, 144, 255, 0.12);
  }

  &.is-filled {
    border-style: solid;
    border-color: rgba(24, 144, 255, 0.28);
    background: rgba(24, 144, 255, 0.04);
  }
}

.ea-camera-picker__slot-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(8 * 100vw / var(--design-w));
}

.ea-camera-picker__slot-badge {
  display: inline-flex;
  align-items: center;
  padding: 0 calc(8 * 100vw / var(--design-w));
  height: calc(22 * 100vh / var(--design-h));
  min-height: 20px;
  border-radius: 999px;
  font-size: calc(11 * 100vw / var(--design-w));
  font-weight: 600;
  color: #1890ff;
  background: rgba(24, 144, 255, 0.1);
}

.ea-camera-picker__slot-clear {
  font-size: calc(12 * 100vw / var(--design-w));
  color: #909399;
  cursor: pointer;

  &:hover {
    color: #ff4d4f;
  }
}

.ea-camera-picker__slot-body {
  display: flex;
  flex-direction: column;
  gap: calc(4 * 100vh / var(--design-h));
  min-width: 0;
}

.ea-camera-picker__slot-name {
  font-size: calc(14 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.4;
  color: #303133;
  word-break: break-all;
}

.ea-camera-picker__slot-loc {
  font-size: calc(12 * 100vw / var(--design-w));
  color: #909399;
}

.ea-camera-picker__slot-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(6 * 100vh / var(--design-h));
  min-height: calc(56 * 100vh / var(--design-h));
  color: #c0c4cc;
  font-size: calc(12 * 100vw / var(--design-w));

  .el-icon {
    font-size: calc(20 * 100vw / var(--design-w));
  }
}

.ea-camera-picker__hint {
  margin-top: auto;
  padding-top: calc(12 * 100vh / var(--design-h));
  border-top: 1px dashed #e4e7ed;

  p {
    margin: 0;
    font-size: calc(12 * 100vw / var(--design-w));
    line-height: 1.6;
    color: #909399;

    & + p {
      margin-top: calc(2 * 100vh / var(--design-h));
    }
  }
}

.ea-camera-picker__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid #e8ecf2;
  border-radius: calc(10 * 100vw / var(--design-w));
  background: #fff;
}

.ea-camera-picker__toolbar {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
}

.ea-camera-picker__search {
  flex: 1;
}

.ea-camera-picker__count {
  flex-shrink: 0;
  font-size: calc(12 * 100vw / var(--design-w));
  color: #909399;
  white-space: nowrap;
}

.ea-camera-picker__list {
  flex: 1;
  min-height: calc(320 * 100vh / var(--design-h));
  max-height: calc(420 * 100vh / var(--design-h));
  overflow-y: auto;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.ea-camera-picker__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(10 * 100vh / var(--design-h));
  min-height: calc(240 * 100vh / var(--design-h));
  color: #909399;
  font-size: calc(13 * 100vw / var(--design-w));

  .el-icon {
    font-size: calc(32 * 100vw / var(--design-w));
    color: #c0c4cc;
  }
}

.ea-camera-group {
  & + & {
    margin-top: calc(4 * 100vh / var(--design-h));
  }

  &__title {
    display: flex;
    align-items: center;
    gap: calc(6 * 100vw / var(--design-w));
    padding: calc(8 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: calc(13 * 100vw / var(--design-w));
    font-weight: 600;
    color: #334155;
    border-radius: calc(8 * 100vw / var(--design-w));
    cursor: pointer;
    user-select: none;

    &:hover {
      background: #f0f6ff;
    }
  }

  &__twist {
    font-size: calc(14 * 100vw / var(--design-w));
    color: #64748b;
    transition: transform 0.2s ease;

    &.open {
      transform: rotate(90deg);
    }
  }

  &__count {
    margin-left: auto;
    font-size: calc(12 * 100vw / var(--design-w));
    font-weight: 400;
    color: #94a3b8;
  }

  &__list {
    margin: 0;
    padding: 0 0 0 calc(8 * 100vw / var(--design-w));
    list-style: none;
  }

  &__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(10 * 100vw / var(--design-w));
    padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    margin-top: calc(4 * 100vh / var(--design-h));
    border-radius: calc(8 * 100vw / var(--design-w));
    cursor: pointer;
    transition:
      background 0.2s ease,
      box-shadow 0.2s ease;

    &:hover {
      background: rgba(24, 144, 255, 0.08);
    }

    &.is-selected {
      background: rgba(24, 144, 255, 0.05);
    }

    &.is-active {
      background: rgba(24, 144, 255, 0.12);
      box-shadow: inset 0 0 0 1px rgba(24, 144, 255, 0.22);
    }
  }

  &__item-main {
    display: flex;
    flex-direction: column;
    gap: calc(2 * 100vh / var(--design-h));
    min-width: 0;
    flex: 1;
  }

  &__name {
    font-size: calc(13 * 100vw / var(--design-w));
    font-weight: 500;
    color: #303133;
    word-break: break-all;
  }

  &__loc {
    font-size: calc(12 * 100vw / var(--design-w));
    color: #909399;
  }

  &__tag {
    flex-shrink: 0;
    padding: 0 calc(8 * 100vw / var(--design-w));
    height: calc(22 * 100vh / var(--design-h));
    min-height: 20px;
    border-radius: 999px;
    font-size: calc(11 * 100vw / var(--design-w));
    font-weight: 600;
    line-height: calc(22 * 100vh / var(--design-h));
    color: #1890ff;
    background: rgba(24, 144, 255, 0.1);
  }
}

@media (max-width: 768px) {
  .ea-camera-picker__layout {
    flex-direction: column;
  }

  .ea-camera-picker__aside {
    width: 100%;
    min-width: 0;
  }

  .ea-camera-dialog__footer {
    flex-direction: column;
    align-items: stretch;
  }

  .ea-camera-dialog__footer-actions {
    justify-content: flex-end;
  }
}
</style>
