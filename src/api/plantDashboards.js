import http from '@/axios'

/** 生产日报/月报 */
export const reportDaily = (params) =>
  http.get({ url: '/api/report/daily', params })

export const reportMonthly = (params) =>
  http.get({ url: '/api/report/monthly', params })

export const reportMeta = () => http.get({ url: '/api/report/meta' })

/** KPI + 能耗 目标/预警统一配置 */
export const plantMetricsConfigGet = () => http.get({ url: '/api/plant-metrics/config' })

export const plantMetricsConfigUpdate = (data) =>
  http.put({ url: '/api/plant-metrics/config', data })

/** KPI / 能耗 / 设备 */
export const kpiDashboard = (params) =>
  http.get({ url: '/api/kpi/dashboard', params })

export const energyDashboard = (params) =>
  http.get({ url: '/api/energy/dashboard', params })

export const equipmentDashboard = (params) =>
  http.get({ url: '/api/equipment/dashboard', params })

export const floatSinkList = (params) =>
  http.get({ url: '/api/float-sink/records', params })

export const floatSinkAdd = (data) =>
  http.post({ url: '/api/float-sink/record', data })

export const efficiencyQuantity = (params) =>
  http.get({ url: '/api/efficiency/quantity', params })

export const efficiencyYield = (params) =>
  http.get({ url: '/api/efficiency/yield', params })

export const efficiencyYieldTrend = (params) =>
  http.get({ url: '/api/efficiency/trend', params })

export const efficiencyShiftCompare = (params) =>
  http.get({ url: '/api/efficiency/shift-compare', params })

export const kpiTrend = (params) =>
  http.get({ url: '/api/kpi/trend', params })

export const kpiCompare = (params) =>
  http.get({ url: '/api/kpi/compare', params })

export const kpiAlert = (params) =>
  http.get({ url: '/api/kpi/alert', params })

export const energyTrend = (params) =>
  http.get({ url: '/api/energy/trend', params })

export const energyThresholds = () => http.get({ url: '/api/energy/alert/threshold' })

export const energyThresholdsUpdate = (data) =>
  http.put({ url: '/api/energy/alert/threshold', data })

export const energyPrices = () => http.get({ url: '/api/energy/price' })

export const equipmentRank = (params) =>
  http.get({ url: '/api/equipment/rank', params })

export const equipmentTrend = (params) =>
  http.get({ url: '/api/equipment/trend', params })
