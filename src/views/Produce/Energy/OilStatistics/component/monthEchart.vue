<template>
  <div ref="chartRef" class="ws-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { cockpitOilStatistics } from '@/api/cockpit.js'
import {
  buildOilChartOption,
  createChartController,
  createOilBarSeries,
  createOilLineSeries,
  OIL_PER_LINE_COLOR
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
      data: { sumOil: null, oilPer: null }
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
    target.sumOil = row.sumOil
    target.oilPer = row.oilPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = createOilBarSeries(
    '用油量',
    dataList.map((item) => item.data.sumOil)
  )
  const lineSeries = createOilLineSeries(
    '吨煤油耗',
    dataList.map((item) => item.data.oilPer),
    OIL_PER_LINE_COLOR
  )

  return buildOilChartOption(xLabels, {
    legendData: [barSeries.name, lineSeries.name],
    series: [barSeries, lineSeries]
  })
}

function ReloadData(search) {
  const dataList = buildMonthList(search)

  cockpitOilStatistics(search)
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
.ws-chart {
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}
</style>
