<template>
  <div v-if="groups.length" class="report-charts">
    <div v-for="group in groups" :key="group.id" class="report-charts__group preview-section">
      <div class="preview-section__title">{{ group.title }}</div>
      <div class="report-charts__grid">
        <div
          v-for="chart in group.charts"
          :key="chart.key"
          class="report-charts__item"
        >
          <div class="report-charts__chart-title">{{ chart.title }}</div>
          <div
            :ref="(el) => registerChartRef(`${group.id}-${chart.key}`, el)"
            class="report-charts__canvas"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  groups: { type: Array, default: () => [] },
  /** 所在步骤可见时再初始化，避免 v-show 隐藏时宽度为 0 */
  visible: { type: Boolean, default: true },
})

const MIN_CHART_WIDTH = 200
const chartRefMap = new Map()
const chartOptionMap = new Map()
const chartInstanceMap = new Map()
const resizeObserverMap = new Map()

function buildOptionMap() {
  chartOptionMap.clear()
  for (const group of props.groups ?? []) {
    for (const chart of group.charts ?? []) {
      const key = `${group.id}-${chart.key}`
      if (chart.option) chartOptionMap.set(key, chart.option)
    }
  }
}

function disposeChart(key) {
  const instance = chartInstanceMap.get(key)
  if (instance) {
    instance.dispose()
    chartInstanceMap.delete(key)
  }
}

function disposeAllCharts() {
  chartInstanceMap.forEach((instance) => instance.dispose())
  chartInstanceMap.clear()
}

function mountChart(key) {
  if (!props.visible) return

  const el = chartRefMap.get(key)
  const option = chartOptionMap.get(key)
  if (!el || !option) return

  if (el.clientWidth < MIN_CHART_WIDTH) return

  let instance = chartInstanceMap.get(key)
  if (!instance) {
    instance = echarts.init(el)
    chartInstanceMap.set(key, instance)
  }
  instance.setOption(option, true)
  instance.resize()
}

function observeChartEl(key, el) {
  const prevObserver = resizeObserverMap.get(key)
  if (prevObserver) {
    prevObserver.disconnect()
    resizeObserverMap.delete(key)
  }

  if (!el) {
    chartRefMap.delete(key)
    disposeChart(key)
    return
  }

  chartRefMap.set(key, el)

  const observer = new ResizeObserver(() => {
    mountChart(key)
  })
  observer.observe(el)
  resizeObserverMap.set(key, observer)
  mountChart(key)
}

function registerChartRef(key, el) {
  observeChartEl(key, el)
}

function syncCharts() {
  buildOptionMap()

  const validKeys = new Set(chartOptionMap.keys())
  chartInstanceMap.forEach((_, key) => {
    if (!validKeys.has(key)) disposeChart(key)
  })

  if (!props.visible) {
    disposeAllCharts()
    return
  }

  nextTick(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        validKeys.forEach((key) => mountChart(key))
      })
    })
  })
}

function scheduleSyncWhenVisible() {
  if (!props.visible) {
    disposeAllCharts()
    return
  }
  syncCharts()
}

watch(() => props.groups, scheduleSyncWhenVisible, { deep: true })
watch(() => props.visible, scheduleSyncWhenVisible)

onMounted(scheduleSyncWhenVisible)

onBeforeUnmount(() => {
  resizeObserverMap.forEach((observer) => observer.disconnect())
  resizeObserverMap.clear()
  chartRefMap.clear()
  disposeAllCharts()
})

defineExpose({ syncCharts: scheduleSyncWhenVisible })
</script>

<style scoped lang="less">
.report-charts {
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  width: 100%;
  min-width: 0;
}

.report-charts__group {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.report-charts__grid {
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  width: 100%;
  min-width: 0;
}

.report-charts__item {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  border: 1px solid #000;
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  background: #fff;
}

.report-charts__chart-title {
  margin-bottom: calc(8 * 100vh / var(--design-h));
  text-align: center;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 700;
  color: #000;
}

.report-charts__canvas {
  display: block;
  width: 100%;
  min-width: 0;
  height: calc(280 * 100vh / var(--design-h));
  min-height: 240px;
  box-sizing: border-box;
}
</style>
