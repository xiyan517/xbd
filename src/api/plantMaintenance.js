import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/maintenance'
const importApi = createProductionImportApi(base)

export const plantMaintCreate = (data) =>
  http.post({ url: `${base}/plan`, data })

export const plantMaintUpdate = (id, data) =>
  http.put({ url: `${base}/plan/${id}`, data })

export const plantMaintGet = (id) => http.get({ url: `${base}/plan/${id}` })

export const plantMaintList = (params) =>
  http.get({ url: `${base}/plans`, params })

export const plantMaintStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const plantMaintTypes = () => http.get({ url: `${base}/types` })

export const plantMaintComplete = (id, data) =>
  http.put({ url: `${base}/plan/${id}/complete`, data })

export const plantMaintDelete = (id) => http.delete({ url: `${base}/plan/${id}` })

export const plantMaintClearAll = () =>
  http.post({ url: `${base}/admin/clear-all`, data: {} })

export const plantMaintDownloadTemplate = () =>
  importApi.downloadTemplate('设备检修导入模板.xlsx')

export const plantMaintImportPreview = (file) => importApi.importPreview(file)

export const plantMaintImportCommit = (records) => importApi.importCommit(records)
