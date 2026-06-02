import { ref, computed } from 'vue'
import { DEFAULT_CONFIG_BUNDLE } from './healthScoreEngine'
import {
  fetchHealthConfig,
  saveHealthConfig,
  fetchHealthDevices,
  fetchHealthDashboard
} from './healthDataService'

export const healthConfig = ref(JSON.parse(JSON.stringify(DEFAULT_CONFIG_BUNDLE)))
/** 为 true 时轮询不覆盖 healthConfig，避免未保存的新增方案被冲掉 */
export const healthConfigDirty = ref(false)
export const healthDevices = ref([])
export const dataSourceHint = ref('')
export const downtimeFaultTop = ref([])
export const dashboardSnapshot = ref(null)

let pollTimer = null
const POLL_MS = 30000

export async function loadHealthConfigOnly() {
  if (healthConfigDirty.value) return
  healthConfig.value = await fetchHealthConfig()
}

export async function loadHealthDataFromSystem() {
  try {
    try {
      if (!healthConfigDirty.value) {
        healthConfig.value = await fetchHealthConfig()
      }
    } catch (cfgErr) {
      dataSourceHint.value = `配置加载失败：${cfgErr?.message || cfgErr}（请执行 equipment_health_tables.sql）`
      healthConfig.value = JSON.parse(JSON.stringify(DEFAULT_CONFIG_BUNDLE))
    }
    const dash = await fetchHealthDashboard()
    dashboardSnapshot.value = dash
    downtimeFaultTop.value = dash?.faultTop || []
    const storage = healthConfig.value?._storage
    const baseHint = dash?.dataSourceHint || '已加载'
    dataSourceHint.value = storage === 'database'
      ? `${baseHint} · 方案已存表 equipment_health_profile`
      : storage === 'legacy_json'
        ? `${baseHint} · 请执行 equipment_health_profile_tables.sql 启用表存储`
        : baseHint
    healthDevices.value = await fetchHealthDevices()
  } catch (e) {
    dataSourceHint.value = `加载失败：${e?.message || e}（请确认已执行 equipment_health_tables.sql 并重启 API）`
    healthDevices.value = []
    dashboardSnapshot.value = null
    downtimeFaultTop.value = []
  }
}

async function tickRefresh() {
  await refreshHealthMetricsOnly()
}

export function startHealthPolling() {
  if (pollTimer) return
  pollTimer = setInterval(() => tickRefresh(), POLL_MS)
}

/** 仅刷新看板/评分列表，不覆盖评分方案配置（避免冲掉方案名称等编辑） */
export async function refreshHealthMetricsOnly() {
  try {
    const dash = await fetchHealthDashboard()
    dashboardSnapshot.value = dash
    downtimeFaultTop.value = dash?.faultTop || []
    healthDevices.value = await fetchHealthDevices()
    if (!healthConfigDirty.value) {
      const storage = healthConfig.value?._storage
      const baseHint = dash?.dataSourceHint || '已加载'
      dataSourceHint.value = storage === 'database'
        ? `${baseHint} · 方案已存表 equipment_health_profile`
        : storage === 'legacy_json'
          ? `${baseHint} · 请执行 equipment_health_profile_tables.sql 启用表存储`
          : baseHint
    }
  } catch (e) {
    dataSourceHint.value = `加载失败：${e?.message || e}`
  }
}

export function stopHealthPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

export async function persistHealthConfig(config) {
  healthConfigDirty.value = false
  healthConfig.value = await saveHealthConfig(config)
  healthConfigDirty.value = false
  const dash = await fetchHealthDashboard()
  dashboardSnapshot.value = dash
  downtimeFaultTop.value = dash?.faultTop || []
  healthDevices.value = await fetchHealthDevices()
  const storage = healthConfig.value?._storage
  const baseHint = dash?.dataSourceHint || '已加载'
  dataSourceHint.value = storage === 'database'
    ? `${baseHint} · 方案已存表 equipment_health_profile`
    : storage === 'legacy_json'
      ? `${baseHint} · 请执行 equipment_health_profile_tables.sql 启用表存储`
      : baseHint
}

export async function resetHealthConfig() {
  await persistHealthConfig(JSON.parse(JSON.stringify(DEFAULT_CONFIG_BUNDLE)))
}

export const plantStats = computed(() => {
  const d = dashboardSnapshot.value
  if (d) {
    return {
      total: d.total ?? 0,
      avgScore: d.avgScore ?? 0,
      availabilityRate: d.availabilityRate ?? 0,
      usageRate: d.usageRate ?? 0,
      pendingRepairRate: d.pendingRepairRate ?? 0,
      accidentRate: d.accidentRate ?? 0,
      lowRisk: d.lowRisk ?? 0,
      mediumRisk: d.mediumRisk ?? 0,
      highRisk: d.highRisk ?? 0,
      totalAlarms: d.totalAlarms ?? 0,
      periodLabel: d.periodLabel ?? '',
      metricsMissingCount: d.metricsMissingCount ?? 0
    }
  }
  const list = healthDevices.value
  const n = list.length || 1
  const avgScore = list.reduce((s, d) => s + d.score, 0) / n
  const lowRisk = list.filter((d) => d.riskLevel === 'low').length
  const highRisk = list.filter((d) => d.riskLevel === 'high').length
  const mediumRisk = list.filter((d) => d.riskLevel === 'medium').length
  const totalAlarms = list.reduce((s, d) => s + (d.alarmCount || 0), 0)
  return {
    total: list.length,
    avgScore: Math.round(avgScore * 10) / 10,
    availabilityRate: Math.round((lowRisk / n) * 1000) / 10,
    usageRate: Math.round(avgScore * 0.85 * 10) / 10,
    pendingRepairRate: Math.round((highRisk / n) * 1000) / 10,
    accidentRate: Math.round(((highRisk + mediumRisk * 0.3) / n) * 100) / 100,
    lowRisk,
    mediumRisk,
    highRisk,
    totalAlarms
  }
})

export const riskDistribution = computed(() => {
  const d = dashboardSnapshot.value?.riskDistribution
  if (d?.length) {
    return d.map((x) => ({
      name: x.name,
      value: x.value,
      itemStyle: {
        color: x.name === '低风险' ? '#2ecc71' : x.name === '中风险' ? '#f1c40f' : '#e74c3c'
      }
    }))
  }
  return [
    { name: '低风险', value: plantStats.value.lowRisk, itemStyle: { color: '#2ecc71' } },
    { name: '中风险', value: plantStats.value.mediumRisk, itemStyle: { color: '#f1c40f' } },
    { name: '高风险', value: plantStats.value.highRisk, itemStyle: { color: '#e74c3c' } }
  ]
})

export const topRiskDevices = computed(() => {
  if (dashboardSnapshot.value?.topRiskDevices?.length) {
    return dashboardSnapshot.value.topRiskDevices
  }
  return [...healthDevices.value].sort((a, b) => a.score - b.score).slice(0, 8)
})

export const faultTopData = computed(() => {
  if (downtimeFaultTop.value.length) return downtimeFaultTop.value
  const map = new Map()
  healthDevices.value.forEach((d) => {
    const faultWeight = (100 - d.score) / 10 + (d.alarmCount || 0) * 2
    map.set(d.name, Math.round(faultWeight))
  })
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
})
