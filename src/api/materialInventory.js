import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/inventory'
const importApi = createProductionImportApi(base)

export const materialInventoryCreate = (data) => http.post({ url: `${base}/record`, data })

export const materialInventoryUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const materialInventoryGet = (id) => http.get({ url: `${base}/record/${id}` })

export const materialInventoryList = (params) =>
  http.get({ url: `${base}/records`, params })

export const materialInventoryStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const materialInventoryDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const materialInventoryDownloadTemplate = () =>
  importApi.downloadTemplate('生产物资库存导入模板.xlsx')

export const materialInventoryImportPreview = (file) => importApi.importPreview(file)

export const materialInventoryImportCommit = (records) => importApi.importCommit(records)
