import * as echarts from 'echarts'

/** 与数据分析页统一的图表主题色 */
export const CHART_THEME = {
  primary: '#1890ff',
  secondary: '#00c9d0',
  /** 峰时：暖橙红 */
  peak: { main: '#FF7875', rgb: '255, 120, 117' },
  /** 谷时：青绿 */
  valley: { main: '#36CFC9', rgb: '54, 207, 201' },
  /** 平时：主题蓝 */
  normal: { main: '#69C0FF', rgb: '105, 192, 255' },
  /** 折线 */
  line: {
    morning: '#1890ff',
    noon: '#00c9d0',
    evening: '#9254DE',
    powerPer: '#FA8C16'
  }
}

export const POWER_TYPE_COLORS = {
  peak: CHART_THEME.peak.main,
  valley: CHART_THEME.valley.main,
  normal: CHART_THEME.normal.main
}

export const SHIFT_LINE_COLORS = [
  CHART_THEME.line.morning,
  CHART_THEME.line.noon,
  CHART_THEME.line.evening
]

export const POWER_PER_LINE_COLOR = CHART_THEME.line.powerPer

const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }

function buildBarGradient(themeColor) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: themeColor.main },
    { offset: 1, color: `rgba(${themeColor.rgb}, 0.45)` }
  ])
}

function hexToRgba(hex, alpha) {
  const raw = hex.replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  const num = parseInt(full, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function formatAxisValue(value) {
  if (value == null || value === '') return ''
  const n = Number(value)
  if (Number.isNaN(n)) return value
  if (Math.abs(n) >= 10000) return `${(n / 10000).toFixed(1)}万`
  return n % 1 === 0 ? String(n) : n.toFixed(2)
}

export function buildPowerChartOption(xLabels, options = {}) {
  const {
    legendData = [],
    legendScroll = false,
    legendTop = 6,
    gridTop = legendScroll ? 88 : 56,
    yAxisLeftName = '电量(kWh)',
    yAxisRightName = '吨煤电耗(kWh/t)',
    series = []
  } = options

  const showDataZoom = xLabels.length > 12

  return {
    backgroundColor: 'transparent',
    color: [
      CHART_THEME.peak.main,
      CHART_THEME.valley.main,
      CHART_THEME.normal.main,
      CHART_THEME.line.morning,
      CHART_THEME.line.noon,
      CHART_THEME.line.evening,
      CHART_THEME.line.powerPer
    ],
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(8, 32, 58, 0.92)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      axisPointer: {
        type: 'cross',
        crossStyle: { color: 'rgba(24, 144, 255, 0.45)' },
        lineStyle: { color: 'rgba(24, 144, 255, 0.35)', type: 'dashed' }
      },
      confine: true
    },
    legend: {
      type: legendScroll ? 'scroll' : 'plain',
      data: legendData,
      top: legendTop,
      left: 'center',
      width: '94%',
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 10,
      icon: 'roundRect',
      textStyle: { color: '#3d5a73', fontSize: 11 },
      pageIconColor: CHART_THEME.primary,
      pageTextStyle: { color: '#5b7c9d', fontSize: 11 }
    },
    grid: {
      left: 58,
      right: 58,
      bottom: showDataZoom ? 58 : 40,
      top: gridTop,
      containLabel: false
    },
    dataZoom: showDataZoom
      ? [
          { type: 'inside', start: 0, end: 100 },
          {
            type: 'slider',
            height: 20,
            bottom: 10,
            borderColor: 'rgba(24, 144, 255, 0.25)',
            fillerColor: 'rgba(24, 144, 255, 0.1)',
            handleStyle: { color: CHART_THEME.primary },
            textStyle: { color: '#5b7c9d', fontSize: 10 }
          }
        ]
      : [],
    xAxis: {
      type: 'category',
      data: xLabels,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: {
        ...axisLabelStyle,
        rotate: xLabels.length > 8 ? 32 : 0,
        hideOverlap: true
      }
    },
    yAxis: [
      {
        type: 'value',
        name: yAxisLeftName,
        nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { ...axisLabelStyle, formatter: formatAxisValue },
        splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
      },
      {
        type: 'value',
        name: yAxisRightName,
        nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { ...axisLabelStyle, formatter: formatAxisValue },
        splitLine: { show: false }
      }
    ],
    series
  }
}

const BAR_THEME_MAP = {
  peak: CHART_THEME.peak,
  valley: CHART_THEME.valley,
  normal: CHART_THEME.normal
}

export function createPowerBarSeries(name, stack, data, colorKey) {
  const themeColor = BAR_THEME_MAP[colorKey] ?? CHART_THEME.normal
  return {
    name,
    type: 'bar',
    stack,
    barMaxWidth: 22,
    emphasis: {
      focus: 'series',
      itemStyle: {
        color: themeColor.main,
        shadowBlur: 8,
        shadowColor: `rgba(${themeColor.rgb}, 0.35)`
      }
    },
    data,
    itemStyle: {
      color: buildBarGradient(themeColor),
      borderRadius: [3, 3, 0, 0]
    }
  }
}

export function createPowerLineSeries(name, data, color = POWER_PER_LINE_COLOR, yAxisIndex = 1) {
  const hasFewPoints = data.filter((v) => v != null).length <= 24
  return {
    name,
    type: 'line',
    yAxisIndex,
    smooth: true,
    symbol: 'circle',
    symbolSize: 6,
    showSymbol: hasFewPoints,
    connectNulls: false,
    data,
    lineStyle: {
      width: 2.5,
      color,
      shadowColor: hexToRgba(color, 0.35),
      shadowBlur: 8
    },
    itemStyle: { color, borderColor: '#fff', borderWidth: 1.5 },
    emphasis: { focus: 'series', scale: true }
  }
}

/** 单图实例：复用、resize、销毁 */
export function createChartController(chartRef) {
  let chart = null
  let resizeHandler = null
  let resizeObserver = null

  function bindResize() {
    if (!chartRef.value || typeof ResizeObserver === 'undefined') return
    resizeObserver?.disconnect()
    resizeObserver = new ResizeObserver(() => chart?.resize())
    resizeObserver.observe(chartRef.value)
  }

  function render(option) {
    if (!chartRef.value) return
    if (!chart) {
      chart = echarts.init(chartRef.value)
      resizeHandler = () => chart?.resize()
      window.addEventListener('resize', resizeHandler)
      bindResize()
    }
    chart.setOption(option, true)
    chart.resize()
  }

  function dispose() {
    resizeObserver?.disconnect()
    resizeObserver = null
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler)
      resizeHandler = null
    }
    chart?.dispose()
    chart = null
  }

  return { render, dispose, resize: () => chart?.resize() }
}
