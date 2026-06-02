import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/feeder'
const importApi = createProductionImportApi(base)

export const feederCreate = (data) => http.post({ url: `${base}/record`, data })

export const feederUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const feederGet = (id) => http.get({ url: `${base}/record/${id}` })

export const feederList = (params) =>
  http.get({ url: `${base}/records`, params })

export const feederStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const feederMasters = () => http.get({ url: `${base}/masters` })

export const feederDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const feederDownloadTemplate = () =>
  importApi.downloadTemplate('给煤机运行记录导入模板.xlsx')

export const feederImportPreview = (file) => importApi.importPreview(file)

export const feederImportCommit = (records) => importApi.importCommit(records)
