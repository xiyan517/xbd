<template>
  <div v-if="chartData" class="report-charts">
    <div class="report-charts__grid">
      <div v-if="chartData.partition" class="report-chart-block">
        <div ref="chartD1Ref" class="report-chart"></div>
        <h3 class="report-chart-title">图 D.1&nbsp;&nbsp;分配曲线</h3>
      </div>

      <div v-if="chartData.washability" class="report-chart-block">
        <div ref="chartD2Ref" class="report-chart"></div>
        <h3 class="report-chart-title">图 D.2&nbsp;&nbsp;计算入料的可选性曲线</h3>
      </div>

      <div v-if="chartData.misplacedStage1" class="report-chart-block">
        <div ref="chartD3Ref" class="report-chart"></div>
        <h3 class="report-chart-title">图 D.3&nbsp;&nbsp;第一段的错配物曲线</h3>
      </div>

      <div v-if="chartData.misplacedStage2" class="report-chart-block">
        <div ref="chartD4Ref" class="report-chart"></div>
        <h3 class="report-chart-title">图 D.4&nbsp;&nbsp;第二段错配物曲线</h3>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  chartData: { type: Object, default: null },
})

const chartD1Ref = ref(null)
const chartD2Ref = ref(null)
const chartD3Ref = ref(null)
const chartD4Ref = ref(null)

const instances = []
let resizeObserver = null

const REPORT_LINE = {
  type: 'line',
  smooth: 0.35,
  symbol: 'none',
  lineStyle: { color: '#000', width: 1.5 },
  itemStyle: { color: '#000' },
}

const AXIS_NAME = {
  color: '#000',
  fontSize: 12,
  fontWeight: 600,
}

const AXIS_LABEL = {
  color: '#000',
  fontSize: 11,
}

const GRID_LINE = {
  show: true,
  lineStyle: { color: '#000', width: 0.5 },
}

function disposeCharts() {
  while (instances.length) {
    instances.pop()?.dispose()
  }
}

function initChart(el, option) {
  if (!el) return null
  const chart = echarts.init(el)
  chart.setOption(option)
  instances.push(chart)
  return chart
}

function buildPartitionOption(data) {
  const series = [
    {
      ...REPORT_LINE,
      name: data.isThree ? '第一段分配曲线' : '分配曲线',
      data: data.stage1,
    },
  ]
  if (data.isThree && data.stage2?.length) {
    series.push({
      ...REPORT_LINE,
      name: '第二段分配曲线',
      data: data.stage2,
    })
  }

  return {
    backgroundColor: '#fff',
    animation: false,
    grid: { left: 56, right: 24, top: 28, bottom: 48, containLabel: false },
    xAxis: {
      type: 'value',
      min: data.xMin ?? 1.2,
      max: data.xMax ?? 2.4,
      interval: 0.2,
      name: '密度 / (g/cm³)',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: AXIS_NAME,
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      interval: 10,
      name: '重产品分配率 / %',
      nameTextStyle: { ...AXIS_NAME, padding: [0, 0, 0, 8] },
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    series,
    graphic: series.map((item, idx) => {
      const pts = item.data
      if (!pts?.length) return null
      const mid = pts[Math.floor(pts.length / 2)]
      return {
        type: 'text',
        left: idx === 0 ? '58%' : '22%',
        top: idx === 0 ? '38%' : '52%',
        style: {
          text: item.name,
          fill: '#000',
          fontSize: 12,
        },
        silent: true,
      }
    }).filter(Boolean),
  }
}

function buildWashabilityOption(data) {
  const mData = data.mCurve.map((p) => [p.ash, p.yield])
  const dData = data.deltaCurve.map((p) => [p.density, p.yield])

  return {
    backgroundColor: '#fff',
    animation: false,
    grid: { left: 56, right: 56, top: 36, bottom: 48, containLabel: false },
    xAxis: [
      {
        type: 'value',
        min: 0,
        max: data.maxAsh,
        interval: 5,
        name: '灰分量 / %',
        nameLocation: 'middle',
        nameGap: 28,
        nameTextStyle: AXIS_NAME,
        axisLine: { lineStyle: { color: '#000' } },
        axisTick: { lineStyle: { color: '#000' } },
        axisLabel: AXIS_LABEL,
        splitLine: GRID_LINE,
      },
      {
        type: 'value',
        min: data.dmax,
        max: data.dmin,
        interval: 0.2,
        name: '密度 / (g/cm³)',
        nameLocation: 'middle',
        nameGap: 28,
        nameTextStyle: AXIS_NAME,
        position: 'top',
        axisLine: { lineStyle: { color: '#000' } },
        axisTick: { lineStyle: { color: '#000' } },
        axisLabel: AXIS_LABEL,
        splitLine: { show: false },
      },
    ],
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      interval: 10,
      inverse: true,
      name: '浮物累计产率 / %',
      nameTextStyle: { ...AXIS_NAME, padding: [0, 0, 0, 8] },
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    series: [
      {
        ...REPORT_LINE,
        name: 'M 曲线',
        xAxisIndex: 0,
        data: mData,
      },
      {
        ...REPORT_LINE,
        name: 'δ 曲线',
        xAxisIndex: 1,
        data: dData,
      },
    ],
    graphic: [
      {
        type: 'text',
        left: '46%',
        top: '42%',
        style: { text: 'M 曲线', fill: '#000', fontSize: 12 },
        silent: true,
      },
      {
        type: 'text',
        left: '62%',
        top: '58%',
        style: { text: 'δ 曲线', fill: '#000', fontSize: 12 },
        silent: true,
      },
    ],
  }
}

function buildMisplacedStage1Option(data) {
  return {
    backgroundColor: '#fff',
    animation: false,
    grid: { left: 56, right: 24, top: 28, bottom: 48, containLabel: false },
    xAxis: {
      type: 'value',
      min: data.xMin,
      max: data.xMax,
      interval: 0.2,
      name: '密度 / (g/cm³)',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: AXIS_NAME,
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: data.yMax,
      interval: data.yInterval,
      name: '错配物含量(占本段入料) / %',
      nameTextStyle: { ...AXIS_NAME, padding: [0, 0, 0, 8] },
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    series: [
      { ...REPORT_LINE, name: '轻产品中的沉物', data: data.contamination },
      { ...REPORT_LINE, name: '重产品中的浮物', data: data.loss },
      { ...REPORT_LINE, name: '合计', data: data.total },
    ],
  }
}

function buildMisplacedStage2Option(data) {
  const markLineData = []
  if (data.equalErrorDensity != null) {
    markLineData.push({
      xAxis: data.equalErrorDensity,
      label: {
        show: true,
        formatter: `等误密度 ${data.equalErrorDensity.toFixed(3)}`,
        color: '#000',
        fontSize: 11,
      },
    })
  }
  if (data.separationDensity != null) {
    markLineData.push({
      xAxis: data.separationDensity,
      label: {
        show: true,
        formatter: `分配密度 ${data.separationDensity.toFixed(3)}`,
        color: '#000',
        fontSize: 11,
      },
    })
  }

  return {
    backgroundColor: '#fff',
    animation: false,
    grid: { left: 56, right: 24, top: 36, bottom: 48, containLabel: false },
    xAxis: {
      type: 'value',
      min: data.xMin,
      max: data.xMax,
      interval: 0.1,
      name: '密度 / (g/cm³)',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: AXIS_NAME,
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: data.yMax,
      interval: 10,
      name: '错配物含量（占入料）/ %',
      nameTextStyle: { ...AXIS_NAME, padding: [0, 0, 0, 8] },
      axisLine: { lineStyle: { color: '#000' } },
      axisTick: { lineStyle: { color: '#000' } },
      axisLabel: AXIS_LABEL,
      splitLine: GRID_LINE,
    },
    series: [
      { ...REPORT_LINE, name: '污染曲线', data: data.contamination },
      { ...REPORT_LINE, name: '损失曲线', data: data.loss },
      {
        ...REPORT_LINE,
        name: '错配物曲线',
        data: data.total,
        markLine: markLineData.length
          ? {
              symbol: 'none',
              lineStyle: { color: '#000', type: 'solid', width: 1 },
              data: markLineData,
            }
          : undefined,
      },
    ],
  }
}

function renderCharts() {
  disposeCharts()
  const data = props.chartData
  if (!data) return

  if (data.partition && chartD1Ref.value) {
    initChart(chartD1Ref.value, buildPartitionOption(data.partition))
  }
  if (data.washability && chartD2Ref.value) {
    initChart(chartD2Ref.value, buildWashabilityOption(data.washability))
  }
  if (data.misplacedStage1 && chartD3Ref.value) {
    initChart(chartD3Ref.value, buildMisplacedStage1Option(data.misplacedStage1))
  }
  if (data.misplacedStage2 && chartD4Ref.value) {
    initChart(chartD4Ref.value, buildMisplacedStage2Option(data.misplacedStage2))
  }

  instances.forEach((chart) => chart.resize())
  observeChartResize()
}

function handleResize() {
  instances.forEach((chart) => chart.resize())
}

function observeChartResize() {
  if (typeof ResizeObserver === 'undefined') return
  if (!resizeObserver) {
    resizeObserver = new ResizeObserver(() => handleResize())
  }
  resizeObserver.disconnect()
  ;[chartD1Ref, chartD2Ref, chartD3Ref, chartD4Ref].forEach((refItem) => {
    if (refItem.value) resizeObserver.observe(refItem.value)
  })
}

watch(
  () => props.chartData,
  () => {
    nextTick(renderCharts)
  },
  { deep: true },
)

onMounted(() => {
  nextTick(renderCharts)
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  resizeObserver?.disconnect()
  resizeObserver = null
  disposeCharts()
})

defineExpose({ renderCharts })
</script>

<style scoped lang="less">
.report-charts {
  margin-top: calc(28 * 100vh / var(--design-h));
}

.report-charts__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: calc(28 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w));
}

.report-chart-block {
  min-width: 0;
}

.report-chart {
  width: 100%;
  aspect-ratio: 1 / 1;
  background: #fff;
}

.report-chart-title {
  margin: calc(10 * 100vh / var(--design-h)) 0 0;
  text-align: center;
  font-size: var(--report-title-font-size, 15px);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #000;
}

@media (max-width: 900px) {
  .report-charts__grid {
    grid-template-columns: 1fr;
  }
}
</style>
