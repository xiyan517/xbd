import http from '@/axios'
import service from '@/axios/service'
import { useUserStoreWithOut } from '@/store/modules/user'

/** 煤质管理 2.4.4：商品煤 / 原煤 / 看板（/api/coal），与迁移前 coalQuality.ts 一致 */
const coal = '/api/coal'

export const coalCommercialList = (params) =>
  http.get({ url: `${coal}/commercial/list`, params })

export const coalCommercialGet = (id) => http.get({ url: `${coal}/commercial/${id}` })

export const coalCommercialCreate = (data) => http.post({ url: `${coal}/commercial`, data })

export const coalCommercialUpdate = (id, data) =>
  http.put({ url: `${coal}/commercial/${id}`, data })

export const coalCommercialDelete = (id) => http.delete({ url: `${coal}/commercial/${id}` })

export const coalCommercialBatch = (items) =>
  http.post({ url: `${coal}/commercial/batch`, data: { items } })

export const coalCommercialImport = (items) =>
  http.post({ url: `${coal}/commercial/import`, data: { items } })

async function coalCommercialUpload(file, path) {
  const fd = new FormData()
  fd.append('file', file)
  const userStore = useUserStoreWithOut()
  const res = await service.request({
    method: 'post',
    url: `${coal}${path}`,
    data: fd,
    headers: {
      [userStore.getTokenKey ?? 'Authorization']: `Bearer ${userStore.getToken || ''}`,
    },
  })
  if (res && typeof res === 'object' && res.data != null && res.data.code != null) return res.data
  return res
}

/** 解析预览，不写库 */
export const coalCommercialImportPreview = (file) =>
  coalCommercialUpload(file, '/commercial/import/preview')

/** 确认保存预览数据 */
export const coalCommercialImportCommit = (records) =>
  http.post({ url: `${coal}/commercial/import/commit`, data: { records } })

export const coalAuditCommercial = (id, payload) =>
  http.put({
    url: `${coal}/commercial/${id}/audit`,
    data: { status: payload.status, remark: payload.remark ?? '' },
  })

export const coalRawList = (params) => http.get({ url: `${coal}/raw/list`, params })

export const coalRawGet = (id) => http.get({ url: `${coal}/raw/${id}` })

export const coalRawCreate = (data) => http.post({ url: `${coal}/raw`, data })

export const coalRawUpdate = (id, data) => http.put({ url: `${coal}/raw/${id}`, data })

export const coalRawDelete = (id) => http.delete({ url: `${coal}/raw/${id}` })

export const coalRawBatch = (items) => http.post({ url: `${coal}/raw/batch`, data: { items } })

export const coalRawImport = (items) => http.post({ url: `${coal}/raw/import`, data: { items } })

async function coalRawUpload(file, path) {
  const fd = new FormData()
  fd.append('file', file)
  const userStore = useUserStoreWithOut()
  const res = await service.request({
    method: 'post',
    url: `${coal}${path}`,
    data: fd,
    headers: {
      [userStore.getTokenKey ?? 'Authorization']: `Bearer ${userStore.getToken || ''}`,
    },
  })
  if (res && typeof res === 'object' && res.data != null && res.data.code != null) return res.data
  return res
}

export const coalRawImportPreview = (file) => coalRawUpload(file, '/raw/import/preview')

export const coalRawImportCommit = (records) =>
  http.post({ url: `${coal}/raw/import/commit`, data: { records } })

export const coalAuditRaw = (id, payload) =>
  http.put({
    url: `${coal}/raw/${id}/audit`,
    data: { status: payload.status, remark: payload.remark ?? '' },
  })

export const coalStandardsGet = () => http.get({ url: `${coal}/standards` })

export const coalStandardsPut = (data) => http.put({ url: `${coal}/standards`, data })

export const coalAuditPermissionMe = () => http.get({ url: `${coal}/audit-config/me` })

export const coalDashboardTrend = (params) =>
  http.get({ url: `${coal}/dashboard/trend`, params })

export const coalAlarms = (params) => http.get({ url: `${coal}/alarms`, params })

export const coalQualifiedRate = (params) =>
  http.get({ url: `${coal}/report/qualified-rate`, params })

export const coalComparison = (params) => http.get({ url: `${coal}/comparison`, params })

export const coalBatchTrend = (params) =>
  http.get({ url: `${coal}/comparison/batch-trend`, params })

export const coalTimeDimension = (params) =>
  http.get({ url: `${coal}/comparison/time-dimension`, params })

export const coalForecastVsActual = (params) =>
  http.get({ url: `${coal}/comparison/forecast-vs-actual`, params })

export const coalForecastList = (params) => http.get({ url: `${coal}/forecast/list`, params })

export const coalForecastCreate = (data) => http.post({ url: `${coal}/forecast`, data })

export const coalForecastUpdate = (id, data) => http.put({ url: `${coal}/forecast/${id}`, data })

export const coalForecastDelete = (id) => http.delete({ url: `${coal}/forecast/${id}` })

export const coalPush = (data) => http.post({ url: `${coal}/push`, data })

export const coalPushLogs = (params) => http.get({ url: `${coal}/push/logs`, params })
