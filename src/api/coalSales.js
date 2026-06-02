import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/sales'
const importApi = createProductionImportApi(base)

export const coalSalesCreate = (data) => http.post({ url: `${base}/record`, data })

export const coalSalesUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const coalSalesGet = (id) => http.get({ url: `${base}/record/${id}` })

export const coalSalesList = (params) =>
  http.get({ url: `${base}/records`, params })

export const coalSalesStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const coalSalesDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const coalSalesClearAll = () => http.post({ url: `${base}/admin/clear-all`, data: {} })

export const coalSalesDownloadTemplate = () =>
  importApi.downloadTemplate('商品煤销售导入模板.xlsx')

export const coalSalesImportPreview = (file) => importApi.importPreview(file)

export const coalSalesImportCommit = (records) => importApi.importCommit(records)

export const coalSalesImport = (file) => importApi.importFile(file)
