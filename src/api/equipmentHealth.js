import http from '@/axios'

/** 设备健康评价 — 独立模块 API（与 equipment-operation 分离） */
const base = '/api/equipment-health'

export const ehGetConfig = () => http.get({ url: `${base}/config` })

export const ehPutConfig = (config) =>
  http.put({ url: `${base}/config`, data: { config } })

export const ehGetDashboard = (params) => http.get({ url: `${base}/dashboard`, params })

export const ehListScores = (params) => http.get({ url: `${base}/scores`, params })

export const ehListArchive = (params) => http.get({ url: `${base}/equipment/archive`, params })

export const ehListFaultCases = (params) => http.get({ url: `${base}/fault-cases`, params })

export const ehAddFaultCase = (data) => http.post({ url: `${base}/fault-cases`, data })

export const ehListDocuments = (params) => http.get({ url: `${base}/documents`, params })

export const ehAddDocument = (data) => http.post({ url: `${base}/documents`, data })

export const ehDeleteDocument = (id) => http.delete({ url: `${base}/documents/${id}` })

/** 外部采集程序批量写入测点 */
export const ehIngestMetrics = (records) =>
  http.post({ url: `${base}/metrics/ingest`, data: records })

export const ehListLatestMetrics = () => http.get({ url: `${base}/metrics/latest` })

export const ehGetEquipmentOptions = () => http.get({ url: `${base}/equipment/options` })
