<template>
  <el-card shadow="never" class="camera-page-card">
    <div class="camera-page-card-title">视频监控</div>
    <div class="camera-page-body">
      <aside class="camera-page-aside">
        <div class="camera-page-search">
          <el-input
            v-model="keyword"
            type="text"
            class="camera-page-search-input"
            placeholder="请输入关键词..."
            clearable
            size="large"
            @keyup.enter="loadList"
            @clear="loadList"
          >
            <template #suffix>
              <Icon
                icon="ep:search"
                class="camera-page-search-input__icon cursor-pointer"
                @click="loadList"
              />
            </template>
          </el-input>
        </div>
        <div class="camera-page-aside-content">
          <template v-if="treeGroups.length">
            <div v-for="el in treeGroups" :key="el.name" class="tree-group">
              <div class="tree-group-title" @click="toggleGroup(el.name)">
                <el-icon class="twist" :class="{ open: expandedGroups.has(el.name) }">
                  <ArrowRight />
                </el-icon>
                <span>{{ el.name }}</span>
                <span class="tree-group-count">{{ el.cams.length }}</span>
              </div>
              <ul v-show="expandedGroups.has(el.name)" class="tree-list">
                <li
                  v-for="cam in el.cams"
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
      <main class="camera-page-main">
        <div class="camera-page-main-header">
          <div class="camera-page-layout-toolbar">
            <button
              v-for="item in layoutOptions"
              :key="item.mode"
              type="button"
              class="camera-page-layout-btn"
              :class="{ 'is-active': gridMode === item.mode }"
              :title="item.title"
              @click="setLayout(item.mode)"
            >
              <Icon :icon="gridMode === item.mode ? item.selecticon : item.icon" />
            </button>
          </div>
          <div class="camera-page-main-header__actions">
            <el-button
              type="primary"
              class="camera-page-config-btn"
              @click="router.push('/System/CameraSetting')"
            >
              相机配置管理
            </el-button>
            <button
              type="button"
              class="camera-page-fullscreen-btn"
              :class="{ 'is-active': isVideoFullscreen }"
              :title="isVideoFullscreen ? '退出全屏' : '全屏'"
              @click="toggleVideoFullscreen"
            >
              <Icon icon="svg-icon:orther-full" />
            </button>
          </div>
        </div>
        <div ref="videoFullscreenRef" class="camera-page-main-content">
          <div class="video-grid" :class="gridClass">
            <div
              v-for="(_, idx) in slots"
              :key="'slot-' + idx"
              class="video-box"
              :class="{
                'video-box--active': selectedSlot === idx || dragHoverIndex === idx,
                'video-box--playing': !!slots[idx],
                'video-box--empty': !slots[idx]
              }"
              @click="selectedSlot = idx"
              @dragover.prevent="onDragOverCell(idx)"
              @dragleave="onDragLeaveCell(idx)"
              @drop="onDrop(idx, $event)"
            >
              <div v-if="slotLoading[idx]" class="video-box__status video-box__status--load">
                <div class="video-box__load-ring"></div>
                <span>连接中…</span>
              </div>
              <div v-else-if="slotError[idx]" class="video-box__status video-box__status--err">
                <el-icon><WarningFilled /></el-icon>
                <span>{{ slotError[idx] }}</span>
              </div>
              <video
                :ref="(el) => bindVideo(idx, el)"
                class="video-box__video"
                :class="{ 'video-box__video--idle': !slots[idx] }"
                muted
                playsinline
                autoplay
              ></video>
              <div v-if="slots[idx]?.cameraName" class="video-box__label">
                {{ slots[idx].cameraName }}
              </div>
              <div v-else class="video-box__placeholder">
                <el-icon><VideoCamera /></el-icon>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  </el-card>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useFullscreen } from '@vueuse/core'
import { Icon } from '@/components/Icon'
import { ElMessage } from 'element-plus'
import { ArrowRight, WarningFilled, VideoCamera } from '@element-plus/icons-vue'
import { appCameraStreamGetGroupedList, appCameraStreamPlay } from '@/api/appCameraStream'
import { connectSrsWhepToVideo, srsPlayParamsFromBackendWebrtcUrl } from '@/utils/srsWhep'

const router = useRouter()

const videoFullscreenRef = ref(null)
const {
  isFullscreen: isVideoFullscreen,
  toggle: toggleVideoFullscreen,
  exit: exitVideoFullscreen
} = useFullscreen(videoFullscreenRef)

const layoutOptions = [
  { mode: 1, icon: 'svg-icon:orther-1', selecticon: 'svg-icon:orther-1s',title: '1 画面' },
  { mode: 4, icon: 'svg-icon:orther-4', selecticon: 'svg-icon:orther-4s', title: '4 画面' },
  { mode: 9, icon: 'svg-icon:orther-9', selecticon: 'svg-icon:orther-9s', title: '9 画面' },
  // { mode: 16, icon: 'svg-icon:orther-16', title: '16 画面' }
]

/** 默认 4 画面 */
const gridMode = ref(4)
const selectedSlot = ref(0)
const dragHoverIndex = ref(null)

const listFlat = ref([])
const expandedGroups = ref(new Set())
const keyword = ref('')

const slots = ref([])
const slotLoading = ref([])
const slotError = ref([])
const sessions = ref([])

const videoEls = []

const filteredList = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return listFlat.value
  return listFlat.value.filter(
    (c) =>
      c.cameraName.toLowerCase().includes(k) ||
      c.location.toLowerCase().includes(k) ||
      c.group.toLowerCase().includes(k)
  )
})

const treeGroups = computed(() => {
  const m = new Map()
  for (const c of filteredList.value) {
    if (!m.has(c.group)) m.set(c.group, [])
    m.get(c.group).push(c)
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
    case 16:
      return 'grid-cols-4'
    default:
      return 'grid-cols-2'
  }
})

function bindVideo(idx, el) {
  if (el instanceof HTMLVideoElement) {
    videoEls[idx] = el
  }
}

function resizeSlots(n) {
  for (let i = n; i < slots.value.length; i++) {
    stopSlot(i)
  }
  const prev = slots.value
  slots.value = Array.from({ length: n }, (_, i) => (i < prev.length ? prev[i] : null))
  slotLoading.value = Array(n).fill(false)
  slotError.value = Array(n).fill('')
  sessions.value = Array(n).fill(null)
  if (selectedSlot.value >= n) {
    selectedSlot.value = 0
  }
}

function setLayout(n) {
  gridMode.value = n
}

watch(gridMode, (m) => {
  resizeSlots(m)
})

const toggleGroup = (name) => {
  const next = new Set(expandedGroups.value)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  expandedGroups.value = next
}

async function loadList() {
  try {
    const r = await appCameraStreamGetGroupedList()
    const groups = r?.data?.groups ?? r?.data?.data?.groups ?? r?.groups
    if (!groups) {
      ElMessage.error(r?.message || r?.data?.message || '加载列表失败')
      return
    }
    const items = []
    for (const g of groups) {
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
    expandedGroups.value = new Set(items.map((x) => x.group))
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  }
}

function onDragStart(cam, ev) {
  ev.dataTransfer?.setData('application/json', JSON.stringify(cam))
}

function onDragOverCell(idx) {
  dragHoverIndex.value = idx
  selectedSlot.value = idx
}

function onDragLeaveCell(idx) {
  if (dragHoverIndex.value === idx) {
    dragHoverIndex.value = null
  }
}

function onDrop(idx, ev) {
  dragHoverIndex.value = null
  const raw = ev.dataTransfer?.getData('application/json')
  if (!raw) return
  try {
    const cam = JSON.parse(raw)
    playSlot(idx, cam)
  } catch {
    /* ignore */
  }
}

function playToSelected(cam) {
  playSlot(selectedSlot.value, cam)
}

function stopSlot(idx) {
  sessions.value[idx]?.close()
  sessions.value[idx] = null
  const v = videoEls[idx]
  if (v) {
    v.srcObject = null
  }
  slotLoading.value[idx] = false
  slotError.value[idx] = ''
}

async function playSlot(idx, cam) {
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
    const r = await appCameraStreamPlay(cam.id)
    if (r?.code !== undefined && r?.code !== 0) {
      throw new Error(r?.message || 'Play 失败')
    }
    const webrtcUrl = r?.data?.webrtcUrl
    if (!webrtcUrl) {
      throw new Error('未返回 webrtcUrl')
    }
    const { playHttpUrl, webrtcStreamUrl } = srsPlayParamsFromBackendWebrtcUrl(webrtcUrl)
    const handle = await connectSrsWhepToVideo(playHttpUrl, webrtcStreamUrl, video)
    sessions.value[idx] = handle
    slotError.value[idx] = ''
  } catch (e) {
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
  if (isVideoFullscreen.value) {
    exitVideoFullscreen()
  }
  for (let i = 0; i < sessions.value.length; i++) {
    stopSlot(i)
  }
})
</script>

<style scoped lang="less">
.camera-page-card {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    border-radius: inherit;
  }
}

.camera-page-card-title {
  flex-shrink: 0;
  font-size: var(--app-page-title-font-size);
  font-weight: bold;
  color: #333;
  text-align: left;
  margin: 0 0 var(--app-page-title-margin-bottom);
}

.camera-page-body {
  display: flex;
  flex: 1;
  gap: var(--camera-page-body-gap);
  min-height: 0;
}

.camera-page-aside {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  width: var(--camera-page-aside-width);
  min-height: 0;
  padding: var(--camera-page-panel-padding);
  overflow: hidden;
  border-radius: var(--camera-page-panel-radius);
  background: #f7f9fc;
  border: 1px solid #e8ecf2;
}

.camera-page-main {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: var(--camera-page-panel-padding);
  overflow: hidden;
  border-radius: var(--camera-page-panel-radius);
  background: #f7f9fc;
  border: 1px solid #e8ecf2;
}

.camera-page-aside-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  margin-top: var(--app-page-title-margin-bottom);
  overflow-y: auto;
}

.camera-page-main-header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: var(--app-page-title-margin-bottom);
}

.camera-page-main-header__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: calc(12 * 100vw / var(--design-w));
}

.camera-page-main-header__actions :deep(.el-button) {
  margin: 0;
}

.camera-page-config-btn {
  height: calc(40 * 100vh / var(--design-h));
  padding: 0 calc(20 * 100vw / var(--design-w));
  font-size: calc(15 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
}

.camera-page-fullscreen-btn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: calc(40 * 100vw / var(--design-w));
  height: calc(40 * 100vh / var(--design-h));
  padding: 0;
  cursor: pointer;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: calc(8 * 100vw / var(--design-w));
  transition: background 0.2s ease;

  :deep(svg),
  :deep(.iconify) {
    font-size: calc(18 * 100vw / var(--design-w));
    color: #606266;
  }

  &:hover {
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary-light-5);

    :deep(svg),
    :deep(.iconify) {
      color: var(--el-color-primary);
    }
  }
}

.camera-page-layout-toolbar {
  display: inline-flex;
  align-items: center;
  gap: calc(4 * 100vw / var(--design-w));
  padding: calc(4 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: calc(8 * 100vw / var(--design-w));
}

.camera-page-layout-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: calc(6 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: calc(6 * 100vw / var(--design-w));
  transition:
    background 0.2s ease,
    color 0.2s ease;

  :deep(svg),
  :deep(.iconify) {
    font-size: calc(18 * 100vw / var(--design-w));
    color: #606266;
  }

  &:hover {
    background: var(--el-color-primary-light-9);
  }

  &.is-active {
    background: var(--el-color-primary-light-9);

    :deep(svg),
    :deep(.iconify) {
      color: var(--el-color-primary);
    }
  }
}

.camera-page-main-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.camera-page-main-content:fullscreen,
.camera-page-main-content:-webkit-full-screen {
  box-sizing: border-box;
  display: flex;
  width: 100%;
  height: 100%;
  padding: calc(12 * 100vw / var(--design-w));
  background: #0f172a;
  flex-direction: column;

  .video-grid {
    flex: 1;
    min-height: 0;
    border-color: rgb(255 255 255 / 12%);
    background: #0f172a;
  }
}

.camera-page-fullscreen-btn.is-active {
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary);

  :deep(svg),
  :deep(.iconify) {
    color: var(--el-color-primary);
  }
}

.video-grid {
  display: grid;
  flex: 1;
  gap: calc(8 * 100vw / var(--design-w));
  min-height: 0;
  padding: calc(8 * 100vw / var(--design-w));
  overflow: hidden;
  background: #fff;
  border: 1px solid #e8ecf2;
  border-radius: var(--camera-page-panel-radius);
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

.grid-cols-4 {
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(4, 1fr);
}

.video-box {
  position: relative;
  box-sizing: border-box;
  min-height: calc(80 * 100vh / var(--design-h));
  overflow: hidden;
  cursor: pointer;
  background: #1a2332 center / cover no-repeat;
  border: 2px solid transparent;
  border-radius: calc(6 * 100vw / var(--design-w));
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;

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
    animation: camera-spin 0.8s linear infinite;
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
    pointer-events: none;
  }
}

.video-box--active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary-light-7);
}

.video-box--playing {
  border-color: transparent;
}

.tree-empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  font-size: calc(13 * 100vw / var(--design-w));
  color: var(--el-text-color-placeholder);
  text-align: center;
}

.tree-group {
  margin-bottom: calc(6 * 100vh / var(--design-h));
}

.tree-group-title {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 600;
  color: #334155;
  cursor: pointer;
  border-radius: calc(8 * 100vw / var(--design-w));
  user-select: none;

  &:hover {
    background: #e8f1fe;
  }

  .twist {
    font-size: calc(14 * 100vw / var(--design-w));
    transition: transform 0.2s ease;
  }

  .twist.open {
    transform: rotate(90deg);
  }
}

.tree-group-count {
  margin-left: auto;
  font-size: calc(11 * 100vw / var(--design-w));
  font-weight: 500;
  color: #94a3b8;
}

.tree-list {
  margin: 0;
  padding: 0 0 calc(4 * 100vh / var(--design-h)) calc(18 * 100vw / var(--design-w));
  list-style: none;
}

.tree-leaf {
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(4 * 100vh / var(--design-h));
  cursor: grab;
  border: 1px solid transparent;
  border-radius: calc(8 * 100vw / var(--design-w));
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:hover {
    background: #e8f1fe;
    border-color: var(--el-color-primary-light-5);
  }

  &:active {
    cursor: grabbing;
  }
}

.leaf-name {
  display: block;
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 600;
  color: #1e293b;
}

.leaf-loc {
  display: block;
  margin-top: calc(2 * 100vh / var(--design-h));
  font-size: calc(11 * 100vw / var(--design-w));
  color: #94a3b8;
}

.camera-page-search {
  flex-shrink: 0;
}

.camera-page-search-input {
  width: 100%;

  :deep(.el-input__suffix) {
    display: flex;
    align-items: center;
  }

  :deep(.camera-page-search-input__icon) {
    font-size: var(--camera-page-search-icon-size);
    color: var(--el-text-color-placeholder);

    svg {
      width: 1em;
      height: 1em;
    }

    &:hover {
      color: var(--el-color-primary);
    }
  }
}

@keyframes camera-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
