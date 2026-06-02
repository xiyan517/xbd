<template>
  <div class="cockpit-viewport" v-loading="loading" element-loading-background="rgba(3, 10, 20, 0.75)">
    <div class="screen cockpit-board-screen" :style="stageStyle">
      <header class="header">
        <div class="brand">
          <div class="mark">{{ brandMark }}</div>
          <div>小保当<small>XIAO BAO DANG</small></div>
        </div>
        <h1 class="title">{{ title }}</h1>
        <div class="time">
          <div>{{ displayTime }}</div>
          <el-button link class="board-back" @click="goHome">返回座舱</el-button>
        </div>
      </header>
      <nav class="tabs">
        <div
          v-for="tab in tabs"
          :key="tab.code"
          class="tab"
          :class="{ active: tab.code === activeCode }"
          @click="goTab(tab)"
        >
          {{ tab.name }}
        </div>
      </nav>
      <main class="board-main">
        <slot></slot>
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCockpitScale } from '../hooks/useCockpitScale'

defineProps({
  title: { type: String, required: true },
  activeCode: { type: String, required: true },
  loading: { type: Boolean, default: false }
})

const router = useRouter()
const { stageStyle } = useCockpitScale()
const tick = ref(Date.now())
let timer = null

const tabs = [
  { code: 'production-task', name: '生产任务', path: '/cockpit' },
  { code: 'alarm', name: '智能报警', path: '/cockpit/board/alarm' },
  { code: 'yield', name: '产量产率', path: '/cockpit/board/yield' },
  { code: 'fine-coal', name: '精煤产率', path: '/cockpit/board/fine-coal' },
  { code: 'equipment', name: '设备健康', path: '/cockpit/board/equipment' },
  { code: 'energy', name: '能耗分析', path: '/cockpit/board/energy' }
]

const brandMark = '小'
const displayTime = computed(() => {
  const d = new Date(tick.value)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
})

function goHome() {
  router.push('/cockpit')
}

function goTab(tab) {
  if (tab.path) router.push(tab.path)
}

onMounted(() => {
  timer = window.setInterval(() => {
    tick.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<style scoped lang="less">
@import '../styles/dashboard.less';
@import '../styles/board.less';

.board-back {
  color: #8ecfff !important;
  font-size: 13px;
  margin-top: 4px;
}

.cockpit-board-screen .board-main {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
</style>
