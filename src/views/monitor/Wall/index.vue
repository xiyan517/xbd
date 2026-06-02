<template>
  <div class="monitor-wall">
    <!-- 与手机端 monitor_page：深色底 + 顶栏信息区 -->
    <div class="page-bg" aria-hidden="true"></div>

    <header class="page-header">
      <div class="header-left">
        <div class="header-icon-wrap">
          <el-icon class="header-icon"><VideoCamera /></el-icon>
        </div>
        <div class="header-text">
          <div class="header-title">监控</div>
          <div class="header-sub">实时状态总览 · 多画面预览</div>
        </div>
      </div>
      <el-button class="header-refresh" text circle @click="loadList">
        <el-icon><Refresh /></el-icon>
      </el-button>
    </header>

    <!-- 与手机端：统计条卡片 -->
    <div class="stats-card">
      <div class="stat-item">
        <span class="stat-label">设备</span>
        <span class="stat-value">{{ listFlat.length }}</span>
      </div>
      <div class="stat-div"></div>
      <div class="stat-item">
        <span class="stat-label">列表中</span>
        <span class="stat-value">{{ filteredList.length }}</span>
      </div>
      <div class="stat-div"></div>
      <div class="stat-item">
        <span class="stat-label">布局</span>
        <span class="stat-value">{{ gridMode }} 画面</span>
      </div>
    </div>

    <!-- 参考芦岭 Monitor.vue：左右 card + 玻璃 -->
    <div class="content-card">
      <aside class="card-container card-container--left">
        <div class="left-search-bar">
          <input
            v-model="keyword"
            type="text"
            class="search-input"
            placeholder="搜索摄像头..."
          />
          <button type="button" class="search-button" title="搜索">
            <el-icon><Search /></el-icon>
          </button>
        </div>
        <div class="group-row">
          <span class="group-label">区域</span>
          <el-select
            v-model="groupFilter"
            size="small"
            class="group-select"
            placeholder="全部"
            @change="onGroupChange"
          >
            <el-option v-for="g in groupOptions" :key="g" :label="g" :value="g" />
          </el-select>
        </div>
        <div class="minimal-glass tree-container">
          <template v-if="treeGroups.length">
            <div v-for="block in treeGroups" :key="block.name" class="tree-group">
              <div class="tree-group-title" @click="toggleGroup(block.name)">
                <el-icon class="twist" :class="{ open: expandedGroups.has(block.name) }">
                  <ArrowRight />
                </el-icon>
                <span>{{ block.name }}</span>
                <span class="tree-group-count">{{ block.cams.length }}</span>
              </div>
              <ul v-show="expandedGroups.has(block.name)" class="tree-list">
                <li
                  v-for="cam in block.cams"
                  :key="cam.id"
                  class="tree-leaf"
                  draggable="true"
                  @dragstart="onDragStart(cam, $event)"
                  @click="playToSelected(cam)"
                >
                  <span class="leaf-name">{{ cam.cameraName }}</span>
                  <span class="leaf-loc">{{ cam.location }}</span>
                </li>
              </ul>
            </div>
          </template>
          <div v-else class="tree-empty">暂无摄像机</div>
        </div>
      </aside>

      <main class="card-container card-container--main">
        <div class="minimal-glass toolbar-glass">
          <button
            type="button"
            class="layout-btn"
            :class="{ active: gridMode === 1 }"
            title="单画面"
            @click="setLayout(1)"
          >
            <el-icon><VideoCamera /></el-icon>
          </button>
          <button
            type="button"
            class="layout-btn"
            :class="{ active: gridMode === 4 }"
            title="4 画面"
            @click="setLayout(4)"
          >
            <el-icon><Grid /></el-icon>
          </button>
          <button
            type="button"
            class="layout-btn"
            :class="{ active: gridMode === 9 }"
            title="9 画面"
            @click="setLayout(9)"
          >
            <el-icon><Menu /></el-icon>
          </button>
          <span class="toolbar-hint">先点选画面格，再点左侧摄像机；或直接拖入格内</span>
        </div>

        <div class="video-grid minimal-glass" :class="gridClass">
          <div
            v-for="(_, idx) in slots"
            :key="'slot-' + idx"
            class="video-box"
            :class="{
              'video-box--active': selectedSlot === idx || dragHoverIndex === idx
            }"
            @click="selectedSlot = idx"
            @dragover.prevent="onDragOverCell(idx)"
            @dragleave="onDragLeaveCell(idx)"
            @drop="onDrop(idx, $event)"
          >
            <div v-if="slotLoading[idx]" class="cell-overlay cell-overlay--load">
              <div class="load-ring"></div>
              <span>连接中…</span>
            </div>
            <div v-else-if="slotError[idx]" class="cell-overlay cell-overlay--err">
              <el-icon><WarningFilled /></el-icon>
              <span>{{ slotError[idx] }}</span>
            </div>
            <video
              :ref="(el) => bindVideo(idx, el)"
              class="cell-video"
              :class="{ 'cell-video--idle': !slots[idx] }"
              muted
              playsinline
              autoplay
            ></video>
            <div v-if="slots[idx]" class="cell-caption">
              <el-icon><VideoCamera /></el-icon>
              {{ slots[idx]!.cameraName }}
            </div>
            <div v-else class="add-placeholder">
              <el-icon><Plus /></el-icon>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowRight,
  Grid,
  Menu,
  Plus,
  Refresh,
  Search,
  VideoCamera,
  WarningFilled
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  appCameraStreamGetGroupedList,
  appCameraStreamPlay,
  type CameraListItemDto
} from '@/api/appCameraStream'
import {
  connectSrsWhepToVideo,
  srsPlayParamsFromBackendWebrtcUrl
} from '@/utils/srsWhep'

type FlatCam = {
  id: number
  cameraName: string
  location: string
  group: string
}

type SlotCam = FlatCam

type TreeBlock = { name: string; cams: FlatCam[] }

const keyword = ref('')
const groupFilter = ref('全部')
const gridMode = ref<1 | 4 | 9>(4)
const selectedSlot = ref(0)
const dragHoverIndex = ref<number | null>(null)

const listFlat = ref<FlatCam[]>([])
const expandedGroups = ref<Set<string>>(new Set())

const slots = ref<(SlotCam | null)[]>([])
const slotLoading = ref<boolean[]>([])
const slotError = ref<string[]>([])
const sessions = ref<Array<{ close: () => void } | null>>([])

const videoEls: HTMLVideoElement[] = []

const groupOptions = computed(() => {
  const s = new Set(listFlat.value.map((c) => c.group))
  return ['全部', ...Array.from(s).sort((a, b) => a.localeCompare(b, 'zh-CN'))]
})

const filteredList = computed(() => {
  let list = listFlat.value
  if (groupFilter.value !== '全部') {
    list = list.filter((c) => c.group === groupFilter.value)
  }
  const k = keyword.value.trim().toLowerCase()
  if (k) {
    list = list.filter(
      (c) =>
        c.cameraName.toLowerCase().includes(k) ||
        c.location.toLowerCase().includes(k) ||
        c.group.toLowerCase().includes(k)
    )
  }
  return list
})

const treeGroups = computed<TreeBlock[]>(() => {
  const m = new Map<string, FlatCam[]>()
  for (const c of filteredList.value) {
    if (!m.has(c.group)) m.set(c.group, [])
    m.get(c.group)!.push(c)
  }
  return Array.from(m.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'))
    .map(([name, cams]) => ({ name, cams }))
})

const gridClass = computed(() => {
  switch (gridMode.value) {
    case 1:
      return 'grid-cols-1'
    case 4:
      return 'grid-cols-2'
    case 9:
      return 'grid-cols-3'
    default:
      return 'grid-cols-2'
  }
})

function bindVideo(idx: number, el: unknown) {
  if (el instanceof HTMLVideoElement) {
    videoEls[idx] = el
  }
}

function resizeSlots(n: number) {
  for (let i = n; i < slots.value.length; i++) {
    stopSlot(i)
  }
  const prev = slots.value
  const next = Array.from({ length: n }, (_, i) => (i < prev.length ? prev[i] : null))
  slots.value = next
  slotLoading.value = Array(n).fill(false)
  slotError.value = Array(n).fill('')
  sessions.value = Array(n).fill(null)
}

function setLayout(n: 1 | 4 | 9) {
  gridMode.value = n
}

watch(gridMode, (m) => {
  resizeSlots(m)
})

function toggleGroup(name: string) {
  const s = new Set(expandedGroups.value)
  if (s.has(name)) s.delete(name)
  else s.add(name)
  expandedGroups.value = s
}

function onGroupChange() {
  if (!groupOptions.value.includes(groupFilter.value)) {
    groupFilter.value = '全部'
  }
}

function onDragOverCell(idx: number) {
  dragHoverIndex.value = idx
  selectedSlot.value = idx
}

function onDragLeaveCell(idx: number) {
  if (dragHoverIndex.value === idx) {
    dragHoverIndex.value = null
  }
}

async function loadList() {
  try {
    const r: any = await appCameraStreamGetGroupedList()
    const groups = r?.data?.groups ?? r?.data?.data?.groups ?? r?.groups
    if (!groups) {
      ElMessage.error(r?.message || r?.data?.message || '加载列表失败')
      return
    }
    const items: FlatCam[] = []
    for (const g of groups as { groupName: string; cameras: CameraListItemDto[] }[]) {
      const gn = (g.groupName || '').trim() || '未分组'
      for (const c of g.cameras || []) {
        items.push({
          id: c.id,
          cameraName: (c.cameraName || `摄像头 ${c.id}`).trim(),
          location: (c.location || '—').trim(),
          group: gn
        })
      }
    }
    listFlat.value = items
    if (!groupOptions.value.includes(groupFilter.value)) {
      groupFilter.value = '全部'
    }
    expandedGroups.value = new Set(items.map((x) => x.group))
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  }
}

function onDragStart(cam: FlatCam, ev: DragEvent) {
  ev.dataTransfer?.setData('application/json', JSON.stringify(cam))
}

function onDrop(idx: number, ev: DragEvent) {
  dragHoverIndex.value = null
  const raw = ev.dataTransfer?.getData('application/json')
  if (!raw) return
  try {
    const cam = JSON.parse(raw) as FlatCam
    void playSlot(idx, cam)
  } catch {
    /* ignore */
  }
}

function playToSelected(cam: FlatCam) {
  void playSlot(selectedSlot.value, cam)
}

function stopSlot(idx: number) {
  sessions.value[idx]?.close()
  sessions.value[idx] = null
  const v = videoEls[idx]
  if (v) {
    v.srcObject = null
  }
  slotLoading.value[idx] = false
  slotError.value[idx] = ''
}

async function playSlot(idx: number, cam: FlatCam) {
  stopSlot(idx)
  slots.value[idx] = cam
  slotLoading.value[idx] = true
  slotError.value[idx] = ''
  const video = videoEls[idx]
  if (!video) {
    slotLoading.value[idx] = false
    slotError.value[idx] = '播放器未就绪'
    return
  }
  try {
    const r: any = await appCameraStreamPlay(cam.id)
    if (r?.code !== undefined && r?.code !== 0) {
      throw new Error(r?.message || 'Play 失败')
    }
    const playPayload = r?.data
    const webrtcUrl = playPayload?.webrtcUrl
    if (!webrtcUrl) {
      throw new Error('未返回 webrtcUrl')
    }
    const { playHttpUrl, webrtcStreamUrl } = srsPlayParamsFromBackendWebrtcUrl(webrtcUrl)
    const handle = await connectSrsWhepToVideo(playHttpUrl, webrtcStreamUrl, video)
    sessions.value[idx] = handle
    slotError.value[idx] = ''
  } catch (e: any) {
    slotError.value[idx] = e?.message || '播放失败'
    sessions.value[idx] = null
  } finally {
    slotLoading.value[idx] = false
  }
}

onMounted(() => {
  resizeSlots(gridMode.value)
  loadList()
})

onBeforeUnmount(() => {
  for (let i = 0; i < sessions.value.length; i++) stopSlot(i)
})
</script>

<style scoped>
/* —— 手机端 monitor_page 色系 —— */
.monitor-wall {
  --mw-bg: #050a12;
  --mw-card: rgba(5, 11, 22, 0.78);
  --mw-border: rgba(30, 144, 255, 0.2);
  --mw-text: #e5f0ff;
  --mw-muted: #9ca3af;
  --mw-accent: #5bc4ff;

  box-sizing: border-box;
  min-height: calc(100vh - 100px);
  padding: 12px 16px 20px;
  position: relative;
  color: var(--mw-text);
}

.page-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: linear-gradient(180deg, #0a1628 0%, var(--mw-bg) 45%, #03060c 100%);
  opacity: 0.96;
  pointer-events: none;
}

.page-header,
.stats-card,
.content-card {
  position: relative;
  z-index: 1;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0 10px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: rgba(27, 148, 255, 0.15);
  border: 1px solid rgba(91, 196, 255, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-icon {
  font-size: 28px;
  color: var(--mw-accent);
}

.header-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.header-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--mw-muted);
  font-weight: 500;
}

.header-refresh {
  color: var(--mw-muted) !important;
}

.header-refresh:hover {
  color: var(--mw-accent) !important;
}

.stats-card {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 10px 14px;
  margin-bottom: 12px;
  border-radius: 14px;
  background: var(--mw-card);
  border: 1px solid var(--mw-border);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}

.stat-item {
  flex: 1;
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 11px;
  color: var(--mw-muted);
  margin-bottom: 2px;
}

.stat-value {
  font-size: 15px;
  font-weight: 700;
  color: var(--mw-text);
}

.stat-div {
  width: 1px;
  height: 28px;
  background: rgba(148, 163, 184, 0.25);
  margin: 0 6px;
}

/* —— 芦岭 Monitor：双栏 + 玻璃 —— */
.content-card {
  display: flex;
  gap: 10px;
  align-items: stretch;
  min-height: calc(100vh - 248px);
}

.card-container {
  box-sizing: border-box;
  border-radius: 6px;
  padding: 12px;
  margin: 0;
  height: calc(100vh - 248px);
  min-height: 380px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.card-container--left {
  width: 280px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.card-container--main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.left-search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 12px;
  padding: 6px 10px;
  backdrop-filter: blur(12px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.left-search-bar:focus-within {
  border-color: rgba(0, 234, 255, 0.45);
  box-shadow: 0 0 12px rgba(0, 234, 255, 0.18);
}

.search-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  color: #e0f0ff;
  font-size: 13px;
  padding: 6px 4px;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.search-button {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.12);
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  color: #e0f0ff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease, color 0.2s ease;
}

.search-button:hover {
  background: rgba(0, 234, 255, 0.2);
  color: #9ff;
}

.group-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  margin-bottom: 8px;
}

.group-label {
  font-size: 12px;
  color: var(--mw-muted);
  flex-shrink: 0;
}

.group-select {
  flex: 1;
  min-width: 0;
}

.group-select :deep(.el-input__wrapper) {
  background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12) inset;
}

.minimal-glass {
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(5px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  transition: background 0.2s ease;
}

.tree-container {
  flex: 1;
  min-height: 0;
  padding: 10px 8px;
  font-size: 13px;
  color: #e0f0ff;
  overflow-y: auto;
  scrollbar-width: thin;
}

.tree-container::-webkit-scrollbar {
  width: 6px;
}

.tree-container::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 4px;
}

.tree-group {
  margin-bottom: 6px;
}

.tree-group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 6px;
  cursor: pointer;
  border-radius: 8px;
  color: #bae6fd;
  font-weight: 600;
  font-size: 13px;
  user-select: none;
}

.tree-group-title:hover {
  background: rgba(255, 255, 255, 0.06);
}

.tree-group-title .twist {
  transition: transform 0.2s ease;
  font-size: 14px;
}

.tree-group-title .twist.open {
  transform: rotate(90deg);
}

.tree-group-count {
  margin-left: auto;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  font-weight: 500;
}

.tree-list {
  list-style: none;
  margin: 0;
  padding: 0 0 4px 18px;
}

.tree-leaf {
  padding: 8px 10px;
  margin-bottom: 4px;
  border-radius: 8px;
  cursor: grab;
  border: 1px solid transparent;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.tree-leaf:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(130, 207, 255, 0.35);
}

.tree-leaf:active {
  cursor: grabbing;
}

.leaf-name {
  display: block;
  font-weight: 600;
  color: #f1f5f9;
  font-size: 13px;
}

.leaf-loc {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: rgba(226, 232, 240, 0.55);
}

.tree-empty {
  padding: 28px 12px;
  text-align: center;
  color: rgba(255, 255, 255, 0.45);
  font-size: 13px;
}

.toolbar-glass {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 10px;
}

.toolbar-hint {
  margin-left: 8px;
  font-size: 12px;
  color: rgba(224, 240, 255, 0.45);
  flex: 1;
  min-width: 160px;
}

.layout-btn {
  margin-right: 4px;
  padding: 8px 12px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.layout-btn .el-icon {
  font-size: 18px;
}

.layout-btn:hover {
  background: rgba(255, 255, 255, 0.18);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.layout-btn.active {
  background: rgba(130, 207, 255, 0.22);
  border-color: rgba(130, 207, 255, 0.55);
  box-shadow: 0 0 8px rgba(130, 207, 255, 0.35);
}

.video-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  gap: 8px;
  padding: 10px;
  overflow: hidden;
}

.grid-cols-1 {
  grid-template-columns: 1fr;
  grid-template-rows: 1fr;
}

.grid-cols-2 {
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
}

.grid-cols-3 {
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
}

.video-box {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  background: rgba(255, 255, 255, 0.04);
  border: 2px dashed rgba(255, 255, 255, 0.22);
  border-radius: 10px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  cursor: pointer;
  overflow: hidden;
}

.video-box:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(130, 207, 255, 0.55);
  box-shadow: 0 0 12px rgba(130, 207, 255, 0.2);
}

.video-box--active {
  border-color: rgba(0, 234, 255, 0.65);
  box-shadow: 0 0 14px rgba(0, 234, 255, 0.25);
}

.cell-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #020617;
  z-index: 1;
}

.cell-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  color: #e2e8f0;
}

.cell-overlay--load {
  background: rgba(15, 23, 42, 0.75);
}

.cell-overlay--err {
  background: rgba(76, 29, 29, 0.55);
  color: #fecaca;
  padding: 12px;
  text-align: center;
}

.cell-overlay--err .el-icon {
  font-size: 26px;
}

.load-ring {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 3px solid rgba(130, 207, 255, 0.25);
  border-top-color: #82cfff;
  animation: spin 0.85s linear infinite;
}

.cell-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
  background: linear-gradient(180deg, transparent 0%, rgba(2, 6, 23, 0.88) 100%);
  pointer-events: none;
}

.cell-caption .el-icon {
  font-size: 14px;
  color: #7dd3fc;
}

.cell-video--idle {
  opacity: 0;
  pointer-events: none;
}

.add-placeholder {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.45);
  pointer-events: none;
}

.add-placeholder .el-icon {
  font-size: 32px;
  transition: transform 0.2s ease, color 0.2s ease;
}

.video-box:hover .add-placeholder .el-icon {
  color: rgba(130, 207, 255, 0.95);
  transform: scale(1.12);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
