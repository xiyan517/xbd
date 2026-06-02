import * as echarts from 'echarts'

export const cockpitAxisStyle = {
  axisLine: { lineStyle: { color: 'rgba(180,220,255,.35)' } },
  axisLabel: { color: 'rgba(200,230,255,.75)', fontSize: 12 },
  splitLine: { show: false }
}

export const cockpitYAxisStyle = {
  axisLine: { show: false },
  axisLabel: { color: 'rgba(200,230,255,.75)', fontSize: 12 },
  splitLine: { lineStyle: { color: 'rgba(180,220,255,.12)' } }
}

export function buildBeltTrendOption(categories, values) {
  return {
    grid: { left: 45, right: 25, top: 35, bottom: 35 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    xAxis: {
      type: 'category',
      data: categories,
      ...cockpitAxisStyle
    },
    yAxis: {
      type: 'value',
      name: 't/h',
      nameTextStyle: { color: 'rgba(200,230,255,.6)', fontSize: 11 },
      ...cockpitYAxisStyle
    },
    series: [
      {
        type: 'line',
        smooth: true,
        data: values,
        lineStyle: { width: 3, color: '#3aa6ff' },
        itemStyle: { color: '#55d6ff' },
        symbolSize: 6,
        areaStyle: {
          opacity: 0.18,
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(58,166,255,.55)' },
            { offset: 1, color: 'rgba(58,166,255,0)' }
          ])
        }
      }
    ]
  }
}

export function initCockpitChart(el, option) {
  if (!el) return null
  const chart = echarts.init(el)
  chart.setOption(option)
  return chart
}

export function buildLineTrendOption(categories, values, name = '', unit = '') {
  return buildBeltTrendOption(categories, values).series
    ? {
        ...buildBeltTrendOption(categories, values),
        yAxis: {
          type: 'value',
          name: unit,
          nameTextStyle: { color: 'rgba(200,230,255,.6)', fontSize: 11 },
          ...cockpitYAxisStyle
        },
        series: [
          {
            name,
            type: 'line',
            smooth: true,
            data: values,
            lineStyle: { width: 2, color: '#3aa6ff' },
            itemStyle: { color: '#55d6ff' },
            areaStyle: { opacity: 0.12, color: 'rgba(58,166,255,.4)' }
          }
        ]
      }
    : buildBeltTrendOption(categories, values)
}

export function buildPieOption(items) {
  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    legend: {
      bottom: 0,
      textStyle: { color: 'rgba(200,230,255,.75)', fontSize: 11 }
    },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '45%'],
        data: items,
        label: { color: '#d4ecff', fontSize: 11 },
        itemStyle: {
          borderColor: '#061528',
          borderWidth: 2
        }
      }
    ],
    color: ['#3aa6ff', '#5dffb0', '#ffb347', '#ff6b6b', '#a78bfa']
  }
}

/** 横向排行柱状图 */
export function buildHBarRankOption(categories, values) {
  return {
    grid: { left: 88, right: 36, top: 12, bottom: 12 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    xAxis: {
      type: 'value',
      ...cockpitYAxisStyle,
      splitLine: { lineStyle: { color: 'rgba(180,220,255,.12)' } }
    },
    yAxis: {
      type: 'category',
      data: [...categories].reverse(),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: 'rgba(200,230,255,.85)', fontSize: 11 }
    },
    series: [
      {
        type: 'bar',
        data: [...values].reverse(),
        barMaxWidth: 14,
        itemStyle: {
          borderRadius: [0, 6, 6, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#1a6fd4' },
            { offset: 1, color: '#55d6ff' }
          ])
        },
        label: {
          show: true,
          position: 'right',
          color: '#e8f4ff',
          fontSize: 11
        }
      }
    ]
  }
}

/** 多折线趋势 */
export function buildMultiLineOption(categories, seriesList) {
  return {
    grid: { left: 42, right: 20, top: 36, bottom: 28 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    legend: {
      top: 4,
      textStyle: { color: 'rgba(200,230,255,.75)', fontSize: 11 }
    },
    xAxis: { type: 'category', data: categories, boundaryGap: false, ...cockpitAxisStyle },
    yAxis: { type: 'value', ...cockpitYAxisStyle },
    series: seriesList.map((s) => ({
      name: s.name,
      type: 'line',
      smooth: true,
      data: s.data,
      symbolSize: 5,
      lineStyle: { width: 2, color: s.color },
      itemStyle: { color: s.color }
    }))
  }
}

/** 环形图 + 中心总数 */
export function buildDonutOption(items, centerText = '') {
  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    legend: {
      orient: 'vertical',
      right: 4,
      top: 'middle',
      textStyle: { color: 'rgba(200,230,255,.75)', fontSize: 11 }
    },
    graphic: centerText
      ? [
          {
            type: 'text',
            left: '32%',
            top: 'middle',
            style: {
              text: centerText,
              fill: '#fff',
              fontSize: 18,
              fontWeight: 'bold',
              textAlign: 'center'
            }
          }
        ]
      : [],
    series: [
      {
        type: 'pie',
        radius: ['48%', '72%'],
        center: ['36%', '50%'],
        data: items,
        label: { show: false },
        itemStyle: { borderColor: '#061528', borderWidth: 2 }
      }
    ],
    color: ['#ff4d6a', '#ff9f43', '#ffd166', '#3aa6ff', '#5dffb0', '#a78bfa', '#4ecdc4']
  }
}

/** 设备健康 — 运行/停机/报警/维护 状态环图 */
export function buildEquipmentStatusDonutOption(items, centerText = '') {
  return {
    ...buildDonutOption(items, centerText),
    color: ['#5dffb0', '#ffb347', '#ff4d6a', '#8b95a8']
  }
}

export function buildStatusDonutOption(items, centerText = '') {
  return {
    ...buildDonutOption(items, centerText),
    color: ['#ff4d6a', '#ff9f43', '#5dffb0']
  }
}

/** 产量产率看板 — 精煤/中煤/矸石占比环图 */
export function buildYieldShareDonutOption(items, centerText = '') {
  return {
    ...buildDonutOption(items, centerText),
    color: ['#3aa6ff', '#5dffb0', '#ffb347']
  }
}

export function buildBarOption(categories, values, name = '') {
  return {
    grid: { left: 45, right: 20, top: 30, bottom: 35 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    xAxis: { type: 'category', data: categories, ...cockpitAxisStyle },
    yAxis: { type: 'value', ...cockpitYAxisStyle },
    series: [
      {
        name,
        type: 'bar',
        data: values,
        barMaxWidth: 28,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#55d6ff' },
            { offset: 1, color: '#1a6fd4' }
          ])
        }
      }
    ]
  }
}

/** 半圆仪表盘 */
export function buildGaugeOption(value, min, max, color = '#3aa6ff') {
  return {
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min,
        max,
        radius: '92%',
        center: ['50%', '58%'],
        progress: { show: true, width: 10, itemStyle: { color } },
        axisLine: { lineStyle: { width: 10, color: [[1, 'rgba(120,193,255,.2)']] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { color: 'rgba(200,230,255,.5)', fontSize: 9, distance: 12 },
        pointer: { show: false },
        detail: { valueAnimation: true, color: '#fff', fontSize: 17, offsetCenter: [0, '8%'] },
        data: [{ value: value ?? 0 }]
      }
    ]
  }
}

/** 迷你趋势（近7日） */
export function buildMiniSparkOption(categories, values, color = '#3aa6ff') {
  return {
    grid: { left: 6, right: 6, top: 6, bottom: 22 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff', fontSize: 11 }
    },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: false,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: 'rgba(200,230,255,.5)', fontSize: 9 }
    },
    yAxis: { type: 'value', show: false },
    series: [
      {
        type: 'line',
        smooth: true,
        data: values,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: { width: 2, color },
        itemStyle: { color },
        areaStyle: { opacity: 0.18, color }
      }
    ]
  }
}

/** 柱状 + 折线同比（双 Y 轴） */
export function buildBarLineYoyOption(categories, currentBars, prevBars, yoyLine, names = {}) {
  const curName = names.current ?? '本月'
  const prevName = names.previous ?? '上月'
  const yoyName = names.yoy ?? '同比'
  return {
    grid: { left: 52, right: 52, top: 40, bottom: 28 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(6,30,70,.92)',
      borderColor: 'rgba(58,166,255,.5)',
      textStyle: { color: '#e8f4ff' }
    },
    legend: {
      top: 4,
      textStyle: { color: 'rgba(200,230,255,.75)', fontSize: 11 }
    },
    xAxis: { type: 'category', data: categories, ...cockpitAxisStyle },
    yAxis: [
      { type: 'value', ...cockpitYAxisStyle },
      {
        type: 'value',
        ...cockpitYAxisStyle,
        splitLine: { show: false },
        axisLabel: { color: 'rgba(200,230,255,.75)', fontSize: 11, formatter: '{value}%' }
      }
    ],
    series: [
      {
        name: curName,
        type: 'bar',
        data: currentBars,
        barMaxWidth: 12,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#55d6ff' },
            { offset: 1, color: '#1a6fd4' }
          ])
        }
      },
      {
        name: prevName,
        type: 'bar',
        data: prevBars,
        barMaxWidth: 12,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(58,166,255,.55)' },
            { offset: 1, color: 'rgba(26,111,212,.55)' }
          ])
        }
      },
      {
        name: yoyName,
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: yoyLine,
        symbolSize: 4,
        lineStyle: { width: 2, color: '#ffb347' },
        itemStyle: { color: '#ffb347' }
      }
    ]
  }
}

/** 能耗成本环图 */
export function buildEnergyCostDonutOption(items, centerText = '') {
  return {
    ...buildDonutOption(items, centerText),
    color: ['#3aa6ff', '#5dffb0', '#ffb347', '#8b95a8']
  }
}
