import http from '@/axios'
import service from '@/axios/service'
import { useUserStoreWithOut } from '@/store/modules/user'
import { downloadCoalBlob } from '@/utils/coalExcel'

const base = '/api/production/washing'

export const coalWashingCreate = (data) => http.post({ url: `${base}/record`, data })

export const coalWashingUpdate = (id, data) =>
  http.put({ url: `${base}/record/${id}`, data })

export const coalWashingList = (params) =>
  http.get({ url: `${base}/records`, params })

export const coalWashingGet = (id) => http.get({ url: `${base}/record/${id}` })

export const coalWashingStatistics = (params) =>
  http.get({ url: `${base}/statistics`, params })

export const coalWashingDelete = (id) => http.delete({ url: `${base}/record/${id}` })

export const coalWashingDownloadTemplate = () =>
  downloadCoalBlob(`${base}/import/template`, {}, '原煤入洗导入模板.xlsx')

export const coalWashingClearAll = () => http.post({ url: `${base}/admin/clear-all`, data: {} })

async function coalWashingUpload(file, path) {
  const fd = new FormData()
  fd.append('file', file)
  const userStore = useUserStoreWithOut()
  const res = await service.request({
    method: 'post',
    url: `${base}${path}`,
    data: fd,
    headers: {
      [userStore.getTokenKey ?? 'Authorization']: `Bearer ${userStore.getToken || ''}`
    }
  })
  if (res && typeof res === 'object' && res.data != null && res.data.code != null) return res.data
  return res
}

/** 解析预览，不写库 */
export const coalWashingImportPreview = (file) => coalWashingUpload(file, '/import/preview')

/** 直接上传文件写入（兼容旧流程） */
export const coalWashingImport = (file) => coalWashingUpload(file, '/import')

/** 提交预览中编辑后的记录；同日期+班次将覆盖 */
export const coalWashingImportCommit = (records) =>
  http.post({ url: `${base}/import/commit`, data: { records } })
