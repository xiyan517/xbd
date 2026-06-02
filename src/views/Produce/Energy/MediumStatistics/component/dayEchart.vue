<template>
  <div ref="chartRef" class="ms-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { GetEnergyInfos } from '@/api/energy.js'
import {
  MEDIUM_PER_LINE_COLOR,
  buildMediumChartOption,
  createChartController,
  createMediumBarSeries,
  createMediumLineSeries
} from './chartCommon.js'

const chartRef = ref(null)
const chartCtrl = createChartController(chartRef)

function buildDateList(search) {
  const list = []
  const startDate = new Date(search.dateRange[0])
  const endDate = new Date(search.dateRange[1])
  const currentDate = new Date(startDate)

  while (currentDate <= endDate) {
    list.push({
      date: currentDate.toISOString().slice(0, 10),
      data: { sumMedium: null, mediumPer: null }
    })
    currentDate.setDate(currentDate.getDate() + 1)
  }

  return list
}

function fillDataList(dataList, rows, dateKey = 'day') {
  const dateMap = new Map(dataList.map((item, index) => [item.date, index]))
  rows.forEach((row) => {
    const dataIndex = dateMap.get(row[dateKey])
    if (dataIndex === undefined) return
    const target = dataList[dataIndex].data
    target.sumMedium = row.sumMedium
    target.mediumPer = row.mediumPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = createMediumBarSeries(
    '介质消耗量',
    dataList.map((item) => item.data.sumMedium)
  )
  const lineSeries = createMediumLineSeries(
    '入洗吨煤介耗',
    dataList.map((item) => item.data.mediumPer),
    MEDIUM_PER_LINE_COLOR
  )

  return buildMediumChartOption(xLabels, {
    legendData: [barSeries.name, lineSeries.name],
    series: [barSeries, lineSeries]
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
.ms-chart {
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}
</style>
