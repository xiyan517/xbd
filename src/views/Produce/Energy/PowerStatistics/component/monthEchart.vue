<template>
  <div ref="chartRef" class="ps-chart"></div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { GetEnergyPowers } from '@/api/energy.js'
import {
  buildPowerChartOption,
  createChartController,
  createPowerBarSeries,
  createPowerLineSeries,
  POWER_PER_LINE_COLOR
} from './chartCommon.js'

const chartRef = ref(null)
const chartCtrl = createChartController(chartRef)

const POWER_FIELDS = [
  { key: 'sumHighPower', name: '峰时电量', colorKey: 'peak' },
  { key: 'sumLowPower', name: '谷时电量', colorKey: 'valley' },
  { key: 'sumNormalPower', name: '平时电量', colorKey: 'normal' }
]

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
      data: { sumHighPower: null, sumLowPower: null, sumNormalPower: null, powerPer: null }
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
    target.sumHighPower = row.sumHighPower
    target.sumLowPower = row.sumLowPower
    target.sumNormalPower = row.sumNormalPower
    target.powerPer = row.powerPer
  })
}

function buildChartOption(dataList) {
  const xLabels = dataList.map((item) => item.date)
  const barSeries = POWER_FIELDS.map((field) =>
    createPowerBarSeries(
      field.name,
      '月统计',
      dataList.map((item) => item.data[field.key]),
      field.colorKey
    )
  )
  const lineSeries = createPowerLineSeries(
    '吨煤电耗',
    dataList.map((item) => item.data.powerPer),
    POWER_PER_LINE_COLOR
  )

  return buildPowerChartOption(xLabels, {
    legendData: [...barSeries.map((s) => s.name), lineSeries.name],
    series: [...barSeries, lineSeries]
  })
}

function ReloadData(search) {
  const dataList = buildMonthList(search)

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
