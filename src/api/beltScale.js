import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/belt'
const importApi = createProductionImportApi(base)

export const beltScaleCreate = (data) => http.post({ url: `${base}/record`, data })

export const beltScaleUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const beltScaleGet = (id) => http.get({ url: `${base}/record/${id}` })

export const beltScaleList = (params) =>
  http.get({ url: `${base}/records`, params })

export const beltScaleStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const beltScaleCompare = (params) =>
  http.get({ url: `${base}/compare`, params })

export const beltScaleDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const beltScaleDownloadTemplate = () =>
  importApi.downloadTemplate('皮带秤导入模板.xlsx')

export const beltScaleImportPreview = (file) => importApi.importPreview(file)

export const beltScaleImportCommit = (records) => importApi.importCommit(records)
