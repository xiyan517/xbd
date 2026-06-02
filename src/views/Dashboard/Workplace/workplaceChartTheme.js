import * as echarts from 'echarts'

export const CHART_COMPACT_H = 140
export const CHART_TIGHT_H = 110

export const TODO_TAB_COLORS = ['#2b8fd9', '#38bdf8', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981']
const PIE_COLORS = ['#2b8fd9', '#22c55e', '#f59e0b', '#a78bfa', '#38bdf8']
const EQUIP_COLORS = ['#2b8fd9', '#94a3b8', '#ef4444', '#a78bfa']

const axisTheme = {
  axisLine: { show: false },
  axisLabel: { color: '#6b8aab', fontSize: 9 },
  axisTick: { show: false },
  splitLine: { lineStyle: { color: 'rgba(24, 100, 160, 0.08)', type: 'dashed' } }
}

const chartGrid = { left: 10, right: 12, top: 24, bottom: 8, containLabel: true }
const chartGridCompact = { left: 8, right: 8, top: 20, bottom: 8, containLabel: true }

const tooltipAxis = {
  trigger: 'axis',
  confine: true,
  backgroundColor: 'rgba(255, 255, 255, 0.98)',
  borderColor: '#d8e8f6',
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: '#334155', fontSize: 11 },
  extraCssText: 'box-shadow: 0 4px 14px rgba(24, 100, 160, 0.12); border-radius: 6px;',
  axisPointer: {
    type: 'line',
    lineStyle: { color: 'rgba(43, 143, 217, 0.4)', width: 1, type: 'dashed' }
  }
}

const tooltipShadow = {
  ...tooltipAxis,
  axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(43, 143, 217, 0.08)' } }
}

const tooltipItem = {
  trigger: 'item',
  confine: true,
  backgroundColor: 'rgba(255, 255, 255, 0.98)',
  borderColor: '#d8e8f6',
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { fontSize: 11, color: '#334155' },
  extraCssText: 'box-shadow: 0 4px 14px rgba(24, 100, 160, 0.12); border-radius: 6px;'
}

/** @param {HTMLElement | null | undefined} dom */
export function getChartLayout(dom) {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  if (!dom) {
    return { height: 200, compact: false, tight: false, reducedMotion: !!reducedMotion, isUpdate: false }
  }
  const h = dom.clientHeight || dom.offsetHeight || 0
  return {
    height: h,
    compact: h > 0 && h < CHART_COMPACT_H,
    tight: h > 0 && h < CHART_TIGHT_H,
    reducedMotion: !!reducedMotion,
    isUpdate: false
  }
}

export function chartAnim(layout = {}) {
  if (layout.reducedMotion) {
    return { animation: false, animationDuration: 0, animationDurationUpdate: 0 }
  }
  const isUpdate = !!layout.isUpdate
  return {
    animation: true,
    animationDuration: isUpdate ? 320 : 680,
    animationDurationUpdate: 320,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicInOut'
  }
}

function gridFor(layout, compactGrid = chartGridCompact) {
  const g = layout.compact ? compactGrid : chartGrid
  return layout.tight ? { ...g, top: Math.max(14, g.top - 6) } : g
}

function hasNumericData(arr) {
  return (arr || []).some((x) => Number(x) > 0)
}

/** 无数据时占位折线（入洗率量级，仅无坐标时） */
const GHOST_LINE = [42, 48, 45, 52, 49, 46, 44]
/** 无坐标时的占位柱高（等高） */
const GHOST_BAR_VALUE = 4
const GHOST_SILO_PCT = 28
const GHOST_PIE_COLORS = ['#eef6fc', '#e8f4fa', '#ddeaf5', '#d8e8f6', '#e2ecf6']
/** 数值为 0 时最小柱高（像素），保证可见且等高 */
const BAR_MIN_HEIGHT = 4

function placeholderLabels(source, count = 7) {
  if (source?.length) return source
  return Array.from({ length: count }, () => '—')
}

function ghostBarHeights(len) {
  return Array(len).fill(GHOST_BAR_VALUE)
}

/** 有分类轴时用真实数值（含 0）；无分类轴时用等高占位柱 */
function normalizeBarData(labels, data, fallbackCount = 7) {
  const hasLabels = !!(labels?.length)
  const axisLabels = hasLabels ? labels : placeholderLabels([], fallbackCount)
  const len = axisLabels.length
  const isGhost = !hasLabels
  const seriesData = hasLabels
    ? axisLabels.map((_, i) => {
        const n = Number(data?.[i])
        return Number.isFinite(n) ? n : 0
      })
    : ghostBarHeights(len)
  const allZero = hasLabels && seriesData.length > 0 && seriesData.every((v) => v === 0)
  return { axisLabels, seriesData, isGhost, allZero, hasLabels }
}

function toBarNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function ghostBarItemStyle() {
  return {
    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#eef6fc' },
      { offset: 1, color: '#d8e8f6' }
    ]),
    borderRadius: [6, 6, 0, 0],
    shadowColor: 'rgba(24, 100, 160, 0.1)',
    shadowBlur: 8,
    shadowOffsetY: 2
  }
}

function ghostPieSlices(names) {
  return names.map((name, i) => ({
    name,
    value: 1,
    itemStyle: {
      color: GHOST_PIE_COLORS[i % GHOST_PIE_COLORS.length],
      borderColor: '#fff',
      borderWidth: 2,
      shadowBlur: 4,
      shadowColor: 'rgba(24, 100, 160, 0.08)'
    }
  }))
}

function ghostPieSeries(layout, names) {
  return [{
    ...pieSeriesBase(layout, {
      label: { show: false },
      labelLine: { show: false },
      emphasis: { scale: false, disabled: true },
      silent: true
    }),
    data: ghostPieSlices(names)
  }]
}

export function siloShortName(s) {
  const m = (s.name || '').match(/(\d+#仓)/)
  return m ? m[1] : (s.name || s.code || '—')
}

function barGradient(c0 = '#7ec8ff', c1 = '#2b8fd9') {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: c0 },
    { offset: 1, color: c1 }
  ])
}

export function formatNum(v, digits = 0) {
  const n = Number(String(v ?? '').replace(/,/g, ''))
  if (!Number.isFinite(n)) return '—'
  if (digits === 0) return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(Math.round(n))
  return n.toFixed(digits)
}

function avgOf(arr) {
  const nums = (arr || []).map((x) => Number(x)).filter((n) => Number.isFinite(n))
  if (!nums.length) return null
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10
}

function barTopLabel(unit = '', show = true) {
  return {
    show,
    position: 'top',
    distance: 3,
    fontSize: 9,
    fontWeight: 600,
    color: '#64748b',
    formatter: (p) => {
      const n = toBarNum(p.value)
      return `${formatNum(n)}${unit}`
    }
  }
}

function barSeriesBase(extra = {}) {
  return {
    barMinHeight: BAR_MIN_HEIGHT,
    ...extra
  }
}

function markLineAvg(value, unit = '', color = '#94a3b8', show = true, showLabel = true) {
  if (!show || value == null || !Number.isFinite(value)) return undefined
  return {
    silent: true,
    symbol: 'none',
    lineStyle: { type: 'dashed', color, width: 1 },
    label: {
      show: showLabel,
      formatter: `均值 ${formatNum(value)}${unit}`,
      fontSize: 9,
      color: '#94a3b8',
      position: 'insideEndTop'
    },
    data: [{ yAxis: value }]
  }
}

function washRateYScale(data) {
  const nums = (data || []).map((x) => Number(x)).filter((n) => Number.isFinite(n) && n > 0)
  if (nums.length < 2) return {}
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const pad = Math.max(1.5, (max - min) * 0.12)
  return {
    min: Math.max(0, Math.floor((min - pad) * 10) / 10),
    max: Math.min(100, Math.ceil((max + pad) * 10) / 10)
  }
}

function siloLevelColor(v) {
  if (v >= 95 || v <= 5) {
    return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#fca5a5' },
      { offset: 1, color: '#ef4444' }
    ])
  }
  if (v >= 85 || v <= 15) {
    return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: '#fcd34d' },
      { offset: 1, color: '#f59e0b' }
    ])
  }
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#86efac' },
    { offset: 1, color: '#22c55e' }
  ])
}

function gaugeFinishColor(rate) {
  if (rate >= 80) return '#22c55e'
  if (rate >= 50) return '#2b8fd9'
  if (rate > 0) return '#f59e0b'
  return '#94a3b8'
}

function pieLegend(layout) {
  if (layout.compact) {
    return {
      orient: 'vertical',
      right: 2,
      top: 'middle',
      itemWidth: 7,
      itemHeight: 7,
      itemGap: 5,
      textStyle: { fontSize: 8, color: '#64748b' }
    }
  }
  return {
    orient: 'horizontal',
    bottom: 0,
    left: 'center',
    itemWidth: 8,
    itemHeight: 8,
    itemGap: 8,
    textStyle: { fontSize: 9, color: '#64748b' }
  }
}

function pieCenterGraphic(total, unit, sub = '合计', layout = {}) {
  if (!total || total <= 0) return undefined
  return [{
    type: 'text',
    left: layout.compact ? '32%' : 'center',
    top: layout.compact ? 'middle' : '36%',
    style: {
      text: `${formatNum(total)}${unit}\n${sub}`,
      textAlign: 'center',
      fill: '#64748b',
      fontSize: layout.tight ? 8 : 9,
      fontWeight: 600,
      lineHeight: 14
    }
  }]
}

function pieSeriesBase(layout, extra = {}) {
  const compact = layout.compact
  return {
    type: 'pie',
    radius: compact ? ['36%', '52%'] : ['40%', '58%'],
    center: compact ? ['34%', '50%'] : ['50%', '44%'],
    padAngle: 2,
    avoidLabelOverlap: true,
    itemStyle: {
      borderRadius: 6,
      borderColor: '#fff',
      borderWidth: 2,
      shadowBlur: compact ? 0 : 6,
      shadowColor: 'rgba(43, 143, 217, 0.12)'
    },
    label: {
      show: !compact,
      fontSize: 9,
      color: '#475569',
      formatter: '{b}\n{d} ({d}%)'
    },
    labelLine: { show: !compact, length: 8, length2: 6, smooth: true },
    emphasis: {
      scale: true,
      scaleSize: 8,
      itemStyle: { shadowBlur: 12, shadowColor: 'rgba(43, 143, 217, 0.25)' },
      label: { show: true, fontWeight: 700, fontSize: 10 }
    },
    ...extra
  }
}

/** 入洗率趋势 */
export function buildWashRateLineOption(labels, data, layout = {}) {
  const isGhost = !labels?.length
  const axisLabels = placeholderLabels(labels)
  const seriesData = isGhost
    ? GHOST_LINE.slice(0, axisLabels.length)
    : axisLabels.map((_, i) => toBarNum(data?.[i]))
  const washAvg = isGhost ? null : avgOf(seriesData)
  const isEmpty = isGhost
  const compact = layout.compact
  const tight = layout.tight

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipAxis,
      formatter: (ps) => {
        if (isEmpty) return '暂无数据'
        const p = Array.isArray(ps) ? ps[1] || ps[0] : ps
        return `${p.name}<br/>入洗率 <b>${p.value}%</b>`
      }
    },
    grid: gridFor(layout),
    xAxis: { type: 'category', data: axisLabels, boundaryGap: false, ...axisTheme },
    yAxis: {
      type: 'value',
      ...axisTheme,
      ...(isGhost ? { min: 38, max: 56 } : washRateYScale(seriesData)),
      name: compact ? '' : '%',
      nameTextStyle: { color: '#94a3b8', fontSize: 9, padding: [0, 28, 0, 0] }
    },
    series: [
      {
        name: '光晕',
        type: 'line',
        smooth: 0.4,
        symbol: 'none',
        data: seriesData,
        lineStyle: {
          width: tight ? 5 : 8,
          color: isEmpty ? 'rgba(216, 232, 246, 0.9)' : 'rgba(43, 143, 217, 0.12)'
        },
        z: 1,
        silent: true,
        animation: false
      },
      {
        name: '入洗率',
        type: 'line',
        smooth: 0.4,
        symbol: 'none',
        showSymbol: false,
        data: seriesData,
        z: 2,
        silent: isEmpty,
        lineStyle: {
          width: 2,
          color: isEmpty ? 'rgba(186, 212, 232, 0.85)' : '#2b8fd9',
          shadowColor: isEmpty ? 'transparent' : 'rgba(43, 143, 217, 0.45)',
          shadowBlur: compact || isEmpty ? 0 : 8
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: isEmpty ? 'rgba(232, 244, 252, 0.9)' : 'rgba(43, 143, 217, 0.35)' },
            { offset: 0.6, color: isEmpty ? 'rgba(238, 246, 252, 0.5)' : 'rgba(43, 143, 217, 0.08)' },
            { offset: 1, color: 'rgba(255, 255, 255, 0)' }
          ])
        },
        emphasis: isEmpty ? { disabled: true } : { focus: 'series', lineStyle: { width: 3.5 } },
        markLine: isEmpty ? undefined : markLineAvg(washAvg, '%', '#94a3b8', !tight, !tight),
        markPoint:
          !isEmpty && !compact && seriesData.length
            ? {
                symbol: 'pin',
                symbolSize: 28,
                data: [
                  { type: 'max', name: '高', itemStyle: { color: '#22c55e' } },
                  { type: 'min', name: '低', itemStyle: { color: '#f59e0b' } }
                ],
                label: { fontSize: 8, color: '#fff' }
              }
            : undefined
      }
    ]
  }
}

/** 生产负荷 */
export function buildLoadBarOption(labels, data, layout = {}) {
  const { axisLabels, seriesData, isGhost, allZero } = normalizeBarData(labels, data)
  const loadAvg = allZero ? 0 : avgOf(seriesData)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipShadow,
      formatter: (ps) => {
        if (isGhost) return '暂无数据'
        const p = Array.isArray(ps) ? ps[0] : ps
        return `${p.name}<br/>入洗量 <b>${formatNum(toBarNum(p.value))} 吨</b>`
      }
    },
    grid: gridFor(layout),
    xAxis: { type: 'category', data: axisLabels, ...axisTheme },
    yAxis: {
      type: 'value',
      min: 0,
      ...axisTheme,
      max: isGhost ? 10 : undefined,
      name: layout.compact ? '' : '吨',
      nameTextStyle: { color: '#94a3b8', fontSize: 9, padding: [0, 24, 0, 0] }
    },
    series: [{
      name: '入洗量',
      type: 'bar',
      ...barSeriesBase(),
      data: seriesData,
      silent: isGhost,
      barMaxWidth: layout.compact ? 18 : 24,
      itemStyle: isGhost
        ? ghostBarItemStyle()
        : {
            color: barGradient('#93d5ff', '#1a7fd4'),
            borderRadius: [6, 6, 0, 0],
            shadowColor: 'rgba(43, 143, 217, 0.28)',
            shadowBlur: layout.compact ? 0 : 8,
            shadowOffsetY: 2
          },
      label: barTopLabel('', !layout.compact && !isGhost),
      markLine: isGhost ? undefined : markLineAvg(loadAvg, ' 吨', '#94a3b8', !layout.tight, !layout.tight),
      emphasis: isGhost
        ? { disabled: true }
        : {
            itemStyle: {
              color: barGradient('#b8e4ff', '#2b8fd9'),
              shadowBlur: 14
            }
          }
    }]
  }
}

/** 待办柱图 */
export function buildTodoBarOption(tabs, layout = {}, activeIndex = 0) {
  const labels = tabs.map((t) => t.label)
  const counts = tabs.map((t) => t.count)
  const maxVal = Math.max(...counts, 1)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipShadow,
      formatter: (ps) => {
        const p = Array.isArray(ps) ? ps.find((x) => x.seriesName === '待办') || ps[ps.length - 1] : ps
        if (!p?.value) return `${p?.name || ''}<br/>暂无待办`
        return `${p.name}<br/>待办 <b>${p.value} 条</b>`
      }
    },
    grid: { ...gridFor(layout), bottom: 14 },
    xAxis: {
      type: 'category',
      data: labels,
      ...axisTheme,
      axisLabel: { ...axisTheme.axisLabel, interval: 0, rotate: labels.length > 4 ? 16 : 0 }
    },
    yAxis: { type: 'value', minInterval: 1, max: maxVal < 4 ? 4 : undefined, ...axisTheme },
    series: [
      {
        name: '背景',
        type: 'bar',
        barGap: '-100%',
        barMaxWidth: 30,
        data: counts.map(() => maxVal),
        itemStyle: { color: '#eef6fc', borderRadius: [4, 4, 0, 0] },
        silent: true,
        z: 1,
        animation: false
      },
      {
        name: '待办',
        type: 'bar',
        barMaxWidth: 30,
        z: 2,
        data: counts.map((v, i) => {
          const color = TODO_TAB_COLORS[i % TODO_TAB_COLORS.length]
          const active = i === activeIndex
          return {
            value: v,
            itemStyle: {
              color: barGradient(color, active ? color : color),
              borderRadius: [4, 4, 0, 0],
              borderColor: active ? '#1a5a8f' : 'transparent',
              borderWidth: active ? 2 : 0,
              shadowColor: active ? 'rgba(26, 90, 143, 0.35)' : 'rgba(43, 143, 217, 0.2)',
              shadowBlur: active ? 10 : v > 0 ? 6 : 0,
              opacity: v > 0 ? 1 : 0.4
            }
          }
        }),
        label: {
          show: true,
          position: 'top',
          fontSize: 10,
          fontWeight: 700,
          color: '#1a5a8f',
          formatter: (p) => String(toBarNum(p.value))
        },
        emphasis: { focus: 'series' }
      }
    ]
  }
}

/** 生产完成率仪表 */
export function buildGaugeOption(finishRate, layout = {}) {
  const finish = Math.min(100, Math.max(0, Number(finishRate) || 0))
  const isGhost = finish <= 0
  const gaugeColor = isGhost ? '#d0e8f8' : gaugeFinishColor(finish)
  const compact = layout.compact

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    series: [{
      type: 'gauge',
      radius: compact ? '72%' : '80%',
      center: ['50%', compact ? '54%' : '56%'],
      startAngle: 200,
      endAngle: -20,
      min: 0,
      max: 100,
      splitNumber: compact ? 4 : 5,
      progress: {
        show: true,
        width: compact ? 9 : 11,
        roundCap: true,
        itemStyle: {
          color: isGhost
            ? '#e8f4fa'
            : new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: gaugeColor },
                { offset: 1, color: '#7ec8ff' }
              ]),
          shadowColor: isGhost ? 'rgba(24, 100, 160, 0.06)' : 'rgba(43, 143, 217, 0.35)',
          shadowBlur: compact ? 0 : isGhost ? 6 : 10
        }
      },
      axisLine: {
        roundCap: true,
        lineStyle: {
          width: compact ? 9 : 11,
          color: isGhost
            ? [[1, '#eef6fc']]
            : [
                [0.5, '#fde68a'],
                [0.8, '#bfdbfe'],
                [1, '#dcfce7']
              ]
        }
      },
      axisTick: { show: !compact, length: 5, lineStyle: { color: '#cbd5e1', width: 1 } },
      splitLine: { show: !compact, length: 8, lineStyle: { color: '#e2e8f0', width: 1 } },
      axisLabel: { show: !compact, distance: 16, fontSize: 8, color: '#94a3b8' },
      pointer: { show: false },
      title: {
        show: !layout.tight,
        offsetCenter: [0, '-20%'],
        fontSize: 10,
        color: '#64748b',
        text: '日完成率'
      },
      detail: {
        formatter: '{value}%',
        color: isGhost ? '#94a3b8' : '#1a5a8f',
        fontSize: layout.tight ? 16 : 20,
        fontWeight: 800,
        offsetCenter: [0, '6%'],
        valueAnimation: !layout.reducedMotion && !isGhost
      },
      data: [{ value: finish }]
    }]
  }
}

/** 仓储液位 */
export function buildSiloOption(silos, layout = {}) {
  const list = silos?.length
    ? silos
    : [
        { name: '1#原煤仓' },
        { name: '2#原煤仓' },
        { name: '3#原煤仓' },
        { name: '1#精煤仓' }
      ]
  const isGhost = !silos?.length
  const labels = list.map(siloShortName)
  const pcts = isGhost
    ? Array(labels.length).fill(GHOST_SILO_PCT)
    : list.map((s) => toBarNum(s.percent))
  const allZero = !isGhost && pcts.every((v) => v === 0)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipShadow,
      formatter: (ps) => {
        if (isGhost) return '暂无数据'
        const p = Array.isArray(ps) ? ps.find((x) => x.seriesName === '液位') || ps[1] : ps
        const v = toBarNum(p?.value)
        let tip = '正常'
        if (v >= 95 || v <= 5) tip = '报警'
        else if (v >= 85 || v <= 15) tip = '预警'
        return `${p.name}<br/>液位 <b>${v}%</b> · ${tip}`
      }
    },
    grid: gridFor(layout),
    xAxis: {
      type: 'category',
      data: labels,
      ...axisTheme,
      axisLabel: {
        ...axisTheme.axisLabel,
        rotate: labels.length > 5 ? 22 : 0,
        formatter: isGhost
          ? undefined
          : (v, idx) => {
              const pct = pcts[idx] ?? 0
              if (pct >= 95 || pct <= 5) return `{warn|${v}}`
              if (pct >= 85 || pct <= 15) return `{caution|${v}}`
              return v
            },
        rich: {
          warn: { color: '#ef4444', fontWeight: 700 },
          caution: { color: '#f59e0b', fontWeight: 600 }
        }
      }
    },
    yAxis: {
      type: 'value',
      max: 100,
      ...axisTheme,
      axisLabel: { ...axisTheme.axisLabel, formatter: '{value}%' }
    },
    series: [
      {
        name: '槽',
        type: 'bar',
        barGap: '-100%',
        barMaxWidth: 18,
        data: labels.map(() => 100),
        itemStyle: { color: '#e8f4fa', borderRadius: [5, 5, 0, 0], borderColor: '#d0e8f8', borderWidth: 1 },
        silent: true,
        z: 1,
        animation: false
      },
      {
        name: '液位',
        type: 'bar',
        barMaxWidth: 14,
        z: 2,
        ...barSeriesBase(),
        silent: isGhost,
        data: pcts,
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: (p) => {
            if (isGhost) {
              return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#eef6fc' },
                { offset: 1, color: '#d8e8f6' }
              ])
            }
            if (allZero) return ghostBarItemStyle().color
            return siloLevelColor(p.value)
          }
        },
        label: barTopLabel('%', !layout.tight && !isGhost),
        markLine:
          isGhost || allZero || layout.tight
            ? undefined
            : {
                silent: true,
                symbol: 'none',
                data: [
                  { yAxis: 85, lineStyle: { type: 'dashed', color: 'rgba(245, 158, 11, 0.5)', width: 1 } },
                  { yAxis: 15, lineStyle: { type: 'dashed', color: 'rgba(245, 158, 11, 0.5)', width: 1 } }
                ]
              }
      }
    ]
  }
}

export function buildEnergyPieOption(items, layout = {}) {
  const data = (items?.length ? items : [{ label: '电' }, { label: '水' }, { label: '药' }]).map((e) => ({
    name: e.label,
    value: Number(e.value) || 0
  }))
  const total = data.reduce((s, x) => s + x.value, 0)
  const isEmpty = total <= 0
  const names = data.map((d) => d.name)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    color: isEmpty ? GHOST_PIE_COLORS : PIE_COLORS,
    graphic: isEmpty ? undefined : pieCenterGraphic(total, '', '能耗', layout),
    tooltip: {
      ...tooltipItem,
      formatter: (p) => {
        if (isEmpty) return '暂无数据'
        return `${p.marker}${p.name}<br/><b>${formatNum(p.value)}</b>（${p.percent}%）`
      }
    },
    legend: pieLegend(layout),
    series: isEmpty
      ? ghostPieSeries(layout, names)
      : [{ ...pieSeriesBase(layout), data: data.map((d) => ({ ...d, value: d.value || 1 })) }]
  }
}

export function buildQualityBarOption(products, layout = {}) {
  const list = products?.length
    ? products
    : [{ product: '混煤' }, { product: '原煤' }, { product: '末煤' }]
  const labels = list.map((q) => q.product)
  const ash = list.map((q) => {
    const v = Number(String(q.ash ?? '').replace(/,/g, ''))
    return Number.isFinite(v) ? v : 0
  })
  const seriesData = ash.map((v) => toBarNum(v))
  const allZero = seriesData.every((v) => v === 0)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipShadow,
      formatter: (ps) => {
        const p = Array.isArray(ps) ? ps[0] : ps
        return `${p.name}<br/>灰分 <b>${formatNum(toBarNum(p.value))}%</b>`
      }
    },
    grid: gridFor(layout),
    xAxis: { type: 'category', data: labels, ...axisTheme },
    yAxis: {
      type: 'value',
      min: 0,
      ...axisTheme,
      name: layout.compact ? '' : 'Ad%',
      nameTextStyle: { color: '#94a3b8', fontSize: 8, padding: [0, 20, 0, 0] }
    },
    series: [{
      name: '灰分',
      type: 'bar',
      ...barSeriesBase(),
      data: seriesData,
      barMaxWidth: 22,
      itemStyle: allZero
        ? ghostBarItemStyle()
        : {
            borderRadius: [4, 4, 0, 0],
            color: (p) => {
              const v = p.value
              if (v >= 20) return barGradient('#fca5a5', '#ef4444')
              if (v >= 15) return barGradient('#fcd34d', '#f59e0b')
              return barGradient('#93d5ff', '#2b8fd9')
            },
            shadowBlur: layout.compact ? 0 : 4,
            shadowColor: 'rgba(43, 143, 217, 0.15)'
          },
      label: barTopLabel('%', !layout.compact),
      markLine: allZero ? undefined : markLineAvg(avgOf(seriesData), '%', '#cbd5e1', !layout.tight, !layout.tight)
    }]
  }
}

export function buildSafetyBarOption(safety, layout = {}) {
  const vals = [
    toBarNum(safety.alarmToday),
    toBarNum(safety.dangerOpen),
    toBarNum(safety.dangerHigh)
  ]
  const allZero = vals.every((v) => v === 0)
  const barStyles = [
    { color: barGradient('#fcd34d', '#f59e0b'), shadowColor: 'rgba(245, 158, 11, 0.25)' },
    { color: barGradient('#fdba74', '#f97316'), shadowColor: 'rgba(249, 115, 22, 0.2)' },
    { color: barGradient('#fca5a5', '#ef4444'), shadowColor: 'rgba(239, 68, 68, 0.25)' }
  ]

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipShadow,
      formatter: (ps) => {
        const p = Array.isArray(ps) ? ps[0] : ps
        return `${p.name}<br/><b>${formatNum(toBarNum(p.value))} 条</b>`
      }
    },
    grid: gridFor(layout),
    xAxis: { type: 'category', data: ['今日报警', '未闭环', '重大隐患'], ...axisTheme },
    yAxis: { type: 'value', min: 0, minInterval: 1, ...axisTheme },
    series: [{
      name: '安全',
      type: 'bar',
      ...barSeriesBase(),
      data: vals.map((value, i) => ({
        value,
        itemStyle: allZero
          ? ghostBarItemStyle()
          : {
              color: barStyles[i].color,
              borderRadius: [4, 4, 0, 0],
              shadowBlur: layout.compact ? 0 : 6,
              shadowColor: barStyles[i].shadowColor
            }
      })),
      barMaxWidth: 24,
      label: barTopLabel('', !layout.compact)
    }]
  }
}

export function buildEquipPieOption(equipData, layout = {}) {
  const isEmpty = equipData.length === 1 && equipData[0].name === '—'
  const names = isEmpty ? ['运行', '停机', '报警'] : equipData.map((d) => d.name)
  const total = isEmpty ? 0 : equipData.reduce((s, x) => s + (x.value || 0), 0)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    color: isEmpty ? GHOST_PIE_COLORS : EQUIP_COLORS,
    graphic: isEmpty ? undefined : pieCenterGraphic(total, '', '设备', layout),
    tooltip: {
      ...tooltipItem,
      formatter: (p) => {
        if (isEmpty) return '暂无数据'
        return `${p.marker}${p.name}<br/><b>${p.value} 台</b>（${p.percent}%）`
      }
    },
    legend: pieLegend(layout),
    series: isEmpty
      ? ghostPieSeries(layout, names)
      : [{ ...pieSeriesBase(layout), data: equipData }]
  }
}

export function buildSalesBarOption(sales, layout = {}) {
  const list = sales?.length
    ? sales
    : [{ label: '块煤' }, { label: '末煤' }, { label: '矸石' }]
  const labels = list.map((s) => s.label)
  const vals = list.map((s) => {
    const v = Number(String(s.value ?? '').replace(/,/g, ''))
    return Number.isFinite(v) ? v : 0
  })
  const salesColors = ['#2b8fd9', '#38bdf8', '#64748b']
  const { axisLabels, seriesData, isGhost, allZero } = normalizeBarData(labels, vals, 3)
  const salesAvg = allZero ? 0 : avgOf(seriesData)

  return {
    ...chartAnim(layout),
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipShadow,
      formatter: (ps) => {
        if (isGhost) return '暂无数据'
        const p = Array.isArray(ps) ? ps[0] : ps
        return `${p.name}<br/>销量 <b>${formatNum(toBarNum(p.value))} 吨</b>`
      }
    },
    grid: gridFor(layout),
    xAxis: { type: 'category', data: axisLabels, ...axisTheme },
    yAxis: {
      type: 'value',
      min: 0,
      ...axisTheme,
      max: isGhost ? 10 : undefined,
      name: layout.compact ? '' : '吨',
      nameTextStyle: { color: '#94a3b8', fontSize: 9, padding: [0, 24, 0, 0] }
    },
    series: [{
      name: '销量',
      type: 'bar',
      ...barSeriesBase(),
      silent: isGhost,
      data: isGhost
        ? seriesData
        : seriesData.map((v, i) => ({
            value: v,
            itemStyle: allZero
              ? ghostBarItemStyle()
              : {
                  color: barGradient(salesColors[i % salesColors.length], '#2b8fd9'),
                  borderRadius: [6, 6, 0, 0],
                  shadowColor: 'rgba(43, 143, 217, 0.25)',
                  shadowBlur: layout.compact ? 0 : 8,
                  shadowOffsetY: 2
                }
          })),
      barMaxWidth: layout.compact ? 20 : 28,
      itemStyle: isGhost ? ghostBarItemStyle() : undefined,
      label: barTopLabel('', !layout.compact && !isGhost),
      markLine: isGhost ? undefined : markLineAvg(salesAvg, ' 吨', '#94a3b8', !layout.tight, !layout.tight)
    }]
  }
}
