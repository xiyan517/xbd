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

function buildYearList(search) {
  const list = []
  const startYear = parseInt(search.dateRange[0], 10)
  const endYear = parseInt(search.dateRange[1], 10)

  for (let year = startYear; year <= endYear; year += 1) {
    list.push({
      date: String(year),
      data: { sumHighPower: null, sumLowPower: null, sumNormalPower: null, powerPer: null }
    })
  }

  return list
}

function fillDataList(dataList, rows) {
  const dateMap = new Map(dataList.map((item, index) => [item.date, index]))
  rows.forEach((row) => {
    const dataIndex = dateMap.get(String(row.year))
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
      '年统计',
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
  const dataList = buildYearList(search)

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
