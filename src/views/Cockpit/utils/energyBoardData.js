/** 能耗看板五类能源（与后端 types[].key 一致） */
export const ENERGY_TYPES = [
  { key: 'elec', name: '电', unit: 'kWh', perLabel: 'kWh/t', icon: '⚡', color: '#3aa6ff' },
  { key: 'water', name: '水', unit: 'm³', perLabel: 'm³/t', icon: '💧', color: '#5dffb0' },
  { key: 'oil', name: '油', unit: 'L', perLabel: 'L/t', icon: '🛢', color: '#ffb347' },
  { key: 'medium', name: '介质', unit: 't', perLabel: 'kg/t', icon: '◉', color: '#a78bfa' },
  { key: 'drug', name: '煤泥水药剂', unit: 'L', perLabel: 'L/t', icon: '🧪', color: '#ff6b8a' }
]

/** 煤泥水药剂子项：絮凝剂 + 凝聚剂（图表各 1 条线） */
export const DRUG_SUB_TYPES = [
  { key: 'flocculant', name: '絮凝剂', color: '#ff6b8a' },
  { key: 'coagulant', name: '凝聚剂', color: '#ffb89a' }
]

export const ENERGY_PERIODS = [
  { key: 'day', label: '日' },
  { key: 'month', label: '月' },
  { key: 'year', label: '年' }
]

/** 预览用 mock；后端就绪后接口返回同结构即可替换 */
export function generateMockEnergyBoard() {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  const d = now.getDate()
  const pad = (n) => String(n).padStart(2, '0')
  const dayStr = `${y}-${pad(m)}-${pad(d)}`
  const monthStr = `${y}-${pad(m)}`

  const bases = {
    elec: { day: 128450, month: 3245670, year: 385678900, per: 37.2 },
    water: { day: 2450, month: 62400, year: 7420000, per: 0.71 },
    oil: { day: 466, month: 11800, year: 1420000, per: 0.135 },
    medium: { day: 24.95, month: 632, year: 7580, per: 7.2 },
    drug: { day: 3670, month: 92800, year: 1105000, per: 1.06, flocRatio: 0.52 }
  }

  const yoyMap = { elec: 7.31, water: 5.2, oil: -2.1, medium: 4.15, drug: 5.43 }
  const drugSubYoy = { flocculant: 5.8, coagulant: 5.1 }

  const types = ENERGY_TYPES.map((t) => {
    const b = bases[t.key]
    const yoy = yoyMap[t.key] ?? 0
    const mkSummary = (total, per) => ({
      total,
      perTon: per,
      yoyPct: yoy,
      prevTotal: Math.round(total / (1 + yoy / 100))
    })

    const item = {
      key: t.key,
      name: t.name,
      unit: t.unit,
      perLabel: t.perLabel,
      color: t.color,
      icon: t.icon,
      summary: {
        day: mkSummary(b.day, b.per),
        month: mkSummary(b.month, b.per * 0.98),
        year: mkSummary(b.year, b.per * 0.96)
      },
      trend: {
        day: genDayTrend(7, b.day / 7, 0.12),
        month: genMonthDayTrend(d, b.month / d, 0.1),
        year: genYearMonthTrend(m, b.year / m, 0.08)
      }
    }

    if (t.key === 'drug') {
      attachDrugSubSeries(item, b, d, m, drugSubYoy)
    }

    return item
  })

  return {
    periodLabels: { day: dayStr, month: monthStr, year: String(y) },
    types,
    _mock: true
  }
}

function genDayTrend(days, avg, jitter) {
  const categories = []
  const current = []
  const previous = []
  const yoyLine = []
  const now = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(now)
    dt.setDate(dt.getDate() - i)
    categories.push(`${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`)
    const cur = round(avg * (1 + (Math.random() - 0.5) * jitter))
    const prev = round(cur * (0.92 + Math.random() * 0.1))
    current.push(cur)
    previous.push(prev)
    yoyLine.push(prev > 0 ? round(((cur - prev) / prev) * 100, 1) : 0)
  }
  return { categories, current, previous, yoyLine }
}

function genMonthDayTrend(dayCount, avg, jitter) {
  const categories = []
  const current = []
  const previous = []
  const yoyLine = []
  for (let i = 1; i <= 31; i++) {
    categories.push(String(i).padStart(2, '0'))
    if (i <= dayCount) {
      const cur = round(avg * (1 + (Math.random() - 0.5) * jitter))
      const prev = round(cur * (0.9 + Math.random() * 0.12))
      current.push(cur)
      previous.push(prev)
      yoyLine.push(prev > 0 ? round(((cur - prev) / prev) * 100, 1) : 0)
    } else {
      current.push(0)
      previous.push(0)
      yoyLine.push(0)
    }
  }
  return { categories, current, previous, yoyLine }
}

function genYearMonthTrend(monthCount, avg, jitter) {
  const categories = []
  const current = []
  const previous = []
  const yoyLine = []
  for (let i = 1; i <= 12; i++) {
    categories.push(String(i).padStart(2, '0'))
    if (i <= monthCount) {
      const cur = round(avg * (1 + (Math.random() - 0.5) * jitter))
      const prev = round(cur * (0.88 + Math.random() * 0.14))
      current.push(cur)
      previous.push(prev)
      yoyLine.push(prev > 0 ? round(((cur - prev) / prev) * 100, 1) : 0)
    } else {
      current.push(0)
      previous.push(0)
      yoyLine.push(0)
    }
  }
  return { categories, current, previous, yoyLine }
}

function round(n, d = 0) {
  const f = 10 ** d
  return Math.round(n * f) / f
}

/** 煤泥水药剂：絮凝剂 + 凝聚剂 双线图数据 */
function attachDrugSubSeries(item, bases, dayCount, monthCount, drugSubYoy) {
  const ratio = bases.flocRatio ?? 0.52
  const mkSubSummary = (total, per, subKey) => {
    const share = subKey === 'flocculant' ? ratio : 1 - ratio
    const subTotal = round(total * share)
    const yoy = drugSubYoy[subKey] ?? item.summary.day.yoyPct
    return {
      total: subTotal,
      perTon: round(per * share, 2),
      yoyPct: yoy,
      prevTotal: Math.round(subTotal / (1 + yoy / 100))
    }
  }

  item.subTypes = DRUG_SUB_TYPES.map((st) => ({
    ...st,
    summary: {
      day: mkSubSummary(bases.day, bases.per, st.key),
      month: mkSubSummary(bases.month, bases.per * 0.98, st.key),
      year: mkSubSummary(bases.year, bases.per * 0.96, st.key)
    }
  }))

  ;['day', 'month', 'year'].forEach((pk) => {
    const tr = item.trend[pk]
    if (!tr?.categories?.length) return
    tr.lines = DRUG_SUB_TYPES.map((st) => {
      const share = st.key === 'flocculant' ? ratio : 1 - ratio
      return {
        name: st.name,
        color: st.color,
        data: tr.current.map((v) => round(v * share * (0.96 + Math.random() * 0.08)))
      }
    })
  })
}

export function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k]
  }
  return undefined
}

/** 判断是否为新接口完整结构 */
export function isFullEnergyPayload(raw) {
  const types = raw?.types ?? raw?.Types
  return Array.isArray(types) && types.length >= 5 && types[0]?.summary
}

/** 将接口归一化为前端结构（优先 types 完整结构） */
export function normalizeEnergyBoard(raw) {
  if (!raw) return null
  if (isFullEnergyPayload(raw)) return mapFullPayload(raw)
  return buildTypesFromLegacy(raw)
}

function buildTypesFromLegacy(raw) {
  const pl = raw.periodLabels ?? raw.PeriodLabels ?? {}
  const dayBlock = raw.day ?? raw.Day ?? {}
  const monthBlock = raw.month ?? raw.Month ?? {}
  const yearBlock = raw.year ?? raw.Year ?? {}
  const monthYoy = raw.monthYoy ?? raw.MonthYoy ?? {}
  const resources = raw.resources ?? raw.Resources ?? {}

  const emptyTrend = { categories: [], current: [], previous: [], yoyLine: [], lines: [] }
  const blockTotal = (block, key) => pick(block?.[key] ?? block?.[cap(key)], 'total', 'Total') ?? 0
  const cap = (k) => k.charAt(0).toUpperCase() + k.slice(1)

  const types = ENERGY_TYPES.map((t) => {
    const resTrend = mapTrend(resources[t.key] ?? resources[cap(t.key)])
    const yoy = monthYoy[t.key] ?? monthYoy[cap(t.key)] ?? 0
    const mkSum = (block) => ({
      total: blockTotal(block, t.key),
      perTon: 0,
      yoyPct: yoy,
      prevTotal: 0
    })

    const item = {
      key: t.key,
      name: t.name,
      unit: t.unit,
      perLabel: t.perLabel,
      color: t.color,
      icon: t.icon,
      summary: {
        day: mkSum(dayBlock),
        month: mkSum(monthBlock),
        year: mkSum(yearBlock)
      },
      trend: {
        day: emptyTrend,
        month: resTrend.categories?.length ? resTrend : emptyTrend,
        year: emptyTrend
      }
    }

    if (t.key === 'drug' && resTrend.categories?.length) {
      item.trend.month = {
        ...resTrend,
        lines: [
          { name: '絮凝剂', color: '#ff6b8a', data: resTrend.current.map((v) => round(v * 0.52)) },
          { name: '凝聚剂', color: '#ffb89a', data: resTrend.current.map((v) => round(v * 0.48)) }
        ]
      }
    }
    return item
  })

  return {
    periodLabels: {
      day: pl.day ?? pl.Day ?? '',
      month: pl.month ?? pl.Month ?? '',
      year: pl.year ?? pl.Year ?? ''
    },
    types,
    _mock: false
  }
}

function mapFullPayload(raw) {
  const pl = raw.periodLabels ?? raw.PeriodLabels ?? {}
  const types = (raw.types ?? raw.Types).map((t) => enrichDrugType(mapTypeItem(t)))
  return {
    periodLabels: {
      day: pl.day ?? pl.Day ?? '',
      month: pl.month ?? pl.Month ?? '',
      year: pl.year ?? pl.Year ?? ''
    },
    types,
    _mock: false
  }
}

function enrichDrugType(item) {
  if (item.key !== 'drug' || item.subTypes?.length) return item
  const lines = item.trend?.month?.lines
  if (!lines?.length) return item
  item.subTypes = lines.map((ln, i) => ({
    key: i === 0 ? 'flocculant' : 'coagulant',
    name: ln.name,
    color: ln.color,
    summary: item.summary
  }))
  return item
}

function mapTypeItem(t) {
  const cfg = ENERGY_TYPES.find((x) => x.key === (t.key ?? t.Key)) || {}
  const sum = t.summary ?? t.Summary ?? {}
  return {
    key: t.key ?? t.Key,
    name: t.name ?? t.Name ?? cfg.name,
    unit: t.unit ?? t.Unit ?? cfg.unit,
    perLabel: t.perLabel ?? t.PerLabel ?? cfg.perLabel,
    color: t.color ?? t.Color ?? cfg.color,
    icon: t.icon ?? t.Icon ?? cfg.icon,
    summary: {
      day: mapSummary(sum.day ?? sum.Day),
      month: mapSummary(sum.month ?? sum.Month),
      year: mapSummary(sum.year ?? sum.Year)
    },
    trend: {
      day: mapTrend(t.trend?.day ?? t.Trend?.Day ?? t.trends?.day),
      month: mapTrend(t.trend?.month ?? t.Trend?.Month ?? t.trends?.month),
      year: mapTrend(t.trend?.year ?? t.Trend?.Year ?? t.trends?.year)
    },
    subTypes: mapDrugSubTypes(t)
  }
}

function mapDrugSubTypes(t) {
  if ((t.key ?? t.Key) !== 'drug') return undefined
  const raw = t.subTypes ?? t.SubTypes
  if (!Array.isArray(raw) || !raw.length) return undefined
  return raw.map((s) => ({
    key: s.key ?? s.Key,
    name: s.name ?? s.Name,
    color: s.color ?? s.Color,
    summary: {
      day: mapSummary(s.summary?.day ?? s.Summary?.Day),
      month: mapSummary(s.summary?.month ?? s.Summary?.Month),
      year: mapSummary(s.summary?.year ?? s.Summary?.Year)
    }
  }))
}

function mapSummary(s) {
  if (!s) return { total: 0, perTon: 0, yoyPct: 0, prevTotal: 0 }
  return {
    total: pick(s, 'total', 'Total') ?? 0,
    perTon: pick(s, 'perTon', 'PerTon') ?? 0,
    yoyPct: pick(s, 'yoyPct', 'YoyPct') ?? 0,
    prevTotal: pick(s, 'prevTotal', 'PrevTotal') ?? 0
  }
}

function mapTrend(tr) {
  if (!tr) return { categories: [], current: [], previous: [], yoyLine: [], lines: [] }
  const lines = (tr.lines ?? tr.Lines ?? []).map((ln) => ({
    name: ln.name ?? ln.Name,
    color: ln.color ?? ln.Color,
    data: ln.data ?? ln.Data ?? []
  }))
  return {
    categories: tr.categories ?? tr.Categories ?? [],
    current: tr.current ?? tr.Current ?? [],
    previous: tr.previous ?? tr.Previous ?? [],
    yoyLine: tr.yoyLine ?? tr.YoyLine ?? [],
    lines
  }
}
