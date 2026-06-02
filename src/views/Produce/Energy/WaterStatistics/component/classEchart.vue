<template>
  <div ref="chartRef" class="ws-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { GetEnergyInfos } from '@/api/energy.js'
import {
  SHIFT_BAR_THEMES,
  SHIFT_LINE_COLORS,
  buildWaterChartOption,
  createChartController,
  createShiftBarSeries,
  createWaterLineSeries
} from './chartCommon.js'

const chartRef = ref(null)
const chartCtrl = createChartController(chartRef)

const SHIFTS = [
  { key: 'morning', label: '早班' },
  { key: 'noon', label: '中班' },
  { key: 'evening', label: '晚班' }
]

function buildDateList(search) {
  const list = []
  const startDate = new Date(search.dateRange[0])
  const endDate = new Date(search.dateRange[1])
  const currentDate = new Date(startDate)

  while (currentDate <= endDate) {
    list.push({
      date: currentDate.toISOString().slice(0, 10),
      data: {
        morning: { sumWater: null, waterPer: null },
        noon: { sumWater: null, waterPer: null },
        evening: { sumWater: null, waterPer: null }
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
    target.sumWater = row.sumWater
    target.waterPer = row.waterPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = SHIFTS.map((shift, index) =>
    createShiftBarSeries(
      `${shift.label}用水量`,
      dataList.map((item) => item.data[shift.key].sumWater),
      SHIFT_BAR_THEMES[index]
    )
  )
  const lineSeries = SHIFTS.map((shift, index) =>
    createWaterLineSeries(
      `${shift.label}吨煤水耗`,
      dataList.map((item) => item.data[shift.key].waterPer),
      SHIFT_LINE_COLORS[index]
    )
  )

  return buildWaterChartOption(xLabels, {
    legendData: [...barSeries, ...lineSeries].map((s) => s.name),
    legendScroll: true,
    gridTop: 92,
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
.ws-chart {
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}
</style>
