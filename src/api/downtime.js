import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/downtime'
const importApi = createProductionImportApi(base)

export const downtimeCreate = (data) => http.post({ url: `${base}/record`, data })

export const downtimeUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const downtimeGet = (id) => http.get({ url: `${base}/record/${id}` })

export const downtimeList = (params) =>
  http.get({ url: `${base}/records`, params })

export const downtimeStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const downtimeDashboard = (params) =>
  http.get({ url: `${base}/dashboard`, params })

export const downtimeRank = (params) =>
  http.get({ url: `${base}/rank`, params })

export const downtimeCauseCategories = () => http.get({ url: `${base}/cause-categories` })

export const downtimeDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const downtimeClearAll = () => http.post({ url: `${base}/admin/clear-all`, data: {} })

export const downtimeDownloadTemplate = () =>
  importApi.downloadTemplate('误时管理导入模板.xlsx')

export const downtimeImportPreview = (file) => importApi.importPreview(file)

export const downtimeImportCommit = (records) => importApi.importCommit(records)

/** 兼容旧入口：直接导入 */
export const downtimeImport = (file) => importApi.importFile(file)
