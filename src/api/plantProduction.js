import http from '@/axios'

const base = '/api/plant-production'

/** 主页仪表盘（真实接口，当前后端占位） */
export const plantProductionDashboard = () => http.get({ url: `${base}/dashboard` })

/** PLC 当前时间（占位：服务器时间） */
export const plantPlcCurrentTime = () => http.get({ url: `${base}/plc/current-time` })

/** 生产主数据（填报 / 查询） */
export const plantMasterUpsert = (data) => http.post({ url: `${base}/master`, data })
export const plantMasterList = (params) => http.get({ url: `${base}/master/list`, params })
export const plantMasterGet = (id) => http.get({ url: `${base}/master/${id}` })
export const plantMasterDelete = (id) => http.delete({ url: `${base}/master/${id}` })

/** 开车安全确认（原煤 / 洗煤） */
export const plantSafetyRawAdd = (data) => http.post({ url: `${base}/safety/raw`, data })
export const plantSafetyRawList = (params) => http.get({ url: `${base}/safety/raw/list`, params })
export const plantSafetyWashAdd = (data) => http.post({ url: `${base}/safety/wash`, data })
export const plantSafetyWashList = (params) => http.get({ url: `${base}/safety/wash/list`, params })

/** 压滤 */
export const plantPressUpsert = (data) =>
  http.post({ url: `${base}/press`, data })
export const plantPressList = (params) =>
  http.get({ url: `${base}/press/list`, params })

/** 仓存 */
export const plantStockList = () => http.get({ url: `${base}/stock/list` })
export const plantStockPut = (binNo, data) =>
  http.put({ url: `${base}/stock/${encodeURIComponent(binNo)}`, data })

/** 事故 */
export const plantAccidentAdd = (data) =>
  http.post({ url: `${base}/accident`, data })
export const plantAccidentUpdate = (id, data) =>
  http.put({ url: `${base}/accident/${id}`, data })
export const plantAccidentDelete = (id) => http.delete({ url: `${base}/accident/${id}` })
export const plantAccidentList = (params) =>
  http.get({ url: `${base}/accident/list`, params })
export const plantAccidentStatistics = () =>
  http.get({ url: `${base}/accident/statistics` })

/** 中介浮沉 / 浮选 */
export const plantFloatSinkUpsert = (data) =>
  http.post({ url: `${base}/float-sink`, data })
export const plantFloatSinkList = (params) =>
  http.get({ url: `${base}/float-sink/list`, params })
export const plantFlotationUpsert = (data) =>
  http.post({ url: `${base}/flotation`, data })
export const plantFlotationList = (params) =>
  http.get({ url: `${base}/flotation/list`, params })
export const plantFlotationCalculate = (params) =>
  http.get({ url: `${base}/flotation/calculate`, params })

/** 交接班（集控 / 班长） */
export const plantHandoverRunUpsert = (data) =>
  http.post({ url: `${base}/handover/run`, data })
export const plantHandoverRunList = (params) =>
  http.get({ url: `${base}/handover/run/list`, params })
export const plantHandoverRunDelete = (id) =>
  http.delete({ url: `${base}/handover/run/${id}` })
export const plantHandoverLeaderUpsert = (data) =>
  http.post({ url: `${base}/handover/shift-leader`, data })
export const plantHandoverLeaderList = (params) =>
  http.get({ url: `${base}/handover/shift-leader/list`, params })
export const plantHandoverLeaderDelete = (id) =>
  http.delete({ url: `${base}/handover/shift-leader/${id}` })

/** 班组长交接：运行情况明细行 */
export const plantHandoverLeaderOpList = (params) =>
  http.get({ url: `${base}/handover/shift-leader/op-entries`, params })
export const plantHandoverLeaderOpAdd = (data) =>
  http.post({ url: `${base}/handover/shift-leader/op-entry`, data })
export const plantHandoverLeaderOpUpdate = (id, data) =>
  http.put({ url: `${base}/handover/shift-leader/op-entry/${id}`, data })
export const plantHandoverLeaderOpDelete = (id) =>
  http.delete({ url: `${base}/handover/shift-leader/op-entry/${id}` })
export const plantHandoverLeaderOpClear = (handoverShiftLeaderId) =>
  http.delete({
    url: `${base}/handover/shift-leader/op-entries/clear?handoverShiftLeaderId=${encodeURIComponent(String(handoverShiftLeaderId))}`
  })

/** 集控运行：分项明细行（数据库一条一行） */
export const plantHandoverRunBlockList = (params) =>
  http.get({ url: `${base}/handover/run/block-entries`, params })
export const plantHandoverRunBlockAdd = (data) =>
  http.post({ url: `${base}/handover/run/block-entry`, data })
export const plantHandoverRunBlockUpdate = (id, data) =>
  http.put({ url: `${base}/handover/run/block-entry/${id}`, data })
export const plantHandoverRunBlockDelete = (id) =>
  http.delete({ url: `${base}/handover/run/block-entry/${id}` })
export const plantHandoverRunBlockClear = (handoverRunId, blockKey) =>
  http.delete({
    url: `${base}/handover/run/block-entries/clear?handoverRunId=${encodeURIComponent(String(handoverRunId))}&blockKey=${encodeURIComponent(blockKey)}`
  })

/** 变电所运行交接 */
export const plantHandoverSubUpsert = (data) =>
  http.post({ url: `${base}/handover/substation`, data })
export const plantHandoverSubList = (params) =>
  http.get({ url: `${base}/handover/substation/list`, params })
export const plantHandoverSubDelete = (id) =>
  http.delete({ url: `${base}/handover/substation/${id}` })

export const plantHandoverExportUrl = (params) => {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, v)
  })
  return `${base}/handover/export?${q.toString()}`
}
