import http from '@/axios'
import { createProductionImportApi } from '@/utils/productionImportApi'

/** 生产管理 · 煤质化验填报（/api/quality），与 smart-mgmt 路由一致 */
const base = '/api/quality'
const importApi = createProductionImportApi(base)

export const coalQualityCreate = (data) => http.post({ url: `${base}/record`, data })

export const coalQualityUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const coalQualityGet = (id) => http.get({ url: `${base}/record/${id}` })

export const coalQualityList = (params) =>
  http.get({ url: `${base}/records`, params })

export const coalQualityStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const coalQualityDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const coalQualityStandards = () => http.get({ url: `${base}/standards` })

export const coalQualityPutStandards = (data) =>
  http.put({ url: `${base}/standard`, data })

export const coalQualityDownloadTemplate = () =>
  importApi.downloadTemplate('煤质化验导入模板.xlsx')

export const coalQualityImportPreview = (file) => importApi.importPreview(file)

export const coalQualityImportCommit = (records) => importApi.importCommit(records)

export const coalQualityImport = (file) => importApi.importFile(file)

/** 煤质管理 2.4.4（/api/coal）— 与 coalMgmt.js 相同，避免旧代码 @/api/coalQuality 引用断裂 */
export {
  coalCommercialList,
  coalCommercialGet,
  coalCommercialCreate,
  coalCommercialUpdate,
  coalCommercialDelete,
  coalCommercialBatch,
  coalCommercialImport,
  coalCommercialImportPreview,
  coalCommercialImportCommit,
  coalAuditCommercial,
  coalRawList,
  coalRawGet,
  coalRawCreate,
  coalRawUpdate,
  coalRawDelete,
  coalRawBatch,
  coalRawImport,
  coalRawImportPreview,
  coalRawImportCommit,
  coalAuditRaw,
  coalStandardsGet,
  coalStandardsPut,
  coalAuditPermissionMe,
  coalDashboardTrend,
  coalAlarms,
  coalQualifiedRate,
  coalComparison,
  coalBatchTrend,
  coalTimeDimension,
  coalForecastVsActual,
  coalForecastList,
  coalForecastCreate,
  coalForecastUpdate,
  coalForecastDelete,
  coalPush,
  coalPushLogs,
} from './coalMgmt.js'
