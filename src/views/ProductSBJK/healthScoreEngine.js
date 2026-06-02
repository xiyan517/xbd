/**
 * 设备健康评分引擎：加权综合 + 阈值法（无机器学习）
 * 健康指数 = 温度分×Wt + 振动分×Wv + 电流分×Wc + 告警分×Wa
 */

export const CONFIG_STORAGE_KEY = 'sbjk_health_score_config_v1'
/** localStorage 无法存 Infinity，存此哨兵表示「以上」 */
export const INFINITY_SENTINEL = 999999

/** 单套规则（权重+阈值），用于某一类设备 */
export const DEFAULT_RULES = {
  weights: {
    temperature: 0.3,
    vibration: 0.4,
    current: 0.2,
    alarm: 0.1
  },
  risk: {
    highBelow: 60,
    mediumBelow: 85
  },
  temperature: [
    { max: 65, score: 100, label: '理想' },
    { max: 75, score: 80, label: '注意' },
    { max: 85, score: 60, label: '预警' },
    { max: Infinity, score: 30, label: '危险' }
  ],
  vibration: [
    { max: 4, score: 100, label: '优秀' },
    { max: 6, score: 70, label: '注意' },
    { max: 8, score: 45, label: '预警' },
    { max: Infinity, score: 20, label: '危险' }
  ],
  current: [
    { min: 80, max: 120, score: 100, label: '正常' },
    { min: 115, max: 130, score: 65, label: '轻度过载' },
    { min: 130, max: Infinity, score: 40, label: '严重过载' }
  ],
  alarm: {
    baseScore: 100,
    deductPerAlarm: 12
  }
}

/** 兼容旧引用 */
export const DEFAULT_CONFIG = DEFAULT_RULES

export const DEFAULT_CONFIG_BUNDLE = {
  version: 2,
  defaultProfileKey: 'global',
  profiles: [
    {
      key: 'global',
      name: '默认（未归类设备）',
      equipmentIds: [],
      ...JSON.parse(JSON.stringify(DEFAULT_RULES))
    }
  ]
}

export const RISK_META = {
  high: { label: '高风险', tagType: 'danger', color: '#e74c3c', level: 'high' },
  medium: { label: '中风险', tagType: 'warning', color: '#e67e22', level: 'medium' },
  low: { label: '低风险', tagType: 'success', color: '#2ecc71', level: 'low' }
}

function scoreByUpperBounds(value, bands) {
  const v = Number(value)
  if (!Number.isFinite(v)) return 0
  for (const band of bands) {
    if (v < band.max) return band.score
  }
  return bands[bands.length - 1]?.score ?? 0
}

export function scoreTemperature(celsius, config = DEFAULT_CONFIG) {
  return scoreByUpperBounds(celsius, config.temperature)
}

export function scoreVibration(mmPerS, config = DEFAULT_CONFIG) {
  return scoreByUpperBounds(mmPerS, config.vibration)
}

export function scoreCurrent(amps, config = DEFAULT_CONFIG) {
  const v = Number(amps)
  if (!Number.isFinite(v)) return 0
  const bands = [...(config.current || [])].sort((a, b) => (a.min ?? 0) - (b.min ?? 0))
  for (const band of bands) {
    const min = band.min ?? -Infinity
    const max = band.max ?? Infinity
    if (v >= min && v <= max) return band.score
  }
  return bands[bands.length - 1]?.score ?? 0
}

export function scoreAlarm(alarmCount, config = DEFAULT_CONFIG) {
  const n = Math.max(0, Math.floor(Number(alarmCount) || 0))
  const { baseScore, deductPerAlarm } = config.alarm
  return Math.max(0, baseScore - n * deductPerAlarm)
}

export function mapRiskLevel(score, config = DEFAULT_CONFIG) {
  const s = Number(score)
  if (s < config.risk.highBelow) return 'high'
  if (s < config.risk.mediumBelow) return 'medium'
  return 'low'
}

export function calcHealthScore(raw, config = DEFAULT_CONFIG) {
  const temperature = Number(raw.temperature)
  const vibration = Number(raw.vibration)
  const current = Number(raw.current)
  const alarmCount = Math.max(0, Math.floor(Number(raw.alarmCount) || 0))

  const tempScore = scoreTemperature(temperature, config)
  const vibScore = scoreVibration(vibration, config)
  const curScore = scoreCurrent(current, config)
  const alarmScore = scoreAlarm(alarmCount, config)

  const w = config.weights
  const total =
    tempScore * w.temperature +
    vibScore * w.vibration +
    curScore * w.current +
    alarmScore * w.alarm

  const score = Math.round(Math.min(100, Math.max(0, total)))
  const riskLevel = mapRiskLevel(score, config)
  const risk = RISK_META[riskLevel]

  const dimensions = [
    {
      key: 'temperature',
      dimension: '温度',
      raw: temperature,
      rawUnit: '℃',
      score: tempScore,
      weight: `${Math.round(w.temperature * 100)}%`,
      remark: '阈值区间换算'
    },
    {
      key: 'vibration',
      dimension: '振动',
      raw: vibration,
      rawUnit: 'mm/s',
      score: vibScore,
      weight: `${Math.round(w.vibration * 100)}%`,
      remark: '阈值区间换算'
    },
    {
      key: 'current',
      dimension: '电流',
      raw: current,
      rawUnit: 'A',
      score: curScore,
      weight: `${Math.round(w.current * 100)}%`,
      remark: '负载区间换算'
    },
    {
      key: 'alarm',
      dimension: '告警',
      raw: alarmCount,
      rawUnit: '次',
      score: alarmScore,
      weight: `${Math.round(w.alarm * 100)}%`,
      remark: `基础分${config.alarm.baseScore}，每次告警-${config.alarm.deductPerAlarm}分`
    }
  ]

  return {
    score,
    riskLevel,
    riskLabel: risk.label,
    riskTagType: risk.tagType,
    dimensions,
    temperature,
    vibration,
    current,
    alarmCount
  }
}

function toStorageMax(max) {
  if (max === Infinity || max >= INFINITY_SENTINEL) return INFINITY_SENTINEL
  return max
}

function fromStorageMax(max) {
  if (max == null || max >= INFINITY_SENTINEL) return Infinity
  return Number(max)
}

export function serializeConfigForStorage(config) {
  const c = cloneConfig(config)
  c.temperature = (c.temperature || []).map((b) => ({
    ...b,
    max: toStorageMax(b.max)
  }))
  c.vibration = (c.vibration || []).map((b) => ({
    ...b,
    max: toStorageMax(b.max)
  }))
  c.current = (c.current || []).map((b) => ({
    ...b,
    max: toStorageMax(b.max),
    min: b.min == null ? null : Number(b.min)
  }))
  return c
}

/** 从 API 读取：返回 v2 配置包 */
export function deserializeConfigFromStorage(raw) {
  return normalizeConfigBundle(raw)
}

/** 保存前校验，返回错误文案或 null */
export function validateScoreConfig(config) {
  const w = config.weights
  const sum = w.temperature + w.vibration + w.current + w.alarm
  if (Math.abs(sum - 1) > 0.01) return '四项权重之和须为 100%（1.0）'
  if (config.risk.highBelow >= config.risk.mediumBelow) {
    return '高风险上限须小于中风险上限'
  }
  if (!(config.temperature?.length >= 1) || !(config.vibration?.length >= 1)) {
    return '温度、振动至少各保留一条阈值'
  }
  if (!(config.current?.length >= 1)) return '电流至少保留一条区间'
  return null
}

export function loadScoreConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY)
    if (!raw) return cloneConfig(DEFAULT_CONFIG)
    return deserializeConfigFromStorage(JSON.parse(raw))
  } catch {
    return cloneConfig(DEFAULT_CONFIG)
  }
}

export function saveScoreConfig(config) {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(serializeConfigForStorage(config)))
}

function cloneConfig(c) {
  return JSON.parse(JSON.stringify(c))
}

function mergeConfig(base, patch) {
  return {
    ...base,
    ...patch,
    weights: { ...base.weights, ...patch?.weights },
    risk: { ...base.risk, ...patch?.risk },
    alarm: { ...base.alarm, ...patch?.alarm },
    temperature: patch?.temperature ?? base.temperature,
    vibration: patch?.vibration ?? base.vibration,
    current: patch?.current ?? base.current
  }
}

export function createDeviceFromSeed(seed, config) {
  const base = { ...seed }
  const scored = calcHealthScore(base, config)
  return {
    ...base,
    ...scored
  }
}

export function filterByRiskFilter(devices, filter) {
  if (!filter) return devices
  return devices.filter((d) => d.riskLevel === filter)
}

export function cloneRules(rules = DEFAULT_RULES) {
  return JSON.parse(JSON.stringify(rules))
}

export function createProfile(key, name, rules = null) {
  return {
    key,
    name: name || '新方案',
    equipmentIds: [],
    ...cloneRules(rules || DEFAULT_RULES)
  }
}

function pickProfileName(profile) {
  const n = profile?.name ?? profile?.profileName ?? profile?.Name ?? ''
  const s = String(n).trim()
  return s || '未命名'
}

function normalizeProfileRules(profile) {
  const base = mergeConfig(DEFAULT_RULES, profile)
  return {
    key: profile.key || profile.profileKey || `p_${Date.now()}`,
    name: pickProfileName(profile),
    equipmentIds: Array.isArray(profile.equipmentIds)
      ? profile.equipmentIds.map((id) => Number(id)).filter((id) => id > 0)
      : [],
    weights: base.weights,
    risk: base.risk,
    alarm: base.alarm,
    temperature: base.temperature,
    vibration: base.vibration,
    current: base.current
  }
}

/** v1 扁平配置 → v2 多套方案 */
export function normalizeConfigBundle(raw) {
  let obj = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw)
    } catch {
      obj = {}
    }
  }
  if (!obj || typeof obj !== 'object') obj = {}
  if (Array.isArray(obj.profiles) && obj.profiles.length > 0) {
    return {
      version: 2,
      defaultProfileKey: obj.defaultProfileKey || 'global',
      profiles: obj.profiles.map((p) => normalizeProfileRules(p))
    }
  }
  const legacy = deserializeRulesFromStorage(obj)
  return {
    version: 2,
    defaultProfileKey: 'global',
    profiles: [
      {
        key: 'global',
        name: '默认（未归类设备）',
        equipmentIds: [],
        ...legacy
      }
    ]
  }
}

function deserializeRulesFromStorage(obj) {
  const c = mergeConfig(DEFAULT_RULES, obj)
  c.temperature = (c.temperature || []).map((b) => ({
    ...b,
    max: fromStorageMax(b.max),
    score: Number(b.score)
  }))
  c.vibration = (c.vibration || []).map((b) => ({
    ...b,
    max: fromStorageMax(b.max),
    score: Number(b.score)
  }))
  c.current = (c.current || []).map((b) => ({
    ...b,
    min: b.min == null ? -Infinity : Number(b.min),
    max: fromStorageMax(b.max),
    score: Number(b.score)
  }))
  return c
}

export function serializeConfigBundle(bundle) {
  const b = normalizeConfigBundle(bundle)
  return {
    version: 2,
    defaultProfileKey: b.defaultProfileKey,
    profiles: b.profiles.map((p) => {
      const rules = serializeConfigForStorage(p)
      return {
        key: p.key,
        name: p.name,
        equipmentIds: p.equipmentIds || [],
        weights: rules.weights,
        risk: rules.risk,
        alarm: rules.alarm,
        temperature: rules.temperature,
        vibration: rules.vibration,
        current: rules.current
      }
    })
  }
}

/** 保存前：设备只归属一个方案（先选先得） */
export function dedupeEquipmentAssignments(bundle) {
  const b = normalizeConfigBundle(bundle)
  const seen = new Set()
  b.profiles.forEach((p) => {
    const next = []
    ;(p.equipmentIds || []).forEach((id) => {
      const n = Number(id)
      if (n > 0 && !seen.has(n)) {
        seen.add(n)
        next.push(n)
      }
    })
    p.equipmentIds = next
  })
  return b
}

export function validateConfigBundle(bundle) {
  const b = normalizeConfigBundle(bundle)
  if (!b.profiles?.length) return '至少保留一套评分方案'
  for (const p of b.profiles) {
    const err = validateScoreConfig(p)
    if (err) return `方案「${p.name}」：${err}`
  }
  const names = b.profiles.map((p) => p.name?.trim()).filter(Boolean)
  if (new Set(names).size !== names.length) return '方案名称不能重复'
  return null
}

export function profileToEditForm(profile) {
  const copy = JSON.parse(JSON.stringify(profile))
  const toEditMax = (v) =>
    v === Infinity || v == null || Number(v) >= INFINITY_SENTINEL ? INFINITY_SENTINEL : Number(v)
  copy.temperature = (copy.temperature || []).map((b) => ({
    ...b,
    max: toEditMax(b.max),
    score: Number(b.score)
  }))
  copy.vibration = (copy.vibration || []).map((b) => ({
    ...b,
    max: toEditMax(b.max),
    score: Number(b.score)
  }))
  copy.current = (copy.current || []).map((b) => ({
    ...b,
    min: b.min === -Infinity || b.min == null ? 0 : Number(b.min),
    max: toEditMax(b.max),
    score: Number(b.score)
  }))
  return copy
}
