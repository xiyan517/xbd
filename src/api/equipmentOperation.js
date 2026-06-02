import http from '@/axios'

/** 设备运行分析（协议 8）— 与 /api/downtime、/api/equipment、/api/safety 分工 */
const base = '/api/equipment-operation'

/* ① 停机记录 / ② 停机分析（downtime_record + fault_reason） */
export const eqOpDowntimeList = (params) =>
  http.get({ url: `${base}/downtime/records`, params })

export const eqOpDowntimeAnalysis = (params) =>
  http.get({ url: `${base}/downtime/analysis`, params })

export const eqOpDowntimeGet = (id) =>
  http.get({ url: `${base}/downtime/record/${id}` })

export const eqOpDowntimeCreate = (data) =>
  http.post({ url: `${base}/downtime/record`, data })

export const eqOpDowntimeUpdate = (id, data) =>
  http.put({ url: `${base}/downtime/record/${id}`, data })

export const eqOpDowntimeDelete = (id) =>
  http.delete({ url: `${base}/downtime/record/${id}` })

/* ③ 运行时间（equipment_runtime_daily；无带负荷字段） */
export const eqOpRuntimeList = (params) =>
  http.get({ url: `${base}/runtime/records`, params })

export const eqOpRuntimeStatistics = (params) =>
  http.get({ url: `${base}/runtime/statistics`, params })

export const eqOpRuntimeTrend = (params) =>
  http.get({ url: `${base}/runtime/trend`, params })

export const eqOpRuntimeGet = (id) =>
  http.get({ url: `${base}/runtime/record/${id}` })

export const eqOpRuntimeCreate = (data) =>
  http.post({ url: `${base}/runtime/record`, data })

export const eqOpRuntimeUpdate = (id, data) =>
  http.put({ url: `${base}/runtime/record/${id}`, data })

export const eqOpRuntimeDelete = (id) =>
  http.delete({ url: `${base}/runtime/record/${id}` })

/* ④ 设备报警 — 读 safe_alarm（默认 alarm_type=PLC）；确认用 safeAlarmConfirm */
export const eqOpAlarmList = (params) =>
  http.get({ url: `${base}/alarm/records`, params })

export const eqOpAlarmStatistics = (params) =>
  http.get({ url: `${base}/alarm/statistics`, params })

export const eqOpAlarmGet = (id) =>
  http.get({ url: `${base}/alarm/record/${id}` })

export const eqOpEquipmentOptions = () =>
  http.get({ url: `${base}/equipment/options` })
