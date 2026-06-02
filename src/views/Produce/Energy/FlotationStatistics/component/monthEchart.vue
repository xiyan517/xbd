<template>
  <div ref="chartRef" class="fs-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { GetEnergyInfos } from '@/api/energy.js'
import {
  AGENT_A_LINE,
  AGENT_A_THEME,
  AGENT_B_LINE,
  AGENT_B_THEME,
  buildAgentChartOption,
  createAgentBarSeries,
  createAgentLineSeries,
  createChartController
} from './chartCommon.js'

const chartRef = ref(null)
const chartCtrl = createChartController(chartRef)

function buildMonthList(search) {
  const list = []
  const startDate = new Date(search.dateRange[0])
  const endDate = new Date(search.dateRange[1])
  let currentMonth = startDate.getMonth()
  let currentYear = startDate.getFullYear()

  while (
    currentYear < endDate.getFullYear() ||
    (currentYear === endDate.getFullYear() && currentMonth <= endDate.getMonth())
  ) {
    list.push({
      date: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`,
      data: { sumFoaming: null, foamingPer: null, sumCollector: null, collectorPer: null }
    })
    currentMonth += 1
    if (currentMonth > 11) {
      currentMonth = 0
      currentYear += 1
    }
  }

  return list
}

function fillDataList(dataList, rows) {
  const dateMap = new Map(dataList.map((item, index) => [item.date, index]))
  rows.forEach((row) => {
    const dataIndex = dateMap.get(row.month)
    if (dataIndex === undefined) return
    const target = dataList[dataIndex].data
    target.sumFoaming = row.sumFoaming
    target.foamingPer = row.foamingPer
    target.sumCollector = row.sumCollector
    target.collectorPer = row.collectorPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = [
    createAgentBarSeries(
      '起泡剂用量',
      dataList.map((item) => item.data.sumFoaming),
      AGENT_A_THEME
    ),
    createAgentBarSeries(
      '捕收剂用量',
      dataList.map((item) => item.data.sumCollector),
      AGENT_B_THEME
    )
  ]
  const lineSeries = [
    createAgentLineSeries(
      '起泡剂吨煤药耗',
      dataList.map((item) => item.data.foamingPer),
      AGENT_A_LINE
    ),
    createAgentLineSeries(
      '捕收剂吨煤药耗',
      dataList.map((item) => item.data.collectorPer),
      AGENT_B_LINE
    )
  ]

  return buildAgentChartOption(xLabels, {
    legendData: [...barSeries, ...lineSeries].map((s) => s.name),
    series: [...barSeries, ...lineSeries]
  })
}

function ReloadData(search) {
  const dataList = buildMonthList(search)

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
