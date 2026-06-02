function toNum(val) {
  if (val == null || val === '') return null
  const n = Number(val)
  return Number.isFinite(n) ? n : null
}

function getSizeUpper(row) {
  const upper = toNum(row.sizeUpperMm ?? row.SizeUpperMm)
  if (upper != null) return upper
  const frac = String(row.sizeFraction ?? row.SizeFraction ?? '')
  if (frac.startsWith('<')) return toNum(frac.replace(/[^\d.]/g, ''))
  if (frac.startsWith('>')) return toNum(frac.replace(/[^\d.]/g, ''))
  return upper
}

function getSizeLower(row) {
  return toNum(row.sizeLowerMm ?? row.SizeLowerMm)
}

function buildCumulative(values) {
  let sum = 0
  return values.map((val) => {
    if (val != null) sum += val
    return val != null ? sum : null
  })
}

function buildReverseCumulative(values) {
  const result = new Array(values.length).fill(null)
  let sum = 0
  for (let i = values.length - 1; i >= 0; i -= 1) {
    const val = values[i]
    if (val != null) sum += val
    if (val != null) result[i] = sum
  }
  return result
}

function sortByUpper(rows) {
  return [...rows].sort((a, b) => {
    const au = getSizeUpper(a) ?? 99999
    const bu = getSizeUpper(b) ?? 99999
    return au - bu
  })
}

function findYield(rows, sampleNo, materialType, fractionKey, sizeFraction) {
  const row = rows.find((item) =>
    String(item.sampleNo ?? item.SampleNo ?? '').trim() === sampleNo
    && (item.materialType ?? item.MaterialType) === materialType
    && (item._fractionKey === fractionKey || item.sizeFraction === sizeFraction),
  )
  return toNum(row?.yieldPct ?? row?.YieldPct)
}

function sumMass(rows) {
  return rows.reduce((sum, row) => {
    const mass = toNum(row.massKg ?? row.MassKg)
    return mass != null && mass > 0 ? sum + mass : sum
  }, 0)
}

export function buildScreeningChartSeries(sampleNo, sizeRows, gammaC, gammaF) {
  const sample = String(sampleNo ?? '').trim()
  if (!sample || !sizeRows?.length) {
    return { distribution: [], calcFeed: [], misplaced: [] }
  }

  const feedRows = sortByUpper(
    sizeRows.filter(
      (row) =>
        String(row.sampleNo ?? row.SampleNo ?? '').trim() === sample
        && (row.materialType ?? row.MaterialType) === '入料',
    ),
  )
  if (!feedRows.length) {
    return { distribution: [], calcFeed: [], misplaced: [] }
  }

  const feedYields = feedRows.map((row) =>
    findYield(sizeRows, sample, '入料', row._fractionKey, row.sizeFraction),
  )
  const coarseYields = feedRows.map((row) =>
    findYield(sizeRows, sample, '筛上', row._fractionKey, row.sizeFraction),
  )
  const fineYields = feedRows.map((row) =>
    findYield(sizeRows, sample, '筛下', row._fractionKey, row.sizeFraction),
  )

  const calcCoarse = coarseYields.map((val) =>
    (val != null && gammaC != null ? (val * gammaC) / 100 : null),
  )
  const calcFine = fineYields.map((val) =>
    (val != null && gammaF != null ? (val * gammaF) / 100 : null),
  )
  const calcFeedYield = calcCoarse.map((val, idx) => {
    const c = val
    const f = calcFine[idx]
    if (c == null && f == null) return null
    return (c ?? 0) + (f ?? 0)
  })
  const calcFeedCum = buildCumulative(calcFeedYield)
  const coarseMisCum = buildCumulative(calcCoarse)
  const fineMisCum = buildReverseCumulative(calcFine)

  const distribution = []
  const calcFeed = []
  const misplaced = []

  feedRows.forEach((row, idx) => {
    const s1 = getSizeUpper(row)
    const s2 = getSizeLower(row)
    let geomMean = null
    if (s1 != null && s2 != null && s1 > 0 && s2 > 0) {
      geomMean = Math.sqrt(s1 * s2)
    } else if (s1 != null && s1 > 0) {
      geomMean = Math.sqrt(s1 * (s2 ?? s1 / 2))
    }

    const c9 = calcCoarse[idx]
    const c11 = calcFeedYield[idx]
    let distributionRate = null
    if (c9 != null && c11 != null && c11 > 0) {
      distributionRate = (c9 / c11) * 100
    }

    const mc = coarseMisCum[idx]
    const mf = fineMisCum[idx]
    let mo = null
    if (mc != null || mf != null) {
      mo = (mc ?? 0) + (mf ?? 0)
    }

    if (geomMean != null && distributionRate != null) {
      distribution.push([geomMean, distributionRate])
    }
    if (s1 != null && calcFeedCum[idx] != null) {
      calcFeed.push([s1, calcFeedCum[idx]])
    }
    if (s1 != null && (mo != null || mc != null || mf != null)) {
      misplaced.push({
        x: s1,
        total: mo,
        coarse: mc,
        fine: mf,
      })
    }
  })

  return { distribution, calcFeed, misplaced }
}

export function buildCrushingChartSeries(sampleNo, sizeRows) {
  const sample = String(sampleNo ?? '').trim()
  if (!sample || !sizeRows?.length) {
    return { feed: [], discharge: [] }
  }

  const buildSeries = (materialType) => {
    const rows = sortByUpper(
      sizeRows.filter(
        (row) =>
          String(row.sampleNo ?? row.SampleNo ?? '').trim() === sample
          && (row.materialType ?? row.MaterialType) === materialType,
      ),
    )
    const yields = rows.map((row) => toNum(row.yieldPct ?? row.YieldPct))
    const cumulative = buildCumulative(yields)
    return rows
      .map((row, idx) => {
        const x = getSizeUpper(row)
        const y = cumulative[idx]
        if (x == null || y == null || x <= 0) return null
        return [x, y]
      })
      .filter(Boolean)
  }

  return {
    feed: buildSeries('入料'),
    discharge: buildSeries('排料'),
  }
}

export function buildIndicatorBarChartConfig(results) {
  const items = (results ?? [])
    .map((row) => ({
      name: row.indicatorName ?? row.IndicatorName ?? '',
      actual: toNum(row.actualValue ?? row.ActualValue),
      conclusion: row.evaluationConclusion ?? row.EvaluationConclusion ?? '',
    }))
    .filter((item) => item.name && item.actual != null)

  if (!items.length) return null

  return {
    key: 'indicator-bar',
    title: '指标实际值对比',
    option: {
      grid: { left: '10%', right: '5%', top: '14%', bottom: '20%' },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: items.map((item) => item.name),
        axisLabel: { interval: 0, rotate: 28, fontSize: 10 },
      },
      yAxis: { type: 'value', name: '实际值' },
      series: [{
        type: 'bar',
        data: items.map((item) => ({
          value: item.actual,
          itemStyle: {
            color: item.conclusion === '异常' ? '#f5222d' : '#1890ff',
          },
        })),
        barMaxWidth: 36,
      }],
    },
  }
}

function baseLogLineOption({ key, title, xName, yName, series, yMax }) {
  return {
    key: key ?? title,
    title,
    option: {
      grid: { left: '10%', right: '5%', top: series.length > 1 ? '16%' : '12%', bottom: '16%' },
      tooltip: { trigger: 'axis' },
      legend: series.length > 1 ? { top: 0, data: series.map((s) => s.name) } : undefined,
      xAxis: {
        type: 'log',
        name: xName,
        nameLocation: 'middle',
        nameGap: 28,
        min: 0.1,
        splitLine: { show: true },
      },
      yAxis: {
        type: 'value',
        name: yName,
        min: 0,
        max: yMax,
      },
      series: series.map((s) => ({
        name: s.name,
        type: 'line',
        smooth: true,
        showSymbol: true,
        data: s.data,
        lineStyle: { width: s.width ?? 2, color: s.color },
        itemStyle: { color: s.color },
      })),
    },
  }
}

export function buildScreeningChartConfigs(series, sampleNo) {
  const charts = []
  const prefix = sampleNo ? `${sampleNo} · ` : ''
  const id = sampleNo || 'default'

  if (series.distribution.length) {
    charts.push(baseLogLineOption({
      key: `distribution-${id}`,
      title: `${prefix}分配曲线`,
      xName: '几何平均粒度 / mm',
      yName: '分配率 / %',
      yMax: 100,
      series: [{
        name: '分配率',
        data: series.distribution,
        color: '#000',
      }],
    }))
  }

  if (series.calcFeed.length) {
    charts.push(baseLogLineOption({
      key: `calc-feed-${id}`,
      title: `${prefix}计算入料粒度特性曲线`,
      xName: '粒度上限 / mm',
      yName: '小于粒度上限的累计百分数 / %',
      yMax: 100,
      series: [{
        name: '累计百分数',
        data: series.calcFeed,
        color: '#000',
      }],
    }))
  }

  if (series.misplaced.length) {
    charts.push(baseLogLineOption({
      key: `misplaced-${id}`,
      title: `${prefix}错配物曲线`,
      xName: '粒度上限 / mm',
      yName: '错配物 / %',
      series: [
        {
          name: '总错配物',
          data: series.misplaced.map((p) => [p.x, p.total]),
          color: '#000',
          width: 2,
        },
        {
          name: '粗粒错配物',
          data: series.misplaced.map((p) => [p.x, p.coarse]),
          color: '#666',
          width: 1.5,
        },
        {
          name: '细粒错配物',
          data: series.misplaced.map((p) => [p.x, p.fine]),
          color: '#999',
          width: 1.5,
        },
      ],
    }))
  }

  return charts
}

export function buildCrushingChartConfig(series, sampleNo) {
  if (!series.feed.length && !series.discharge.length) return null
  const prefix = sampleNo ? `${sampleNo} · ` : ''
  const lineSeries = []
  if (series.feed.length) {
    lineSeries.push({ name: '入料', data: series.feed, color: '#1890ff' })
  }
  if (series.discharge.length) {
    lineSeries.push({ name: '排料', data: series.discharge, color: '#52c41a' })
  }
  return baseLogLineOption({
    key: `crushing-size-${sampleNo || 'default'}`,
    title: `${prefix}破碎粒级累计曲线`,
    xName: '粒度上限 / mm',
    yName: '累计产率 / %',
    yMax: 100,
    series: lineSeries,
  })
}

export function calcScreeningGamma(sizeRows, sampleNo) {
  const sample = String(sampleNo ?? '').trim()
  const rows = sizeRows.filter((row) => String(row.sampleNo ?? row.SampleNo ?? '').trim() === sample)
  const O = sumMass(rows.filter((row) => (row.materialType ?? row.MaterialType) === '筛上'))
  const U = sumMass(rows.filter((row) => (row.materialType ?? row.MaterialType) === '筛下'))
  const total = O + U
  if (total <= 0) return { gammaC: null, gammaF: null }
  return { gammaC: (O / total) * 100, gammaF: (U / total) * 100 }
}
