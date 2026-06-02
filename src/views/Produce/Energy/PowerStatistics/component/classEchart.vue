<template>
  <div ref="chartRef" class="ps-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { GetEnergyPowers } from '@/api/energy.js'
import {
  SHIFT_LINE_COLORS,
  buildPowerChartOption,
  createChartController,
  createPowerBarSeries,
  createPowerLineSeries
} from './chartCommon.js'

const chartRef = ref(null)
const chartCtrl = createChartController(chartRef)

const SHIFTS = [
  { key: 'morning', label: '早班', match: '早班' },
  { key: 'noon', label: '中班', match: '中班' },
  { key: 'evening', label: '晚班', match: '晚班' }
]

const POWER_TYPES = [
  { key: 'sumHighPower', suffix: '峰时', colorKey: 'peak' },
  { key: 'sumLowPower', suffix: '谷时', colorKey: 'valley' },
  { key: 'sumNormalPower', suffix: '平时', colorKey: 'normal' }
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
        morning: { sumHighPower: null, sumLowPower: null, sumNormalPower: null, powerPer: null },
        noon: { sumHighPower: null, sumLowPower: null, sumNormalPower: null, powerPer: null },
        evening: { sumHighPower: null, sumLowPower: null, sumNormalPower: null, powerPer: null }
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
    target.sumHighPower = row.sumHighPower
    target.sumLowPower = row.sumLowPower
    target.sumNormalPower = row.sumNormalPower
    target.powerPer = row.powerPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = []
  const lineSeries = []

  SHIFTS.forEach((shift) => {
    POWER_TYPES.forEach((type) => {
      barSeries.push(
        createPowerBarSeries(
          `${shift.label}${type.suffix}`,
          shift.label,
          dataList.map((item) => item.data[shift.key][type.key]),
          type.colorKey
        )
      )
    })
    lineSeries.push(
      createPowerLineSeries(
        `${shift.label}吨煤电耗`,
        dataList.map((item) => item.data[shift.key].powerPer),
        SHIFT_LINE_COLORS[SHIFTS.indexOf(shift)]
      )
    )
  })

  return buildPowerChartOption(xLabels, {
    legendData: [...barSeries, ...lineSeries].map((s) => s.name),
    legendScroll: true,
    gridTop: 92,
    series: [...barSeries, ...lineSeries]
  })
}

function ReloadData(search) {
  const dataList = buildDateList(search)

  GetEnergyPowers(search)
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
.ps-chart {
  width: 100%;
  height: 100%;
  min-height: calc(180 * 100vh / var(--design-h));
}
</style>
