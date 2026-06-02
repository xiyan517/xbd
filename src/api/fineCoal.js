import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

const base = '/api/fine-coal'
const importApi = createProductionImportApi(base)

export const fineCoalCreate = (data) => http.post({ url: `${base}/record`, data })

export const fineCoalUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const fineCoalGet = (id) => http.get({ url: `${base}/record/${id}` })

export const fineCoalList = (params) =>
  http.get({ url: `${base}/records`, params })

export const fineCoalStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const fineCoalDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const fineCoalDownloadTemplate = () =>
  importApi.downloadTemplate('末煤煤质导入模板.xlsx')

export const fineCoalImportPreview = (file) => importApi.importPreview(file)

export const fineCoalImportCommit = (records) => importApi.importCommit(records)
