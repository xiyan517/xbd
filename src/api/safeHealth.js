import http from '@/axios'

const base = '/api/safety'

export const safeDashboardStat = () => http.get({ url: `${base}/dashboard/stat` })
export const safeDashboardAreaStatus = () => http.get({ url: `${base}/dashboard/area-status` })
export const safeDashboardRealtimeAlarm = () => http.get({ url: `${base}/dashboard/realtime-alarm` })
export const safeDashboardTrend = () => http.get({ url: `${base}/dashboard/trend` })

export const safeInspectionStat = () => http.get({ url: `${base}/inspection/stat` })
export const safeInspectionList = (params) => http.get({ url: `${base}/inspection/list`, params })
export const safeInspectionAdd = (data) => http.post({ url: `${base}/inspection/add`, data })
export const safeInspectionToDanger = (id, data) =>
  http.post({ url: `${base}/inspection/${id}/to-danger`, data: data || {} })

export const safeDangerList = (params) => http.get({ url: `${base}/danger/list`, params })
export const safeDangerAdd = (data) => http.post({ url: `${base}/danger/add`, data })
export const safeDangerUpdate = (id, data) => http.put({ url: `${base}/danger/${id}`, data })
export const safeDangerDelete = (id) => http.delete({ url: `${base}/danger/${id}` })
export const safeDangerCalcRisk = (data) => http.post({ url: `${base}/danger/calc-risk`, data })
export const safeDangerDispatch = (id, data) => http.post({ url: `${base}/danger/${id}/dispatch`, data })
export const safeDangerStartRectify = (id) => http.post({ url: `${base}/danger/${id}/start-rectify`, data: {} })
export const safeDangerSubmitVerify = (id, data) =>
  http.post({ url: `${base}/danger/${id}/submit-verify`, data })
export const safeDangerVerify = (id, data) => http.post({ url: `${base}/danger/${id}/verify`, data })
export const safeDangerReRectify = (id) => http.post({ url: `${base}/danger/${id}/re-rectify`, data: {} })
export const safeDangerReassign = (id, data) => http.post({ url: `${base}/danger/${id}/reassign`, data })

export const safeAccidentList = (params) => http.get({ url: `${base}/accident/list`, params })
export const safeAccidentAdd = (data) => http.post({ url: `${base}/accident/add`, data })
export const safeAccidentClose = (id) => http.post({ url: `${base}/accident/${id}/close`, data: {} })

export const safeEnvList = (params) => http.get({ url: `${base}/env/list`, params })
export const safeEnvAdd = (data) => http.post({ url: `${base}/env/add`, data })
export const safeEnvThreshold = () => http.get({ url: `${base}/env/threshold` })

export const safeAlarmRealtime = (params) => http.get({ url: `${base}/alarm/realtime`, params })
export const safeAlarmHistory = (params) => http.get({ url: `${base}/alarm/history`, params })
export const safeAlarmConfirm = (id, data) => http.post({ url: `${base}/alarm/${id}/confirm`, data })

export const safeStatDangerByArea = () => http.get({ url: `${base}/stat/danger-by-area` })
export const safeStatDangerByType = () => http.get({ url: `${base}/stat/danger-by-type` })
export const safeStatAlarmTrend = () => http.get({ url: `${base}/stat/alarm-trend` })
export const safeStatRiskDistribution = () => http.get({ url: `${base}/stat/risk-distribution` })

export const safeConfigAreaList = () => http.get({ url: `${base}/config/area/list` })
export const safeConfigAreaAdd = (data) => http.post({ url: `${base}/config/area/add`, data })
export const safeConfigAreaUpdate = (id, data) => http.put({ url: `${base}/config/area/${id}`, data })
export const safeConfigAreaDelete = (id) => http.delete({ url: `${base}/config/area/${id}` })
export const safeConfigRuleList = () => http.get({ url: `${base}/config/rule/list` })
export const safeConfigRuleUpdate = (id, data) => http.put({ url: `${base}/config/rule/${id}`, data })
