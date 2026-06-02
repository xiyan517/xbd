<template>
  <div ref="chartRef" class="fs-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { GetEnergyInfos } from '@/api/energy.js'
import {
  AGENT_A_THEME,
  AGENT_B_THEME,
  buildAgentChartOption,
  createAgentLineSeries,
  createChartController,
  createStackAgentBarSeries
} from './chartCommon.js'

const chartRef = ref(null)
const chartCtrl = createChartController(chartRef)

const SHIFTS = [
  { key: 'morning', label: '早班' },
  { key: 'noon', label: '中班' },
  { key: 'evening', label: '晚班' }
]

const FOAMING_PER_COLORS = ['#1890ff', '#36CFC9', '#597EF7']
const COLLECTOR_PER_COLORS = ['#FA8C16', '#FFC53D', '#FF7875']

function buildDateList(search) {
  const list = []
  const startDate = new Date(search.dateRange[0])
  const endDate = new Date(search.dateRange[1])
  const currentDate = new Date(startDate)

  while (currentDate <= endDate) {
    list.push({
      date: currentDate.toISOString().slice(0, 10),
      data: {
        morning: { sumFoaming: null, foamingPer: null, sumCollector: null, collectorPer: null },
        noon: { sumFoaming: null, foamingPer: null, sumCollector: null, collectorPer: null },
        evening: { sumFoaming: null, foamingPer: null, sumCollector: null, collectorPer: null }
      }
    })
    currentDate.setDate(currentDate.getDate() + 1)
  }

  return list
}

function fillDataList(dataList, rows) {
  const dateMap = new Map(dataList.map((item, index) => [item.date, index]))
  const shiftKeyMap = { 早班: 'morning', 中班: 'noon', 晚班: 'evening' }

  rows.forEach((row) => {
    const dataIndex = dateMap.get(row.day)
    const shiftKey = shiftKeyMap[row.shiftDetailName]
    if (dataIndex === undefined || !shiftKey) return
    const target = dataList[dataIndex].data[shiftKey]
    target.sumFoaming = row.sumFoaming
    target.foamingPer = row.foamingPer
    target.sumCollector = row.sumCollector
    target.collectorPer = row.collectorPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = []
  const lineSeries = []

  SHIFTS.forEach((shift) => {
    barSeries.push(
      createStackAgentBarSeries(
        `${shift.label}起泡剂用量`,
        shift.label,
        dataList.map((item) => item.data[shift.key].sumFoaming),
        AGENT_A_THEME
      ),
      createStackAgentBarSeries(
        `${shift.label}捕收剂用量`,
        shift.label,
        dataList.map((item) => item.data[shift.key].sumCollector),
        AGENT_B_THEME
      )
    )
  })

  SHIFTS.forEach((shift, index) => {
    lineSeries.push(
      createAgentLineSeries(
        `${shift.label}起泡剂吨煤药耗`,
        dataList.map((item) => item.data[shift.key].foamingPer),
        FOAMING_PER_COLORS[index]
      ),
      createAgentLineSeries(
        `${shift.label}捕收剂吨煤药耗`,
        dataList.map((item) => item.data[shift.key].collectorPer),
        COLLECTOR_PER_COLORS[index]
      )
    )
  })

  return buildAgentChartOption(xLabels, {
    legendData: [...barSeries, ...lineSeries].map((s) => s.name),
    legendScroll: true,
    gridTop: 100,
    series: [...barSeries, ...lineSeries]
  })
}

function ReloadData(search) {
  const dataList = buildDateList(search)

  GetEnergyInfos(search)
    .then((res) => {
      if (res.code !== 200) return
      fillDataList(dataList, res.data?.data ?? [])
      chartCtrl.render(buildChartOption(dataList))
    })
    .catch((err) => console.error('图表数据获取失败', err))
}

onBeforeUnmount(() => chartCtrl.dispose())

defineExpose({ ReloadData, resize: () => chartCtrl.resize() })
</script>

<style scoped lang="less">
.fs-chart {
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}
</style>
