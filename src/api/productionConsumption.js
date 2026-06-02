import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/consumption'
const importApi = createProductionImportApi(base)

export const productionConsumptionCreate = (data) =>
  http.post({ url: `${base}/record`, data })

export const productionConsumptionUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const productionConsumptionGet = (id) => http.get({ url: `${base}/record/${id}` })

export const productionConsumptionList = (params) =>
  http.get({ url: `${base}/records`, params })

export const productionConsumptionStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const productionConsumptionDelete = (id) =>
  http.delete({ url: `${base}/record/${id}` })

export const productionConsumptionClearAll = () =>
  http.post({ url: `${base}/admin/clear-all`, data: {} })

export const productionConsumptionThresholds = () =>
  http.get({ url: `${base}/threshold` })

export const productionConsumptionPutThresholds = (data) =>
  http.put({ url: `${base}/threshold`, data })

export const productionConsumptionDownloadTemplate = () =>
  importApi.downloadTemplate('生产消耗导入模板.xlsx')

export const productionConsumptionImportPreview = (file) => importApi.importPreview(file)

export const productionConsumptionImportCommit = (records) => importApi.importCommit(records)

export const productionConsumptionImport = (file) => importApi.importFile(file)
